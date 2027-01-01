// Web App: API JSON del cancionero.
//
// GET  ?iglesia=<rootId>&a=<acción>   (no usar "c": Apps Script lo reserva y responde 400)[&id=...]
//   a=info        → { nombre, version, actualizado }
//   a=canciones   → Song[] (cancionero completo, con letra) [&fresco=1: vuelve a leer la planilla, sin la caché de 10 min]
//   a=cancion     → Song (id)
//   a=historial   → [{f,id,t,q,o}]  (pestaña Registro)
//   a=personas    → string[]
//   a=reuniones   → Reunion[] (sin clave)
//
// POST body (text/plain con JSON, evita el preflight de CORS): { iglesia, a, ... }
//   a=crearReunion   { nombre, fecha, director, clave }
//   a=verificarClave { id, clave }
//   a=editarReunion  { id, clave | idToken, cambios: { nombre?, fecha?, director?, canciones?, banda?, playlist?: { yt?, sp? } | null, ensayo?: { f, h, av } | null, clave? (nueva, solo admin) } }  (v305: todo junto en un pedido)  (idToken: admin, sin clave; banda: [{ n, c, i }], Banda.js)
//   a=bandaOpciones  { id, clave | idToken, yo? } → [{ c, nombre, instrumentos, email? }]  (cuentas con el perfil completo; email: solo a Dueño/Admin y si dos se llaman igual, v292)
//   a=push  { idToken, token, quitar? }  (fase 5: token de avisos de este celular, Push.js). editarReunion acepta yo: sesión de quien edita con clave.
//   a=adminReunion   { id, idToken, clave?, director? } → { reunion, historial }  (admin: nueva clave / otro director; sin cambios, solo lee el historial)
//   a=borrarReunion  { id, clave }                       (borrado lógico)
//   a=registrarUso   { id, clave }                       (agrega filas a Registro, una sola vez; también se hace solo al día siguiente de la reunión; encola el PDF)
//   a=pdfImprimir    { canciones, fecha?, nombre } → { nombre, pdf (base64), canciones }  (PDF A4 a pedido, no queda en el Drive)
//   a=pdfReunion     { id, clave | idToken } → { id, nombre, carpeta, canciones }  (arma o reemplaza el PDF de la reunión en el Drive)
//   a=editarAcordes  { id, item, parte, lineas|null }  (sin nombre ni clave; solo esa reunión; null = volver a la base)
//   a=elegirVariante { id, item, parte, src, label }          (sin clave ni nombre; músicos; otra variante de la parte)
//   a=editarDatos    { cancion, campos: { interprete?, tonoOriginal?, bpm?, link?, spotify? }, idToken? } (vacío: cualquiera; con valor: admin. Links: con cuenta y dueño, Links.js)
//   a=pedirCambioLink { idToken, cancion, campo, valor, motivo? } · a=misPedidosLink { idToken } · a=resolverPedidoLink { idToken, pid, acepta }
//   a=miRol          { idToken } → { email, rol: 'duenio' | 'admin' | 'usuario' }  (cualquier cuenta de Google; SPEC §13.1)
//                    (además anota la cuenta en la pestaña Cuentas de la planilla: primera y última vez)
//   a=entrar         { idToken (Google), disp } → { llave, sid, email, nombre, rol }  (sesión de 60 días, Sesiones.js; idToken en el resto puede ser la llave)
//   a=salir          { idToken: llave } · a=sesiones { idToken } (Dueño) · a=cerrarSesion { idToken, sid } (Dueño)
//   a=cuentas        { idToken } → [{ c, email, nombre, rol, primera, ultima, cargadas, instrumentos, bandas, oculto, director, reuniones, cargas, canciones, invitaciones }]  (Dueño/Admin; v300: con el detalle)
//   a=cuenta         { idToken, que: ['revisiones','avisos','sesiones'] } → { email, rol, sid?, perfil, revisiones?, avisos?, sesiones? }  (un solo pedido para Ajustes y al abrir)
//   a=perfil         { idToken } → { nombre, instrumentos, opciones, google }  (Perfiles.js)
//   a=guardarPerfil  { idToken, nombre, instrumentos, base? } o { idToken, disponible } → igual que a=perfil (v332: + piso si reemplazó un cambio posterior a base)
//   a=editarPerfil  { idToken, c, nombre, instrumentos, base } → el detalle de la cuenta, + piso (solo Dueño, v332)
//   v269 (Vinculos.js): el perfil trae disponible, noSoy, pidio y, mientras falte contestar, parecidos [{ n, aparece }].
//   a=miRegistro { idToken, persona? (solo Dueño) } → { persona, canciones: [{ id|null, titulo, f, t, tonos: [{ t, f, veces }] }], reuniones: [{ id, nombre, fecha }] } | { sinVincular, parecidos } (v278)
//   a=contestarParecido { idToken, n, si } · a=pedirSoy { idToken, n } → perfil · a=resolverPedidoSoy { idToken, pid, acepta } (Dueño/Admin)
//   a=cuentasVincular { idToken } → [{ c, nombre, de }] (de: director al que ya está vinculada, o '') · a=vincularDirector { idToken, n, c } · a=desvincularDirector { idToken, n } → directores (Dueño/Admin)
//   a=ocultarCuenta  { idToken, email, oculto } → cuentas (solo Dueño)
//   v281 (Invitaciones.js): a=crearInvitacion { idToken, reunion? } → { token, vence, reunion } (v304: a=invitaciones trae el token de las vigentes, para volver a compartir) · a=verInvitacion { token } → { de, reunion }
//   a=usarInvitacion { idToken, token } → { inv: 'pendiente' | 'ya', reunion? } · a=invitaciones { idToken } (Dueño) · a=misInvitaciones { idToken } (v305: las que creó la cuenta) · a=anularInvitacion { idToken, id, mias? } · a=borrarInvitacion { idToken, id | '*' } (Dueño, v289: anuladas y vencidas) o { idToken, id, mias } (v311: quien la creó la saca de su lista)
//   v282: a=elegirBanda { idToken, instrumentos } → { reunion } (con varios instrumentos, qué toca en la reunión de la invitación; el perfil trae elegir)
//   v326: a=misTonos { idToken, cambios?, subir?, movil, ahora } → { clave: [d, t, movil] } (tono personal de la cuenta, TonosCuenta.js)
//   v293: a=avisosPreguntado { idToken } → { ok } (ya vio "¿Activar notificaciones?"; hasta entonces el perfil trae preguntarAvisos)
//   a=entrar acepta inv (token) y devuelve perfilOk e inv; a=guardarPerfil exige un instrumento y devuelve union al unirse.
//   a=directores { idToken } · a=agregarDirector { idToken, nombre } · a=renombrarDirector { idToken, nombre, nuevo, unir? }
//   a=borrarDirector { idToken, nombre, registro? } → [{ n, reuniones, registro }]  (Dueño/Admin; Directores.js)
//   a=nombrarAdmin   { idToken, email, admin: bool } → cuentas  (solo Dueño; el Dueño no se puede quitar)
//   a=avisos         { idToken } → [{ id, fecha, quien, que, cancion, titulo, campo, antes, despues, leido }]  (Dueño y Administradores, leído por persona; Datos/avisos.json)
//   a=avisosLeidos   { idToken } → avisos  (Dueño y Administradores: marca todos como leídos para quien lo pide)
//   a=borrarReunion  sin clave (idToken) solo el Dueño (SPEC §13.1)
//   a=importar       { idToken }                         (admin)
//   a=corregir       { idToken, cancion, correccion|null } (admin; Datos/correcciones.json)
//   a=guardarBorrador / misBorradores / borrarBorrador / publicarBorrador  { idToken, id?, datos, texto, original, app } (v243:
//                    borradores de cada cuenta; para otra cuenta "no existe"; Cargas.js)
//   a=editarCancion  { idToken, cancion, lineas, nota? } → { guardada, cancion? | sugerencia? }  (Dueño/Admin: al Word; Usuario: sugerencia; Editar.js)
//   a=renombrarCancion { idToken, cancion, nombre } → { cancion }  (Dueño/Admin: renombra el Word; Editar.js)
//   a=resolverSugerencia { idToken, sid, acepta, motivo? } (Dueño/Admin) · las pendientes llegan en a=revisiones (sugerencias)
//
// Respuesta: { ok: true, ms, t, data } | { ok: false, error, code }   (ms: total en el motor; t: ms por paso, para medir)

