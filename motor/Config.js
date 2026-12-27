// Registro maestro de iglesias (multi-tenant), guardado en Script Properties del proyecto
// (cuenta dueña del motor). Clave = id de la carpeta raíz de cada iglesia.
//
//   { "<rootId>": { nombre, planillaId, letrasId, datosId, duenio?: email, admins: [email], version } }
//   duenio: el Dueño (SPEC §13.1); si falta, el primero de admins.
//
// El motor solo opera sobre iglesias registradas acá y cuya carpeta raíz la cuenta dueña puede abrir.

const GOOGLE_CLIENT_ID_ = '926061150112-trehviof2ot7cs8bfbn2blnbck934cl5.apps.googleusercontent.com';

// Candado (30-11-2026): mientras sea true, el motor solo atiende iglesias con `prueba: true`
// y nunca la carpeta de IBSI. Se pasa a false recién al pasar a estable con IBSI, con aprobación.
const SOLO_PRUEBA = true;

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
  if (SOLO_PRUEBA && (ig.prueba !== true || rootId === IBSI.rootId)) throw apiError_('Este motor es solo de prueba: no atiende esta iglesia.', 'solo-prueba');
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
