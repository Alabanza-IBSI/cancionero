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

const cuentaAnotada_ = (ig, email) => !!CacheService.getScriptCache().get('cta:' + ig.rootId + ':' + email);
/** Anota la cuenta (o actualiza su nombre y última vez). Una vez cada 10 minutos por cuenta, como mucho.
 *  v281: devuelve true si la cuenta no estaba (primera vez). */
function anotarCuenta_(ig, email, nombre) {
  const c = CacheService.getScriptCache(), k = 'cta:' + ig.rootId + ':' + email;
  if (cuentaAnotada_(ig, email)) return false;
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
  const R = reuniones_(ig);   // v295: c (id opaco), instrumentos del perfil y en cuántas bandas está
  out.forEach(x => { x.rol = rolDe_(ig, x.email); x.cargadas = Math.max(x.cargadas || 0, n[x.email] || 0); x.oculto = !!(P[x.email] || {}).oculto;
    x.c = cuentaId_(ig, x.email); x.instrumentos = (P[x.email] || {}).instrumentos || []; x.bandas = R.filter(r => (r.banda || []).some(b => b.c === x.c)).length; });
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

// ---------- Ver y eliminar cuentas (v295, SPEC §0) ----------
// Ver el detalle: Dueño y Administradores. Quitar un instrumento y eliminar la cuenta: solo el Dueño (lo revisa Api.js).
function cuentaPorId_(ig, c) {
  const x = cuentas_(ig).find(y => y.c === String(c || ''));
  if (!x) throw apiError_('Esa cuenta ya no está.', 'no-existe');
  return conNombres_(ig, [x])[0];
}
/** La lista de Usuarios, cada cuenta con lo que tiene asociado (v300: de una vez para todas; el detalle se abre al instante).
 *  De los borradores, solo título y fecha (el texto lo ve únicamente quien lo cargó). */
function detallesCuentas_(ig) {
  precargar_(ig, 'cuentas');
  const L = conNombres_(ig, cuentas_(ig)), P = personasVista_(ig), R = reuniones_(ig), C = cargasTodas_(ig), tit = titulosPorId_(ig);
  const de = {}, I = invitacionesLista_(ig); invitaciones_(ig).forEach(y => { de[y.id] = y.de; });
  return L.map(x => { const e = x.email, fila = P.find(p => p.cuenta === e && !p.borrada), k = fila ? clavePer_(fila.n) : '';
    const reuniones = R.map(r => { const b = (r.banda || []).find(y => y.c === x.c), dirigio = !!k && clavePer_(r.director) === k;
      return b || dirigio ? Object.assign({ id: r.id, nombre: r.nombre || '', fecha: r.fecha || '', dirigio }, b ? { toca: b.i || [] } : {}) : null; })
      .filter(Boolean).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
    const cargas = C.filter(y => y.email === e).map(y => ({ titulo: (y.datos || {}).titulo || '', estado: y.estado, fecha: y.fecha }));
    const canciones = fila ? cancionesRegistro_(ig, fila.n, tit).map(y => ({ titulo: y.titulo, f: y.f, t: y.t })) : [];
    const invitaciones = I.filter(y => de[y.id] === e).map(y => ({ reunion: y.reunion, creada: y.creada, vence: y.vence, estado: y.estado, usos: y.usos.length }));
    return Object.assign({}, x, { director: fila ? fila.n : '', reuniones, cargas, canciones, invitaciones }); });
}
function detalleCuenta_(ig, c) {
  const x = detallesCuentas_(ig).find(y => y.c === String(c || ''));
  if (!x) throw apiError_('Esa cuenta ya no está.', 'no-existe');
  return x;
}
/** Saca un instrumento del perfil. Las bandas ya armadas no cambian. */
function quitarInstrumento_(ig, c, inst) {
  const x = cuentaPorId_(ig, c);
  if (!x.instrumentos.includes(inst)) throw apiError_('Ese instrumento ya no está en su perfil.', 'no-existe');
  cambiarPerfil_(ig, x.email, p => { p.instrumentos = p.instrumentos.filter(i => i !== inst); });
  return detalleCuenta_(ig, c);
}

// Archivos de Datos/ donde queda escrito quién hizo algo: el email pasa a ser el nombre, como texto.
const JSON_CON_EMAIL_ = ['cargas.json', 'pedidos.json', 'sugerencias.json', 'ediciones.json', 'datos-canciones.json', 'avisos.json', 'pushlog.json', 'invitaciones.json'];
/**
 * Elimina la cuenta (dentro del lock). quien: el Dueño que la elimina. La historia queda con el nombre como texto: en las
 * bandas, persona sin cuenta; en cargas, pedidos, historial y avisos, el nombre en lugar del email. Se borran el perfil, los
 * celulares, los avisos sin entregar, las invitaciones activas, las sesiones y la fila de Cuentas: si vuelve a entrar, empieza
 * de cero. La fila de Cuentas va última: si algo se corta, la cuenta sigue en la lista y se puede repetir.
 * v300: tardaba 25-30 s (16 lecturas y 6 escrituras del Drive una por una, más la copia de la planilla). Ahora lee y escribe los
 * archivos a la vez, y el respaldo es un solo JSON con los archivos y las filas de la planilla que cambian, tal como estaban.
 */
function eliminarCuenta_(ig, quien, c) {
  const d = datos_(ig); medir_('leer', () => precargarJson_(d, JSON_CON_EMAIL_.concat(['perfiles.json', 'push.json', 'pushpend.json', 'pushcola.json', 'sesiones.json', 'tonos.json']), true));
  // Directo de la pestaña (y los Admins que no entraron): armar la lista entera acá eran 2-3 s más.
  const x = filasCuentas_(ig).concat((ig.admins || []).concat(duenioDe_(ig)).map(a => ({ email: String(a).toLowerCase() }))).find(y => cuentaId_(ig, y.email) === String(c || ''));
  if (!x) throw apiError_('Esa cuenta ya no está.', 'no-existe');
  const e = x.email, rol = rolDe_(ig, e);
  if (e === String(quien).toLowerCase()) throw apiError_('No podés eliminar tu propia cuenta.', 'propia');
  if (rol === 'duenio') throw apiError_('La cuenta del Dueño no se puede eliminar.', 'duenio');
  if (rol === 'admin') throw apiError_('Es Administrador. Primero destildá “Administrador” en Usuarios.', 'es-admin');   // los roles viven en el registro maestro: acá no se toca
  const nombre = nombreInv_(ig, e), comi = '"' + e + '"', tiene = v => JSON.stringify(v).includes(comi);
  const sinEmail = v => JSON.parse(JSON.stringify(v).split(comi).join(JSON.stringify(nombre)));

  // 1. Respaldo: lo que se va a cambiar o borrar, de Datos/ y de la planilla (la fila entera, con su número).
  const J = {}; JSON_CON_EMAIL_.forEach(f => { const v = f === 'invitaciones.json' ? invitaciones_(ig) : leerJson_(d, f, null); if (v && tiene(v)) J[f] = v; });   // v304: con las recién creadas, que esperan en las Propiedades
  const P = Object.assign({}, perfiles_(ig)), pend = leerJson_(d, 'pushpend.json', {}), ss = planilla_(ig);
  const suya = b => b.c === c || b.e === e, sh = hojaReuniones_(ss, false), filaDe = (h, n) => ({ fila: n, valores: h.getRange(n, 1, 1, h.getLastColumn()).getValues()[0] });
  const R = !sh ? [] : reunionesTodas_(ig).filter(r => (r.banda || []).some(suya) || (r.bandaFoto || []).some(suya) || tiene(r.historial) || tiene(r.canciones));
  const filas = personasFilas_(ig).filter(p => p.cuenta === e), hp = filas.length ? hojaPersonas_(ig) : null;
  const hc = hojaCuentas_(ss, false), VC = hc ? hc.getDataRange().getValues() : [];
  const enCuentas = VC.map((v, i) => i && String(v[0]).trim().toLowerCase() === e ? i + 1 : 0).filter(Boolean);
  medir_('respaldo', () => subcarpeta_(d, 'Respaldos').createFile('Respaldo Datos ' + new Date().toISOString().slice(0, 16).replace(':', '.') + ' (antes de eliminar la cuenta de ' + nombre + ').json',
    JSON.stringify({ cuenta: x, perfil: P[e] || null, pendientes: pend[e] || [], archivos: J,
      planilla: { Reuniones: R.map(r => filaDe(sh, r._row)), Personas: filas.map(p => filaDe(hp, p.fila)), Cuentas: enCuentas.map(n => ({ fila: n, valores: VC[n - 1] })) } }), 'application/json'));

  // 2. Reuniones (también las borradas): sin cuenta, con el mismo nombre e instrumentos. "actualizada" no cambia.
  R.forEach(r => {
    if ((r.banda || []).some(suya)) sh.getRange(r._row, 11).setValue(JSON.stringify(r.banda.map(b => suya(b) ? { n: nombre, c: '', i: b.i || [] } : b)));
    if ((r.bandaFoto || []).some(suya)) sh.getRange(r._row, 13).setValue(JSON.stringify(r.bandaFoto.map(b => suya(b) ? { n: b.n, c: '', i: b.i || [] } : b)));
    if (tiene(r.historial)) sh.getRange(r._row, 10).setValue(JSON.stringify(sinEmail(r.historial)));
    if (tiene(r.canciones)) sh.getRange(r._row, 6).setValue(JSON.stringify(sinEmail(r.canciones)));   // notas "Solo para mí": quedan guardadas, no las ve nadie
  });
  filas.forEach(p => ponerCuenta_(hp, p.fila, ''));

  // 3. Datos/: el nombre en lugar del email. Sus invitaciones activas se borran; su pedido "soy tal director" se cierra.
  const ahora = Date.now(), N = {};   // N: los archivos nuevos, que se escriben juntos
  Object.keys(J).forEach(f => { let v = J[f];
    if (f === 'invitaciones.json') v = v.filter(i => !(i.de === e && invViva_(i, ahora)));
    if (f === 'pedidos.json') v = v.map(p => p.tipo === 'soy' && p.quien === e && !p.resuelto ? Object.assign({}, p, { resuelto: 'cuenta eliminada', por: quien }) : p);
    N[f] = sinEmail(v); });

  // 4. Lo suyo: perfil, tonos, celulares, avisos que esperaban, sesiones y la fila de Cuentas.
  if (P[e]) { delete P[e]; N['perfiles.json'] = P; }
  const T = leerJson_(d, 'push.json', {}); if (T[e]) { delete T[e]; N['push.json'] = T; }
  if (pend[e]) { delete pend[e]; N['pushpend.json'] = pend; }
  const TP = leerJson_(d, 'tonos.json', {}); if (TP[c]) { delete TP[c]; N['tonos.json'] = TP; }   // v323: privados, no van al respaldo
  const cola = leerJson_(d, 'pushcola.json', {}); if (Object.keys(cola).some(r => cola[r].p[e])) { Object.keys(cola).forEach(r => { delete cola[r].p[e]; }); N['pushcola.json'] = cola; }
  const ses = leerJson_(d, 'sesiones.json', []); if (ses.some(s => s.email === e)) N['sesiones.json'] = ses.filter(s => s.email !== e);
  medir_('escribir', () => escribirJuntos_(d, N));
  if (N['invitaciones.json']) PropertiesService.getScriptProperties().deleteProperty(invNuevasK_(ig));
  medir_('planilla', () => { enCuentas.reverse().forEach(n => hc.deleteRow(n)); SpreadsheetApp.flush(); });
  ['cuentas', 'perfiles', 'personas', 'reuniones', 'cargas', 'datos-canciones', 'sesiones'].forEach(k => cacheDel_(ck_(ig, k)));
  CacheService.getScriptCache().remove('cta:' + ig.rootId + ':' + e);   // si vuelve a entrar enseguida, cuenta como nueva
  return true;   // la app la saca de su lista y la vuelve a pedir por detrás
}
