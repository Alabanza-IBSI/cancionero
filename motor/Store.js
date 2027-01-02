// Acceso a datos: JSON en Datos/ y la planilla de cada iglesia.
// Reglas con la planilla: solo se LEE Canciones/Registro/Personas; se AGREGAN filas al final de
// Registro y Personas; la pestaña Reuniones la crea y la maneja el motor. Nunca se modifican ni
// borran filas existentes. Antes de la primera escritura se respalda la planilla en Datos/.
// Excepción (v264, Directores.js): Dueño/Admin renombran o borran directores desde Ajustes (Personas, Reuniones y Registro), con respaldo antes.

// ---------- Caché (CacheService con trozos de 90 KB) ----------
const CACHE_TTL = 6 * 60 * 60;
// Sin copias viejas (v188): una lectura que no encontró la caché anota la "generación" de esa clave; al guardar su
// resultado, solo lo pone si nadie guardó mientras tanto (cacheDel_ cambia la generación). Antes, una lectura que
// leía la planilla justo antes de un guardado dejaba en la caché la copia vieja por 6 horas.
// FRESCO_ queda en false (v188 lo usaba para releer todo: ~16 s). Desde v192, "Actualizar" y F5 llaman a revisarPlanilla_.
var FRESCO_ = false, GEN_LEIDA_ = {};
const genDe_ = (c, key) => c.get(key + ':gen') || '0';
// v302: lo leído de la caché se recuerda durante el pedido (armar una banda pedía los perfiles 28 veces). Se guarda el texto,
// no el objeto (quien lo recibe puede cambiarlo), y se olvida al tomar el candado: ahí hay que ver lo que guardó otro.
let MEM_ = {};
function cacheGet_(key) {
  if (key in MEM_ && !FRESCO_) return JSON.parse(MEM_[key]);
  if ((TODO_ ? TODO_.cache : CACHE_JUNTA_ || {})[key]) return null;   // v335: se olvida recién al guardar; mientras tanto, lo de la caché es lo viejo
  return medir_('cache', () => cacheLeer_(key));
}
function cacheLeer_(key) {
  const c = CacheService.getScriptCache(), head = FRESCO_ ? null : c.get(key);
  if (!head) { GEN_LEIDA_[key] = genDe_(c, key); return null; }
  if (head.indexOf('chunks:') !== 0) return JSON.parse(MEM_[key] = head);
  const n = +head.slice(7), keys = []; for (let i = 0; i < n; i++) keys.push(key + ':' + i);
  const parts = c.getAll(keys), out = [];
  for (const k of keys) { if (parts[k] == null) return null; out.push(parts[k]); }
  return JSON.parse(MEM_[key] = out.join(''));
}
function cachePut_(key, val) {
  const c = CacheService.getScriptCache(), s = JSON.stringify(val), size = 90000;
  if (TODO_) { MEM_[key] = s; return; }   // v335: lo que todavía no se guardó no va a la caché de los demás
  const g = GEN_LEIDA_[key]; delete GEN_LEIDA_[key];
  medir_('cache', () => {
  if (genDe_(c, key) !== (g || '0')) return;   // alguien guardó mientras se leía: no se pone la copia vieja
  MEM_[key] = s;
  if (s.length < size) { c.put(key, s, CACHE_TTL); return; }
  const m = {}; let n = 0;
  for (let i = 0; i < s.length; i += size) m[key + ':' + (n++)] = s.slice(i, i + size);
  c.putAll(m, CACHE_TTL); c.put(key, 'chunks:' + n, CACHE_TTL);
  });
}
// Lo que se arma a partir de otra clave se olvida con ella: los Word de cada fila de la planilla y las notas privadas.
const ARRASTRA_ = { cancionero: ['planilla-filas', 'word-ids'], reuniones: ['notas'], personas: ['personas-filas'] };
/** Olvida una clave o varias (y lo que arrastran, salvo sola), en dos viajes. Dentro de todoONada_ se anotan y salen todas juntas. */
function cacheDel_(claves, sola) {
  const K = {}, sumar = k => { K[k] = 1; if (sola) return; const q = k.lastIndexOf(':') + 1; (ARRASTRA_[k.slice(q)] || []).forEach(x => sumar(k.slice(0, q) + x)); };
  [].concat(claves).forEach(sumar);
  const J = TODO_ ? TODO_.cache : CACHE_JUNTA_, L = Object.keys(K); L.forEach(k => { delete MEM_[k]; if (J) J[k] = 1; });
  if (J || !L.length) return;
  const G = {}; L.forEach(k => { G[k + ':gen'] = String(Date.now()) + Math.random().toString(36).slice(2, 6); });
  medir_('cache', () => { const c = CacheService.getScriptCache(); c.putAll(G, CACHE_TTL); c.removeAll(L); });
}
// Subirla si cambia la forma de lo que se guarda: descarta lo viejo y reinstala el activador de calentarCache.
const CACHE_V_ = 'v9';   // v9 (v369): reuniones con la versión que quedó de una canción borrada · v8 (v366): reuniones con el id nuevo de cada cuenta · v6 (v216): reuniones con partes viejas · v7 (v302): planilla-filas con la fecha de la planilla
const ck_ = (ig, what) => CACHE_V_ + ':' + ig.rootId + ':' + what;

// ---------- Datos/ ----------
let DATOS_ = {};   // v300: la carpeta se abre una vez por pedido (~0,2 s cada vez)
function datos_(ig) { return ig.datosId && DATOS_[ig.datosId] || medir_('drive', () => abrirDatos_(ig)); }
function abrirDatos_(ig) {
  if (ig.datosId) { try { return DATOS_[ig.datosId] = DriveApp.getFolderById(ig.datosId); } catch (e) {} }
  const root = DriveApp.getFolderById(ig.rootId);
  const d = buscarSubcarpeta_(root, 'Datos') || root.createFolder('Datos');
  registrarIglesia_(ig.rootId, { datosId: d.getId() }); ig.datosId = d.getId();
  return d;
}
function subcarpeta_(parent, nombre) { return medir_('drive', () => buscarSubcarpeta_(parent, nombre) || parent.createFolder(nombre)); }

// Lo escrito se lee de la caché (15 min): el Drive puede devolverle la copia vieja a otro pedido justo después de
// escribir (13-12-2026, "Clamo a Cristo": guardado, recargado y volvía la versión vieja unos minutos).
const JSON_TTL_ = 900, jsonK_ = (folder, nombre) => 'json:' + folder.getId() + ':' + nombre;
/** D: { clave: texto }. En trozos con marca propia: una lectura nunca mezcla trozos de dos escrituras. Dos viajes para todos (v335). */
function strPut_(D, ttl) { medir_('cache', () => {
  const c = CacheService.getScriptCache(), size = 90000, m = {}, cab = {}, n0 = Math.random().toString(36).slice(2, 8);
  Object.keys(D).forEach(key => { const s = D[key]; let n = 0;
    if (s.length < size) { m[key] = s; return; }
    for (let i = 0; i < s.length; i += size) m[key + ':' + n0 + ':' + (n++)] = s.slice(i, i + size);
    cab[key] = 'trozos:' + n0 + ':' + n; });
  c.putAll(m, ttl); if (Object.keys(cab).length) c.putAll(cab, ttl);
}); }
/** { clave: texto } de las que están enteras en la caché, en dos viajes (v335). */
function strGet_(claves) { return medir_('cache', () => {
  const c = CacheService.getScriptCache(), H = c.getAll(claves), T = {}, P = {};
  claves.forEach(k => { const h = H[k]; if (h == null) return; if (h.indexOf('trozos:') !== 0) { T[k] = h; return; }
    const [, n0, n] = h.split(':'); P[k] = Array.from({ length: +n }, (_, i) => k + ':' + n0 + ':' + i); });
  const Q = [].concat.apply([], Object.keys(P).map(k => P[k])), R = Q.length ? c.getAll(Q) : {};
  Object.keys(P).forEach(k => { if (P[k].every(x => R[x] != null)) T[k] = P[k].map(x => R[x]).join(''); });
  return T;
}); }
// v300: varios archivos de Datos/ a la vez (uno por uno son ~0,7 s cada uno). Lo leído vale solo para este pedido y no va a la
// caché: si otro guardó en el medio, la caché tiene lo nuevo y gana. Si la lectura junta falla, leerJson_ los lee uno por uno.
let JSON_PRE_ = {}, JSON_ID_ = {};   // clave → texto (null: el archivo no existe) · clave → id del archivo
const driveReq_ = (id, o) => Object.assign({ url: 'https://www.googleapis.com/drive/v3/files/' + id + '?alt=media&supportsAllDrives=true', headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true }, o || {});
/** conIds: busca también los ids de los que ya están en la caché, para escribirJuntos_. modDe: id de la planilla; trae en el
 *  mismo viaje cuándo cambió (modPlanilla_). */
function precargarJson_(folder, nombres, conIds, modDe) { try {
  const K = nombres.map(f => jsonK_(folder, f)), hay = strGet_(K);
  medir_('drive', () => {
    const faltan = nombres.filter((f, i) => !(K[i] in JSON_PRE_) && hay[K[i]] == null);
    if (!faltan.length && !conIds && !modDe) return;
    const ids = {}; if (faltan.length || conIds) Drive.Files.list({ q: "'" + folder.getId() + "' in parents and trashed = false and (" + (conIds ? nombres : faltan).map(f => "name = '" + f + "'").join(' or ') + ')', fields: 'files(id,name)', pageSize: 100, supportsAllDrives: true, includeItemsFromAllDrives: true })
      .files.forEach(x => { if (!ids[x.name]) { ids[x.name] = x.id; JSON_ID_[jsonK_(folder, x.name)] = x.id; } });
    if (conIds) { const m = {}; Object.keys(ids).forEach(f => { m['id:' + jsonK_(folder, f)] = ids[f]; }); if (Object.keys(m).length) CacheService.getScriptCache().putAll(m, CACHE_TTL); }
    const estan = faltan.filter(f => ids[f]), Q = estan.map(f => driveReq_(ids[f])).concat(modDe ? driveReq_('', { url: 'https://www.googleapis.com/drive/v3/files/' + modDe + '?fields=modifiedTime&supportsAllDrives=true' }) : []), R = Q.length ? UrlFetchApp.fetchAll(Q) : [];
    faltan.filter(f => !ids[f]).forEach(f => { JSON_PRE_[jsonK_(folder, f)] = null; });
    estan.forEach((f, i) => { const k = jsonK_(folder, f); if (R[i].getResponseCode() !== 200) return; JSON_PRE_[k] = R[i].getContentText('UTF-8'); });
    if (modDe && R[estan.length].getResponseCode() === 200) MOD_[modDe] = String(Date.parse(JSON.parse(R[estan.length].getContentText()).modifiedTime));
  });
  if (TODO_) K.forEach(k => { const s = hay[k] != null ? hay[k] : JSON_PRE_[k]; if (s !== undefined) TODO_.leido[k] = s; });
} catch (e) { console.error('precargarJson_: ' + (e && e.message)); } }
// v302: los archivos que usa cada pedido, traídos juntos antes de empezar. Los que ya están en la caché (tal cual o armados,
// ARMADO_) no se piden. Si falla, cada uno se lee cuando haga falta, como siempre.
const ARMADO_ = { 'cancionero.json': 'cancionero', 'cargas.json': 'cargas', 'datos-canciones.json': 'datos-canciones', 'novedades.json': 'novedades', 'perfiles.json': 'perfiles', 'sesiones.json': 'sesiones', 'import-estado.json': 'word-ids' };
const PRECARGA_ = {
  todo: ['cancionero.json', 'cargas.json', 'datos-canciones.json', 'novedades.json', 'perfiles.json', 'import-estado.json', 'pedidos.json'],
  cuenta: ['sesiones.json', 'perfiles.json', 'push.json', 'cargas.json', 'pedidos.json', 'sugerencias.json', 'avisos.json', 'tonos.json'],
  misTonos: ['sesiones.json', 'perfiles.json', 'tonos.json'],
  cuentas: ['sesiones.json', 'perfiles.json', 'cargas.json', 'invitaciones.json', 'cancionero.json'],
  aprobarCarga: ['sesiones.json', 'perfiles.json'], borrarCancion: ['sesiones.json', 'perfiles.json'],   // v365: solo lo que no escriben (se lee antes del candado)
  editarReunion: ['sesiones.json', 'perfiles.json', 'cancionero.json', 'cargas.json', 'pushcola.json'],
  crearInvitacion: ['sesiones.json', 'perfiles.json', 'invitaciones.json'],
  misInvitaciones: ['sesiones.json', 'perfiles.json', 'invitaciones.json'],
  avisos: ['push.json', 'pushpend.json', 'pushlog.json'] };   // al mandar avisos (enviarPush_)
