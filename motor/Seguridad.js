// PIN de director (4 dígitos, hash con sal) y verificación de admins (Google Sign-In).

const MAX_INTENTOS = 5, BLOQUEO_SEG = 10 * 60;

function hashPin_(pin, sal) {
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + ':' + pin, Utilities.Charset.UTF_8);
  return b.map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('');
}
function nuevaClave_(pin) {
  if (!/^\d{4}$/.test(String(pin || ''))) throw apiError_('La clave tiene que ser de 4 números.', 'formato');
  const sal = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  return sal + ':' + hashPin_(pin, sal);
}

/** Verifica el PIN de una reunión. 5 intentos fallidos → bloqueo de 10 minutos por reunión. */
function verificarPin_(ig, r, pin) {
  const c = CacheService.getScriptCache(), kb = 'blq:' + ig.rootId + ':' + r.id, kn = 'int:' + ig.rootId + ':' + r.id;
  const hasta = +(c.get(kb) || 0);
  if (hasta > Date.now()) {
    throw apiError_('Demasiados intentos. Probá de nuevo en ' + Math.ceil((hasta - Date.now()) / 60000) + ' min.', 'bloqueo');
  }
  const [sal, hash] = String(r.clave).split(':');
  if (/^\d{4}$/.test(String(pin || '')) && hash && hashPin_(pin, sal) === hash) { c.remove(kn); return; }
  const n = +(c.get(kn) || 0) + 1;
  if (n >= MAX_INTENTOS) {
    c.put(kb, String(Date.now() + BLOQUEO_SEG * 1000), BLOQUEO_SEG); c.remove(kn);
    throw apiError_('Demasiados intentos. Bloqueada por 10 min.', 'bloqueo');
  }
  c.put(kn, String(n), BLOQUEO_SEG);
  throw apiError_('Clave incorrecta.', 'clave');
}

/**
 * Permiso para editar una reunión: la clave del director o, con b.idToken, la sesión de admin (Google).
 * Lo que hace el admin queda en r.historial ({ fecha, quien, que }); devuelve el email del admin o null.
 */
function autorizar_(ig, r, b, que) {
  if (!b.idToken) { verificarPin_(ig, r, b.clave); return null; }
  const email = verificarAdmin_(ig, b.idToken);
  if (que) anotarAdmin_(r, email, que);
  return email;
}
function anotarAdmin_(r, email, que) {
  const h = r.historial || (r.historial = []), ult = h[0], ahora = new Date();
  // Las ediciones seguidas (cada cambio se guarda solo) cuentan una vez cada 10 minutos.
  if (ult && ult.quien === email && ult.que === que && ahora - new Date(ult.fecha) < 10 * 60000) { ult.fecha = ahora.toISOString(); return; }
  h.unshift({ fecha: ahora.toISOString(), quien: email, que: que });
  if (h.length > 50) h.length = 50;
}

