// Avisos para el Dueño y los Administradores (v236; antes solo el Dueño) (SPEC §13.1 y §13.5, fase 3, 30-11-2026): Datos/avisos.json, los más nuevos primero, hasta 200.
// Hoy: cuando un Administrador cambia un dato de canción que ya tenía valor (intérprete, tono original, BPM).

function avisos_(ig) { return leerJson_(datos_(ig), 'avisos.json', []); }

/** Agrega un aviso (siempre dentro de un lock). */
function agregarAviso_(ig, a) {
  const L = avisos_(ig);
  L.unshift(Object.assign({ id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), fecha: new Date().toISOString(), leido: false }, a));
  if (L.length > 200) L.length = 200;
  escribirJson_(datos_(ig), 'avisos.json', L);
  avisarRevision_(ig, a.quien, lineaAviso_(ig, a));   // v260: también al celular (sin quien lo hizo)
}
/** "Ana cambió BPM de Lavado", "Ana borró Lavado"… para la notificación. */
function lineaAviso_(ig, a) {
  const q = a.quien ? quienAviso_(ig, a.quien) : '', t = a.titulo || '';
  const NOM = { interprete: 'intérprete', tonoOriginal: 'tono original', bpm: 'BPM' };
  if (a.que === 'dato') return q + ' cambió ' + (NOM[a.campo] || a.campo) + ' de ' + t;
  if (a.que === 'borro') return q + ' borró ' + t;
  if (a.que === 'nombre') return q + ' cambió el nombre: ' + t;
  if (a.que === 'letra') return q + ' editó la letra de ' + t;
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
