// Registro maestro de iglesias (multi-tenant), guardado en Script Properties del proyecto
// (cuenta dueña del motor). Clave = id de la carpeta raíz de cada iglesia.
//
//   { "<rootId>": { nombre, planillaId, letrasId, datosId, duenio?: email, admins: [email], version } }
//   duenio: el Dueño (SPEC §13.1); si falta, el primero de admins.
//
// El motor solo opera sobre iglesias registradas acá y cuya carpeta raíz la cuenta dueña puede abrir.

const GOOGLE_CLIENT_ID_ = '926061150112-trehviof2ot7cs8bfbn2blnbck934cl5.apps.googleusercontent.com';

// Candado (30-11-2026; por proyecto desde el pase a estable): el mismo código va a los dos motores y cada uno atiende solo lo suyo. El proyecto
// ESTABLE, nunca una iglesia de prueba; cualquier otro, solo las de prueba y nunca la carpeta de IBSI.
// SHA-256 del id del proyecto "Cancionero ESTABLE": el repo es público y el id no va escrito.
const HASH_ESTABLE_ = '7635eaba95a81606405040cace3e5a8631202de70392c4fca276ef4bd7589500';
const enEstable_ = () => hashLlave_(ScriptApp.getScriptId()) === HASH_ESTABLE_;

const IBSI = {
  rootId: '1-UJSGbhH7vfbSYpiOoygZ-R4e7MECFcD',
  planillaId: '1ocmmf1kmCtG7QJgUsnsxgl97w0ZECOJirydW1BuiwCU',
};

function iglesias_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('IGLESIAS') || '{}'); }
  catch (e) { return {}; }
}
function guardarIglesias_(m) { PropertiesService.getScriptProperties().setProperty('IGLESIAS', JSON.stringify(m)); }

/** Devuelve la config de una iglesia o lanza un error de API. */
function iglesia_(rootId) {
  const ig = medir_('iglesias', () => iglesias_()[rootId]);
  if (!rootId || !ig) throw apiError_('Iglesia no registrada en el motor.', 'iglesia');
  if (enEstable_()) { if (ig.prueba) throw apiError_('El motor estable no atiende iglesias de prueba.', 'solo-estable'); }
  else if (ig.prueba !== true || rootId === IBSI.rootId) throw apiError_('Este motor es solo de prueba: no atiende esta iglesia.', 'solo-prueba');
  // El acceso a la carpeta se revisa una vez cada 10 minutos, no en cada pedido (29-11-2026).
  medir_('acceso', () => {
    const c = CacheService.getScriptCache(), k = 'acceso:' + rootId;
    if (c.get(k)) return;
    try { DriveApp.getFolderById(rootId).getName(); }
    catch (e) { throw apiError_('El motor no tiene acceso a la carpeta de esta iglesia. Compartila con la cuenta del motor como editor.', 'acceso'); }
    c.put(k, '1', 600);
  });
  ig.rootId = rootId;
  return ig;
}

// ---------- Pase a estable ----------
// Propiedad 'pase' del proyecto. 'freno': nadie guarda (leer sigue andando). 'beta' (PRUEBA, después del pase): no guardan las apps de
// antes de la versión del pase, que son de la banda y ya tienen que estar en la alpha. Sin la propiedad, todo como siempre.
// Se mira con el candado YA tomado: un pedido que lo estaba esperando cuando se puso el freno tampoco guarda.
const PASE_MIN_V_ = 344;   // la versión del pase: la pone pase/numero.mjs
// Editores que dejan lo escrito en el celular y lo ofrecen al volver a abrir la app (pruebas/freno-app.test.mjs). En los demás no se promete.
const PASE_BORRADOR_ = ['crearReunion', 'editarReunion', 'publicar', 'editarCancion', 'aprobarCarga'];
const pase_ = () => PropertiesService.getScriptProperties().getProperty('pase') || '';
function revisarPase_() {
  const p = pase_(); if (!p) return;
  if (p === 'freno') throw apiError_('Estamos trabajando en el cancionero: por un rato no se pueden guardar cambios.' + (PASE_BORRADOR_.indexOf(ACCION_) >= 0 ? ' Lo que estabas editando queda guardado en tu celular.' : ''), 'pase');
  if (p === 'beta' && ACCION_ && !(+String(APP_V_ || '').slice(1) >= PASE_MIN_V_)) throw apiError_('No se guardó: hay una versión nueva del cancionero. Cerrá la app y volvé a abrirla.', 'pase');   // ACCION_ vacía: un activador
}

