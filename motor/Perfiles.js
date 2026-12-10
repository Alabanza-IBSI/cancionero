// Perfil básico (PLAN-usuarios.md, fase 3, 10-12-2026): nombre para mostrar e instrumentos que toca.
// Datos/perfiles.json de cada iglesia: { "<email>": { nombre, instrumentos: [..], act } }. No toca cuentas ni roles:
// el nombre del perfil solo reemplaza al de Google donde la app muestra quién es (cuentas, sesiones, avisos, revisiones).

const INSTRUMENTOS_ = ['Voz', 'Piano', 'Teclado', 'Guitarra acústica', 'Guitarra eléctrica', 'Bajo', 'Batería', 'Saxo', 'Trompeta', 'Otro'];

function perfiles_(ig) {
  const k = ck_(ig, 'perfiles'), c = cacheGet_(k); if (c) return c;
  const P = leerJson_(datos_(ig), 'perfiles.json', {}); cachePut_(k, P); return P;
}
/** { nombre, instrumentos } de la cuenta; sin perfil guardado, el nombre de Google y ningún instrumento. */
function perfilDe_(ig, email, nombreGoogle) {
  const p = perfiles_(ig)[String(email || '').toLowerCase()];
  return { nombre: (p && p.nombre) || nombreGoogle || '', instrumentos: (p && p.instrumentos) || [] };
}
function guardarPerfil_(ig, email, nombreGoogle, b) {
  email = String(email || '').toLowerCase();
  const nombre = String(b.nombre == null ? '' : b.nombre).replace(/\s+/g, ' ').trim();
  if (nombre.length > 40) throw apiError_('El nombre puede tener hasta 40 letras.', 'formato');
  const L = Array.isArray(b.instrumentos) ? b.instrumentos.map(String) : [];
  if (L.some(x => !INSTRUMENTOS_.includes(x))) throw apiError_('Instrumento inválido.', 'formato');
  const P = Object.assign({}, perfiles_(ig));
  P[email] = { nombre: nombre && nombre !== nombreGoogle ? nombre : '', instrumentos: INSTRUMENTOS_.filter(x => L.includes(x)), act: new Date().toISOString() };
  escribirJson_(datos_(ig), 'perfiles.json', P); cachePut_(ck_(ig, 'perfiles'), P);
  return perfilDe_(ig, email, nombreGoogle);
}
/** La cuenta verificada con el nombre de su perfil (si lo cambió). */
function conPerfil_(ig, t) { const p = perfiles_(ig)[String(t.email || '').toLowerCase()] || {}; return p.nombre ? Object.assign({}, t, { nombre: p.nombre }) : t; }
/** Copias de una lista con el nombre del perfil de cada email (campo del email: 'email' o 'quien'). */
function conNombres_(ig, L, campo) {
  const P = perfiles_(ig);
  return (L || []).map(x => { const p = P[String(x[campo || 'email'] || '').toLowerCase()];
    return p && p.nombre ? Object.assign({}, x, { nombre: p.nombre }) : x; });
}
