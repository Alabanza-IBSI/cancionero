// Avisos para el Dueño (SPEC §13.1 y §13.5, fase 3, 30-11-2026): Datos/avisos.json, los más nuevos primero, hasta 200.
// Hoy: cuando un Administrador cambia un dato de canción que ya tenía valor (intérprete, tono original, BPM).

function avisos_(ig) { return leerJson_(datos_(ig), 'avisos.json', []); }

/** Agrega un aviso (siempre dentro de un lock). */
function agregarAviso_(ig, a) {
  const L = avisos_(ig);
  L.unshift(Object.assign({ id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), fecha: new Date().toISOString(), leido: false }, a));
  if (L.length > 200) L.length = 200;
  escribirJson_(datos_(ig), 'avisos.json', L);
}

/** Marca todos como leídos. */
function avisosLeidos_(ig) {
  const L = avisos_(ig);
  if (L.some(a => !a.leido)) { L.forEach(a => { a.leido = true; }); escribirJson_(datos_(ig), 'avisos.json', L); }
  return L;
}