const ESCRIBE_JSON_ = { editarReunion: ['pushcola.json'], avisos: ['pushpend.json', 'pushlog.json'] };   // hacen falta sus ids (se recuerdan 6 h)
// v303: lo ya armado que usa cada pedido se trae de la caché en dos viajes (las claves y sus trozos) y no de a una.
const ADELANTA_ = { todo: ['cancionero', 'cargas', 'datos-canciones', 'novedades', 'reuniones', 'registro', 'personas', 'planilla-filas', 'datos-pend'] };
function adelantar_(c, claves, hay) {
  const T = {}; claves.forEach(k => { const m = /^chunks:(\d+)$/.exec(hay[k] || ''); if (m) T[k] = Array.from({ length: +m[1] }, (_, i) => k + ':' + i); else if (hay[k]) MEM_[k] = hay[k]; });
  const Q = [].concat.apply([], Object.keys(T).map(k => T[k])), R = Q.length ? c.getAll(Q) : {};
  Object.keys(T).forEach(k => { if (T[k].every(x => R[x] != null)) MEM_[k] = T[k].map(x => R[x]).join(''); });
}
function precargar_(ig, accion, fresco) {
  const L = PRECARGA_[accion]; if (!L) return;
  medir_('precarga', () => { try {
    // v303: alcanza con el id; abrir la carpeta son ~0,2 s, también cuando no hay nada para leer del Drive.
    const c = CacheService.getScriptCache(), d = ig.datosId ? { getId: () => ig.datosId } : datos_(ig), A = (ADELANTA_[accion] || []).map(x => ck_(ig, x)), K = f => [jsonK_(d, f)].concat(ARMADO_[f] ? ck_(ig, ARMADO_[f]) : f === 'pedidos.json' && accion === 'todo' ? ck_(ig, 'datos-pend') : []), rev = ck_(ig, 'planilla-rev'), ids = (ESCRIBE_JSON_[accion] || []).map(f => 'id:' + jsonK_(d, f));
    const hay = medir_('cache', () => c.getAll([].concat.apply([rev].concat(ids, A), L.map(K)))), conIds = ids.some(k => !hay[k]);
    precargarJson_(d, conIds ? L : L.filter(f => !K(f).some(k => hay[k] != null)), conIds, accion === 'todo' && (fresco || !hay[rev]) ? ig.planillaId : '');
    medir_('cache', () => adelantar_(c, A, hay));
  } catch (e) { console.error('precargar_: ' + (e && e.message)); } });
}
/** Id del archivo, si ya se sabe (de este pedido o recordado 6 h): escribir por id evita buscarlo por nombre. */
function idJson_(k) { if (!JSON_ID_[k]) idsJson_([k]); return JSON_ID_[k]; }
/** Lo mismo para varias claves, en un viaje. Dice si están todos. */
function idsJson_(K) {
  const F = K.filter(k => !JSON_ID_[k]), R = F.length ? medir_('cache', () => CacheService.getScriptCache().getAll(F.map(k => 'id:' + k))) : {};
  F.forEach(k => { JSON_ID_[k] = R['id:' + k] || null; }); return K.every(k => JSON_ID_[k]);
}
/** Manda varios { folder, nombre, s } en un solo viaje. Dice cuáles quedaron escritos: el que no (sin id, borrado, en la papelera o
 *  con error de Google) lo hace quien llama con escribirUno_. antes === null: se sabe que no existe y se crea acá mismo. */
function mandarJuntos_(L) {
  const bien = L.map(() => false), con = L.map((x, i) => i).filter(i => L[i].antes === null || idJson_(jsonK_(L[i].folder, L[i].nombre)));
  if (!con.length) return bien;
  const pedir = x => x.antes === null
    ? driveReq_('', { url: 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id&supportsAllDrives=true', method: 'post', contentType: 'multipart/related; boundary=cancionero-json',
        payload: '--cancionero-json\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify({ name: x.nombre, parents: [x.folder.getId()], mimeType: 'application/json' }) + '\r\n--cancionero-json\r\nContent-Type: application/json\r\n\r\n' + x.s + '\r\n--cancionero-json--' })
    : driveReq_('', { url: 'https://www.googleapis.com/upload/drive/v3/files/' + JSON_ID_[jsonK_(x.folder, x.nombre)] + '?uploadType=media&fields=trashed&supportsAllDrives=true', method: 'patch', contentType: 'application/json', payload: x.s });
  try { medir_('drive', () => UrlFetchApp.fetchAll(con.map(i => pedir(L[i])))).forEach((r, n) => { bien[con[n]] = r.getResponseCode() === 200 && !/"trashed":\s*true/.test(r.getContentText()); }); }
  catch (e) { console.error('mandarJuntos_: ' + (e && e.message)); }
  return bien;
}
/** Escribe varios { archivo: datos } a la vez. El que no se pudo va por escribirUno_, que tira el error. */
function escribirJuntos_(folder, D) {
  const L = Object.keys(D).map(f => ({ folder, nombre: f, s: JSON.stringify(D[f]) })), bien = mandarJuntos_(L);
  enCache_(L.filter((x, i) => bien[i])); L.forEach((x, i) => { if (!bien[i]) escribirUno_(folder, x.nombre, x.s); });
}
// v335: TODO O NADA. Una canción toca varios archivos (estado, su JSON, cancionero, datos, cargas, novedades, avisos) y el Word. Lo que fn
// escribe queda en memoria (leerJson_ ya lo ve) y sale junto al final; si fn falla no se escribió nada. Si falla el envío de un archivo
// (dos veces), todos vuelven a como estaban y se deshace lo de afuera (alDeshacer: el Word). Siempre con el candado tomado.
// shortcut: si Google mata el motor justo durante el envío (~2 s) no hay quién vuelva atrás; pasar a un diario en el Drive si alguna vez se ve.
let TODO_ = null, CACHE_JUNTA_ = null;   // CACHE_JUNTA_ (v365): lo que se olvida mientras corre lo de después, para vaciarlo en un solo viaje
const GUARDAR_CANCION_ = ['import-estado.json', 'cancionero.json', 'datos-canciones.json', 'cargas.json', 'novedades.json', 'avisos.json', 'ediciones.json'];
const PUEDE_FALTAR_ = ['novedades.json', 'avisos.json', 'ediciones.json'];   // si uno de estos no se pudo escribir, el guardado sigue (v248)
function todoONada_(ig, fn, mas) {   // mas: otros archivos que fn lee o escribe (v365)
  if (TODO_) return fn();
  const d = datos_(ig), F = GUARDAR_CANCION_.concat(mas || []), T = { L: {}, cache: {}, leido: {}, deshacer: [], despues: [] }; let x;   // leido: clave → texto; con el candado tomado nadie más lo cambia
  try {
    TODO_ = T; try { precargarJson_(d, F, !idsJson_(F.map(f => jsonK_(d, f)))); x = fn(); } finally { TODO_ = null; }
    cacheDel_(Object.keys(T.cache), true);
    guardarTodo_(Object.keys(T.L).map(k => T.L[k]), T.leido);
  } catch (e) {
    T.deshacer.forEach(f => { try { f(); } catch (y) { console.error('no se pudo deshacer: ' + (y && y.message)); } });
    cacheDel_(Object.keys(T.cache), true); throw e;
  }
  // Otra vez, con lo que olvide lo de después: alguien pudo releer lo viejo antes de que se escribiera.
  CACHE_JUNTA_ = T.cache;
  try { T.despues.forEach(f => f()); } finally { CACHE_JUNTA_ = null; cacheDel_(Object.keys(T.cache), true); }
  return x;
}
/** Cómo deshacer algo que no es un JSON (el Word), si el guardado falla. */
function alDeshacer_(fn) { TODO_.deshacer.push(fn); }
/** Lo que se hace recién cuando la canción quedó guardada (la fila de la planilla). Fuera de todoONada_, en el momento. */
function trasGuardar_(fn) { if (TODO_) TODO_.despues.push(fn); else fn(); }
function guardarTodo_(L, leido) {
  // Sin el id (el JSON de cada canción): se busca junto con lo que tiene, y así entra en el mismo viaje.
  L.forEach(x => { const k = jsonK_(x.folder, x.nombre); if (!idJson_(k)) precargarJson_(x.folder, [x.nombre], true); x.antes = k in leido ? leido[k] : textoJson_(x.folder, x.nombre); });
  L = L.filter(x => x.s !== x.antes);
  const bien = mandarJuntos_(L); let falla = null;
  L.forEach((x, i) => { if (bien[i] || falla) return;
    try { escribirUno_(x.folder, x.nombre, x.s); bien[i] = true; }
    catch (e) { console.error('guardarTodo_ ' + x.nombre + ': ' + (e && e.message)); if (PUEDE_FALTAR_.indexOf(x.nombre) < 0) falla = e; } });
  if (!falla) { enCache_(L.filter((x, i) => bien[i])); return; }
  // Todos, también los que fallaron: Google pudo escribir uno y contestar error.
  let faltan = L;
  for (let n = 0; n < 3 && faltan.length; n++) { if (n) Utilities.sleep(1500 * n);
    faltan = faltan.filter(x => { try { volverJson_(x); return false; } catch (e) { return true; } }); }
  if (faltan.length) { console.error('QUEDÓ A MEDIAS: ' + faltan.map(x => x.nombre).join(', ')); throw apiError_('No se pudo guardar y puede haber quedado a medias. Avisale al Dueño.', 'drive'); }
  throw apiError_('No se pudo guardar en el Drive: la canción quedó como estaba. Probá de nuevo.', 'drive');
}
function volverJson_(x) {
  if (x.antes !== null) return escribirUno_(x.folder, x.nombre, x.antes);
  medir_('drive', () => { const it = x.folder.getFilesByName(x.nombre); while (it.hasNext()) it.next().setTrashed(true); });
  const k = jsonK_(x.folder, x.nombre), c = CacheService.getScriptCache(); c.remove(k); c.remove('id:' + k); delete JSON_ID_[k];
}
/** v302: lo que fn escribe en Datos/ se junta y sale en un solo viaje al final (también si fn falla). leerJson_ ya ve lo juntado. */
let JSON_DIF_ = null;
function juntar_(folder, fn) {
  if (JSON_DIF_) return fn();
  const J = JSON_DIF_ = { id: folder.getId(), D: {} };
  try { return fn(); } finally { JSON_DIF_ = null; if (Object.keys(J.D).length) escribirJuntos_(folder, J.D); }
}
function leerJson_(folder, nombre, def) {
  if (TODO_) { const t = TODO_.L[jsonK_(folder, nombre)]; if (t) return JSON.parse(t.s); }
  if (JSON_DIF_ && nombre in JSON_DIF_.D && JSON_DIF_.id === folder.getId()) return JSON.parse(JSON.stringify(JSON_DIF_.D[nombre]));
  const s = textoJson_(folder, nombre); if (s === null) return def;
  try { return JSON.parse(s); } catch (e) { return def; }
}
/** El texto guardado de un archivo (caché, lo precargado o el Drive), o null si no existe. */
function textoJson_(folder, nombre) {
  const k = jsonK_(folder, nombre);
  if (TODO_ && k in TODO_.leido) return TODO_.leido[k];
  try { const s = strGet_([k])[k]; if (s != null) return s; } catch (e) {}
  if (JSON_PRE_[k] !== undefined) return JSON_PRE_[k];
  return medir_('drive', () => { const it = folder.getFilesByName(nombre); return it.hasNext() ? it.next().getBlob().getDataAsString('UTF-8') : null; });
}
function escribirJson_(folder, nombre, data) {
  if (TODO_) { TODO_.L[jsonK_(folder, nombre)] = { folder, nombre, s: JSON.stringify(data) }; return; }
  if (JSON_DIF_ && JSON_DIF_.id === folder.getId()) { JSON_DIF_.D[nombre] = JSON.parse(JSON.stringify(data)); return; }
  escribirJuntos_(folder, { [nombre]: data });
}
function escribirUno_(folder, nombre, s) {
  const f = medir_('drive', () => { const it = folder.getFilesByName(nombre); if (!it.hasNext()) return folder.createFile(nombre, s, 'application/json');
    const x = it.next(); x.setContent(s); return x; });
  enCache_([{ folder, nombre, s }]);
  const k = jsonK_(folder, nombre); delete JSON_ID_[k];
  try { CacheService.getScriptCache().put('id:' + k, f.getId(), CACHE_TTL); } catch (e) { CacheService.getScriptCache().remove('id:' + k); }
}
/** Lo recién escrito, [{ folder, nombre, s }], a la caché. Si juntos no entran, de a uno; el que no se pudo se olvida. */
function enCache_(L) {
  const D = {}; let grande = false; L.forEach(x => { const k = jsonK_(x.folder, x.nombre); delete JSON_PRE_[k]; D[k] = x.s; if (x.s.length > 1.5e6) grande = true; });
  // shortcut: los JSON de más de 1,5 MB (import-parrafos) no van a la caché; se releen del Drive.
  if (L.length) try { if (grande) throw 0; strPut_(D, JSON_TTL_); } catch (e) { if (L.length > 1) L.forEach(x => enCache_([x])); else CacheService.getScriptCache().remove(Object.keys(D)[0]); }
}

// ---------- Caché siempre lista (v302) ----------
// La caché del motor dura 6 h: el primero que abría la app después esperaba ~10 s a que se armara de nuevo. Un activador cada
// 4 h la renueva: lo que no cambió se vuelve a guardar tal cual y lo que falta se arma. Se instala solo (activarCalentar_,
// con la caché vacía o con "Actualizar"). Lo único que escribe: las invitaciones que esperaban pasar a su archivo (v305).
function calentarCache() { activador_('calentarCache', () => {
  podarMedidas_();
  try { pdfBorrarTemporales_(); } catch (e) { console.error('pdfBorrarTemporales_: ' + (e && e.message)); }   // los que dejó un PDF cortado a la mitad
  Object.keys(iglesias_()).forEach(id => { try {
    const ig = iglesia_(id); MEM_ = {}; JSON_PRE_ = {}; MOD_ = {};
    try { pasarInvitaciones_(ig); } catch (e) { console.error('pasarInvitaciones_ ' + id + ': ' + (e && e.message)); }   // queda para la próxima
    precargar_(ig, 'todo', true); MEM_ = {}; revisarPlanilla_(ig);   // MEM_: abajo se lee la generación ANTES que el valor
    ['cancionero', 'cargas', 'datos-canciones', 'novedades', 'perfiles', 'sesiones', 'cuentas', 'personas', 'registro', 'reuniones', 'notas', 'planilla-filas', 'word-ids', 'personas-filas', 'datos-pend'].forEach(x => {
      const k = ck_(ig, x), g = genDe_(CacheService.getScriptCache(), k), v = cacheGet_(k);
      if (v) { GEN_LEIDA_[k] = g; cachePut_(k, v); } });
    cancioneroConDatos_(ig); wordIds_(ig); registro_(ig); reuniones_(ig); personas_(ig); misNotas_(ig, ''); filasCuentas_(ig); perfiles_(ig); sesionesLeer_(ig); personasVista_(ig); datosPend_(ig);
  } catch (e) { console.error('calentarCache ' + id + ': ' + (e && e.message)); } });
}); }
function activarCalentar_() {
  try { const P = PropertiesService.getScriptProperties(); if (P.getProperty('calentar') === CACHE_V_) return;
    ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'calentarCache').forEach(t => ScriptApp.deleteTrigger(t));
    ScriptApp.newTrigger('calentarCache').timeBased().everyHours(4).create(); P.setProperty('calentar', CACHE_V_);
  } catch (e) { console.error('activarCalentar_: ' + (e && e.message)); }
}

// ---------- Canciones ----------
function cancionero_(ig) {
  const k = ck_(ig, 'cancionero');
  let c = medir_('cancionero-cache', () => cacheGet_(k));
  if (!c) {
    c = medir_('cancionero-drive', () => leerJson_(datos_(ig), 'cancionero.json', null));
    if (!c) throw apiError_('Todavía no se importaron las canciones de esta iglesia.', 'sin-canciones');
    cachePut_(k, c); activarCalentar_();
  }
  // Más las canciones cargadas desde la app y publicadas sin revisar (Cargas.js, SPEC §13.3).
  const n = medir_('cargas', () => cancionesCargadas_(ig));
  return n.length ? c.concat(n) : c;
}

// ---------- Planilla ----------
let PLAN_ = {};   // v302: se abre una vez por pedido
function planilla_(ig) { return PLAN_[ig.planillaId] || (PLAN_[ig.planillaId] = medir_('planilla', () => SpreadsheetApp.openById(ig.planillaId))); }
const norm_ = t => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
function col_(headers, re) { return headers.findIndex(h => re.test(norm_(h))); }
const DIAS_ = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
/** "2026-11-29" → "Domingo 29-11-2026" (sin hora ni huso horario). */
function nombreDeFecha_(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return String(iso || '');
  return DIAS_[new Date(+m[1], +m[2] - 1, +m[3]).getDay()] + ' ' + m[3] + '-' + m[2] + '-' + m[1];
}
function isoDe_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
  const s = String(v || '').trim(); let m;
  if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s))) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  if ((m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s))) return m[1] + '-' + m[2] + '-' + m[3];
  return '';
}

