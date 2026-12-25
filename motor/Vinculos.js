// Director ↔ cuenta (v269, SPEC §0). Personas, columna C "cuenta": el email de la cuenta que es esa persona.
// - Después de guardar el nombre en Mi perfil (la primera vez o al cambiarlo), si hay directores sin cuenta con un nombre
//   parecido, la app pregunta "¿Sos Feli?" mostrando dónde aparece (reuniones que dirigió y canciones que dirigió).
// - "Sí, soy yo" vincula: la fila toma la cuenta y el nombre pasa al de la cuenta en Personas, Reuniones (director, quién
//   y banda sin cuenta) y Registro, con el renombrar/unir de Directores.js (respaldo antes). Nunca se vincula solo.
// - "No soy yo" (confirmado) guarda el nombre en perfiles.json (noSoy) y no se vuelve a preguntar. Desde Mi perfil se
//   puede pedir la corrección: va a Revisiones (pedido tipo 'soy') y al aprobarlo se vincula.
// - Dueño y Administradores vinculan y desvinculan a mano en Directores. Ocultar una cuenta de las bandas: solo el Dueño.
// perfiles.json, por email: noSoy [nombres], pidio [nombres con pedido abierto], preguntar (1 mientras falte contestar),
// disponible (false: no aparece para bandas nuevas), oculto (true: lo puso el Dueño).

const sinAcentos_ = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** ¿Pueden ser la misma persona? Igual sin acentos ni mayúsculas, o alguna palabra de cada uno empieza con las mismas
 *  3 letras ("Feli" ↔ "Felicitas", "Magui" ↔ "Magdalena", "Feli" ↔ "María Felicitas"). Puro: se prueba con Node. */
function pareceNombre_(a, b) {
  const A = sinAcentos_(a), B = sinAcentos_(b);
  if (!A || !B) return false;
  if (A === B) return true;
  const wb = B.split(' ').filter(w => w.length >= 3);
  return A.split(' ').some(x => x.length >= 3 && wb.some(y => x.slice(0, 3) === y.slice(0, 3)));
}

function ponerCuenta_(sh, fila, email) {
  if (String(sh.getRange(1, 3).getValue() || '').trim() === '') sh.getRange(1, 3).setValue('cuenta');
  sh.getRange(fila, 3).setNumberFormat('@').setValue(email || '');
}

/** Dónde aparece un nombre: [{ fecha, nombre, dirigio, canciones: [títulos] }] (reuniones vigentes, la más nueva primero). */
function apariciones_(ig, n) {
  const k = clavePer_(n), tit = {}; cancionero_(ig).forEach(s => { tit[s.id] = s.titulo; });
  const titulo = x => x.tipo === 'medley' ? (x.canciones || []).map(c => tit[c.id] || '').filter(Boolean).join(' + ') : tit[x.id] || '';
  const out = [];
  reunionesTodas_(ig).filter(r => !r.borrada).forEach(r => {
    const cs = [];
    (r.canciones || []).forEach(x => { if (!x || x.nota != null) return;
      if (clavePer_(x.quien) === k) { const t = titulo(x); if (t) cs.push(t); }
      else if (x.tipo === 'medley') (x.canciones || []).forEach(c => { if (clavePer_(c.quien) === k && tit[c.id]) cs.push(tit[c.id]); }); });
    const dirigio = clavePer_(r.director) === k;
    if (dirigio || cs.length) out.push({ fecha: r.fecha, nombre: r.nombre || '', dirigio, canciones: cs });
  });
  return out.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}

/** Directores sin cuenta parecidos al nombre de la cuenta, sin los que ya contestó "No soy yo". [] si ya está vinculada. */
function parecidos_(ig, email, nombre) {
  email = String(email || '').toLowerCase();
  const P = personasFilas_(ig), no = ((perfiles_(ig)[email] || {}).noSoy || []).map(clavePer_);
  if (P.some(p => p.cuenta === email && !p.borrada)) return [];
  const vistos = {};
  return P.filter(p => { const k = clavePer_(p.n); if (p.borrada || p.cuenta || vistos[k] || no.includes(k) || !pareceNombre_(p.n, nombre)) return false; return vistos[k] = true; })
    .map(p => ({ n: p.n, aparece: apariciones_(ig, p.n) }));
}

/** Cambia la entrada de perfiles.json de una cuenta (mezcla: nunca borra lo que no toca). */
function cambiarPerfil_(ig, email, fn) {
  const P = Object.assign({}, perfiles_(ig)), x = Object.assign({}, P[email] || {});
  fn(x); P[email] = x;
  escribirJson_(datos_(ig), 'perfiles.json', P); cacheDel_(ck_(ig, 'perfiles'));
}
const sinNombre_ = (L, n) => (L || []).filter(x => clavePer_(x) !== clavePer_(n));