function registrarIglesia_(rootId, datos) {
  const m = iglesias_();
  m[rootId] = Object.assign({}, m[rootId] || {}, datos);
  guardarIglesias_(m);
  return m[rootId];
}

function buscarSubcarpeta_(root, nombre) {
  const it = root.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : null;
}

/**
 * Crea (si no existe) la iglesia de PRUEBA en el Drive de la cuenta dueña:
 *   Mi unidad / Cancionero PRUEBA / { copia de la planilla de IBSI, Datos/ }
 * Los Word se LEEN de "Letra y Acordes" de IBSI (no se copian ni se modifican).
 * Correr a mano desde el editor de Apps Script.
 */
function crearIglesiaPrueba() {
  const nombre = 'Cancionero PRUEBA';
  const it = DriveApp.getRootFolder().getFoldersByName(nombre);
  const root = it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(nombre);

  let planilla = root.getFilesByType(MimeType.GOOGLE_SHEETS);
  planilla = planilla.hasNext() ? planilla.next()
    : DriveApp.getFileById(IBSI.planillaId).makeCopy('Cancionero PRUEBA (copia de IBSI)', root);

  const datos = buscarSubcarpeta_(root, 'Datos') || root.createFolder('Datos');
  const letras = buscarSubcarpeta_(DriveApp.getFolderById(IBSI.rootId), 'Letra y Acordes');
  if (!letras) throw new Error('No encontré la carpeta "Letra y Acordes" de IBSI.');

  const ig = registrarIglesia_(root.getId(), {
    nombre: 'PRUEBA (copia de IBSI)', planillaId: planilla.getId(), letrasId: letras.getId(),
    datosId: datos.getId(), admins: [Session.getEffectiveUser().getEmail()], version: '1', prueba: true,
    // la planilla es una copia descartable: no hace falta respaldarla antes de escribir
    respaldada: true,
  });
  Logger.log('Iglesia de prueba lista. Id (parámetro ?c=): ' + root.getId());
  Logger.log(JSON.stringify(ig, null, 2));
  return root.getId();
}

/**
 * Registra IBSI MAS (datos reales). NO correr hasta pasar a estable.
 * Solo crea Datos/ en la raíz; el respaldo de la planilla se hace antes de la primera escritura.
 */
function registrarIBSI() {
  const root = DriveApp.getFolderById(IBSI.rootId);
  const datos = buscarSubcarpeta_(root, 'Datos') || root.createFolder('Datos');
  const letras = buscarSubcarpeta_(root, 'Letra y Acordes');
  const ig = registrarIglesia_(IBSI.rootId, {
    nombre: 'IBSI MAS', planillaId: IBSI.planillaId, letrasId: letras && letras.getId(), datosId: datos.getId(),
    admins: [Session.getEffectiveUser().getEmail()], version: '1', prueba: false,
  });
  Logger.log(JSON.stringify(ig, null, 2));
}

/** Para configurar el Client ID de Google Sign-In (acciones de admin). */
function configurarClientId(clientId) {
  PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', clientId);
}

/** Correr a mano desde el editor: fija el Dueño de una iglesia (queda también en admins). */
function nombrarDuenio(rootId, email) {
  const m = iglesias_(), ig = m[rootId]; email = String(email || '').trim().toLowerCase();
  if (!ig || !email) throw new Error('Falta la iglesia o el email.');
  ig.duenio = email;
  if ((ig.admins || []).map(a => a.toLowerCase()).indexOf(email) < 0) ig.admins = [email].concat(ig.admins || []);
  guardarIglesias_(m); Logger.log(JSON.stringify(ig, null, 2));
}

function verIglesias() { Logger.log(JSON.stringify(iglesias_(), null, 2)); }

// ---------- Registro diario automático ----------
/** Lo corre el activador diario: anota en Registro las reuniones ya pasadas de todas las iglesias. */
function anotarReunionesPasadas() { activador_('anotarReunionesPasadas', () => {
  const m = iglesias_();
  Object.keys(m).forEach(root => { try { anotarPasadas_(iglesia_(root)); } catch (e) { console.error(root, e && e.stack || e); } });
}); }

/** Correr UNA vez desde el editor: crea el activador diario (3 a 4 de la mañana). Repetirlo no duplica. */
function activarRegistroDiario() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'anotarReunionesPasadas').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('anotarReunionesPasadas').timeBased().everyDays(1).atHour(3).create();
  Logger.log('Listo: todos los días entre las 3 y las 4 se anotan las reuniones del día anterior.');
}
