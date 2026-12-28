// Sesión que no se cierra (PLAN-usuarios.md, fase 1, 09-12-2026).
// Google se usa una vez para saber quién sos (a=entrar con el ID token); el motor da una LLAVE propia ("s1.…") que la
// app guarda y manda en lugar del token de Google. Dura 60 días desde el último uso, con tope de 1 año desde que se
// creó. El rol NO se guarda en la sesión: sale del registro maestro en cada pedido, como siempre (rolDe_).
// Se guarda solo el hash de la llave, en Datos/sesiones.json de cada iglesia (una llave de una iglesia no sirve en otra).
// Transición: el motor sigue aceptando también el token de Google (tokenInfo_ decide por el prefijo).

const SES_DIAS = 60, SES_TOPE_DIAS = 365, SES_USO_CADA_MS = 24 * 3600 * 1000, DIA_MS = 24 * 3600 * 1000;
const SES_PREF = 's1.';
// v247: APP_V_ (versión de la app del pedido) la pone doGet/doPost (Api.js).
const appV_ = () => typeof APP_V_ === 'string' ? APP_V_ : '';

function hashLlave_(llave) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(llave), Utilities.Charset.UTF_8)
    .map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('');
}
const esLlave_ = t => String(t || '').indexOf(SES_PREF) === 0;
// Id corto y público de una sesión (para que el Dueño la cierre): los primeros 12 del hash.
const sidDe_ = s => s.h.slice(0, 12);

function sesionesLeer_(ig) {
  const k = ck_(ig, 'sesiones'), c = cacheGet_(k); if (c) return c;
  const L = leerJson_(datos_(ig), 'sesiones.json', []); cachePut_(k, L); return L;
}
function sesionesGuardar_(ig, L) {
  const ahora = Date.now();
  L = L.filter(s => !vencida_(s, ahora));           // las vencidas se limpian al guardar
  escribirJson_(datos_(ig), 'sesiones.json', L); cacheDel_(ck_(ig, 'sesiones')); return L;
}
function vencida_(s, ahora) {
  return ahora - Date.parse(s.uso) > SES_DIAS * DIA_MS || ahora - Date.parse(s.creada) > SES_TOPE_DIAS * DIA_MS;
}
// Escrituras: con el lock general. Si este pedido ya lo tiene (llamada desde adentro de conLock_), se usa ese.
function conLockSes_(fn) {
  const l = LockService.getScriptLock();
  if (l.hasLock()) return fn();
  if (!medir_('candado-espera', () => l.tryLock(10000))) throw apiError_('El motor está ocupado. Probá de nuevo.', 'ocupado');
  MEM_ = {};
  return medir_('candado', () => { try { revisarPase_(); return fn(); } finally { l.releaseLock(); } });
}

/** Crea una sesión para la cuenta (ya verificada con Google). Devuelve la llave (solo esta vez). */
function crearSesion_(ig, cuenta, disp) {
  const llave = SES_PREF + Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const ahora = new Date().toISOString();
  conLockSes_(() => { const L = sesionesLeer_(ig).slice();
    L.push(Object.assign({ h: hashLlave_(llave), email: cuenta.email, nombre: cuenta.nombre || '', creada: ahora, uso: ahora, disp: String(disp || '').slice(0, 60) }, appV_() ? { v: appV_() } : {}));
    sesionesGuardar_(ig, L); });
  return llave;
}

/** Cuenta de una llave: { email, nombre }. Tira 'sesion' si no existe o venció (siempre 'sesion': la app cierra la sesión
 *  solo con ese código, no con 'admin', que también significa "esta cuenta no es admin"). Renueva el último uso (una vez por día). */
function cuentaDeLlave_(ig, llave) {
  const h = hashLlave_(llave), ahora = Date.now();
  const s = sesionesLeer_(ig).find(x => x.h === h);
  if (!s || vencida_(s, ahora)) throw apiError_('Tu sesión se cerró. Entrá de nuevo con Google.', 'sesion');
  const renovar = ahora - Date.parse(s.uso) > SES_USO_CADA_MS, otraV = !!appV_() && s.v !== appV_();
  if (renovar || otraV) {
    try { conLockSes_(() => { const L = sesionesLeer_(ig).slice(), y = L.find(x => x.h === h);
      if (y) { if (renovar) y.uso = new Date(ahora).toISOString(); if (appV_()) y.v = appV_(); sesionesGuardar_(ig, L); } }); } catch (e) {}   // si está ocupado, la próxima vez
  }
  return { email: s.email, nombre: s.nombre || '' };
}

/** Cerrar sesión: borra la llave. Sin error si ya no estaba. */
function cerrarSesion_(ig, llave) {
  const h = hashLlave_(llave);
  return conLockSes_(() => { const L = sesionesLeer_(ig); if (L.some(x => x.h === h)) sesionesGuardar_(ig, L.filter(x => x.h !== h)); return true; });
}

/** Para el Dueño: sesiones abiertas (sin las llaves), las más usadas primero. */
function sesionesLista_(ig) {
  const ahora = Date.now();
  return conNombres_(ig, sesionesLeer_(ig).filter(s => !vencida_(s, ahora))
    .map(s => ({ sid: sidDe_(s), email: s.email, nombre: s.nombre || '', creada: s.creada, uso: s.uso, disp: s.disp || '', v: s.v || '' }))
    .sort((a, b) => b.uso.localeCompare(a.uso)));
}
/** Dueño: cierra una sesión de otro por su id corto. Devuelve la lista nueva. */
function cerrarSesionDe_(ig, sid) {
  sid = String(sid || '');
  if (!/^[0-9a-f]{12}$/.test(sid)) throw apiError_('Sesión inválida.', 'formato');
  conLockSes_(() => { const L = sesionesLeer_(ig); sesionesGuardar_(ig, L.filter(x => sidDe_(x) !== sid)); });
  return sesionesLista_(ig);
}