// Roles (SPEC §13.1, 30-11-2026): Dueño (ig.duenio; si falta, el primero de ig.admins; no se puede quitar),
// Administrador (ig.admins) y Usuario con cuenta (cualquier cuenta de Google verificada). Viven en el registro
// maestro (Script Properties del motor), no en la planilla de la iglesia: nadie se da permisos editándola.
function duenioDe_(ig) { return String(ig.duenio || (ig.admins || [])[0] || '').toLowerCase(); }
function rolDe_(ig, email) {
  email = String(email || '').toLowerCase();
  if (!email) return null;
  if (email === duenioDe_(ig)) return 'duenio';
  return (ig.admins || []).map(a => String(a).toLowerCase()).indexOf(email) >= 0 ? 'admin' : 'usuario';
}
/** Verifica un ID token de Google (de esta app, con email verificado). Devuelve el email. No mira el rol. */
function verificarCuenta_(idToken) {
  const t = cuentaSinPerfil_(idToken);
  return IG_PEDIDO_ ? conPerfil_(IG_PEDIDO_, t) : t;   // nombre del perfil (fase 3) en lo que se anota a su nombre
}
function cuentaSinPerfil_(idToken) {
  if (!idToken) throw apiError_('Esta acción necesita ingresar con Google.', 'cuenta');
  return tokenInfo_(idToken, 'cuenta');
}
/** Dueño o Administrador. Devuelve el email. */
function verificarAdmin_(ig, idToken) {
  if (!idToken) throw apiError_('Esta acción necesita ingresar con Google como admin.', 'admin');
  const email = emailDeToken_(idToken, 'admin'), rol = rolDe_(ig, email);
  if (rol !== 'duenio' && rol !== 'admin') throw apiError_('Esta cuenta no es admin de esta iglesia.', 'admin');
  return email;
}
/** Solo el Dueño. Devuelve el email. */
function verificarDuenio_(ig, idToken) {
  if (!idToken) throw apiError_('Esta acción necesita ingresar con Google como dueño.', 'duenio');
  const email = emailDeToken_(idToken, 'duenio');
  if (rolDe_(ig, email) !== 'duenio') throw apiError_('Solo el dueño del cancionero puede hacer esto.', 'duenio');
  return email;
}
function emailDeToken_(idToken, code) { return tokenInfo_(idToken, code).email; }
/** Datos verificados del ID token de Google: { email, nombre }. */
// Rapidez (30-11-2026): el token ya verificado se recuerda en la caché del motor hasta que vence (máx. 1 h), así
// cada pedido no vuelve a preguntarle a Google (~0,5 s). La clave es el hash del token, nunca el token.
// La iglesia del pedido en curso (la fija doPost): una llave de sesión solo vale en su iglesia (Sesiones.js).
let IG_PEDIDO_ = null;
// Transición (PLAN-usuarios.md, fase 1): el token de Google directo se acepta hasta el 24-12-2026 inclusive (hora de
// Argentina). Desde el 25-12-2026 solo la llave; Google sirve únicamente para a=entrar (cuentaGoogle_).
const FIN_TOKEN_GOOGLE_ = Date.parse('2026-12-25T00:00:00-03:00');
/** { email, nombre } de una llave de sesión del motor ("s1.…", Sesiones.js) o, hasta el corte, de un ID token de Google. */
function tokenInfo_(idToken, code) {
  if (esLlave_(idToken)) { if (!IG_PEDIDO_) throw apiError_('Pedido inválido.', 'formato'); return cuentaDeLlave_(IG_PEDIDO_, idToken); }
  if (idToken && Date.now() >= FIN_TOKEN_GOOGLE_) throw apiError_('Tu sesión se cerró. Entrá de nuevo con Google.', 'sesion');
  return cuentaGoogle_(idToken, code);
}
/** { email, nombre } de un ID token de Google (con caché hasta que vence). Lo usa a=entrar y, hasta el corte, tokenInfo_. */
function cuentaGoogle_(idToken, code) {
  const c = CacheService.getScriptCache();
  const k = 'tok:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(idToken)));
  const g = c.get(k); if (g) return JSON.parse(g);
  const x = tokenInfoGoogle_(idToken, code);
  const seg = Math.min(3600, Math.floor(x.exp - Date.now() / 1000) - 60);
  delete x.exp;
  if (seg > 30) c.put(k, JSON.stringify(x), seg);
  return x;
}
function tokenInfoGoogle_(idToken, code) {
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw apiError_('El ingreso con Google no es válido o venció.', code);
  const t = JSON.parse(r.getContentText());
  // ID de cliente OAuth (público). Se puede reemplazar con configurarClientId() sin desplegar.
  const clientId = PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID') || GOOGLE_CLIENT_ID_;
  if (!clientId || t.aud !== clientId) throw apiError_('El ingreso con Google no corresponde a esta app.', code);
  if (t.email_verified !== 'true' && t.email_verified !== true) throw apiError_('El email de Google no está verificado.', code);
  return { email: String(t.email).toLowerCase(), nombre: String(t.name || '').trim(), exp: +t.exp || 0 };
}
