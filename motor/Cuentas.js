// Cuentas de Google de cada iglesia (SPEC §13.1 y §13.5, fase 2, 30-11-2026).
// Pestaña "Cuentas" de la planilla (la crea el motor): una fila por cuenta que inició sesión, con la primera y la
// última vez. Es solo una lista para mirar: los roles NO salen de acá sino del registro maestro (duenio / admins),
// así nadie se da permisos editando la planilla.

const CUENTAS_HEAD = ['email', 'nombre', 'primera vez', 'última vez', 'canciones cargadas'];

function hojaCuentas_(ss, crear) {
  let sh = ss.getSheetByName('Cuentas');
  if (!sh && crear) { sh = ss.insertSheet('Cuentas'); sh.appendRow(CUENTAS_HEAD); sh.setFrozenRows(1); }
  return sh;
}

/** Anota la cuenta (o actualiza su nombre y última vez). Una vez cada 10 minutos por cuenta, como mucho.
 *  v281: devuelve true si la cuenta no estaba (primera vez). */
function anotarCuenta_(ig, email, nombre) {
  const c = CacheService.getScriptCache(), k = 'cta:' + ig.rootId + ':' + email;
  if (c.get(k)) return false;
  respaldar_(ig);
  const sh = hojaCuentas_(planilla_(ig), true), n = sh.getLastRow(), ahora = new Date();
  const emails = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0]).toLowerCase()) : [];
  const i = emails.indexOf(email);
  if (i < 0) sh.getRange(n + 1, 1, 1, 5).setValues([[email, nombre, ahora, ahora, 0]]);
  else { if (nombre) sh.getRange(i + 2, 2).setValue(nombre); sh.getRange(i + 2, 4).setValue(ahora); }
  cacheDel_(ck_(ig, 'cuentas'));
  c.put(k, '1', 600);
  return i < 0;
}

/** Suma 1 a "canciones cargadas" de la cuenta (fase 6). Si la cuenta no está en la pestaña, la agrega. */
function sumarCargada_(ig, email) {
  respaldar_(ig);
  const sh = hojaCuentas_(planilla_(ig), true), n = sh.getLastRow(), ahora = new Date();
  const emails = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0]).toLowerCase()) : [];
  const i = emails.indexOf(email);
  if (i < 0) sh.getRange(n + 1, 1, 1, 5).setValues([[email, '', ahora, ahora, 1]]);
  else { const c = sh.getRange(i + 2, 5); c.setValue((+c.getValue() || 0) + 1); }
  cacheDel_(ck_(ig, 'cuentas'));
}

/** Lista para el Dueño: las cuentas de la pestaña más los admins que todavía no iniciaron sesión. */
// Las filas de la pestaña se guardan en la caché del motor (abrir la planilla tarda 1-2 s); se borra al anotar una
// cuenta. Así la lista sale rápido aunque haya cientos de cuentas.
function filasCuentas_(ig) {
  const k = ck_(ig, 'cuentas'), c = cacheGet_(k); if (c) return c;
  const sh = hojaCuentas_(planilla_(ig), false), out = [], vistos = {};
  const iso = v => v instanceof Date ? v.toISOString() : (v ? String(v) : '');
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(r => {
    const email = String(r[0]).trim().toLowerCase(); if (!email || vistos[email]) return; vistos[email] = 1;
    out.push({ email, nombre: String(r[1] || ''), primera: iso(r[2]), ultima: iso(r[3]), cargadas: +r[4] || 0 });
  });
  cachePut_(k, out); return out;
}
function cuentas_(ig) {
  const out = filasCuentas_(ig).map(x => Object.assign({}, x)), vistos = {};
  out.forEach(x => { vistos[x.email] = 1; });
  [duenioDe_(ig)].concat(ig.admins || []).forEach(a => { a = String(a).toLowerCase();
    if (a && !vistos[a]) { vistos[a] = 1; out.push({ email: a, nombre: '', primera: '', ultima: '', cargadas: 0 }); } });
  // Canciones cargadas: las de cargas.json de cada cuenta (antes, una columna de la planilla que se sumaba al publicar).
  const n = {}; cargas_(ig).forEach(c => { if (c.email) n[c.email] = (n[c.email] || 0) + 1; });
  const P = perfiles_(ig);   // v269: oculto (solo lo cambia el Dueño en Usuarios)
  out.forEach(x => { x.rol = rolDe_(ig, x.email); x.cargadas = Math.max(x.cargadas || 0, n[x.email] || 0); x.oculto = !!(P[x.email] || {}).oculto; });
  const orden = { duenio: 0, admin: 1, usuario: 2 };
  return out.sort((a, b) => orden[a.rol] - orden[b.rol] || (a.nombre || a.email).localeCompare(b.nombre || b.email, 'es'));
}

/** Dueño: marca o saca a una cuenta como Administrador (registro maestro). El Dueño no se puede quitar. */
function nombrarAdmin_(ig, email, admin) {
  email = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+$/.test(email)) throw apiError_('Mail inválido.', 'formato');
  const duenio = duenioDe_(ig);
  if (email === duenio) throw apiError_('El dueño no se puede quitar.', 'duenio');
  const m = iglesias_(), x = m[ig.rootId];
  // Se fija el dueño explícito antes de tocar la lista, así sacar admins nunca cambia quién es el dueño.
  x.duenio = duenio;
  const lista = (x.admins || []).filter(a => String(a).toLowerCase() !== email);
  if (admin) lista.push(email);
  x.admins = lista; guardarIglesias_(m);
  ig.admins = lista; ig.duenio = duenio;
  return cuentas_(ig);
}