/** Filas de una pestaña como objetos {headers, rows}. */
function tabla_(ss, nombre) { return medir_('planilla', () => {
  const sh = ss.getSheetByName(nombre);
  if (!sh || sh.getLastRow() < 1) return { sh, headers: [], rows: [] };
  const v = sh.getDataRange().getValues();
  return { sh, headers: v[0].map(String), rows: v.slice(1) };
}); }

/** Mapa título normalizado → id, a partir del cancionero. */
function idPorTitulo_(ig) {
  const m = {};
  try { cancionero_(ig).forEach(s => { const k = norm_(s.titulo); if (!m[k] || s.id.length < m[k].length) m[k] = s.id; m[norm_(s.id)] = s.id; }); } catch (e) {}
  return m;
}

function registro_(ig) {
  const k = ck_(ig, 'registro'); const c = medir_('registro-cache', () => cacheGet_(k)); if (c) return c;
  const t = tabla_(planilla_(ig), 'Registro'), H = t.headers, ids = idPorTitulo_(ig);
  const cF = col_(H, /fecha/), cC = col_(H, /cancion/), cT = col_(H, /tono/), cQ = col_(H, /quien|dirig/), cO = col_(H, /origen/);
  // v336: la versión exacta va en Origen ("reunión <id>#<pid>#<canción>"). Las filas de reuniones de antes no la traen: sale de la reunión,
  // si el título coincide. Sin ninguna de las dos (planilla vieja, domingo), por título, como siempre.
  // shortcut: si esa canción ya no existe (Word reemplazado o borrado) vuelve a contar por título, así un Word repetido que se borra no
  // pierde su historial; si se borra una versión entera, sus usos pasan a la otra. Guardar también el intérprete si llega a pasar.
  const C = {}; try { cancionero_(ig).forEach(s => { C[s.id] = norm_(s.titulo); }); } catch (e) {}
  let R = null;
  const exacta = (o, raw) => {
    const m = /^reuni[oó]n ([^#\s]+)#([^#]*)(?:#(.+))?$/.exec(o); if (!m) return '';
    if (m[3]) return C[m[3]] != null ? m[3] : '';
    if (!R) { R = {}; try { reunionesTodas_(ig).forEach(r => { R[r.id] = r; }); } catch (e) {} }
    const x = m[2] && R[m[1]] && (R[m[1]].canciones || []).find(c => c.pid === m[2]); if (!x) return '';
    return (x.tipo === 'medley' ? x.canciones || [] : [x]).map(c => c.id).find(id => C[id] != null && C[id] === norm_(raw)) || '';
  };
  const out = t.rows.filter(r => cC >= 0 && r[cC] !== '').map(r => {
    const raw = String(r[cC]).trim(), o = cO >= 0 ? String(r[cO]).trim() : '';
    return { f: cF >= 0 ? isoDe_(r[cF]) : '', id: exacta(o, raw) || ids[norm_(raw)] || raw, t: cT >= 0 ? String(r[cT]).trim() : '',
             q: cQ >= 0 ? String(r[cQ]).trim() : '', o };
  });
  cachePut_(k, out); return out;
}

function personas_(ig) {
  const k = ck_(ig, 'personas'); const c = cacheGet_(k); if (c) return c;
  const t = tabla_(planilla_(ig), 'Personas'), seen = {}, out = [];
  // v264: la columna B "borrada" (Directores.js) los saca de la lista para elegir.
  t.rows.forEach(r => { const n = String(r[0] || '').trim(); if (n && !r[1] && !seen[n.toLowerCase()]) { seen[n.toLowerCase()] = 1; out.push(n); } });
  cachePut_(k, out); return out;
}

// ---------- Reuniones (pestaña creada por el motor) ----------
const REU_HEAD = ['id', 'nombre', 'fecha', 'director', 'clave (sal:hash)', 'canciones (JSON)', 'borrada', 'registrada', 'actualizada', 'historial admin (JSON)', 'banda (JSON)', 'playlist', 'banda registrada (JSON)', 'ensayo (JSON)'];   // v286: la foto fija de la banda al registrar; v307: ensayo y sus avisos

function hojaReuniones_(ss, crear) {
  let sh = ss.getSheetByName('Reuniones');
  if (!sh && crear) { sh = ss.insertSheet('Reuniones'); sh.appendRow(REU_HEAD); sh.setFrozenRows(1); }
  return sh;
}
function filaAReunion_(r, i) {
  let canciones = []; try { canciones = JSON.parse(r[5] || '[]'); } catch (e) {}
  // Reuniones guardadas antes de los pid: ids deterministas hasta que se vuelvan a guardar.
  canciones.forEach((it, k) => { if (!it.pid) it.pid = 'i' + k; (it.arr || []).forEach((p, j) => { if (!p.pid) p.pid = it.pid + 'p' + j; }); });
  const fecha = isoDe_(r[2]) || String(r[2]);
  // Reuniones guardadas antes del arreglo: Hojas pudo haber convertido el nombre en fecha.
  const nombre = r[1] instanceof Date ? nombreDeFecha_(isoDe_(r[1]) || fecha) : String(r[1]);
  let historial = []; try { historial = JSON.parse(r[9] || '[]'); } catch (e) {}
  // Banda (fase 4, guardada en la planilla desde v188): [{ n, c, e, i }]; e (email) solo en el motor.
  let banda = []; try { banda = JSON.parse(r[10] || '[]'); } catch (e) {}
  const playlist = playlistDeTexto_(r[11]);
  let foto = null; try { foto = r[12] ? JSON.parse(r[12]) : null; } catch (e) {}   // v286: [{ n, c, i }] tal como era al registrar
  let ensayo = null; try { ensayo = r[13] ? JSON.parse(r[13]) : null; } catch (e) {}   // v307: { f, h, av: [{ d, h } | { hs }, y s: desde cuándo cuenta (ms)] }
  return Object.assign(playlist ? { playlist } : {}, ensayo ? { ensayo } : {}, { _row: i + 2, id: String(r[0]), nombre, fecha, director: String(r[3]),
           clave: String(r[4]), canciones, borrada: !!r[6], registrada: !!r[7], historial }, banda.length ? { banda } : {}, foto ? { bandaFoto: foto } : {});
}
function reunionesTodas_(ig) { return medir_('planilla', () => {
  const sh = hojaReuniones_(planilla_(ig), false);
  if (!sh || sh.getLastRow() < 2) return [];
  const R = sh.getRange(2, 1, sh.getLastRow() - 1, REU_HEAD.length).getValues().map(filaAReunion_).filter(r => r.id);
  R.forEach(r => ['banda', 'bandaFoto'].forEach(k => { if (r[k]) r[k] = bandaAlDia_(ig, r[k]); }));   // v366
  return R;
}); }
// Notas "Solo para mí" (v209): { pid, nota, priv: true, de: email }. La lista pública no las lleva; la de su autor (email), sí (sin "de").
const conPrivadas_ = (L, email) => (L || []).filter(x => !(x && x.priv) || (email && x.de === email)).map(x => x && x.priv ? { pid: x.pid, nota: x.nota, priv: true } : x);
const publica_ = (r, email) => Object.assign({ id: r.id, nombre: r.nombre, fecha: r.fecha, director: r.director, canciones: conPrivadas_(r.canciones, email), registrada: r.registrada },
  r.banda ? { banda: bandaPublica_(r.banda) } : {}, r.playlist ? { playlist: r.playlist } : {}, r.bandaFoto ? { bandaFoto: r.bandaFoto } : {}, r.ensayo ? { ensayo: ensayoPublico_(r.ensayo) } : {}, (v => Object.keys(v).length ? { ver: v } : {})(versiones_(r)));   // banda: fase 4 (Banda.js), sin emails
/** v353: cuándo cambió por última vez cada campo ({ canciones: ISO, director: ISO… }). Sale del historial (h.c, marcarCambios_). La app lo
 *  devuelve al guardar y así se sabe si alguien lo cambió mientras tanto (choqueReunion_, Banda.js). */
function versiones_(r) { const V = {}; (r.historial || []).forEach(h => Object.keys(h.c || {}).forEach(k => { if (!V[k] || h.c[k] > V[k]) V[k] = h.c[k]; })); return V; }

/** v369 (el Dueño, 01-01-2027): una reunión guarda el id del Word; si ese Word se borró, va la misma canción en otra versión: el mismo título (con su
 *  variante) y, si no hay, el título sin la variante; primero la del mismo intérprete y después la del mismo tono. Sin ninguna, el id queda y la app dice
 *  "Esta canción fue borrada". Solo en lo que se lee: la reunión guardada no cambia. songs: id → canción. → item con las canciones que existen. */
function reemplazoDe_(ig, songs) {
  if (!Object.keys(songs).length) return x => x;   // el cancionero no se pudo leer: la reunión va como está
  let B = null, L = null; const visto = {};
  const sinVar = t => slug_(String(t).replace(/\s*\((new|simple|con subida|himno)\)\s*$/i, ''));
  const buscar = id => {
    if (!B) { B = leerJson_(datos_(ig), 'borradas.json', {}); L = cancioneroConDatos_(ig).filter(s => songs[s.id]); }
    const c = /^n-/.test(id) ? cargasTodas_(ig).find(x => x.id === id) : null, d = c && (c.song || c.datos);
    const b = B[id] || (d ? { t: d.titulo, i: d.interprete, k: d.tono } : null);
    // shortcut: borrada antes de la v369, el título sale del id ("…-2" a "…-9": copias del mismo título); si le habían cambiado el nombre, no se encuentra.
    const base = id.replace(/-[2-9]$/, ''), T = b ? [slug_(b.t)] : [id, base], v = b ? sinVar(b.t) : base.replace(/-(new|simple|con-subida|himno)$/, '');
    let C = L.filter(s => T.indexOf(slug_(s.titulo)) >= 0); if (!C.length) C = L.filter(s => sinVar(s.titulo) === v);
    const vale = s => b ? (norm_(s.interprete) === norm_(b.i) ? 2 : 0) + (s.tono === b.k ? 1 : 0) : 0;
    return C.sort((x, y) => vale(y) - vale(x) || x.id.length - y.id.length || (x.id < y.id ? -1 : 1)).map(s => s.id)[0] || id;
  };
  const de = id => !id || songs[id] ? id : id in visto ? visto[id] : (visto[id] = buscar(id));
  return x => {
    const ids = !x || x.nota != null ? [] : x.tipo === 'medley' ? (x.canciones || []).map(c => c.id) : [x.id];
    if (ids.every(id => de(id) === id)) return x;
    const y = Object.assign({}, x), otra = {}; ids.forEach(id => { if (de(id) !== id) otra[de(id)] = 1; });
    if (x.tipo === 'medley') y.canciones = x.canciones.map(c => Object.assign({}, c, { id: de(c.id) })); else y.id = de(x.id);
    // Las partes de la borrada: la de ese nombre en la que va (itemAlDia_) o, si no, la del mismo tipo ("Inter 1" → "Inter"). La que no tiene ninguna, no va.
    const tipo = l => partesNombre_(l)[0];
    y.arr = (x.arr || []).map(p => p.cancion ? Object.assign({}, p, { cancion: de(p.cancion) }) : p).map(p => {
      const id = x.tipo === 'medley' ? p.cancion : y.id; if (p.nueva || !otra[id]) return p;
      const A = bloques_(songs[id].lineas), D = arrBase_(songs[id]);
      if (D.some(d => mismoNombre_(p.label, d.label)) || (A[p.src] && tipo(A[p.src].label) === tipo(p.label))) return p;
      const d = D.find(d => tipo(d.label) === tipo(p.label)); return d ? Object.assign({}, p, { src: d.src, label: d.label }) : null;
    }).filter(Boolean);
    return y;
  };
}

function reuniones_(ig) {
  const k = ck_(ig, 'reuniones'); const c = medir_('reuniones-cache', () => cacheGet_(k)); if (c) return c;
  // Partes al día con la canción de hoy (itemAlDia_ en Tonos.js): solo en lo que se devuelve, la reunión guardada no cambia.
  const songs = {}; try { cancionero_(ig).forEach(s => { songs[s.id] = s; }); } catch (e) {}
  const vigente = reemplazoDe_(ig, songs);
  const out = reunionesTodas_(ig).filter(r => !r.borrada).map(r => publica_(r.banda ? Object.assign({}, r, { banda: fotoBanda_(ig, r) }) : r))   // v291: con el nombre de hoy del perfil
    .map(r => Object.assign({}, r, { canciones: (r.canciones || []).map(x => itemAlDia_(vigente(x), songs)) }));
  cachePut_(k, out); return out;
}

/** v359: con la canción que cambió van las reuniones que la usan, con sus partes al día: la app las muestra en el momento, sin esperar otra lectura. */
const reunionesCon_ = (ig, id) => reuniones_(ig).filter(x => (x.canciones || []).some(c => c.id === id || (c.canciones || []).some(k => k.id === id)));
function conReuniones_(ig, r) {
  const id = r && r.cancion && r.cancion.id; if (!id || r.reuniones) return r;
  try { return Object.assign({}, r, { reuniones: reunionesCon_(ig, id) }); }
  catch (e) { console.error('conReuniones_: ' + (e && e.message)); return r; }   // ya está guardada: la app las recibe en la lectura siguiente
}

// ---------- Escrituras (siempre dentro de un lock) ----------
function conLock_(fn) {
  const lock = LockService.getScriptLock();
  if (lock.hasLock()) return fn();                   // reentrante (guardarEnWord_ dentro de renombrar/resolver)
  if (!medir_('candado-espera', () => lock.tryLock(20000))) throw apiError_('El servidor está ocupado. Probá de nuevo en unos segundos.', 'ocupado');
  MEM_ = {}; const cola = AVISOS_ = [];
  // v291: lo escrito en la planilla baja ANTES de soltar el lock; si no, el guardado siguiente podía leer la fila vieja y pisarla.
  const x = medir_('candado', () => { try { revisarPase_(); const y = fn(); medir_('planilla', () => SpreadsheetApp.flush()); return y; } finally { AVISOS_ = null; lock.releaseLock(); } });
  // v335: los avisos salen con lo de arriba ya guardado y el candado suelto. Si fn falló, no sale ninguno.
  cola.forEach(a => { try { enviarPush_(a[0], a[1], a[2]); } catch (e) { console.error('avisos: ' + (e && e.message)); } });
  return x;
}

/** Copia de respaldo de la planilla en Datos/Respaldos antes de la primera escritura. */
function respaldar_(ig) {
  if (iglesias_()[ig.rootId].respaldada) return;
  const f = DriveApp.getFileById(ig.planillaId);
  const fecha = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'dd-MM-yyyy HH.mm');
  f.makeCopy('Respaldo ' + f.getName() + ' ' + fecha, subcarpeta_(datos_(ig), 'Respaldos'));
  registrarIglesia_(ig.rootId, { respaldada: true });
}

function agregarPersonas_(ig, nombres) {
  // Los borrados (v264) cuentan como conocidos: editar una reunión vieja no los vuelve a sumar.
  // v302: si todos están en la lista guardada en la caché, no se abre la pestaña.
  const hay = personas_(ig).map(n => n.toLowerCase());
  if (nombres.every(n => { n = String(n || '').trim().toLowerCase(); return !n || hay.indexOf(n) >= 0; })) return;
  const nuevos = [], ya = personasFilas_(ig).map(p => p.n.toLowerCase());
  nombres.forEach(n => { n = String(n || '').trim(); if (n && ya.indexOf(n.toLowerCase()) < 0) { ya.push(n.toLowerCase()); nuevos.push(n); } });
  if (!nuevos.length) return;
  respaldar_(ig);
  const sh = planilla_(ig).getSheetByName('Personas');
  if (!sh) throw apiError_('La planilla no tiene la pestaña Personas.', 'planilla');
  medir_('planilla', () => sh.getRange(sh.getLastRow() + 1, 1, nuevos.length, 1).setValues(nuevos.map(n => [n])));
  cacheDel_(ck_(ig, 'personas'));
}

function guardarReunion_(ig, r) {
  respaldar_(ig);
  const sh = hojaReuniones_(planilla_(ig), true);
  const fila = [r.id, r.nombre, r.fecha, r.director, r.clave, JSON.stringify(r.canciones || []), r.borrada ? new Date() : '', r.registrada ? 'sí' : '', new Date(), JSON.stringify(r.historial || []), (r.banda || []).length ? JSON.stringify(r.banda) : '', textoDePlaylist_(r.playlist), r.bandaFoto ? JSON.stringify(r.bandaFoto) : '', r.ensayo ? JSON.stringify(r.ensayo) : ''];
  // Hojas creadas antes de la columna del historial: se agrega el encabezado.
  medir_('planilla', () => {
  if (sh.getLastColumn() < REU_HEAD.length) for (let k = Math.max(sh.getLastColumn(), 9); k < REU_HEAD.length; k++) sh.getRange(1, k + 1).setValue(REU_HEAD[k]);
  // Texto plano ANTES de escribir: si no, Hojas convierte "2026-11-29" o "Domingo 29-11-2026" en fecha con hora.
  const fil = r._row || sh.getLastRow() + 1;
  sh.getRange(fil, 1, 1, 4).setNumberFormat('@');
  sh.getRange(fil, 1, 1, fila.length).setValues([fila]);
  if (!r._row) r._row = fil;
  SpreadsheetApp.flush();   // v291: antes de vaciar la caché (si no, una lectura guardaba la banda vieja como nueva)
  });
  cacheDel_(ck_(ig, 'reuniones'));
  vistaReuniones_(ig);   // v364 (Vista.js)
}

/** Agrega al final de Registro una fila por canción de la reunión (origen "reunión"). */
function registrarUso_(ig, r) {
  const ss = planilla_(ig), t = tabla_(ss, 'Registro');
  if (!t.sh) throw apiError_('La planilla no tiene la pestaña Registro.', 'planilla');
  const H = t.headers, n = Math.max(H.length, 1);
  const cF = col_(H, /fecha/), cC = col_(H, /cancion/), cT = col_(H, /tono/), cQ = col_(H, /quien|dirig/), cO = col_(H, /origen/);
  const titulo = {}; try { cancionero_(ig).forEach(s => titulo[s.id] = s.titulo); } catch (e) {}
  const usaId = cC >= 0 && /\bid\b/.test(norm_(H[cC]));
  const [y, m, d] = r.fecha.split('-').map(Number);
  const filas = itemsPlanos_(ig, r).map(c => {
    const f = new Array(n).fill('');
    if (cF >= 0) f[cF] = new Date(y, m - 1, d);
    if (cC >= 0) f[cC] = usaId ? c.id : (titulo[c.id] || c.id);
    if (cT >= 0) f[cT] = c.tono; if (cQ >= 0) f[cQ] = c.quien || ''; if (cO >= 0) f[cO] = c.ref;
    return f;
  });
  if (!filas.length) return 0;
  respaldar_(ig);
  medir_('planilla', () => t.sh.getRange(t.sh.getLastRow() + 1, 1, filas.length, n).setValues(filas));
  cacheDel_(ck_(ig, 'registro'));
  return filas.length;
}

/** v286: al registrar, la foto fija de la banda (SPEC §0): nombre visible de ese momento (el del perfil si tiene cuenta),
 *  la cuenta (para encontrarla aunque después cambie de nombre) e instrumentos. Va en la misma fila de Reuniones
 *  ("banda registrada (JSON)"): se escribe junto con "registrada" y nadie la edita después. */
function fotoBanda_(ig, r) {
  return (r.banda || []).map(x => ({ n: x.e ? (n => n === 'Alguien' ? x.n || n : n)(nombreInv_(ig, x.e)) : x.n, c: x.c || '', i: (x.i || []).slice() }));
}
function marcarRegistrada_(ig, r) { r.registrada = true; if (!r.bandaFoto) r.bandaFoto = fotoBanda_(ig, r); guardarReunion_(ig, r); }
/** v286, una sola vez por iglesia: las reuniones ya registradas sin foto la toman de la banda que tienen hoy. Antes, copia
 *  de la planilla en Datos/Respaldos. Queda anotado (propiedad fotosBanda:<raíz> con la cantidad) y no se repite. */
function completarFotosBanda_(ig) {
  const P = PropertiesService.getScriptProperties(), k = 'fotosBanda:' + ig.rootId;
  if (P.getProperty(k)) return;
  const L = reunionesTodas_(ig).filter(r => r.registrada && !r.bandaFoto && !r.borrada);
  if (L.length) {
    const f = DriveApp.getFileById(ig.planillaId), fecha = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'dd-MM-yyyy HH.mm');
    f.makeCopy('Respaldo ' + f.getName() + ' antes de fotos de banda ' + fecha, subcarpeta_(datos_(ig), 'Respaldos'));
    L.forEach(r => { r.bandaFoto = fotoBanda_(ig, r); guardarReunion_(ig, r); });
  }
  P.setProperty(k, JSON.stringify({ n: L.length, conBanda: L.filter(r => r.bandaFoto.length).length, cuando: new Date().toISOString() }));
}