/** Vincula la fila de Personas `n` a la cuenta `email` y le pone el nombre de la cuenta (renombrar o unir, con respaldo). */
function vincular_(ig, email, n) {
  email = String(email || '').trim().toLowerCase();
  const cta = cuentasBanda_(ig).find(x => x.e === email);
  if (!cta) throw apiError_('Esa cuenta no existe.', 'no-existe');
  const P = personasFilas_(ig), k = clavePer_(n), fila = P.find(p => clavePer_(p.n) === k && !p.borrada);
  if (!fila) throw apiError_('Ese nombre no está en la lista.', 'no-existe');
  if (fila.cuenta && fila.cuenta !== email) throw apiError_('“' + fila.n + '” ya está vinculado a otra cuenta.', 'existe');
  const otra = P.find(p => p.cuenta === email && !p.borrada && p !== fila);
  if (otra) throw apiError_('Esa cuenta ya está vinculada a “' + otra.n + '”.', 'existe');
  const nombre = String(cta.nombre || '').trim().slice(0, 40), kn = clavePer_(nombre);
  const dest = nombre && kn !== k ? P.find(p => clavePer_(p.n) === kn && !p.borrada) : null;
  if (dest && dest.cuenta && dest.cuenta !== email) throw apiError_('Ya hay otro “' + dest.n + '” vinculado a otra cuenta.', 'existe');
  respaldar_(ig);
  ponerCuenta_(hojaPersonas_(ig), fila.fila, email);
  cacheDel_(ck_(ig, 'personas'));
  if (nombre && kn !== k) renombrarDirector_(ig, fila.n, nombre, !!dest);   // el renombrar pasa la cuenta al que queda
  cambiarPerfil_(ig, email, x => { x.noSoy = sinNombre_(x.noSoy, n); x.pidio = sinNombre_(x.pidio, n); delete x.preguntar; });
  return { vinculo: dest ? dest.n : nombre || fila.n };
}

/** Dueño/Admin: saca la cuenta de una fila. Los nombres no cambian. */
function desvincular_(ig, n) {
  const k = clavePer_(n), filas = personasFilas_(ig).filter(p => clavePer_(p.n) === k && !p.borrada && p.cuenta);
  if (!filas.length) throw apiError_('Ese nombre no está vinculado.', 'no-existe');
  respaldar_(ig);
  const sh = hojaPersonas_(ig); filas.forEach(p => ponerCuenta_(sh, p.fila, ''));
  cacheDel_(ck_(ig, 'personas'));
}

/** Respuesta a la pregunta. si: vincula; no: no se vuelve a preguntar ese nombre a esa cuenta. Solo entre sus parecidos. */
function contestarParecido_(ig, email, nombre, n, si) {
  const L = parecidos_(ig, email, nombre), x = L.find(p => clavePer_(p.n) === clavePer_(n));
  if (!x) throw apiError_('Esa pregunta ya no corresponde.', 'no-existe');
  if (si) return vincular_(ig, email, x.n);
  const quedan = L.length > 1;
  cambiarPerfil_(ig, email, p => { p.noSoy = sinNombre_(p.noSoy, x.n).concat(x.n); if (!quedan) delete p.preguntar; });
  return {};
}

/** "Dijiste que no eras Feli. ¿Era un error?" → pedido en Revisiones (tipo 'soy'); al aprobarlo se vincula. */
function pedirSoy_(ig, email, nombre, n) {
  const p = perfiles_(ig)[email] || {}, x = (p.noSoy || []).find(q => clavePer_(q) === clavePer_(n));
  if (!x) throw apiError_('Ese pedido no corresponde.', 'no-existe');
  const P = pedidos_(ig);
  if (!P.some(q => q.tipo === 'soy' && !q.resuelto && q.quien === email && clavePer_(q.n) === clavePer_(x))) {
    P.unshift({ id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), tipo: 'soy', n: x, quien: email, nombre: nombre || '',
      aparece: apariciones_(ig, x).length, fecha: new Date().toISOString() });
    if (P.length > 300) P.length = 300;
    escribirJson_(datos_(ig), 'pedidos.json', P);
    cambiarPerfil_(ig, email, q => { q.pidio = sinNombre_(q.pidio, x).concat(x); });
    avisarRevision_(ig, email, quienAviso_(ig, email, nombre) + ' dice que es ' + x);
  }
  return {};
}
function resolverPedidoSoy_(ig, pid, admin, acepta) {
  const P = pedidos_(ig), p = P.find(x => x.id === pid && x.tipo === 'soy' && !x.resuelto);
  if (!p) throw apiError_('Ese pedido ya no está.', 'no-existe');
  if (acepta) vincular_(ig, p.quien, p.n);
  else cambiarPerfil_(ig, p.quien, x => { x.pidio = sinNombre_(x.pidio, p.n); });
  p.resuelto = acepta ? 'aceptado' : 'rechazado'; p.por = admin;
  escribirJson_(datos_(ig), 'pedidos.json', P);
  return {};
}