function apiError_(msg, code) { const e = new Error(msg); e.api = true; e.code = code || 'error'; return e; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
// Tiempos del motor (29-11-2026): cada respuesta trae "ms" (total en el servidor) y "t" (ms por paso: acceso,
// cancionero, planilla, json…). Sirven para medir la velocidad; la app no los usa.
let T_ = {};
let EN_ = {};   // v335: lo que ya se está midiendo; una cosa dentro de otra igual no se cuenta dos veces
function medir_(k, fn) { if (EN_[k]) return fn(); EN_[k] = 1; const t = Date.now(); try { return fn(); } finally { EN_[k] = 0; T_[k] = (T_[k] || 0) + Date.now() - t; } }
function responder_(fn) {
  T_ = {}; EN_ = {}; ACCION_ = ''; AVISOS_ = null; TODO_ = null; JSON_PRE_ = {}; JSON_ID_ = {}; JSON_DIF_ = null; MEM_ = {}; PLAN_ = {}; MOD_ = {}; const t0 = Date.now(); let error = '';
  try {
    const data = fn(), tj = Date.now(), s = JSON.stringify(data); T_.json = Date.now() - tj;
    return ContentService.createTextOutput('{"ok":true,"ms":' + (Date.now() - t0) + ',"t":' + JSON.stringify(T_) + ',"data":' + s + '}').setMimeType(ContentService.MimeType.JSON);
  }
  catch (e) {
    error = e.code || 'interno'; if (!e.api) console.error(e && e.stack || e);
    return json_({ ok: false, error: e.api ? e.message : 'Error interno del motor.', code: e.code || 'interno' });
  }
  finally { anotarMedida_(ACCION_, Date.now() - t0, error); }   // v335
}
// ---------- Medición permanente (v335) ----------
// Un renglón por pedido: cuándo, acción, total y, de eso, candado (espera y tomado), planilla, Drive, avisos, caché y relectura de la pestaña Canciones (ms). Sin nombres, emails
// ni canciones. Los de más de MED_LENTO_ van aparte para que lo de todos los días no los empuje. Lo lee el Dueño en Ajustes → Medidor.
// Los tiempos se pisan entre sí: el candado incluye la planilla y el Drive que se usaron con él tomado; los avisos, su candado.
// Lo que tarda Google en arrancar el motor y la red no están: eso solo lo ve el medidor del teléfono.
// Va en las propiedades del USUARIO (la cuenta del motor), lejos de las del script (IGLESIAS, FCM_SA): una clave por renglón, así
// dos pedidos a la vez no se pisan y no hace falta el candado.
const MED_LENTO_ = 10000, MED_MAX_ = { med: 300, medL: 200 };
var ACCION_ = '';   // la pone doGet/doPost con la iglesia ya verificada; vacía no se anota
function anotarMedida_(accion, ms, error) {
  if (!accion) return;
  const v = JSON.stringify(Object.assign({ a: String(accion).replace(/\W/g, '').slice(0, 40), ms, e: T_['candado-espera'] || 0, c: T_.candado || 0, p: T_.planilla || 0, d: T_.drive || 0, n: T_.avisos || 0, k: T_.cache || 0, l: T_['planilla-leer'] || 0 },
    APP_V_ ? { v: APP_V_ } : {}, error ? { x: String(error).slice(0, 20) } : {}));
  const poner = () => PropertiesService.getUserProperties().setProperty((ms > MED_LENTO_ ? 'medL:' : 'med:') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), v);
  try { poner(); } catch (e) { try { podarMedidas_(); poner(); } catch (y) { console.error('anotarMedida_: ' + (y && y.message)); } }   // lleno
}
/** Deja los últimos de cada grupo (calentarCache, cada 4 h, y al leerlas). Devuelve todo lo guardado. */
function podarMedidas_() {
  try {
    const P = PropertiesService.getUserProperties(), T = P.getProperties();
    Object.keys(MED_MAX_).forEach(g => Object.keys(T).filter(k => k.indexOf(g + ':') === 0).sort().reverse().slice(MED_MAX_[g]).forEach(k => { P.deleteProperty(k); delete T[k]; }));
    return T;
  } catch (e) { console.error('podarMedidas_: ' + (e && e.message)); return {}; }
}
/** Las más nuevas primero: [{ f: ms, a, ms, e, c, p, d, n, k, l, v?, x? }]. */
function medidas_() {
  const T = podarMedidas_();
  return Object.keys(T).filter(k => /^medL?:/.test(k)).map(k => Object.assign({ f: parseInt(k.slice(k.indexOf(':') + 1).slice(0, 8), 36) }, JSON.parse(T[k]))).sort((a, b) => b.f - a.f);
}
/** Los activadores también toman el candado: se anotan si lo usaron o si tardaron mucho (avisosEnsayo corre 288 veces por día). */
function activador_(nombre, fn) {
  T_ = {}; const t0 = Date.now(); let x = '';
  try { return fn(); } catch (e) { x = e.code || 'interno'; throw e; }
  finally { const ms = Date.now() - t0; if (T_.candado || T_['candado-espera'] || ms > MED_LENTO_) anotarMedida_(nombre, ms, x); }
}