/** Reuniones cuya fecha ya pasó (hasta ayer) y todavía no están en Registro: se anotan solas,
 *  con la última versión guardada de la lista. Se llama en las lecturas; nunca hace fallar la lectura. */
function anotarPasadas_(ig) { return medir_('pasadas', () => anotarPasadas0_(ig)); }
function anotarPasadas0_(ig) {
  try {
    const hoy = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    const pend = l => l.filter(r => !r.borrada && !r.registrada && (r.canciones || []).length && r.fecha < hoy);
    if (!PropertiesService.getScriptProperties().getProperty('fotosBanda:' + ig.rootId)) {   // v286: una sola vez
      const l = LockService.getScriptLock(); if (medir_('candado-espera', () => l.tryLock(5000))) try { MEM_ = {}; if (pase_() !== 'freno') completarFotosBanda_(ig); } finally { l.releaseLock(); } }
    if (!pend(reuniones_(ig)).length) return;          // chequeo barato contra la caché
    const lock = LockService.getScriptLock();
    if (!medir_('candado-espera', () => lock.tryLock(5000))) return;                    // otro pedido ya lo está haciendo
    MEM_ = {};
    medir_('candado', () => { try { if (pase_() === 'freno') return;
      pend(reunionesTodas_(ig)).forEach(r => { registrarUso_(ig, r); marcarRegistrada_(ig, r); encolarPdf_(ig, r); });
    } finally { lock.releaseLock(); } });
  } catch (e) { console.error(e && e.stack || e); }
}

