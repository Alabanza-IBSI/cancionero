// Perfil básico (PLAN-usuarios.md, fase 3, 10-12-2026): nombre para mostrar e instrumentos que toca.
// Datos/perfiles.json de cada iglesia: { "<email>": { nombre, instrumentos: [..], act } }. No toca cuentas ni roles:
// el nombre del perfil solo reemplaza al de Google donde la app muestra quién es (cuentas, sesiones, avisos, revisiones).

const INSTRUMENTOS_ = ['Voz', 'Piano', 'Teclado', 'Guitarra acústica', 'Guitarra eléctrica', 'Bajo', 'Batería', 'Saxo', 'Trompeta', 'Otro'];

function perfiles_(ig) {
  const k = ck_(ig, 'perfiles'), c = cacheGet_(k); if (c) return c;
  const P = leerJson_(datos_(ig), 'perfiles.json', {}); cachePut_(k, P); return P;
}
/** { nombre, instrumentos, disponible, noSoy, pidio } de la cuenta; sin perfil guardado, el nombre de Google y ningún instrumento.
 *  v269: disponible (para bandas nuevas), noSoy (nombres a los que dijo "No soy yo") y pidio (los que pidió corregir). */
function perfilDe_(ig, email, nombreGoogle) {
  const p = perfiles_(ig)[String(email || '').toLowerCase()] || {};
  return { nombre: p.nombre || nombreGoogle || '', instrumentos: p.instrumentos || [], disponible: p.disponible !== false,
    noSoy: (p.noSoy || []).slice(), pidio: (p.pidio || []).slice() };
}
/** v332: b.base = { nombre, instrumentos } que tenía a la vista quien guarda: si mientras tanto cambió, gana este guardado y vuelve
 *  piso (la app avisa). Solo disponible: no toca nombre ni instrumentos. otro: lo guarda el Dueño por la persona, y nombreGoogle es el
 *  de la pestaña Cuentas (puede ser un nombre viejo del perfil): el nombre queda escrito, nunca "el de Google". */
function guardarPerfil_(ig, email, nombreGoogle, b, otro) {
  email = String(email || '').toLowerCase();
  if (b.nombre === undefined && b.instrumentos === undefined && typeof b.disponible === 'boolean') {
    cambiarPerfil_(ig, email, x => { if (b.disponible) delete x.disponible; else x.disponible = false; });
    return perfilDe_(ig, email, nombreGoogle); }
  const nombre = String(b.nombre == null ? '' : b.nombre).replace(/\s+/g, ' ').trim();
  if (nombre.length > 40) throw apiError_('El nombre puede tener hasta 40 letras.', 'formato');
  const L = Array.isArray(b.instrumentos) ? b.instrumentos.map(String) : [];
  if (L.some(x => !INSTRUMENTOS_.includes(x))) throw apiError_('Instrumento inválido.', 'formato');
  if (!L.length) throw apiError_('Elegí al menos un instrumento (si cantás, elegí Voz).', 'formato');   // v281: perfil completo
  // v269: se mezcla con lo guardado (oculto, noSoy, pidio, preguntar los pone otra acción; guardar no los borra).
  const P = Object.assign({}, perfiles_(ig)), prev = P[email], antes = (prev && prev.nombre) || nombreGoogle || '';
  const x = Object.assign({}, prev || {}, { nombre: otro ? (nombre === antes ? (prev && prev.nombre) || '' : nombre) : nombre && nombre !== nombreGoogle ? nombre : '', instrumentos: INSTRUMENTOS_.filter(x => L.includes(x)), act: new Date().toISOString() });
  if (b.disponible === false) x.disponible = false; else if (b.disponible === true) delete x.disponible;
  const ahora = x.nombre || nombreGoogle || '', cambio = !prev || ahora.toLowerCase() !== antes.trim().toLowerCase();
  const ve = (n, i) => JSON.stringify([n, INSTRUMENTOS_.filter(o => (i || []).includes(o))]), hoy = ve(antes, prev && prev.instrumentos);
  const piso = !!b.base && hoy !== ve(b.base.nombre, b.base.instrumentos) && hoy !== ve(ahora, x.instrumentos);
  if (cambio) x.preguntar = 1;   // después de guardar el nombre (primera vez o cambio) se buscan directores parecidos
  P[email] = x;
  escribirJson_(datos_(ig), 'perfiles.json', P); cacheDel_(ck_(ig, 'perfiles'));
  if (cambio || ahora !== antes) cacheDel_(ck_(ig, 'reuniones'));   // v291: la banda muestra el nombre del perfil (v332: también si solo cambian las mayúsculas)
  // Si la cuenta ya está vinculada a un director, el director sigue su nombre (si ya hay otro con ese nombre, no se toca).
  if (cambio && prev && ahora) { const f = personasFilas_(ig).find(p => p.cuenta === email && !p.borrada);
    if (f) try { renombrarDirector_(ig, f.n, ahora, false); } catch (e) { if (e.code !== 'existe') throw e; } }
  // v281: cuenta nueva que completa el perfil por primera vez → banda de la invitación (si hay) y aviso "se unió", una vez.
  let union = null;
  if (x.nueva && !x.avisado && ahora) { union = alUnirse_(ig, email, { nombre: ahora, instrumentos: x.instrumentos, inv: x.inv });
    cambiarPerfil_(ig, email, y => { y.avisado = 1; delete y.nueva; delete y.inv; if (union.elegir) y.invElegir = x.inv; }); }   // v282: con varios instrumentos, elige qué toca
  return Object.assign(perfilDe_(ig, email, nombreGoogle), union ? { union } : {}, piso ? { piso } : {});
}
/** v332: el Dueño corrige el nombre y los instrumentos de otra cuenta (la cuenta de Google no se toca). Igual que si los guardara
 *  la persona, también con una cuenta nueva: "se unió" y la banda de la invitación. A la persona no se le avisa. */
function editarPerfil_(ig, quien, c, b) {
  const x = cuentas_(ig).find(y => y.c === String(c || ''));
  if (!x) throw apiError_('Esa cuenta ya no está.', 'no-existe');
  if (x.email === String(quien).toLowerCase()) throw apiError_('Tu perfil se cambia en Mi perfil.', 'propia');
  if (!String(b.nombre || '').trim()) throw apiError_('Escribí el nombre.', 'formato');
  const r = guardarPerfil_(ig, x.email, x.nombre, { nombre: b.nombre, instrumentos: b.instrumentos, base: b.base }, true);
  return Object.assign(detalleCuenta_(ig, c), r.piso ? { piso: true } : {});
}
/** La cuenta verificada con el nombre de su perfil (si lo cambió). */
function conPerfil_(ig, t) { const p = perfiles_(ig)[String(t.email || '').toLowerCase()] || {}; return p.nombre ? Object.assign({}, t, { nombre: p.nombre }) : t; }
/** Copias de una lista con el nombre del perfil de cada email (campo del email: 'email' o 'quien'). */
function conNombres_(ig, L, campo) {
  const P = perfiles_(ig);
  return (L || []).map(x => { const p = P[String(x[campo || 'email'] || '').toLowerCase()];
    return p && p.nombre ? Object.assign({}, x, { nombre: p.nombre }) : x; });
}