/** Aprobar, renombrar y corregir: todo junto y todo o nada (v335, Store.js). */
const guardarCancion_ = (ig, fn) => conLock_(() => todoONada_(ig, fn));

// v247: versión de la app que hizo el pedido ("v247", la pone doGet/doPost); se anota en la sesión cuando cambia.
var APP_V_ = '';
const versionDe_ = v => /^v\d{1,4}$/.test(String(v || '')) ? String(v) : '';
// v362: número de formato de los datos que lee la app (a=todo). Se sube acá y en js/apidatasource.js (FORMATO) solo si una app anterior mostraría mal los
// datos nuevos: esa app sigue con su copia guardada hasta actualizarse. Subirlo en la misma versión que cambia el formato, antes de reimportar.
const FORMATO_ = 1;
const info_ = ig => ({ nombre: ig.nombre, version: ig.version || '1', prueba: !!ig.prueba, actualizado: ig.importado || null,
  datosPend: datosPend_(ig) });
function doGet(e) {
  const p = (e && e.parameter) || {};
  return responder_(() => {
    const ig = iglesia_(p.iglesia); APP_V_ = versionDe_(p.v); ACCION_ = p.a || '';
    precargar_(ig, p.a, p.fresco === '1');   // v302
    if (p.fresco === '1') medir_('activador', activarCalentar_);
    switch (p.a) {
      case 'info': return info_(ig);
      case 'canciones': if (p.fresco === '1') revisarPlanilla_(ig); return cancioneroConDatos_(ig);
      case 'cancion': { const s = cancioneroConDatos_(ig).find(x => x.id === p.id); if (!s) throw apiError_('No existe esa canción.', 'no-existe'); return s; }
      case 'historial': anotarPasadas_(ig); return registro_(ig);
      case 'personas': return personas_(ig);
      case 'reuniones': anotarPasadas_(ig); return reuniones_(ig);
      // Todo lo que la app lee al abrir, en un pedido (v181): antes eran 5 (cada uno ~1,3 s de arranque del motor).
      case 'todo': if (p.fresco === '1') medir_('planilla-mod', () => revisarPlanilla_(ig)); anotarPasadas_(ig); return { formato: FORMATO_, info: info_(ig),
        canciones: cancioneroConDatos_(ig), historial: registro_(ig), reuniones: reuniones_(ig), personas: personas_(ig) };
      default: throw apiError_('Acción desconocida.', 'accion');
    }
  });
}