/** Solo Dueño: ocultar una cuenta de las bandas nuevas (sigue en las que ya está). */
function ocultarCuenta_(ig, email, oculto) {
  email = String(email || '').trim().toLowerCase();
  if (!cuentasBanda_(ig).some(x => x.e === email)) throw apiError_('Esa cuenta no existe.', 'no-existe');
  cambiarPerfil_(ig, email, x => { if (oculto) x.oculto = true; else delete x.oculto; });
  return {};
}

/** Canciones del Registro que dirigió `n`: [{ id|null, titulo, f, t, tonos }]. tit: títulos por id, si ya los tiene quien llama. */
function cancionesRegistro_(ig, n, tit) {
  if (!tit) tit = titulosPorId_(ig);
  const k = clavePer_(n), por = {};
  registro_(ig).forEach(r => {
    if (clavePer_(r.q) !== k) return;
    const c = por[r.id] || (por[r.id] = { id: tit[r.id] ? r.id : null, titulo: tit[r.id] || r.id, f: '', t: '', tonos: {} });
    const tono = String(r.t || '').trim(), x = c.tonos[tono] || (c.tonos[tono] = { t: tono, f: '', veces: 0 });
    x.veces++; if (String(r.f) >= x.f) x.f = String(r.f || '');
    if (String(r.f) >= c.f) { c.f = String(r.f || ''); c.t = tono; }
  });
  return Object.keys(por).map(i => { const c = por[i];
    c.tonos = Object.keys(c.tonos).map(t => c.tonos[t]).sort((a, b) => b.f.localeCompare(a.f)); return c; })
    .sort((a, b) => b.f.localeCompare(a.f) || a.titulo.localeCompare(b.titulo));
}
function titulosPorId_(ig) { const tit = {}; try { cancionero_(ig).forEach(s => { tit[s.id] = s.titulo; }); } catch (e) {} return tit; }

/** El perfil como lo ve la app: con los parecidos solo mientras falte contestar (lee la planilla solo entonces). */
function perfilVista_(ig, email, google) {
  const v = Object.assign({ opciones: INSTRUMENTOS_, google: google || '', ok: perfilCompleto_(ig, email, google) }, perfilDe_(ig, email, google));   // v281: ok = perfil completo
  const el = elegirPendiente_(ig, email); if (el) { delete el.de; v.elegir = el; }   // v282: "¿Qué vas a tocar en R?"
  if (v.ok && preguntarAvisos_(ig, email)) v.preguntarAvisos = true;   // v293: "¿Activar notificaciones?"
  if ((perfiles_(ig)[String(email).toLowerCase()] || {}).preguntar) {
    v.parecidos = parecidos_(ig, email, v.nombre);
    if (!v.parecidos.length) { cambiarPerfil_(ig, String(email).toLowerCase(), x => { delete x.preguntar; }); delete v.parecidos; }
  }
  return v;
}

// ---------- Mi registro (v278, SPEC §0) ----------
// Lo propio junto: las canciones del Registro a nombre de la persona (una por canción: la última vez y cada tono distinto)
// y las reuniones que dirigió como director principal (pestaña Reuniones: solo las hechas con la app).
// La persona sale de la cuenta (Personas, columna C); `persona` (otra) solo para el Dueño. Sin vincular: sinVincular y
// los parecidos (la pregunta "¿Sos Feli?" de v269). Comodidad, no privacidad: el historial ya trae el Registro entero.
// Renombradas: la app no guarda títulos anteriores; el id de la canción es el slug de su primer nombre y registro_
// también busca por id, así que las filas con el primer nombre la encuentran. Nombres intermedios quedan como texto.
function miRegistro_(ig, email, rol, persona, nombre) {
  let n;
  if (persona != null && String(persona).trim() !== '') {
    if (rol !== 'duenio') throw apiError_('Solo el Dueño puede ver el registro de otra persona.', 'permiso');
    n = String(persona).trim();
  } else {
    const f = personasFilas_(ig).find(p => p.cuenta === String(email || '').toLowerCase() && !p.borrada);
    if (!f) return { sinVincular: true, parecidos: parecidos_(ig, email, nombre).map(p => ({ n: p.n, aparece: p.aparece })) };
    n = f.n;
  }
  const k = clavePer_(n), canciones = cancionesRegistro_(ig, n);
  // v286: también las que TOCÓ, según la foto de la banda al registrar: por su cuenta (aunque haya cambiado de nombre) o por nombre.
  const fp = personasFilas_(ig).find(p => clavePer_(p.n) === k && p.cuenta && !p.borrada), cid = fp ? cuentaId_(ig, fp.cuenta) : '';
  const reuniones = reunionesTodas_(ig).filter(r => !r.borrada).map(r => {
    const dirigio = clavePer_(r.director) === k, x = (r.bandaFoto || []).find(b => (cid && b.c === cid) || clavePer_(b.n) === k);
    return dirigio || x ? Object.assign({ id: r.id, nombre: r.nombre || '', fecha: r.fecha || '', dirigio }, x ? { toco: x.i.slice() } : {}) : null; })
    .filter(Boolean).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  return { persona: n, canciones, reuniones };
}