// ---------- Ítems de reunión: arreglo completo (SPEC §5 "Reuniones") ----------
// Canción: { pid, id, tono, quien, modulante?, desde?, arr: [Parte] }
// Medley:  { pid, tipo: 'medley', nombre, tono, quien, canciones: [{ id, quien }], arr: [Parte] }
// Parte:   { pid, src | nueva, cancion?, label, rep, tono?, mostrar?, lineas?, cambios?, editado?, din?, dinAntes? }
// Nota de la reunión (06-12-2026): { pid, nota } intercalada entre las canciones; no es canción (Registro y Personas la saltean).
// Dinámicas: din = en el título de la parte; dinAntes = renglones antes de la parte; dinFin (en el ítem) = renglones al final.
const LIM_ACORDES_ = { bytes: 20000, lineas: 200, cambios: 30, porMinuto: 30, porPersonaMinuto: 10 };
const nuevoPid_ = () => Math.random().toString(36).slice(2, 9);
const TIPOS_LINEA_ = ['pair', 'ch', 'mix', 'ly', 'blank', 'sec'];

/** Valida líneas con el mismo formato que la canción. Devuelve una copia limpia o lanza error. */
function limpiarLineas_(L) {
  if (!Array.isArray(L)) throw apiError_('Formato de acordes inválido.', 'formato');
  if (L.length > LIM_ACORDES_.lineas || JSON.stringify(L).length > LIM_ACORDES_.bytes) throw apiError_('La parte es demasiado larga.', 'tamano');
  // Marcas de la línea: acordes puente, [ ] (modula), { } (repite) y nota anclada a una palabra (at).
  const marcas = (o, l) => { ['puente', 'modula', 'repite'].forEach(k => { if (l[k]) o[k] = true; }); if (l.lado && (l.t === 'ch' || l.t === 'mix')) o.lado = true; if (l.at != null) o.at = String(l.at).slice(0, 40); if ((l.t === 'ch' || l.t === 'mix') && colsValidas_(l.cols)) o.cols = l.cols.slice(); return o; };
  return L.map(l => {
    if (!l || TIPOS_LINEA_.indexOf(l.t) < 0) throw apiError_('Formato de acordes inválido.', 'formato');
    if (l.t === 'pair') {
      if (!Array.isArray(l.segs)) throw apiError_('Formato de acordes inválido.', 'formato');
      const o = { t: 'pair', segs: l.segs.map(sg => [String(sg[0] || '').slice(0, 120), String(sg[1] || '').slice(0, 300)]) };
      return marcas(o, l);
    }
    if (l.t === 'blank') return { t: 'blank' };
    return marcas({ t: l.t, v: String(l.v || '').slice(0, 300) }, l);
  });
}

/** Renglones de dinámica: hasta 20, de 140 caracteres; vacío → undefined. */
function renglonesDin_(L) {
  if (!Array.isArray(L)) return undefined;
  const o = L.map(t => String(t == null ? '' : t).trim().slice(0, 140)).filter(Boolean).slice(0, 20);
  return o.length ? o : undefined;
}
/** Limpia un ítem que manda el director. `previo` (pid → parte guardada) conserva acordes e historial de los músicos. */
function limpiarItem_(x, previo, pidsItems) {
  previo = previo || {};
  const usados = {};
  const parte = a => {
    const p = { label: a.label == null ? null : String(a.label).slice(0, 80), rep: Math.max(1, Math.min(9, +a.rep || 1)) };
    let pid = a.pid ? String(a.pid).slice(0, 20) : '';
    if (!pid || usados[pid]) pid = nuevoPid_();       // sin pid, o duplicada (⧉): parte nueva
    usados[pid] = 1; p.pid = pid;
    if (a.nueva) p.nueva = true; else p.src = a.src == null ? null : +a.src;
    if (a.cancion != null) p.cancion = String(a.cancion);
    if (a.tono) p.tono = String(a.tono).slice(0, 8);
    if (a.mostrar) p.mostrar = true;
    if (a.din) p.din = String(a.din).slice(0, 140);
    const dl = renglonesDin_(a.dinAntes); if (dl) p.dinAntes = dl;
    const ant = a.pid && previo[a.pid];
    // Variante elegida por un músico: se respeta salvo que el director cambie esa misma parte.
    if (ant && ant.variante && String(a.pid) === pid && !p.nueva && (p.src === ant.variante.de || p.src === ant.src)) {
      p.src = ant.src; p.label = ant.label; p.variante = ant.variante;
    }
    if (ant && String(a.pid) === pid) {
      // Parte existente: los acordes los editan los músicos (editarAcordes); el director no los pisa.
      ['lineas', 'cambios', 'editado', 'v'].forEach(k => { if (ant[k] != null) p[k] = ant[k]; });
    } else if (a.lineas != null) {
      p.lineas = limpiarLineas_(a.lineas);              // parte nueva, copia (⧉) o "Como la última vez"
    }
    return p;
  };
  let pid = x.pid ? String(x.pid).slice(0, 20) : '';
  if (!pid || (pidsItems && pidsItems[pid])) pid = nuevoPid_();
  if (pidsItems) pidsItems[pid] = 1;
  if (x.nota != null) return x.priv ? { pid, nota: String(x.nota).slice(0, 1000), priv: true } : { pid, nota: String(x.nota).slice(0, 1000) };
  const arr = Array.isArray(x.arr) ? x.arr.map(parte) : [];
  const fin = renglonesDin_(x.dinFin);
  const desde = x.desde ? String(x.desde).slice(0, 60) : undefined;
  if (x.tipo === 'medley') {
    const canciones = (Array.isArray(x.canciones) ? x.canciones : []).filter(c => c && c.id).map(c => ({ id: String(c.id), quien: String(c.quien || '') }));
    if (canciones.length < 2) throw apiError_('Un medley necesita al menos 2 canciones.', 'formato');
    const m = { pid, tipo: 'medley', nombre: String(x.nombre || ''), tono: String(x.tono || ''), quien: String(x.quien || ''), canciones, arr };
    if (fin) m.dinFin = fin;
    return m;
  }
  const o = { pid, id: String(x.id), tono: String(x.tono || ''), quien: String(x.quien || ''), arr };
  if (fin) o.dinFin = fin;
  if (x.modulante != null) o.modulante = !!x.modulante;
  if (x.ordenPropio != null) o.ordenPropio = !!x.ordenPropio;   // v206: orden cambiado a propósito en la reunión
  if (desde) o.desde = desde;
  return o;
}

/** pid → parte, de todas las partes guardadas de una reunión. */
function partesPorPid_(r) {
  const m = {}; (r.canciones || []).forEach(it => (it.arr || []).forEach(p => { if (p.pid) m[p.pid] = p; })); return m;
}

/** Edición de acordes de una parte por un músico (sin clave). lineas null = volver a la base. */
function editarAcordes_(ig, r, itemPid, partePid, lineas, base) {
  // Cambios del ensayo: solo de esta reunión, sin nombre ni clave (SPEC §7). Queda la fecha en el historial.
  const cache = CacheService.getScriptCache(), min = Math.floor(Date.now() / 60000);
  const k1 = 'acordes:' + ig.rootId + ':' + min, n1 = +(cache.get(k1) || 0);
  if (n1 >= LIM_ACORDES_.porMinuto) throw apiError_('Demasiadas ediciones seguidas. Esperá un minuto.', 'limite');
  const it = (r.canciones || []).find(x => x.pid === itemPid);
  // Ítem en el orden original (arr vacío): se materializa el arreglo base, con pids, para poder editar una parte.
  if (it && !(it.arr || []).length && it.tipo !== 'medley') {
    const s = cancionero_(ig).find(x => x.id === it.id);
    if (s) it.arr = arrBase_(s).map((p, j) => Object.assign({ pid: it.pid + 'p' + j }, p));
  }
  const p = it && (it.arr || []).find(x => x.pid === partePid);
  if (!p) throw apiError_('Esa parte ya no está en la reunión. Recargá.', 'no-existe');
  const nuevas = lineas == null ? null : limpiarLineas_(lineas);
  if (nuevas == null && p.nueva) throw apiError_('Una parte nueva no tiene versión base.', 'formato');
  if (choqueParte_(p, base) && JSON.stringify(nuevas) !== JSON.stringify(p.lineas == null ? null : p.lineas)) return { choque: true, parte: p, v: verParte_(p) };
  const fecha = new Date().toISOString();
  // La versión anterior queda en el historial (lo anterior se puede restaurar).
  p.cambios = [{ quien: p.editado ? p.editado.quien : '', fecha: p.editado ? p.editado.fecha : '', lineas: p.lineas == null ? null : p.lineas }]
    .concat(p.cambios || []).slice(0, LIM_ACORDES_.cambios);
  if (nuevas == null) delete p.lineas; else p.lineas = nuevas;
  p.editado = { fecha }; p.v = fecha;
  guardarReunion_(ig, r);
  cache.put(k1, String(n1 + 1), 120);
  return p;
}