function doPost(e) {
  return responder_(() => {
    let b; try { b = JSON.parse(e.postData.contents); } catch (x) { throw apiError_('Pedido inválido.', 'formato'); }
    const ig = iglesia_(b.iglesia); IG_PEDIDO_ = ig; APP_V_ = versionDe_(b.v); ACCION_ = b.a || '';
    const buscar = () => {
      const r = reunionesTodas_(ig).find(x => x.id === b.id && !x.borrada);
      if (!r) throw apiError_('La reunión ya no existe.', 'no-existe');
      return r;
    };
    precargar_(ig, b.a);   // v302: los archivos que va a usar, juntos
    // v366: una app que tenía los ids de cuenta de antes.
    if (typeof b.c === 'string') b.c = cuentaNueva_(ig, b.c) || b.c;
    if (b.cambios) ['banda', 'bandaBase'].forEach(k => { if (Array.isArray(b.cambios[k])) b.cambios[k] = b.cambios[k].map(x => x && x.c ? Object.assign({}, x, { c: cuentaNueva_(ig, x.c) || x.c }) : x); });
    exigirPerfil_(ig, b);   // v281: sin Mi perfil completo, las acciones con cuenta que escriben responden 'perfil' (Invitaciones.js)
    switch (b.a) {
      case 'crearReunion': return conLock_(() => {
        const fecha = String(b.fecha || ''), nombre = String(b.nombre || '').trim(), director = String(b.director || '').trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw apiError_('Fecha inválida.', 'formato');
        if (!nombre) throw apiError_('Escribí un nombre para la reunión.', 'formato');
        const r = { id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), nombre, fecha, director,
                    clave: nuevaClave_(b.clave), canciones: [] };
        guardarReunion_(ig, r); agregarPersonas_(ig, [director]);
        return publica_(r);
      });
      case 'verificarClave': { const r = buscar(); autorizar_(ig, r, b); return true; }
      // Banda (fase 4): cuentas para elegir, sin emails. Con la clave de la reunión o sesión de Dueño/Admin.
      case 'bandaOpciones': { const r = buscar(); let quien = autorizar_(ig, r, b);
        if (!quien && b.yo) try { quien = cuentaSinPerfil_(b.yo).email; } catch (e) {}   // v292: el Dueño o un Admin que entró con la clave
        return opcionesBanda_(ig, ['duenio', 'admin'].includes(rolDe_(ig, quien))); }
      case 'editarReunion': return conLock_(() => {
        const r = buscar(), c = b.cambios || {}, antes = JSON.parse(JSON.stringify(r));
        const pl = c.playlist !== undefined ? limpiarPlaylist_(c.playlist) : undefined;   // v189: valida antes de autorizar los cambios
        const en = c.ensayo !== undefined ? limpiarEnsayo_(c.ensayo, r.ensayo, Date.now()) : undefined;   // v307
        const datos = (en !== undefined && JSON.stringify(ensayoPublico_(en)) !== JSON.stringify(ensayoPublico_(r.ensayo))) || (pl !== undefined && textoDePlaylist_(pl) !== textoDePlaylist_(r.playlist)) || (c.nombre != null && String(c.nombre).trim() !== r.nombre) || (c.fecha != null && c.fecha !== r.fecha) || (c.director != null && String(c.director).trim() !== r.director);
        // v305: un pedido puede traer todo. La banda se anota aparte (qué cambió).
        const partes = [datos ? 'los datos' : '', Array.isArray(c.canciones) ? 'las canciones' : '', !datos && pl !== undefined ? 'la playlist' : ''].filter(Boolean), queEdit = partes.length ? 'editó ' + listaY_(partes) : '';
        const quien = autorizar_(ig, r, b, queEdit);
        let actor = quien; if (!actor && b.yo) try { actor = cuentaSinPerfil_(b.yo).email; } catch (e) {}
        // v353: nada se pisa sin avisar. Si alguien cambió lo mismo desde que se abrió Editar, no se guarda nada y la app pregunta.
        if (c.base) { const x = choqueReunion_(ig, r, c, pl, en, actor); if (x) return Object.assign(x, { reunion: publica_(r, actor) }); }
        if (c.clave) { if (!quien) throw apiError_('Solo un administrador puede cambiar la clave.', 'permiso'); r.clave = nuevaClave_(c.clave); anotarAdmin_(r, quien, 'cambió la clave'); }
        if (quien && c.director != null && String(c.director).trim() && String(c.director).trim() !== r.director) anotarAdmin_(r, quien, 'reasignó la reunión de ' + r.director + ' a ' + String(c.director).trim());
        if (c.nombre != null) r.nombre = String(c.nombre).trim() || r.nombre;
        if (c.fecha != null && c.fecha !== r.fecha) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(c.fecha)) throw apiError_('Fecha inválida.', 'formato');
          // El Registro no se modifica nunca: una reunión ya anotada conserva su fecha.
          if (r.registrada) throw apiError_('Esta reunión ya está anotada en el Registro con su fecha: no se puede cambiar.', 'registrada');
          const otra = reunionesTodas_(ig).find(x => !x.borrada && x.id !== r.id && x.fecha === c.fecha);
          if (otra) throw apiError_('Ya hay una reunión el ' + nombreDeFecha_(c.fecha) + ' (“' + otra.nombre + '”). No se cambió la fecha.', 'fecha-ocupada');
          r.fecha = c.fecha;
        }
        if (c.director != null) r.director = String(c.director).trim();
        if (Array.isArray(c.canciones)) { const prev = partesPorPid_(r), pids = {}; r.canciones = notasPrivadas_(r.canciones, c.canciones.map(x => limpiarItem_(x, prev, pids)), actor, !!c.privOk); sinBorradores_(ig, r.canciones); }
        if (Array.isArray(c.banda)) {   // fase 4: quién toca. v290: se juntan los cambios (no pisa lo que guardó otro) y queda quién fue.
          const nueva = Array.isArray(c.bandaBase) ? juntarBanda_(r.banda, c.bandaBase, c.banda) : c.banda;
          const prev = r.banda || []; r.banda = limpiarBanda_(ig, nueva, prev);
          const dif = difBanda_(prev, r.banda);
          if (dif) anotarAdmin_(r, actor || 'clave sin sesión', 'banda: ' + dif);
        }
        if (!quien && queEdit) anotarAdmin_(r, actor || 'clave sin sesión', queEdit);
        if (pl !== undefined) { const p = c.base ? juntarPlaylist_(r.playlist, c.base.playlist, pl) : pl; if (p) r.playlist = p; else delete r.playlist; }   // v189: playlist de la reunión
        if (en !== undefined) { if (en) { r.ensayo = en; activarEnsayos_(); } else delete r.ensayo; }
        marcarCambios_(r, camposCambiados_(antes, r));   // v353
        guardarReunion_(ig, r);
        agregarPersonas_(ig, [r.director].concat(itemsPlanos_(ig, r).map(x => x.quien)));
        // Fase 5: avisos. Quien edita con la clave manda también su sesión (yo) para no avisarse a sí mismo.
        // Las notas privadas no avisan a nadie (v209).
        const sinPriv = x => Object.assign({}, x, { canciones: conPrivadas_(x.canciones, null) });
        avisarReunion_(ig, sinPriv(antes), sinPriv(r), actor);
        return publica_(r, actor);
      });
      // Músicos, sin clave: acordes de una parte del arreglo (SPEC §7 "Arreglo compartido").
      case 'editarAcordes': return conLock_(() => {
        const r = buscar();
        return editarAcordes_(ig, r, String(b.item || ''), String(b.parte || ''), b.lineas == null ? null : b.lineas, b.base);
      });
      case 'elegirVariante': return conLock_(() => {
        const r = buscar();
        return elegirVariante_(ig, r, String(b.item || ''), String(b.parte || ''), b.src, b.label, b.base);
      });
      // Datos globales de la canción: completar un dato vacío, cualquiera; cambiar uno con valor, solo el admin.
      case 'editarDatos': {
        // Cualquier cuenta de Google puede venir (para los links, Links.js); los demás datos con valor siguen siendo de admin.
        const t = b.idToken ? verificarCuenta_(b.idToken) : null, rol = t ? rolDe_(ig, t.email) : null;
        const email = rol === 'duenio' || rol === 'admin' ? t.email : null;
        return conLock_(() => editarDatos_(ig, String(b.cancion || ''), b.campos, email, t, Object.assign({ autor: String(b.autor || '').slice(0, 40) }, b.version ? { version: String(b.version).slice(0, 200) } : {}))); }
      case 'pedirCambioLink': { const t = verificarCuenta_(b.idToken); return conLock_(() => pedirCambioLink_(ig, b.cancion, b.campo, b.valor, t, b.motivo)); }
      case 'misPedidosLink': { const t = verificarCuenta_(b.idToken); return misPedidosLink_(ig, t.email); }
      case 'resolverPedidoLink': { const t = verificarCuenta_(b.idToken); return conLock_(() => resolverPedidoLink_(ig, String(b.pid || ''), t, !!b.acepta)); }
      // Admin: corrección de la canción base → Datos/correcciones.json (SPEC §5).
      case 'corregir': verificarAdmin_(ig, b.idToken); return conLock_(() => corregirCancion_(ig, String(b.cancion || ''), b.correccion));
      // Borrar sin clave: solo el Dueño (SPEC §13.1); con la clave del director, como siempre.
      case 'borrarReunion': return conLock_(() => { const r = buscar();
        if (b.idToken) anotarAdmin_(r, verificarDuenio_(ig, b.idToken), 'borró la reunión'); else verificarPin_(ig, r, b.clave);
        r.borrada = true; guardarReunion_(ig, r); return true; });
      case 'adminReunion': return conLock_(() => {
        const r = buscar(), email = verificarAdmin_(ig, b.idToken);
        const dir = b.director != null ? String(b.director).trim() : '';
        if (dir && dir !== r.director) { anotarAdmin_(r, email, 'reasignó la reunión de ' + r.director + ' a ' + dir); marcarCambios_(r, ['director']); r.director = dir; agregarPersonas_(ig, [dir]); }
        if (b.clave) { r.clave = nuevaClave_(b.clave); anotarAdmin_(r, email, 'cambió la clave'); }
        if (dir || b.clave) guardarReunion_(ig, r);
        return { reunion: publica_(r), historial: r.historial || [] };
      });
      case 'registrarUso': return conLock_(() => {
        const r = buscar(); autorizar_(ig, r, b);
        if (r.registrada) return 0;
        const n = registrarUso_(ig, r); marcarRegistrada_(ig, r); encolarPdf_(ig, r); return n;
      });
      // PDF de la reunión en el Drive (PdfReunion.js): armarlo ya, sin registrar (director o admin). Lento: sin el candado.
      case 'pdfReunion': { const r = buscar(); autorizar_(ig, r, b); return pdfDeReunion_(ig, r); }
      // Imprimir desde el celular (v233): el PDF en A4, sin guardarlo (cualquiera que ve las canciones puede imprimirlas).
      case 'pdfImprimir': return pdfAPedido_(ig, b);
      // Sesión (Sesiones.js): entrar con Google una vez → llave del motor; salir la borra; el Dueño ve y cierra las de otros.
      case 'entrar': { if (esLlave_(b.idToken)) throw apiError_('Para entrar hace falta Google.', 'cuenta');
        if (!b.idToken) throw apiError_('Esta acción necesita ingresar con Google.', 'cuenta');
        const t = conPerfil_(ig, cuentaGoogle_(b.idToken, 'cuenta'));
        // v281: primera vez (no estaba en Cuentas) → marca nueva (aviso "se unió" al completar el perfil); con link, la invitación queda pendiente.
        const inv = conLock_(() => { const nueva = anotarCuenta_(ig, t.email, t.nombre);
          if (nueva) cambiarPerfil_(ig, t.email, p => { p.nueva = 1; });
          if (!b.inv) return {};
          try { return entrarConInvitacion_(ig, t.email, b.inv, nueva); } catch (e) { if (e.code === 'invitacion') return { inv: 'invalida' }; throw e; } });
        const llave = crearSesion_(ig, t, b.disp);
        return Object.assign({ llave, sid: hashLlave_(llave).slice(0, 12), email: t.email, nombre: t.nombre, rol: rolDe_(ig, t.email), perfilOk: perfilCompleto_(ig, t.email, t.nombre) }, inv); }
      case 'misTonos': { const t = verificarCuenta_(b.idToken); return guardarTonos_(ig, t.email, b); }   // v326 (TonosCuenta.js)
      case 'misNotas': { const t = verificarCuenta_(b.idToken); return misNotas_(ig, t.email); }   // v209: notas "Solo para mí"
      case 'salir': if (esLlave_(b.idToken)) cerrarSesion_(ig, b.idToken); return true;
      case 'sesiones': verificarDuenio_(ig, b.idToken); return sesionesLista_(ig);
      // v215: el Dueño cierra cualquiera; los demás, solo las suyas ("Mis dispositivos").
      case 'cerrarSesion': { const t = verificarCuenta_(b.idToken);
        if (rolDe_(ig, t.email) === 'duenio') return cerrarSesionDe_(ig, b.sid);
        if (!sesionesLista_(ig).some(x => x.sid === String(b.sid || '') && x.email === t.email)) throw apiError_('Solo podés cerrar tus propias sesiones.', 'admin');
        return cerrarSesionDe_(ig, b.sid).filter(x => x.email === t.email); }
      // Todo lo de la cuenta en un pedido (v180): rol, perfil y, según el rol, revisiones, avisos y sesiones abiertas.
      // Antes eran 4 o 5 pedidos (cada uno ~1,3 s de arranque del motor). que: ['revisiones', 'avisos', 'sesiones'].
      case 'cuenta': { const t = verificarCuenta_(b.idToken), g = cuentaSinPerfil_(b.idToken), rol = rolDe_(ig, t.email);
        const que = Array.isArray(b.que) ? b.que : [], adm = rol === 'duenio' || rol === 'admin';
        // v302: el candado, solo si hay algo para escribir (la última vez, cada 10 minutos, o la pregunta de los parecidos).
        const ver = () => perfilVista_(ig, t.email, g.nombre), escribe = !cuentaAnotada_(ig, t.email) || (perfiles_(ig)[t.email] || {}).preguntar;
        const r = { email: t.email, rol, perfil: escribe ? conLock_(() => { anotarCuenta_(ig, t.email, t.nombre); return ver(); }) : ver() };
        r.c = cuentaId_(ig, t.email); r.links = misLinks_(ig, t.email);   // v366: su id en las bandas y sus links
        if (esLlave_(b.idToken)) r.sid = hashLlave_(b.idToken).slice(0, 12);
        if (adm) r.celulares = (leerJson_(datos_(ig), 'push.json', {})[t.email] || []).length;   // v292: 0 → la app avisa que no le llegan
        if (adm && que.includes('revisiones')) r.revisiones = { cargas: conNombres_(ig, revisiones_(ig)), pedidos: conNombres_(ig, pedidos_(ig).filter(p => !p.resuelto), 'quien'), sugerencias: conNombres_(ig, sugerenciasPendientes_(ig)) };
        if (adm && que.includes('avisos')) r.avisos = conNombres_(ig, avisosPara_(ig, t.email), 'quien');
        if (que.includes('sesiones')) r.sesiones = rol === 'duenio' ? sesionesLista_(ig) : sesionesLista_(ig).filter(x => x.email === t.email);
        if (que.includes('tonos')) r.tonos = misTonos_(ig, t.email);   // v326: el tono personal, solo el propio
        if (que.includes('notas')) r.notas = misNotas_(ig, t.email);
        if (que.includes('borradores')) r.borradores = misBorradores_(ig, t.email);   // v243: solo los de esta cuenta   // v226: las notas 'Solo para mí' en el mismo pedido que la cuenta
        return r; }
      case 'miRol': { const t = verificarCuenta_(b.idToken); conLock_(() => anotarCuenta_(ig, t.email, t.nombre)); return Object.assign({ email: t.email, rol: rolDe_(ig, t.email), perfilOk: perfilCompleto_(ig, t.email, t.nombre) }, esLlave_(b.idToken) ? { sid: hashLlave_(b.idToken).slice(0, 12) } : {}); }
      case 'borrarCancion': {
        // Dueño o Administrador; o quien la cargó, mientras siga sin revisar (01-12-2026).
        const t = verificarCuenta_(b.idToken), adm = ['duenio', 'admin'].includes(rolDe_(ig, t.email));
        if (!adm && !esCargaPropia_(ig, String(b.id || ''), t.email)) throw apiError_('Solo un administrador o quien la cargó (mientras esté sin revisar) puede borrarla.', 'admin');
        return conLock_(() => borrarCancion_(ig, b.id, t.email));
      }
      case 'misCargas': { const t = verificarCuenta_(b.idToken); if (b.detalle) return misCargasDetalle_(ig, t.email); return cargas_(ig).filter(x => x.email === t.email && x.song && (x.estado === 'publicada' || x.estado === 'solo-letra')).map(x => x.id); }
      case 'pedirBorrar': { const t = verificarCuenta_(b.idToken); return conLock_(() => pedirBorrar_(ig, b.id, t.email, t.nombre, b.motivo)); }
      case 'pedidos': verificarAdmin_(ig, b.idToken); return conNombres_(ig, pedidos_(ig).filter(p => !p.resuelto), 'quien');
      case 'resolverPedidoDato': { const e = verificarAdmin_(ig, b.idToken); return conLock_(() => resolverPedidoDato_(ig, String(b.pid || ''), e, !!b.acepta)); }
      case 'descartarPedido': { const e = verificarAdmin_(ig, b.idToken); return conLock_(() => descartarPedido_(ig, String(b.pid || ''), e)); }
      case 'revisiones': verificarAdmin_(ig, b.idToken); return { cargas: conNombres_(ig, revisiones_(ig)), pedidos: conNombres_(ig, pedidos_(ig).filter(p => !p.resuelto), 'quien'), sugerencias: conNombres_(ig, sugerenciasPendientes_(ig)), planilla: planillaParaRevisar_(ig) };   // v251: Word ↔ planilla
      // Editar la letra y los acordes desde la lista (02-12-2026): Dueño y Administrador, al Word; Usuario, sugerencia.
      case 'editarCancion': { let t = null, rol = '';   // v248: cada pedido queda en Datos/ediciones.json con su resultado
        try { t = verificarCuenta_(b.idToken); rol = rolDe_(ig, t.email);
          const r = editarCancion_(ig, t, rol, String(b.cancion || ''), b.lineas, b.nota, b.pegado);
          if (!r.guardada) registrarEdicion_(ig, b, t, rol, 'sugerencia'); return conReuniones_(ig, r); }
        catch (e) { registrarEdicion_(ig, b, t, rol, 'error', e); throw e; } }   // v204: el candado, solo en lo que escribe JSON
      case 'renombrarCancion': { const t = verificarCuenta_(b.idToken), rol = rolDe_(ig, t.email);
        if (rol !== 'duenio' && rol !== 'admin') throw apiError_('Solo el dueño o un administrador pueden cambiar el nombre.', 'admin');
        return conReuniones_(ig, guardarCancion_(ig, () => renombrarCancion_(ig, t.email, rol, String(b.cancion || ''), b.nombre))); }
      case 'resolverSugerencia': { const e = verificarAdmin_(ig, b.idToken); return conReuniones_(ig, guardarCancion_(ig, () => resolverSugerencia_(ig, String(b.sid || ''), e, !!b.acepta, b.motivo))); }
      case 'aprobarCarga': { const e = verificarAdmin_(ig, b.idToken); return conReuniones_(ig, guardarCancion_(ig, () => aprobarCarga_(ig, String(b.id || ''), e, b))); }
      case 'rechazarCarga': { const e = verificarAdmin_(ig, b.idToken); return conLock_(() => rechazarCarga_(ig, String(b.id || ''), e, b.motivo)); }
      case 'publicar': { const t = verificarCuenta_(b.idToken), rol = rolDe_(ig, t.email); const f = () => publicarCarga_(ig, t.email, t.nombre, rol, b);
        return rol === 'duenio' || rol === 'admin' ? guardarCancion_(ig, f) : conLock_(f); }
      // Borradores (v243): solo los de la cuenta que pide; para cualquier otra, "no existe" (Cargas.js).
      case 'guardarBorrador': { const t = verificarCuenta_(b.idToken); return conLock_(() => guardarBorrador_(ig, t.email, t.nombre, b)); }
      case 'misBorradores': { const t = verificarCuenta_(b.idToken); return misBorradores_(ig, t.email, b.id ? String(b.id) : ''); }
      case 'borrarBorrador': { const t = verificarCuenta_(b.idToken); return conLock_(() => borrarBorrador_(ig, t.email, b.id)); }
      case 'publicarBorrador': { const t = verificarCuenta_(b.idToken), rol = rolDe_(ig, t.email); const f = () => publicarBorrador_(ig, t.email, t.nombre, rol, b);
        return rol === 'duenio' || rol === 'admin' ? guardarCancion_(ig, f) : conLock_(f); }
      // v295: la lista y el detalle, Dueño y Administradores; editar el perfil de otro (v332) o eliminar la cuenta, solo el Dueño.
      case 'cuentas': verificarAdmin_(ig, b.idToken); return detallesCuentas_(ig);   // v300: cada una con su detalle
      case 'cuentaDetalle': verificarAdmin_(ig, b.idToken); return detalleCuenta_(ig, b.c);
      case 'editarPerfil': { const e = verificarDuenio_(ig, b.idToken); return conLock_(() => editarPerfil_(ig, e, b.c, b)); }
      case 'eliminarCuenta': { const e = verificarDuenio_(ig, b.idToken); return conLock_(() => eliminarCuenta_(ig, e, b.c)); }
      // Perfil (fase 3): nombre para mostrar e instrumentos. Cualquier cuenta, solo el suyo.
      // Fase 5: el token de avisos de este celular (Push.js). quitar: lo saca.
      case 'push': { const t = verificarCuenta_(b.idToken); return conLock_(() => { const x = guardarTokenPush_(ig, t.email, b.token, !!b.quitar); if (x.activo) entregarPendientes_(ig, t.email); return x; }); }
      case 'avisosPreguntado': { const t = verificarCuenta_(b.idToken); return conLock_(() => avisosPreguntado_(ig, t.email)); }   // v293
      // v290: "Enviar prueba": manda un aviso solo a este celular y devuelve lo que respondió FCM.
      case 'pushPrueba': { const t = verificarCuenta_(b.idToken); return pushPrueba_(ig, t.email, b.token); }   // v335: sin el candado
      case 'mediciones': verificarDuenio_(ig, b.idToken); return medidas_();   // v335
      case 'perfil': { const t = verificarCuenta_(b.idToken), g = cuentaSinPerfil_(b.idToken); return conLock_(() => perfilVista_(ig, t.email, g.nombre)); }
      case 'guardarPerfil': { const t = verificarCuenta_(b.idToken), g = cuentaSinPerfil_(b.idToken);
        return conLock_(() => { const x = guardarPerfil_(ig, t.email, g.nombre, b); return Object.assign(perfilVista_(ig, t.email, g.nombre), x.union ? { union: x.union } : {}, x.piso ? { piso: true } : {}); }); }
      // v281: invitaciones (Invitaciones.js). Crear: cualquier cuenta con el perfil completo. Ver: sin cuenta (quién invita).
      case 'crearInvitacion': { const t = verificarCuenta_(b.idToken); return conLock_(() => crearInvitacion_(ig, t.email, b.reunion ? String(b.reunion) : '')); }
      case 'verInvitacion': return verInvitacion_(ig, b.token);
      case 'elegirBanda': { const t = verificarCuenta_(b.idToken); return conLock_(() => elegirBanda_(ig, t.email, b.instrumentos)); }   // v282
      case 'usarInvitacion': { const t = verificarCuenta_(b.idToken); return conLock_(() => usarInvitacion_(ig, t.email, b.token)); }
      case 'invitaciones': verificarDuenio_(ig, b.idToken); return conLock_(() => { limpiarInvitaciones_(ig); return invitacionesLista_(ig, true); });
      case 'borrarInvitacion': { const mia = b.mias ? verificarCuenta_(b.idToken).email : (verificarDuenio_(ig, b.idToken), '');   // v311 mias: la saca de su lista quien la creó
        return conLock_(() => { borrarInvitacion_(ig, String(b.id || ''), mia); limpiarInvitaciones_(ig); return invitacionesLista_(ig, true, mia); }); }
      case 'anularInvitacion': { const t = verificarCuenta_(b.idToken), rol = rolDe_(ig, t.email); return conLock_(() => { anularInvitacion_(ig, t.email, rol, b.id); return b.mias ? invitacionesLista_(ig, true, t.email) : rol === 'duenio' ? invitacionesLista_(ig, true) : true; }); }
      case 'misInvitaciones': { const t = verificarCuenta_(b.idToken); return invitacionesLista_(ig, true, t.email); }
      // v269: director ↔ cuenta (Vinculos.js). La pregunta la contesta la cuenta; Directores: Dueño y Administradores.
      case 'miRegistro': { const t = verificarCuenta_(b.idToken), g = cuentaSinPerfil_(b.idToken), rol = rolDe_(ig, t.email);   // v278
        return miRegistro_(ig, t.email, rol, b.persona, perfilDe_(ig, t.email, g.nombre).nombre); }
      case 'contestarParecido': { const t = verificarCuenta_(b.idToken), g = cuentaSinPerfil_(b.idToken);
        return conLock_(() => { contestarParecido_(ig, t.email, perfilDe_(ig, t.email, g.nombre).nombre, String(b.n || ''), !!b.si); return perfilVista_(ig, t.email, g.nombre); }); }
      case 'pedirSoy': { const t = verificarCuenta_(b.idToken), g = cuentaSinPerfil_(b.idToken);
        return conLock_(() => { pedirSoy_(ig, t.email, perfilDe_(ig, t.email, g.nombre).nombre, String(b.n || '')); return perfilVista_(ig, t.email, g.nombre); }); }
      case 'resolverPedidoSoy': { const e = verificarAdmin_(ig, b.idToken); return conLock_(() => resolverPedidoSoy_(ig, String(b.pid || ''), e, !!b.acepta)); }
      case 'cuentasVincular': { verificarAdmin_(ig, b.idToken); const de = {}; personasFilas_(ig).forEach(p => { if (p.cuenta && !p.borrada && !de[p.cuenta]) de[p.cuenta] = p.n; });   // v310: la app muestra solo las libres y la propia
        return cuentasElegibles_(ig, true).map(x => Object.assign({ c: x.c, nombre: x.nombre, de: de[x.e] || '' }, x.email ? { email: x.email } : {})); }
      case 'vincularDirector': { verificarAdmin_(ig, b.idToken); const x = cuentasBanda_(ig).find(y => y.c === String(b.c || ''));
        if (!x) throw apiError_('Esa cuenta no existe.', 'no-existe');
        return conLock_(() => { vincular_(ig, x.e, String(b.n || '')); return directores_(ig); }); }
      case 'desvincularDirector': verificarAdmin_(ig, b.idToken); return conLock_(() => { desvincular_(ig, String(b.n || '')); return directores_(ig); });
      case 'ocultarCuenta': { verificarDuenio_(ig, b.idToken); return conLock_(() => { ocultarCuenta_(ig, String(b.email || ''), !!b.oculto); return conNombres_(ig, cuentas_(ig)); }); }
      case 'avisos': { const e = verificarAdmin_(ig, b.idToken); return conNombres_(ig, avisosPara_(ig, e), 'quien'); }
      case 'avisosLeidos': { const e = verificarAdmin_(ig, b.idToken); return conLock_(() => avisosLeidos_(ig, e)); }
      // v264: Directores (Directores.js), Dueño y Administradores. Devuelven la lista [{ n, reuniones, registro }].
      case 'directores': verificarAdmin_(ig, b.idToken); return directores_(ig);
      case 'agregarDirector': verificarAdmin_(ig, b.idToken); return conLock_(() => agregarDirector_(ig, b.nombre));
      case 'renombrarDirector': verificarAdmin_(ig, b.idToken); return conLock_(() => renombrarDirector_(ig, b.nombre, b.nuevo, !!b.unir));
      case 'borrarDirector': verificarAdmin_(ig, b.idToken); return conLock_(() => borrarDirector_(ig, b.nombre, !!b.registro));
      case 'nombrarAdmin': { verificarDuenio_(ig, b.idToken); return conLock_(() => nombrarAdmin_(ig, String(b.email || ''), !!b.admin)); }
      case 'importar': {
        verificarAdmin_(ig, b.idToken);
        // Sin el lock general (la tanda dura ~4,5 min y bloquearía las reuniones): marca propia por iglesia.
        const cache = CacheService.getScriptCache(), k = 'importando:' + ig.rootId;
        revisarPase_();   // el freno del pase a estable
        if (cache.get(k)) throw apiError_('Ya hay una importación en curso. Esperá unos minutos.', 'ocupado');
        cache.put(k, '1', 360);
        try { return importarCanciones_(ig); } finally { cache.remove(k); }
      }
      default: throw apiError_('Acción desconocida.', 'accion');
    }
  });
}
