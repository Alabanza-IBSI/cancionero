// Borrar canciones y pedidos de borrar (pedido por el Dueño, 01-12-2026; SPEC §13.1).
// - Dueño y Administrador borran:
//     · una canción cargada desde la app (id "n-…"): queda en Datos/cargas.json con estado 'borrada' y deja de verse;
//     · una canción de un Word: el Word va a la papelera del Drive (recuperable 30 días) y sale del cancionero. Su fila de la pestaña
//       Canciones se borra, salvo que la use otro tono de la misma canción (v343, filasAlBorrar_ en Planilla.js).
//   Si borra un Administrador, al Dueño le llega un aviso (Avisos.js).
// - Un Usuario con cuenta pide que la borren: Datos/pedidos.json, que ven Dueño y Administradores en Ajustes; desde ahí
//   se borra la canción o se descarta el pedido. (En la fase 7 pasa a "Revisiones pendientes".)

/** La cargó esta cuenta y sigue sin revisar (publicada o solo letra). */
function esCargaPropia_(ig, id, email) {
  const c = /^n-/.test(id) && cargas_(ig).find(x => x.id === id);
  return !!c && c.email === email && (c.estado === 'publicada' || c.estado === 'solo-letra');
}

function pedidos_(ig) { return leerJson_(datos_(ig), 'pedidos.json', []); }
/** v353: los datos de Usuarios que siguen en Revisiones, "canción|campo", sin quién: la app muestra el ✎ solo en esos. En la caché, así abrir
 *  la app no lee un archivo más; la vacían datoARevisar_ y resolverPedidoDato_ (Planilla.js). */
function datosPend_(ig) {
  const k = ck_(ig, 'datos-pend'); let L = cacheGet_(k);
  if (!L) { L = pedidos_(ig).filter(p => p.tipo === 'dato' && !p.resuelto).map(p => p.cancion + '|' + p.campo); cachePut_(k, L); }
  return L;
}

/** Borra la canción id. email: quien borra (ya verificado como Dueño o Administrador). */
// v365: todo se guarda junto (todoONada_): si algo falla, la canción, el Word y los pedidos quedan como estaban.
const borrarCancion_ = (ig, id, email) => todoONada_(ig, () => borrarYa_(ig, id, email), ['pedidos.json', 'borradas.json']);
/** v369: qué canción era la borrada ({ id: { t: título, i: intérprete, k: tono } }, Datos/borradas.json), para que las reuniones que la usan encuentren la
 *  misma en otra versión (reemplazoDe_, Store.js). Antes de sacarla del cancionero. Si falla, se borra igual: queda el id, que es el título. */