/** v353: cuándo se cambiaron por última vez los acordes de la parte. base: lo que tenía la app al abrirla (sin base, app vieja: no se compara). */
const verParte_ = p => p.v || (p.editado || {}).fecha || (p.variante || {}).fecha || '';
const choqueParte_ = (p, base) => base != null && verParte_(p) !== String(base);

/** Otra variante de una parte (misma letra, otros acordes), elegida por un músico (sin clave ni nombre; queda la fecha). */
function elegirVariante_(ig, r, itemPid, partePid, src, label, base) {
  src = +src; if (!(src >= 0 && src < 500)) throw apiError_('Variante inválida.', 'formato');
  const cache = CacheService.getScriptCache(), min = Math.floor(Date.now() / 60000);
  const k1 = 'acordes:' + ig.rootId + ':' + min, n1 = +(cache.get(k1) || 0);
  if (n1 >= LIM_ACORDES_.porMinuto) throw apiError_('Demasiados cambios seguidos. Esperá un minuto.', 'limite');
  const it = (r.canciones || []).find(x => x.pid === itemPid);
  const p = it && (it.arr || []).find(x => x.pid === partePid);
  if (!p || p.nueva) throw apiError_('Esa parte ya no está en la reunión. Recargá.', 'no-existe');
  if (choqueParte_(p, base) && p.src !== src) return { choque: true, parte: p, v: verParte_(p) };
  const de = p.variante ? p.variante.de : p.src, fecha = new Date().toISOString();
  // Los acordes editados eran de la otra variante: quedan en el historial.
  if (p.lineas != null) { p.cambios = [{ quien: p.editado ? p.editado.quien : '', fecha: p.editado ? p.editado.fecha : '', lineas: p.lineas }].concat(p.cambios || []).slice(0, LIM_ACORDES_.cambios); delete p.lineas; delete p.editado; }
  p.src = src; p.label = label == null ? null : String(label).slice(0, 80);
  if (src === de) delete p.variante; else p.variante = { de: de, fecha };
  p.v = fecha;
  guardarReunion_(ig, r);
  cache.put(k1, String(n1 + 1), 120);
  return p;
}

/** Filas para Registro y Personas: { id, quien, tono: 'G - Ab - A' (tonoRegistro_), ref } (cada canción de un medley por separado). */
function itemsPlanos_(ig, r) {
  const songs = {}; try { cancionero_(ig).forEach(s => { songs[s.id] = s; }); } catch (e) {}
  const out = [], vigente = reemplazoDe_(ig, songs);
  (r.canciones || []).map(vigente).forEach(x => {
    if (x.nota != null) return;                          // nota de la reunión: no es canción
    let tt;
    try { tt = tonosTocados_(itemAlDia_(x, songs), songs); }
    catch (e) { tt = (x.tipo === 'medley' ? x.canciones : [x]).map(c => ({ id: c.id, quien: c.quien || x.quien, tonos: [x.tono] })); }
    tt.forEach(t => out.push({ id: t.id, quien: t.quien, tono: tonoRegistro_(x, t, songs), ref: 'reunión ' + r.id + '#' + (x.pid || '') + '#' + t.id, extra: x.extra }));
  });
  return out;
}

// ---------- Datos de cada canción editados por los músicos (Datos/datos-canciones.json) ----------
// { [id]: { interprete?, tonoOriginal?, bpm?, cambios: [{ campo, antes, despues, quien, fecha }] } }
// Se aplican encima del cancionero importado (sin reimportar). Vacío: lo completa cualquiera; con valor: solo el admin (SPEC §5).
// link (YouTube) y spotify: v126 / motor @69, desde la ficha de la canción; ganan sobre la columna Link de la planilla.
const CAMPOS_DATOS_ = ['interprete', 'tonoOriginal', 'bpm', 'link', 'spotify'];
function datosCanciones_(ig) {
  const k = ck_(ig, 'datos-canciones');
  let d = cacheGet_(k); if (d) return d;
  d = leerJson_(datos_(ig), 'datos-canciones.json', {}); cachePut_(k, d); return d;
}
function conDatos_(s, d) {
  const x = d && d[s.id]; if (!x) return s;
  const o = Object.assign({}, s);
  CAMPOS_DATOS_.forEach(c => { if (x[c] !== undefined) o[c] = x[c]; });
  // v366: sale sin cuenta. Qué cambió y cuándo; de quién, solo si fue un admin, sin nombre ni email. El dueño de cada link, solo a esa cuenta (misLinks_).
  o.datosCambios = (x.cambios || []).map(y => ({ campo: y.campo, antes: y.antes, despues: y.despues, fecha: y.fecha, admin: y.admin ? true : null }));
  return o;
}
// "Actualizar" (fresco) vuelve a leer también los datos de la app (datos-canciones.json), no solo la planilla.
function cancioneroConDatos_(ig) { const d = medir_('datos', () => datosCanciones_(ig)); const c = cancionero_(ig), P = datosPlanilla_(ig);
  const N = novedades_(ig);
  return medir_('mezclar', () => conPlanilla_(c.map(s => conDatos_(pegadoVigente_(s), d)), P).map(s => N[s.id] ? Object.assign({}, s, { nov: N[s.id] }) : s)); }   // v249: pegadoVigente_

// ---------- Novedades del Inicio (07-12-2026, app v160) ----------
// Canciones nuevas (carga aprobada o Word nuevo) o actualizadas (corregidas, editadas, Word cambiado) en los últimos
// 3 días, iguales para todos. A cada canción le llega { tipo: 'nueva'|'actualizada', f: ISO } en "nov".
const NOV_DIAS_ = 3;
function novedadesLista_(ig) {
  const lim = Date.now() - NOV_DIAS_ * 864e5;
  return leerJson_(datos_(ig), 'novedades.json', []).filter(x => Date.parse(x.f) > lim);
}
function novedades_(ig) {
  const k = ck_(ig, 'novedades'); let N = cacheGet_(k);
  if (!N) { N = {}; novedadesLista_(ig).forEach(x => { if (!N[x.id]) N[x.id] = Object.assign({ tipo: x.tipo, f: x.f }, x.d ? { d: x.d } : {}); }); cachePut_(k, N); }
  return N;
}
/** Anota una novedad (la más nueva va primero) y la devuelve. Una canción nueva que después se corrige sigue siendo "nueva"; d: cuándo
 *  entró al cancionero, que corregirla no cambia (v336, el cartel "Nueva"). */
function anotarNovedad_(ig, id, tipo) {
  if (!id) return;
  try {
    const L = novedadesLista_(ig), prev = L.find(x => x.id === id), f = new Date().toISOString();
    const x = { tipo: prev && prev.tipo === 'nueva' ? 'nueva' : tipo, f };
    if (x.tipo === 'nueva') x.d = prev && prev.tipo === 'nueva' ? prev.d || prev.f : f;
    const n = [Object.assign({ id }, x)].concat(L.filter(x => x.id !== id)).slice(0, 50);
    escribirJson_(datos_(ig), 'novedades.json', n); cacheDel_(ck_(ig, 'novedades'));
    return x;
  } catch (e) { /* una novedad que no se anota no frena lo que se estaba guardando */ }
}

