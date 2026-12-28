// Avisos para el Dueño y los Administradores (v236; antes solo el Dueño) (SPEC §13.1 y §13.5, fase 3, 30-11-2026): Datos/avisos.json, los más nuevos primero, hasta 200.
// Lo que hace un Administrador y se guarda directo: datos que ya tenían valor, letra, nombre, borrar y (v332) cargar desde un borrador.

function avisos_(ig) { return leerJson_(datos_(ig), 'avisos.json', []); }

/** Agrega un aviso (siempre dentro de un lock). */
function agregarAviso_(ig, a) {
  const L = avisos_(ig);
  L.unshift(Object.assign({ id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), fecha: new Date().toISOString(), leido: false }, a));
  if (L.length > 200) L.length = 200;
  escribirJson_(datos_(ig), 'avisos.json', L);
  // v260: también al celular. Lo que hizo un Administrador, en su propia notificación (v332, sw.js juntarAdm).
  if (a.que === 'planilla') avisarRevision_(ig, a.quien, lineaAviso_(ig, a)); else avisarCambioAdmin_(ig, a);
}
/** Lo que cargó, corrigió o borró un Administrador: al Dueño y a los demás Administradores (v333), nunca a quien lo hizo. Solo para
 *  enterarse, no queda nada por aprobar. Nunca hace fallar la acción. */
function avisarCambioAdmin_(ig, a) {
  try {
    const D = destinosRevision_(ig, a.quien); if (!D.length) return;
    const quien = quienAviso_(ig, a.quien);
    enviarPush_(ig, D.map(email => ({ email, tipo: 'adm', title: 'Cambios de ' + quien, body: lineaAviso_(ig, a), quien, que: a.que === 'cargo' || a.que === 'borro' ? a.que : 'corrigio', cancion: a.cancion || '' })));
  } catch (x) { console.log('avisos de un Administrador: ' + x.message); }
}
/** "Ana cambió BPM de Lavado", "Ana borró Lavado"… para la notificación. */
function lineaAviso_(ig, a) {
  const q = a.quien ? quienAviso_(ig, a.quien) : '', t = a.titulo || '';
  const NOM = { interprete: 'intérprete', tonoOriginal: 'tono original', bpm: 'BPM' };
  if (a.que === 'dato') return q + ' cambió ' + (NOM[a.campo] || a.campo) + ' de ' + t;
  if (a.que === 'cargo') return q + ' cargó ' + t;
  if (a.que === 'borro') return q + ' borró ' + t;
  if (a.que === 'nombre') return q + ' cambió el nombre: ' + t;
  if (a.que === 'letra') return q + ' editó la letra de ' + t;
  if (a.que === 'planilla' && a.borrada) return 'Se borró ' + t + ', pero falló su fila de la planilla';   // v344
  if (a.que === 'planilla') return 'No se pudo escribir en la planilla: ' + t;
  return (q ? q + ': ' : '') + t;
}

/** Avisos como los ve una persona (Dueño o Administrador): leído por persona (v236, a.leidos = emails que los marcaron).
 *  El 'leido' de antes era global y solo lo marcaba el Dueño: cuenta como leído del Dueño. */
function avisosPara_(ig, email) {
  email = String(email || '').toLowerCase(); const duenio = email === duenioDe_(ig);
  return avisos_(ig).map(a => { const r = Object.assign({}, a); delete r.leidos;
    r.leido = (a.leidos || []).indexOf(email) >= 0 || (duenio && !!a.leido); return r; });
}

/** Marca todos como leídos para esa persona (los demás siguen como estaban). */
function avisosLeidos_(ig, email) {
  email = String(email || '').toLowerCase();
  const L = avisos_(ig); let cambio = false;
  L.forEach(a => { const s = a.leidos || (a.leidos = []); if (s.indexOf(email) < 0) { s.push(email); cambio = true; } });
  if (cambio) escribirJson_(datos_(ig), 'avisos.json', L);
  return avisosPara_(ig, email);
}