function anotarBorradas_(ig, ids) {
  try {
    const B = leerJson_(datos_(ig), 'borradas.json', {}), L = cancioneroConDatos_(ig).filter(s => ids.indexOf(s.id) >= 0);
    L.forEach(s => { B[s.id] = { t: s.titulo, i: s.interprete || '', k: s.tono || '' }; });
    if (L.length) escribirJson_(datos_(ig), 'borradas.json', B);
  } catch (e) { console.error('anotarBorradas_: ' + (e && e.message)); }
}
function borrarYa_(ig, id, email) {
  id = String(id || '');
  const s = cancionero_(ig).find(x => x.id === id);
  if (!s) throw apiError_('No existe esa canción (quizás ya se borró).', 'no-existe');
  anotarBorradas_(ig, [id]);
  const datos = datos_(ig); let fila = null, sinFila = '';
  const L = /^n-/.test(id) ? cargasTodas_(ig).slice() : [], c = L.find(x => x.id === id);
  if (c) {   // cargada desde la app: queda como borrada (si ya tenía Word por haberse aprobado, sigue abajo)
    c.estado = 'borrada'; c.borrada = { quien: email, fecha: new Date().toISOString() };
    escribirJson_(datos, 'cargas.json', L);
    cacheDel_(ck_(ig, 'cargas')); cacheDel_(ck_(ig, 'reuniones'));
  }
  if (/^n-/.test(id) && !c) throw apiError_('No existe esa canción.', 'no-existe');
  if (!c || c.word) {
    const estado = leerJson_(datos, 'import-estado.json', { archivos: {}, canciones: {} });
    const fid = Object.keys(estado.archivos || {}).find(k => estado.archivos[k].id === id);
    if (fid) {
      // La fila de la planilla: si falla, la canción se borra igual y el Dueño recibe un aviso (recién con la canción ya borrada).
      const conFila = fn => { try { return medir_('planilla', fn); } catch (e) { sinFila = String(e && e.message || e).slice(0, 200); return null; } };
      const nombre = estado.archivos[fid].nombre, x = conFila(() => filasAlBorrar_(ig, s, fid));
      if (x && x.filas.length) fila = () => conFila(() => { aplicarFilasAlBorrar_(ig, x, fid, email, nombre); SpreadsheetApp.flush(); });
      try { const f = DriveApp.getFileById(fid); f.setTrashed(true); alDeshacer_(() => f.setTrashed(false)); }
      catch (e) { throw apiError_('No se pudo mandar el Word a la papelera del Drive: ' + (e && e.message || e), 'drive'); }
      delete estado.archivos[fid];
    }
    delete (estado.canciones || {})[id];
    escribirJson_(datos, 'import-estado.json', estado);
    escribirJson_(datos, 'cancionero.json', leerJson_(datos, 'cancionero.json', []).filter(x => x.id !== id));
    cacheDel_(ck_(ig, 'cancionero')); cacheDel_(ck_(ig, 'reuniones'));   // v216: las reuniones llevan las partes al día con la canción
  }
  trasGuardar_(() => {
    if (fila) fila();
    if (sinFila) agregarAviso_(ig, { que: 'planilla', quien: email, cancion: id, titulo: s.titulo, borrada: true, error: sinFila });
  });
  // Los pedidos de borrar esa canción quedan resueltos.
  const P = pedidos_(ig); let cambia = false;
  P.forEach(p => { if (p.cancion === id && !p.resuelto) { p.resuelto = 'borrada'; p.por = email; cambia = true; } });
  if (cambia) escribirJson_(datos, 'pedidos.json', P);
  if (rolDe_(ig, email) === 'admin') agregarAviso_(ig, { quien: email, que: 'borro', cancion: id, titulo: s.titulo, interprete: s.interprete || '' });
  return { id, titulo: s.titulo };
}

/** Un Usuario pide que se borre una canción. Un pedido abierto por canción y cuenta. */
function pedirBorrar_(ig, id, email, nombre, motivo) {
  id = String(id || '');
  const s = cancionero_(ig).find(x => x.id === id);
  if (!s) throw apiError_('No existe esa canción.', 'no-existe');
  const P = pedidos_(ig);
  if (P.some(p => p.cancion === id && p.quien === email && !p.resuelto)) return { ya: true };
  if (P.filter(p => p.quien === email && !p.resuelto).length >= 20) throw apiError_('Ya tenés muchos pedidos esperando.', 'limite');
  P.unshift({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), cancion: id, titulo: s.titulo, interprete: s.interprete || '',
              quien: email, nombre: nombre || '', motivo: String(motivo || '').trim().slice(0, 300), fecha: new Date().toISOString() });
  if (P.length > 300) P.length = 300;
  escribirJson_(datos_(ig), 'pedidos.json', P);
  avisarRevision_(ig, email, quienAviso_(ig, email, nombre) + ' pidió borrar ' + s.titulo);   // v260
  return { ok: true };
}

/** Descartar un pedido (Dueño o Administrador). */
function descartarPedido_(ig, pid, email) {
  const P = pedidos_(ig), p = P.find(x => x.id === pid);
  if (!p) throw apiError_('Ese pedido ya no está.', 'no-existe');
  p.resuelto = 'descartado'; p.por = email;
  escribirJson_(datos_(ig), 'pedidos.json', P);
  return P.filter(x => !x.resuelto);
}