// ---------- Datos de la planilla (pestaña Canciones) ----------
// Se leen al pedir las canciones, con 10 minutos de caché (antes 1; 29-11-2026): no hace falta reimportar (SPEC §5, 28-11-2026).
// v302: pasados los 10 minutos se pregunta si la planilla cambió; si no, sirve lo ya leído (hasta 6 h).
// "Actualizar" en la app pide las canciones con fresco=1 y la planilla se vuelve a leer en ese momento.
// - Intérprete: manda la planilla, sobre correcciones.json, datos-canciones.json y el nombre del Word.
// - Tono original: completa el dato si la app no lo tiene (lo cargado en la app gana).
// - BPM: completa el dato si la app no lo tiene (sin columna Confianza desde el 05-12-2026: cualquier BPM de la fila cuenta).
// Las columnas se buscan por el nombre del encabezado, no por posición.
// Vacío o "-": no cuenta.
/** Filas de la pestaña Canciones. Los encabezados no siempre están en la fila 1 (arriba va "Ver tonos de:"). */
function filasCanciones_(ig, conAbrir) {
  const sh = planilla_(ig).getSheetByName('Canciones');
  if (!sh || sh.getLastRow() < 1) return { headers: [], rows: [], abrir: [], n0: 1 };
  const v = sh.getDataRange().getValues();
  let h = v.slice(0, 10).findIndex(r => r.some(x => /^(cancion|titulo)$/.test(norm_(x))));
  if (h < 0) h = 0;
  const headers = v[h].map(String), rows = v.slice(h + 1);
  // v251: columna "Letra y acordes" / "Abrir": la fórmula HYPERLINK (o el link de la celda) con el id del Word.
  let abrir = rows.map(() => '');
  const jH = conAbrir && rows.length ? col_(headers, /letra y acordes|abrir/) : -1;
  if (jH >= 0) { const g = sh.getRange(h + 2, jH + 1, rows.length, 1), F = g.getFormulas(), R = g.getRichTextValues ? g.getRichTextValues() : [];
    abrir = F.map((f, q) => f[0] || (R[q] && R[q][0] && R[q][0].getLinkUrl()) || ''); }
  return { headers, rows, abrir, n0: h + 2 };
}
const PLANILLA_TTL_ = 600;
const TONO_ORIG_ = /^[A-G][#b]?m?(\s*[-–]\s*[A-G][#b]?m?)*$/;
/** { nombre de fila normalizado: { i?: intérprete, t?: tono original, b?: BPM } } con las filas que traen algún dato. */
// "Actualizar" y F5 (v192): lo que guarda el motor ya borra su caché al guardar (generación por clave), así que lo único
// que puede quedar viejo es lo editado a mano en la planilla. Se pregunta a Drive cuándo cambió (~0,2 s) y, si cambió desde
// la última vez, se olvida lo leído de la planilla (reuniones, registro, personas, datos de canciones), sin releer Drive.
// shortcut: Drive tarda unos segundos en actualizar la fecha de modificación de una planilla; editado a mano recién, puede
// hacer falta otro "Actualizar".
let MOD_ = {};
function modPlanilla_(ig) { return MOD_[ig.planillaId] || (MOD_[ig.planillaId] = medir_('drive', () => String(DriveApp.getFileById(ig.planillaId).getLastUpdated().getTime()))); }
const CLAVES_PLANILLA_ = ['reuniones', 'registro', 'personas', 'planilla-filas'];
function revisarPlanilla_(ig) {
  const c = CacheService.getScriptCache(), k = ck_(ig, 'planilla-mod');
  const m = modPlanilla_(ig);
  if (c.get(k) === m) return false;
  CLAVES_PLANILLA_.forEach(x => cacheDel_(ck_(ig, x)));
  c.put(k, m, CACHE_TTL); return true;
}
function datosPlanilla_(ig, fresco) {
  const k = ck_(ig, 'planilla-filas'), kr = ck_(ig, 'planilla-rev'), c = CacheService.getScriptCache(), v = fresco ? null : medir_('planilla-cache', () => cacheGet_(k));
  if (v && c.get(kr)) return v.d;
  let out, m = ''; try { m = modPlanilla_(ig); } catch (e) {}   // antes de leerla: si cambia en el medio, la próxima vez se relee
  if (v && m && v.m === m) { c.put(kr, '1', PLANILLA_TTL_); return v.d; }
  GEN_LEIDA_[k] = genDe_(c, k);
  try {
    const t = medir_('planilla-leer', () => filasCanciones_(ig, true)), H = t.headers, cT = col_(H, /cancion|titulo|nombre/), cI = col_(H, /interprete|artista|autor/),
          cK = col_(H, /tono original/), cB = col_(H, /bpm/), cL = col_(H, /^link$|^enlace$/);
    // v251: el link "Abrir" de cada fila (id del Word) dice a qué Word va. Se resuelve a la canción con import-estado.json.
    const ids = t.abrir.some(Boolean) ? wordIds_(ig) : {};
    out = filasPlanilla_(t.rows, { cT, cI, cK, cB, cL }, t.abrir, t.n0, fid => ids[fid] || null);
  } catch (e) { return {}; }
  try { cachePut_(k, { m, d: out }); c.put(kr, '1', PLANILLA_TTL_); } catch (e) {}
  return out;
}
/** { id del Word: id de la canción }, de import-estado.json (que pesa mucho más). */
function wordIds_(ig) {
  const k = ck_(ig, 'word-ids'), c = cacheGet_(k); if (c) return c;
  const A = leerJson_(datos_(ig), 'import-estado.json', {}).archivos || {}, o = {};
  Object.keys(A).forEach(f => { if (A[f].id) o[f] = A[f].id; }); cachePut_(k, o); return o;
}
/** Id del Word del link "Abrir" (=HYPERLINK("https://drive.google.com/file/d/ID/view",…) o celda con link), o ''. */
const idDeAbrir_ = f => ((/\/d\/([\w-]{20,})/.exec(String(f || '')) || /[?&]id=([\w-]{20,})/.exec(String(f || '')) || [])[1]) || '';
/**
 * Filas de la pestaña Canciones → { t: { título: datos } (filas sin Word o con un Word que no está), f: [{ r, n, x, w, sid }] }.
 * x: { i?, t?, b?, l?, sp? }; w: id del Word del link "Abrir"; sid: la canción de ese Word (null si el Word no está: link roto).
 */
function filasPlanilla_(rows, C, abrir, n0, sidDe) {
  const T = {}, F = [];
  rows.forEach((r, q) => {
    const n = C.cT >= 0 ? norm_(r[C.cT]) : ''; if (!n) return;
    const x = {}, i = C.cI >= 0 ? String(r[C.cI]).trim() : '', to = C.cK >= 0 ? String(r[C.cK]).trim() : '', b = C.cB >= 0 ? +r[C.cB] : 0;
    if (i && i !== '-') x.i = i.slice(0, 200);
    if (to && TONO_ORIG_.test(to)) x.t = to.replace(/\s*[-–]\s*/g, '-');
    if (b >= 20 && b <= 400) x.b = Math.round(b);
    // Link para escuchar (30-11-2026): YouTube y Spotify en la misma celda, cada uno aparte.
    const ls = C.cL >= 0 ? String(r[C.cL] || '').split(/\s+/) : [];
    const l = ls.map(linkYoutube_).find(Boolean), sp = ls.map(linkSpotify_).find(Boolean);
    if (l) x.l = l; if (sp) x.sp = sp;
    const w = idDeAbrir_(abrir[q]), sid = w ? sidDe(w) : null;
    F.push({ r: n0 + q, n, x, w, sid, tit: String(r[C.cT]).trim().slice(0, 120) });
    if (!sid && Object.keys(x).length) juntarFila_(T, n, x);
  });
  return { t: T, f: F };
}
// Varias filas para el mismo Word (o el mismo título): otro intérprete = otra versión (va en "otras"); mismo intérprete o
// sin intérprete = la misma versión (completa lo que le falta). (05-12-2026, SPEC §0)
function juntarFila_(M, k, x) {
  const y = M[k]; if (!y) { M[k] = Object.assign({}, x); return; }
  const cl = v => norm_(v || '').replace(/ /g, ''), igual = [y].concat(y.otras || []).find(v => !x.i || !v.i || cl(v.i) === cl(x.i));
  if (igual) Object.keys(x).forEach(c => { if (igual[c] == null) igual[c] = x[c]; });
  else (y.otras = y.otras || []).push(Object.assign({}, x));
}
/**
 * Cada fila va al Word que nombra: con el nombre completo ("Jesús en el centro [C]") o sin el tono ni una
 * revisión "vN" al final ("Tus cuerdas de amor (Julio)", que alcanza a todos sus tonos). Si una fila cae en Word que hoy tienen
 * intérpretes distintos, no se aplica: no sabe cuál es y se perdería una versión.
 */
/** Link de Spotify válido (canción, álbum o lista en open.spotify.com), o ''. */
// Playlist de la reunión (v189): YouTube (video, o playlist /playlist?list=) y Spotify (track, álbum o playlist).
// En la planilla, columna "playlist": los links separados por un espacio. A la app: { yt?, sp? }.
function linkYoutubePlaylist_(v) {
  const t = String(v == null ? '' : v).trim();
  return linkYoutube_(t) || (/^https?:\/\/(www\.|m\.|music\.)?youtube\.com\/playlist\?list=[\w-]{10,}([&#][\w=&%.-]*)?$/.test(t) ? t.slice(0, 300) : '');
}
/** { yt, sp } de la app → validado (error si un link no sirve); null si no queda ninguno. */
function limpiarPlaylist_(p) {
  p = p || {}; const o = {}, yt = String(p.yt || '').trim(), sp = String(p.sp || '').trim();
  if (yt) { o.yt = linkYoutubePlaylist_(yt); if (!o.yt) throw apiError_('No es un link de YouTube (video o playlist).', 'formato'); }
  if (sp) { o.sp = linkSpotify_(sp); if (!o.sp) throw apiError_('No es un link de Spotify (canción, álbum o playlist).', 'formato'); }
  return o.yt || o.sp ? o : null;
}
// Ensayo de la reunión (v307): { f: 'aaaa-mm-dd', h: 'HH:mm', av: [{ d: días antes, h: a qué hora } | { hs: horas antes }] }. Hora de Argentina.
const ENSAYO_AVISOS_ = 5;
const ensayoPublico_ = e => e ? { f: e.f, h: e.h, av: (e.av || []).map(a => a.hs ? { hs: a.hs } : { d: a.d, h: a.h }) } : null;
/** El ensayo de la app → validado, o null (sin ensayo). prev: el guardado; el aviso que sigue igual conserva desde cuándo cuenta (s), así
 *  no se repite ni se pierde; si cambia el día o la hora del ensayo, todos cuentan desde ahora. */
function limpiarEnsayo_(e, prev, ahora) {
  if (!e) return null;
  const f = String(e.f || ''), h = String(e.h || ''), hora = x => /^([01]\d|2[0-3]):[0-5]\d$/.test(x), dia = new Date(f + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || isNaN(dia) || dia.toISOString().slice(0, 10) !== f) throw apiError_('Día del ensayo inválido.', 'formato');
  if (!hora(h)) throw apiError_('Hora del ensayo inválida.', 'formato');
  if (!Array.isArray(e.av) || e.av.length > ENSAYO_AVISOS_) throw apiError_('El ensayo puede tener hasta ' + ENSAYO_AVISOS_ + ' avisos.', 'formato');
  const k = a => a.hs ? 'h' + a.hs : 'd' + a.d + a.h, desde = {}, av = [], entero = (n, max) => Number.isInteger(n) && n >= 1 && n <= max;
  if (prev && prev.f === f && prev.h === h) (prev.av || []).forEach(a => { desde[k(a)] = a.s; });
  e.av.forEach(a => {
    const x = a && a.hs != null ? { hs: a.hs } : { d: a && a.d, h: String(a && a.h || '') };
    if (x.hs != null ? !entero(x.hs, 48) : !entero(x.d, 30) || !hora(x.h)) throw apiError_('Aviso del ensayo inválido.', 'formato');
    if (av.some(y => k(y) === k(x))) return;
    x.s = desde[k(x)] || ahora; av.push(x);
  });
  return { f, h, av };
}
const textoDePlaylist_ = p => p ? [p.yt, p.sp].filter(Boolean).join(' ') : '';
function playlistDeTexto_(t) {
  const o = {}; String(t || '').split(/\s+/).forEach(x => { if (linkYoutubePlaylist_(x)) o.yt = linkYoutubePlaylist_(x); else if (linkSpotify_(x)) o.sp = linkSpotify_(x); });
  return o.yt || o.sp ? o : null;
}
function linkSpotify_(v) {
  const t = String(v == null ? '' : v).trim();
  return /^https:\/\/open\.spotify\.com\/(intl-[a-z-]+\/)?(track|album|playlist)\/[A-Za-z0-9]{22}([?#][\w=&%.:-]*)?$/.test(t) ? t.slice(0, 300) : '';
}
/** Link de YouTube válido (watch, youtu.be, shorts, live o YouTube Music), o ''. */
function linkYoutube_(v) {
  const t = String(v == null ? '' : v).trim();
  return /^https?:\/\/(www\.|m\.|music\.)?(youtube\.com\/(watch\?v=|shorts\/|live\/)|youtu\.be\/)[\w-]{11}([?&#][\w=&%.-]*)?$/.test(t) ? t.slice(0, 300) : '';
}
// Palabras de la letra de un Word (4 letras o más, sin tildes).
function palabrasLetra_(s) {
  const t = (s.lineas || []).map(x => x.t === 'pair' ? x.segs.map(y => y[1]).join('') : x.t === 'ly' ? String(x.v) : '').join(' ');
  const o = {}; norm_(t).split(/[^a-z0-9ñ]+/).forEach(w => { if (w.length >= 4) o[w] = 1; }); return o;
}
// Misma letra: la mitad o más de las palabras del más corto están en el otro (otro tono, otra copia del mismo tema).
function mismaLetra_(a, b) {
  const A = palabrasLetra_(a), B = palabrasLetra_(b), ka = Object.keys(A), kb = Object.keys(B), m = Math.min(ka.length, kb.length);
  if (!m) return true;
  return (ka.length <= kb.length ? ka : kb).filter(w => (ka.length <= kb.length ? B : A)[w]).length * 2 >= m;
}
/** Grupo de cada Word: { id: n } entre los Word con el mismo nombre sin el tono; mismo n = misma letra. */
function gruposLetra_(songs) {
  const g = {}, porB = {};
  songs.forEach(s => { (porB[baseWord_(s)] = porB[baseWord_(s)] || []).push(s); });
  Object.keys(porB).forEach(b => { const L = porB[b], rep = [];
    L.forEach(s => { let n = rep.findIndex(r => mismaLetra_(r, s)); if (n < 0) { rep.push(s); n = rep.length - 1; } g[s.id] = b + '|' + n; }); });
  return g;
}
const baseWord_ = s => norm_(String(s.fuente || '').replace(/\.docx$/i, '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+v\d+\s*$/i, ''));
/**
 * v251 (SPEC §0): cada fila de la planilla va al Word de su link "Abrir" (id), no al título. Los otros Word del mismo grupo
 * (mismo nombre sin el tono y la misma letra: el mismo tema en otro tono) toman esa fila si no tienen otra.
 * Fila sin link (o con un Word que no está): por título, solo si ese título es un único grupo y ningún Word suyo tiene ya
 * una fila por link. Mismo título con letra distinta = canciones distintas. Lo que no se pudo unir va a revisar (Dueño/Admin).
 */
function unirPlanilla_(songs, P) {
  const rev = [], asig = {}, porSid = {};
  if (!P || !P.f) return { songs, rev };
  const word = s => String(s.fuente || '').replace(/\.docx$/i, '');
  const de = songs.filter(s => s.fuente && !s.deTexto), byId = {}, GL = gruposLetra_(de), grupo = s => GL[s.id], G = {}, B = {};
  songs.forEach(s => { byId[s.id] = s; });
  de.forEach(s => { (G[grupo(s)] = G[grupo(s)] || []).push(s); (B[baseWord_(s)] = B[baseWord_(s)] || {})[grupo(s)] = 1; });
  // Varias filas con link al mismo Word: primero la que lo nombra entero ("Jesús en el centro [C]"), después las demás.
  const exacta = r => r.sid && byId[r.sid] && norm_(word(byId[r.sid])) === r.n ? 0 : 1;
  P.f.slice().sort((a, b) => exacta(a) - exacta(b)).forEach(r => {
    if (r.sid && byId[r.sid]) { if (Object.keys(r.x).length) juntarFila_(porSid, r.sid, r.x); else porSid[r.sid] = porSid[r.sid] || {}; }
    else if (r.w) rev.push({ que: 'link', fila: r.r, titulo: r.tit, motivo: 'El link "Abrir" va a un Word que no está en Letra y Acordes.' });
  });
  Object.keys(porSid).forEach(id => { asig[id] = porSid[id]; });
  const clave = x => norm_(x || '').replace(/ /g, '');
  // El mismo tema en otro tono: toma la fila de su grupo si todas las filas del grupo dicen el mismo intérprete.
  Object.keys(G).forEach(g => {
    const xs = G[g].filter(s => asig[s.id]).map(s => asig[s.id]); if (!xs.length) return;
    const ints = {}; xs.forEach(x => { ints[clave(x.i)] = 1; });
    if (Object.keys(ints).length === 1) G[g].forEach(s => { if (!asig[s.id]) asig[s.id] = xs[0]; });
  });
  // Por título (filas sin link): solo si no hay dudas.
  const porTit = {};
  de.forEach(s => { if (asig[s.id]) return;
    const k = [norm_(word(s)), baseWord_(s)].find(x => x && P.t[x]); if (k) (porTit[k] = porTit[k] || []).push(s); });
  Object.keys(porTit).forEach(k => {
    const ss = porTit[k], gs = {}; ss.forEach(s => { gs[grupo(s)] = 1; });
    const bs = {}; ss.forEach(s => { bs[baseWord_(s)] = 1; }); const ya = de.some(s => bs[baseWord_(s)] && P.f.some(r => r.sid === s.id));
    const own = {}; ss.forEach(s => { if (s.interprete && s.interprete !== '-') own[clave(s.interprete)] = 1; });
    if (Object.keys(gs).length === 1 && !ya && Object.keys(own).length <= 1) ss.forEach(s => { asig[s.id] = P.t[k]; });
    else rev.push({ que: 'titulo', titulo: ss[0].titulo, words: ss.map(s => word(s)), motivo: Object.keys(gs).length > 1 ? 'Mismo título con letra distinta: la fila (sin link) no se aplicó.' : 'La fila no tiene link "Abrir" y el título ya tiene un Word unido por link: no se aplicó.' });
  });
  // Mismo nombre con letra distinta: son canciones distintas; se avisa para revisar sus filas.
  Object.keys(B).forEach(b => { if (Object.keys(B[b]).length < 2) return;
    const ws = de.filter(s => baseWord_(s) === b);
    rev.push({ que: 'letra', titulo: ws[0].titulo, words: ws.map(s => word(s) + (asig[s.id] && asig[s.id].i ? ' → ' + asig[s.id].i : ' → sin fila')), motivo: 'Mismo título con letra distinta: son canciones distintas. Revisá que cada fila tenga el link a su Word.' }); });
  de.forEach(s => { if (!asig[s.id] && !rev.some(r => r.words && r.words.indexOf(word(s)) >= 0)) rev.push({ que: 'sinfila', titulo: s.titulo, words: [word(s)], motivo: 'Word sin fila en la planilla: se muestra sin datos de la planilla.' }); });
  const out = songs.map(s => {
    const x = asig[s.id]; if (!x) return s;
    const o = Object.assign({}, s);
    if (x.i) { o.interprete = x.i; o.interpreteDePlanilla = true; }
    if (x.t && !s.tonoOriginal) o.tonoOriginal = x.t;
    if (x.b && !s.bpm) o.bpm = x.b;
    if (x.l && !s.link) o.link = x.l;          // lo cargado en la app gana sobre la planilla
    if (x.sp && !s.spotify) o.spotify = x.sp;
    // Otras versiones de la planilla que abren este mismo Word: la app muestra una fila por versión.
    if (x.otras) o.versiones = x.otras.map(v => ({ interprete: v.i || '', tonoOriginal: v.t || '', bpm: v.b || null, link: v.l || '', spotify: v.sp || '' }));
    return o;
  });
  return { songs: out, rev };
}
const conPlanilla_ = (songs, P) => unirPlanilla_(songs, P).songs;
/** Lo que no se pudo unir con la planilla, para Revisiones (Dueño y Admin). */
function planillaParaRevisar_(ig) {
  const d = datosCanciones_(ig);
  return unirPlanilla_(cancionero_(ig).map(s => conDatos_(s, d)), datosPlanilla_(ig)).rev;
}

// cuenta: { email, nombre } de la sesión de Google (cualquier rol), para los links. opt: { duenio, permitido } al aceptar un pedido.
function editarDatos_(ig, id, campos, admin, cuenta, opt) {
  opt = opt || {};
  const cache = CacheService.getScriptCache(), min = Math.floor(Date.now() / 60000);
  const k1 = 'datos:' + ig.rootId + ':' + min, n1 = +(cache.get(k1) || 0);
  if (n1 >= LIM_ACORDES_.porMinuto) throw apiError_('Demasiados cambios seguidos. Esperá un minuto.', 'limite');
  const base = cancionero_(ig).find(s => s.id === id);
  if (!base) throw apiError_('No existe esa canción.', 'no-existe');
  const d = leerJson_(datos_(ig), 'datos-canciones.json', {});
  let P = datosPlanilla_(ig); const vista = () => conPlanilla_(cancionero_(ig).map(s => conDatos_(s, d)), P).find(s => s.id === id);
  // Una versión de la planilla (otra fila del mismo nombre, mismo Word): sus datos están solo en su fila (Planilla.js).
  if (opt.version) {
    if (!admin) throw apiError_('Los datos de esta versión se cambian en la planilla (pestaña Canciones).', 'planilla');
    const val = {}; CAMPOS_DATOS_.forEach(c => { if (!campos || !(c in campos)) return; let v = campos[c];
      if (c === 'bpm') { v = v === '' || v == null ? null : Math.round(+v); if (v != null && !(v >= 20 && v <= 400)) throw apiError_('BPM inválido (20 a 400).', 'formato'); }
      else if (esCampoLink_(c)) v = linkValido_(c, v); else v = String(v == null ? '' : v).trim().slice(0, 80);
      val[c] = v; });
    try { escribirEnPlanilla_(ig, base, val, String(opt.version)); }
    catch (e) { throw apiError_('No se pudo guardar en la planilla: ' + (e && e.message || e), 'planilla'); }
    P = datosPlanilla_(ig, true); return vista();
  }
  const x = d[id] || { cambios: [] }, actual = conDatos_(base, d), fecha = new Date().toISOString(), avisos = [], aPlanilla = {};
  let n = 0; const revisar = [];
  CAMPOS_DATOS_.forEach(c => {
    if (!campos || !(c in campos)) return;
    let v = campos[c];
    if (c === 'bpm') { v = v === '' || v == null ? null : Math.round(+v); if (v != null && !(v >= 20 && v <= 400)) throw apiError_('BPM inválido (20 a 400).', 'formato'); }
    else if (esCampoLink_(c)) v = linkValido_(c, v);
    else v = String(v == null ? '' : v).trim().slice(0, 80);
    const a0 = (vista() || actual)[c];   // v251: lo que se ve (puede venir de la planilla), también intérprete, tono original y BPM
    const antes = a0 == null || a0 === '-' ? (c === 'bpm' ? null : '') : a0;
    if (v === antes) return;
    const dueAntes = (x.duenos || {})[c] || null;
    if (esCampoLink_(c)) {
      // Links (Links.js): con sesión de Google; con valor, solo quien lo cargó o un admin. Los demás piden el cambio.
      if (!cuenta) throw apiError_('Para cargar un link, iniciá sesión con Google (en Ajustes).', 'cuenta');
      const due = (x.duenos || {})[c];
      if (antes !== '' && !admin && !opt.permitido && !(due && due.e === cuenta.email))
        throw apiError_('Ese link lo cargó otra persona: podés pedir que lo cambien.', 'ajeno');
      x.duenos = x.duenos || {};
      if (v) x.duenos[c] = opt.duenio || { e: cuenta.email, n: cuenta.nombre || '' }; else delete x.duenos[c];
    }
    // Un dato vacío lo completa cualquiera; uno que ya tiene valor, solo el admin (SPEC §5).
    // Un Usuario corrige su propio dato que sigue en Revisiones pendientes (05-12-2026): reemplaza a la pendiente.
    else if (antes !== '' && antes != null && !admin && !propioPendiente_(ig, id, c, cuenta, opt.autor, antes)) throw apiError_('Ese dato ya está cargado: solo el admin lo puede cambiar.', 'admin');
    if (!admin && !opt.permitido) revisar.push({ campo: c, antes, valor: v, habia: c in x, previo: x[c], duenoPrevio: dueAntes });
    x[c] = v; x.cambios = [{ campo: c, antes, despues: v, fecha, admin: admin || null, quien: esCampoLink_(c) ? (cuenta.nombre || '') : undefined }].concat(x.cambios || []).slice(0, LIM_ACORDES_.cambios);
    if (antes !== '' && antes != null && admin && rolDe_(ig, admin) === 'admin') avisos.push({ campo: c, antes, despues: v });
    if (admin) aPlanilla[c] = v;   // Dueño/Admin (o un pedido que aprueban): va a la planilla. Un Usuario: queda solo en la app.
    n++;
  });
  if (!n) return vista();
  d[id] = x; escribirJson_(datos_(ig), 'datos-canciones.json', d);
  // Un Administrador cambió un dato que ya tenía valor: aviso al Dueño (SPEC §13.1).
  avisos.forEach(a => agregarAviso_(ig, Object.assign({ quien: admin, que: 'dato', cancion: id, titulo: base.titulo }, a)));
  cacheDel_(ck_(ig, 'datos-canciones'));
  cache.put(k1, String(n1 + 1), 120);
  // Lo que carga un Usuario se ve al instante, pero queda en Revisiones pendientes (05-12-2026, Planilla.js).
  if (revisar.length) datoARevisar_(ig, base, revisar, cuenta, opt.autor);
  if (Object.keys(aPlanilla).length) { alimentarPlanilla_(ig, base, aPlanilla, admin); P = datosPlanilla_(ig, true); }
  return vista();
}

/** ¿El valor actual de ese campo es un dato de esta cuenta que sigue en Revisiones pendientes? */
// shortcut: sin cuenta, 'autor' es una marca del dispositivo (localStorage), falsificable; alcanza porque solo toca un dato propio sin aprobar.
function propioPendiente_(ig, id, c, cuenta, autor, actual) {
  const email = cuenta && cuenta.email;
  if (!email && !autor) return false;
  return pedidos_(ig).some(p => p.tipo === 'dato' && !p.resuelto && p.cancion === id && p.campo === c && String(p.valor) === String(actual)
    && ((email && p.quien === email) || (autor && p.autor === autor)));
}

/**
 * Notas privadas al guardar la lista (v209, puro). antes: lo guardado; L: lo que manda el editor (ya limpio); actor: email o null.
 * Una privada ajena no cambia ni se pierde (el editor no la ve: vuelve detrás del mismo ítem que antes). Elegir "Solo para mí"
 * pide cuenta. La privada propia que falta se borró, salvo que el editor no la tuviera todavía (privOk falso).
 */
function notasPrivadas_(antes, L, actor, privOk) {
  const V = {}; (antes || []).forEach(x => { if (x && x.nota != null && x.pid) V[x.pid] = x; });
  const out = L.map(x => {
    if (x.nota == null) return x;
    const v = V[x.pid];
    if (v && v.priv && v.de !== actor) return v;
    if (!x.priv) return x;
    if (!actor) throw apiError_('"Solo para mí" necesita entrar con la cuenta: con la clave sola, la nota es para todos.', 'cuenta');
    return Object.assign({}, x, { de: actor });
  });
  const en = {}; out.forEach(x => { en[x.pid] = 1; });
  (antes || []).forEach((x, i) => {
    if (!x || !x.priv || en[x.pid] || (x.de === actor && privOk)) return;
    let k = i - 1; while (k >= 0 && !en[antes[k].pid]) k--;
    const j = k < 0 ? 0 : out.findIndex(y => y.pid === antes[k].pid) + 1;
    out.splice(j, 0, x); en[x.pid] = 1;
  });
  return out;
}
/** Mis notas privadas por reunión (v209): { rid: [{ pid, nota, priv, tras }] }; tras = pid del ítem de antes (null = al principio). */
function misNotas_(ig, email) {
  // v302: en la caché, solo las reuniones con alguna nota privada (de los demás ítems, el pid).
  const o = {}, k = ck_(ig, 'notas'); let R = cacheGet_(k);
  if (!R) { R = reunionesTodas_(ig).filter(r => !r.borrada && (r.canciones || []).some(x => x && x.priv))
    .map(r => ({ id: r.id, canciones: r.canciones.map(x => x && (x.priv ? { pid: x.pid, nota: x.nota, priv: true, de: x.de } : { pid: x.pid })) })); cachePut_(k, R); }
  R.forEach(r => { const L = r.canciones || [];
    L.forEach((x, i) => { if (!x || !x.priv || x.de !== email) return;
      let k = i - 1; while (k >= 0 && L[k].priv && L[k].de !== email) k--;
      (o[r.id] || (o[r.id] = [])).push({ pid: x.pid, nota: x.nota, priv: true, tras: k < 0 ? null : L[k].pid }); }); });
  return o;
}
