// ---------- Notificaciones en el celular (fase 5, v185) ----------
// La app se suscribe con Firebase (FCM) y manda su token; el motor lo guarda por cuenta en Datos/push.json.
// Al editar una reunión: aviso a quien entra a la banda, y a la banda (con cuenta) cuando cambian canciones, tonos,
// fecha o banda. Nunca a quien hizo el cambio. Agrupado (v186): los cambios se juntan y, cuando la reunión lleva
// ESPERA_MIN_ minutos sin cambios, sale UN aviso por persona con todo ("Cambiaron los tonos y la fecha."). Un disparador
// por tiempo (avisosPendientes) hace el envío. "Te agregaron a la banda." sale enseguida.
// La clave privada de la cuenta de servicio está en Propiedades del script: FCM_SA (JSON). Nunca en el código.
// Revisiones (v260): todo lo que queda pendiente en Revisiones (y los avisos de Admin al Dueño) avisa enseguida al Dueño y
// a los Administradores, nunca a quien lo hizo. Sale con tipo 'rev' y una línea ("Juan cargó Lavado"); el celular (sw.js)
// las junta en UNA notificación por persona ("Para revisar: 8 cambios"), sin mezclarse con las de reuniones.
// v335: el envío va sin el candado. Con el candado tomado, enviarPush_ solo anota acá y conLock_ (Store.js) manda al soltarlo.
var AVISOS_ = null;
const FCM_PROYECTO_ = 'cancionero-516004';
const TOKENS_POR_CUENTA_ = 6;

/** Guarda (o saca, con quitar) el token de este celular para la cuenta. */
function guardarTokenPush_(ig, email, token, quitar) {
  token = String(token || '').trim();
  if (!/^[\w:.\-]{20,400}$/.test(token)) throw apiError_('Token de aviso inválido.', 'formato');
  const d = datos_(ig), P = leerJson_(d, 'push.json', {}), P0 = JSON.parse(JSON.stringify(P));
  Object.keys(P).forEach(e => { P[e] = P[e].filter(x => x.t !== token); if (!P[e].length) delete P[e]; });   // un celular, una cuenta
  // v290: la app lo vuelve a mandar cada vez que abre; si ya está primero en esta cuenta, no se reescribe.
  if (!quitar && (P0[email] || [])[0] && P0[email][0].t === token && Object.keys(P0).every(e => e === email || !P0[e].some(x => x.t === token))) return { activo: true };
  if (!quitar) { const L = P[email] || (P[email] = []); L.unshift({ t: token, d: new Date().toISOString() }); L.length = Math.min(L.length, TOKENS_POR_CUENTA_); }
  escribirJson_(d, 'push.json', P);
  avisosPreguntado_(ig, email);   // quien ya las prendió o apagó no necesita la pregunta
  return { activo: !quitar };
}
/** v293: "¿Activar notificaciones?" se pregunta una sola vez por cuenta (perfiles.json avisosPreg), en cualquier celular. */
function avisosPreguntado_(ig, email) {
  email = String(email).toLowerCase(); const p = perfiles_(ig)[email];
  if (p && !p.avisosPreg) cambiarPerfil_(ig, email, x => { x.avisosPreg = new Date().toISOString(); });
  return { ok: true };
}
/** Perfil completo, sin ningún celular registrado y sin haber preguntado nunca. */
function preguntarAvisos_(ig, email) {
  const p = perfiles_(ig)[String(email).toLowerCase()];
  return !!p && !p.avisosPreg && !(leerJson_(datos_(ig), 'push.json', {})[email] || []).length;
}

/** Qué cambió entre dos versiones de la reunión, para el texto del aviso: canciones, tonos, fecha, banda. */
function cambiosReunion_(a, r) {
  const k = x => JSON.stringify(x == null ? null : x), Q = [];
  const ids = x => (x.canciones || []).map(i => [i.id || i.titulo || i.nota || '', i.medley ? i.medley.map(m => m.id || '') : 0]);
  const ton = x => (x.canciones || []).map(i => [i.tono || '', i.medley ? i.medley.map(m => m.tono || '') : 0]);
  if (k(ids(a)) !== k(ids(r))) Q.push('canciones'); else if (k(ton(a)) !== k(ton(r))) Q.push('tonos');
  if ((a.fecha || '') !== (r.fecha || '')) Q.push('fecha');
  if (k((a.banda || []).map(x => [x.n, x.e || '', x.i])) !== k((r.banda || []).map(x => [x.n, x.e || '', x.i]))) Q.push('banda');
  return Q;
}
const ORDEN_CAMBIOS_ = { canciones: 'las canciones', tonos: 'los tonos', fecha: 'la fecha', banda: 'la banda' };
/** "Cambiaron los tonos y la fecha." */
function textoCambios_(Q) {
  const L = Object.keys(ORDEN_CAMBIOS_).filter(x => Q.includes(x)).map(x => ORDEN_CAMBIOS_[x]);
  return 'Cambiaron ' + (L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1] : L[0]) + '.';
}

/**
 * Al guardar (puro, se prueba sin red). "Te agregaron a la banda." sale ya (msgs); los demás cambios se juntan en la cola
 * por reunión y persona: cola = { rid: { t: ms del último cambio, nombre, p: { email: [qué cambió] } } }.
 * Nunca a quien hizo el cambio (actor).
 */
function planAvisos_(antes, r, actor, cola, ahora) {
  actor = String(actor || '').toLowerCase();
  const ya = new Set(cuentasEnReunion_(antes)), msgs = [], C = JSON.parse(JSON.stringify(cola || {}));
  const q = cambiosReunion_(antes, r), titulo = r.nombre || 'Reunión';
  cuentasEnReunion_(r).forEach(e => {
    if (e === actor) return;
    if (!ya.has(e)) { msgs.push({ email: e, rid: r.id, title: titulo, body: 'Te agregaron a la banda.' }); return; }
    if (!q.length) return;
    const x = C[r.id] || (C[r.id] = { t: ahora, nombre: titulo, p: {} }), L = x.p[e] || (x.p[e] = []);
    q.forEach(c => { if (!L.includes(c)) L.push(c); });
  });
  if (C[r.id] && q.length) { C[r.id].t = ahora; C[r.id].nombre = titulo; }   // cada cambio vuelve a esperar ESPERA_MIN_
  return { msgs, cola: C };
}
const ESPERA_MIN_ = 3;
/** Reuniones sin cambios hace ESPERA_MIN_ minutos: UN aviso por persona con todo lo juntado. enBanda(rid) → emails de hoy. */
function vencidos_(cola, ahora, enBanda) {
  const C = JSON.parse(JSON.stringify(cola || {})), msgs = [];
  Object.keys(C).forEach(rid => {
    const x = C[rid]; if (ahora - x.t < ESPERA_MIN_ * 60000) return;
    const hoy = new Set(enBanda(rid) || []);
    Object.keys(x.p).forEach(e => { if (hoy.has(e) && x.p[e].length) msgs.push({ email: e, rid, title: x.nombre, body: textoCambios_(x.p[e]) }); });
    delete C[rid];
  });
  return { msgs, cola: C };
}

/** Llamado al guardar una reunión: manda lo inmediato, junta el resto y programa el envío. Nunca hace fallar el guardado. */
function avisarReunion_(ig, antes, r, actor) {
  try {
    if (!(antes.banda || []).length && !(r.banda || []).length) return;
    const d = datos_(ig);
    juntar_(d, () => {   // v302: la cola, los que no llegaron y el registro se escriben juntos
      const c0 = leerJson_(d, 'pushcola.json', {}), p = planAvisos_(antes, r, actor, c0, Date.now()), c = CacheService.getScriptCache();
      if (JSON.stringify(p.cola) !== JSON.stringify(c0)) {
        // Al editar seguido, lo único que cambia es la hora del último cambio: va a la caché (escribir en el Drive es ~1 s). Si
        // se perdiera, el aviso saldría antes, nunca de menos.
        const sinHora = q => JSON.stringify(q, (k, v) => k === 't' ? 0 : v);
        if (sinHora(p.cola) !== sinHora(c0)) escribirJson_(d, 'pushcola.json', p.cola);
        else { c.put(ultimoK_(ig, r.id), String(Date.now()), 900); enCache_([{ folder: d, nombre: 'pushcola.json', s: JSON.stringify(c0) }]); }
        if (!c.get(PROGRAMADO_)) programarAvisos_();
      }
      if (p.msgs.length) enviarPush_(ig, p.msgs);
    });
  } catch (e) { console.log('avisos: ' + e.message); }
}
/** Un solo disparador: corre ESPERA_MIN_ (y un poco) después del primer cambio. v302: los cambios que siguen no lo vuelven a
 *  poner (~1 s cada vez, PROGRAMADO_): si al correr la reunión sigue cambiando, avisosPendientes se programa de nuevo. La marca
 *  vence sola a los 10 minutos por si el disparador se pierde. */
const PROGRAMADO_ = 'avisos-programados', ultimoK_ = (ig, rid) => 'ultimo-cambio:' + ig.rootId + ':' + rid;
function programarAvisos_(min) {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'avisosPendientes').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('avisosPendientes').timeBased().after(Math.round((min || ESPERA_MIN_) * 60000 + 15000)).create();
  CacheService.getScriptCache().put(PROGRAMADO_, '1', 600);
}
/** Disparador por tiempo: manda lo que ya esperó; si queda algo, se vuelve a programar. */
function avisosPendientes() { activador_('avisosPendientes', () => {
  // v302: la marca y los disparadores se sacan ANTES de leer la cola: un cambio que entre mientras tanto programa el suyo.
  let falta = 0; CacheService.getScriptCache().remove(PROGRAMADO_);
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'avisosPendientes').forEach(t => ScriptApp.deleteTrigger(t));
  Object.keys(iglesias_()).forEach(id => { try {
    const ig = iglesia_(id), d = datos_(ig), ahora = Date.now();
    const v = conLock_(() => {
      const c0 = leerJson_(d, 'pushcola.json', {}); if (!Object.keys(c0).length) return null;
      Object.keys(c0).forEach(rid => { c0[rid].t = Math.max(c0[rid].t, +CacheService.getScriptCache().get(ultimoK_(ig, rid)) || 0); });
      const R = {}; reunionesTodas_(ig).forEach(r => { R[r.id] = r; });
      const v = vencidos_(c0, ahora, rid => R[rid] && !R[rid].borrada ? cuentasEnReunion_(R[rid]) : []);
      if (Object.keys(v.cola).length !== Object.keys(c0).length) escribirJson_(d, 'pushcola.json', v.cola);
      return v;
    });
    if (!v) return;
    falta += Object.keys(v.cola).length;
    if (v.msgs.length) enviarPush_(ig, v.msgs);
  } catch (e) { console.log('avisosPendientes ' + id + ': ' + e.message); } });
  if (falta) programarAvisos_(1);
}); }

// ---------- Avisos del ensayo (v307) ----------
// Cada aviso marcado (r.ensayo.av) sale una vez a la banda de ese momento y al director. Un activador cada ENSAYO_CADA_ minutos (avisosEnsayo)
// manda los que cumplieron su hora desde la última vez. Si el activador estuvo parado, uno atrasado más de ENSAYO_TARDE_ no sale.
const ENSAYO_CADA_ = 5;   // Google acepta 1, 5, 10, 15 o 30; al cambiarlo, el próximo ensayo que se guarda pone el activador nuevo
const ENSAYO_TARDE_ = 60 * 60000, AR_ = 3 * 3600000;   // Argentina: UTC-3 todo el año
const momentoAr_ = (f, h) => Date.parse(f + 'T' + h + ':00-03:00');
/** Cuándo sale un aviso (ms). */
function momentoAviso_(e, a) {
  return a.hs ? momentoAr_(e.f, e.h) - a.hs * 3600000 : momentoAr_(e.f, a.h) - a.d * 864e5;
}
/** Los que tocan ahora (puro). s: desde cuándo cuenta; lo anterior (ya salió, o ya había pasado al cargarlo) no sale. */
function avisosQueTocan_(e, ahora) {
  if (!e || momentoAr_(e.f, e.h) <= ahora) return [];
  return (e.av || []).filter(a => { const t = momentoAviso_(e, a); return t > a.s && t <= ahora && ahora - t <= ENSAYO_TARDE_; });
}
function textoEnsayo_(r, ahora) {
  const e = r.ensayo, [y, m, d] = e.f.split('-');
  return (e.f === new Date(ahora - AR_).toISOString().slice(0, 10) ? 'Hoy' : 'El ' + DIAS_[new Date(e.f + 'T12:00:00Z').getUTCDay()].toLowerCase() + ' ' + d + '-' + m)
    + ' a las ' + e.h + ' hay ensayo para ' + r.nombre + '.';
}
/** La cuenta del director: la vinculada en Personas o, si no hay, la única con ese mismo nombre en su perfil. */
function cuentaDirector_(ig, nombre) {
  const k = clavePer_(nombre); if (!k) return '';
  const p = personasFilas_(ig).find(x => !x.borrada && x.cuenta && clavePer_(x.n) === k); if (p) return p.cuenta;
  const L = cuentasBanda_(ig).filter(x => clavePer_(x.nombre) === k); return L.length === 1 ? L[0].e : '';
}
/** Activador. Primero se anota y después se manda: si algo falla, no se repite. Dos corridas a la vez: van de a una (candado) y la
 *  segunda ve lo anotado; por si leyó la planilla antes de esperar el candado, cada aviso que salió queda también en la caché. */
function avisosEnsayo() { activador_('avisosEnsayo', () => {
  Object.keys(iglesias_()).forEach(id => { try {
    const ig = iglesia_(id), ahora = Date.now(), toca = r => !r.borrada && avisosQueTocan_(r.ensayo, ahora).length > 0;
    if (!reunionesTodas_(ig).some(toca)) return;
    const c = CacheService.getScriptCache(), kDe = (r, a) => 'ensayo-salio:' + ig.rootId + ':' + r.id + ':' + momentoAviso_(r.ensayo, a);
    conLock_(() => { SpreadsheetApp.flush(); reunionesTodas_(ig).filter(toca).forEach(r => {
      const T = avisosQueTocan_(r.ensayo, ahora); if (T.every(a => c.get(kDe(r, a)))) return;
      T.forEach(a => { a.s = ahora; });   // dos que caen juntos dicen lo mismo: sale uno
      guardarReunion_(ig, r); T.forEach(a => c.put(kDe(r, a), '1', 2 * ENSAYO_TARDE_ / 1000));
      const A = cuentasEnReunion_(r).concat(cuentaDirector_(ig, r.director)).map(x => String(x || '').toLowerCase()).filter((x, i, L) => x && L.indexOf(x) === i);
      const ttl = Math.min(86400, Math.round((momentoAr_(r.ensayo.f, r.ensayo.h) - ahora) / 1000)), body = textoEnsayo_(r, ahora);   // con el celular apagado hasta después del ensayo, tampoco llega
      if (A.length) enviarPush_(ig, A.map(email => ({ email, rid: r.id, tipo: 'ensayo', tag: 'e-' + r.id, ttl, title: 'Ensayo', body })));
    }); });
  } catch (e) { console.log('avisosEnsayo ' + id + ': ' + e.message); } });
}); }
/** Al guardar un ensayo: deja puesto el activador, uno solo y cada ENSAYO_CADA_ (Google no dice cada cuánto corre uno: se anota). */
function activarEnsayos_() {
  try { const P = PropertiesService.getScriptProperties(), L = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'avisosEnsayo');
    if (L.length === 1 && P.getProperty('ensayo-cada') === String(ENSAYO_CADA_)) return;
    L.forEach(t => ScriptApp.deleteTrigger(t));
    ScriptApp.newTrigger('avisosEnsayo').timeBased().everyMinutes(ENSAYO_CADA_).create(); P.setProperty('ensayo-cada', String(ENSAYO_CADA_)); }
  catch (e) { console.error('activarEnsayos_: ' + (e && e.message)); }
}

/** A quién avisar de Revisiones: Dueño y Administradores, sin quien hizo la acción (puro, se prueba sin red). */
function destinosRevision_(ig, actor) {
  actor = String(actor || '').toLowerCase();
  return [duenioDe_(ig)].concat(ig.admins || []).map(x => String(x || '').toLowerCase()).filter((e, i, L) => e && e !== actor && L.indexOf(e) === i);
}
/** El nombre corto de quien hizo algo, para la línea del aviso: el de su perfil, o el de Google, o el principio del email. */
function quienAviso_(ig, email, nombre) {
  let n = nombre || '';
  try { n = (conNombres_(ig, [{ email: String(email || '').toLowerCase(), nombre: n }])[0] || {}).nombre || n; } catch (e) {}
  return String(n || String(email || '').split('@')[0] || 'Alguien').trim().split(/\s+/)[0];
}
/** Aviso de Revisiones: una línea para el Dueño y los Administradores, menos quien la hizo. Nunca hace fallar la acción. */
function avisarRevision_(ig, actor, linea) {
  try {
    const a = destinosRevision_(ig, actor);
    if (a.length) enviarPush_(ig, a.map(email => ({ email, tipo: 'rev', title: 'Para revisar', body: linea })));
  } catch (e) { console.log('avisos revisiones: ' + e.message); }
}

// v290: registro de envíos (Datos/pushlog.json, los últimos PUSHLOG_MAX_): a quién, qué, respuesta de FCM y tokens borrados.
const PUSHLOG_MAX_ = 200;
function anotarPush_(d, L) {
  if (!L.length) return;
  const G = leerJson_(d, 'pushlog.json', []);
  escribirJson_(d, 'pushlog.json', L.concat(G).slice(0, PUSHLOG_MAX_));
}
/** Qué quiere decir la respuesta de FCM (para el registro y la prueba). */
function motivoFcm_(c, txt) {
  if (c === 200) return '';
  const m = (String(txt).match(/"status":\s*"(\w+)"/) || [])[1] || '';
  return m || ('HTTP ' + c);
}

/**
 * Manda los avisos por la API HTTP v1 de FCM y, después, anota: saca los tokens que FCM da por muertos (con el motivo), guarda lo que
 * no llegó y el registro. Con el candado tomado no manda: queda en la cola y devuelve [] (v335).
 * solo: manda únicamente a ese token (la prueba de un celular). Devuelve lo anotado en el registro.
 */
function enviarPush_(ig, msgs, solo) {
  if (AVISOS_) { AVISOS_.push([ig, msgs, solo]); return []; }
  return medir_('avisos', () => {
    precargar_(ig, 'avisos');
    const L = mandarFcm_(ig, msgs, solo);
    // El candado, solo para anotar: lo de cada archivo se relee ahí. Si está ocupado, lo que se estaba guardando ya quedó y no falla.
    try { conLock_(() => juntar_(datos_(ig), () => anotarEnvio_(ig, msgs, L, solo))); } catch (e) { console.error('anotarEnvio_: ' + (e && e.message)); }
    return L;
  });
}
function anotarEnvio_(ig, msgs, L, solo) {
  const d = datos_(ig), llego = {}, muertos = L.filter(x => x.muerto);
  if (muertos.length) { const P = leerJson_(d, 'push.json', {});
    muertos.forEach(x => { if (!P[x.a]) return; P[x.a] = P[x.a].filter(y => y.t !== x.muerto); if (!P[x.a].length) delete P[x.a]; });
    escribirJson_(d, 'push.json', P); }
  // v292: lo que no llegó a ningún celular de la persona (sin token, rechazado o vencido) queda guardado.
  L.forEach(x => { if (x.res === 'ok') llego[x.m] = 1; });
  if (!solo) guardarPendientes_(ig, msgs.filter((m, n) => !llego[n] && m.tipo !== 'ensayo'));   // v307: el aviso de un ensayo no se guarda para después
  L.forEach(x => { delete x.m; delete x.muerto; });
  anotarPush_(d, L);
}
const PEND_DIAS_ = 7, PEND_MAX_ = 50;
/** Avisos sin entregar (Datos/pushpend.json: { email: [aviso con f: cuándo fue] }), hasta 7 días. */
function guardarPendientes_(ig, msgs) {
  if (!msgs.length) return;
  const d = datos_(ig), Q = leerJson_(d, 'pushpend.json', {}), ahora = Date.now();
  // Los que el celular mostraría en el mismo lugar no se repiten: queda el último (las revisiones y lo de los Administradores van todas, sw.js las junta).
  const lugar = m => m.tipo === 'rev' || m.tipo === 'adm' ? '' : m.tag || (m.tipo === 'union' ? 'u-' + m.body : 'r-' + (m.rid || ''));
  msgs.forEach(m => {
    const L = Q[m.email] || [], k = lugar(m), ya = k && L.find(x => lugar(x) === k);
    const x = Object.assign({}, m, { f: m.f || new Date(ahora).toISOString() });
    if (ya && ya.body === 'Te agregaron a la banda.') return;   // dice más que "Cambiaron la banda."
    Q[m.email] = L.filter(y => y !== ya).concat(x).slice(-PEND_MAX_);
  });
  Object.keys(Q).forEach(e => { Q[e] = Q[e].filter(x => pendVive_(x, ahora)); if (!Q[e].length) delete Q[e]; });
  escribirJson_(d, 'pushpend.json', Q);
}
const pendVive_ = (x, ahora) => ahora - Date.parse(x.f) < PEND_DIAS_ * 864e5;
/** Al registrarse un celular: sale lo guardado de esa cuenta, una sola vez (se saca antes de mandar; si vuelve a fallar, queda
 *  con su fecha original). De una reunión que pasó, se borró o donde la persona ya no está, no sale. */
function entregarPendientes_(ig, email) {
  try {
    const d = datos_(ig), Q = leerJson_(d, 'pushpend.json', {}), L = Q[email]; if (!L) return;
    delete Q[email]; escribirJson_(d, 'pushpend.json', Q);
    const ahora = Date.now(), R = {}; if (L.some(m => !m.tipo && m.rid)) reunionesTodas_(ig).forEach(r => { R[r.id] = r; });
    const sirve = m => { if (!pendVive_(m, ahora)) return false; if (m.tipo || !m.rid) return true;
      const r = R[m.rid]; return !!r && !r.borrada && r.fecha >= hoyInv_() && cuentasEnReunion_(r).includes(email); };
    const M = L.filter(sirve); if (M.length) enviarPush_(ig, M);
  } catch (e) { console.log('avisos guardados: ' + e.message); }
}
/** El envío a FCM. Cada anotación lleva m: a qué aviso (posición) corresponde. */
function mandarFcm_(ig, msgs, solo) {
  const d = datos_(ig), P = leerJson_(d, 'push.json', {}), reqs = [], de = [], ahora = new Date().toISOString(), L = [];
  const base = m => Object.assign({ m: msgs.indexOf(m), f: ahora, a: m.email, tipo: m.tipo || 'reunion', txt: String(m.body || '').slice(0, 80) }, m.f ? { del: m.f } : {});   // del: estaba guardado desde
  msgs.forEach(m => {
    const T = (P[m.email] || []).filter(x => !solo || x.t === solo);
    if (!T.length) { L.push(Object.assign(base(m), { res: 'sin-token' })); return; }
    T.forEach(x => {
      de.push([m, x.t]);
      reqs.push({ url: 'https://fcm.googleapis.com/v1/projects/' + FCM_PROYECTO_ + '/messages:send', method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        payload: JSON.stringify({ message: { token: x.t, data: Object.assign({ rid: m.rid || '', tipo: m.tipo || '', tag: m.tag || '', title: m.title, body: m.body }, m.tipo === 'adm' ? { quien: m.quien, que: m.que, cancion: m.cancion } : {}),
          webpush: { headers: { Urgency: 'high', TTL: String(m.ttl || 86400) } } } }) });
    });
  });
  let tok = null;
  if (reqs.length) try { tok = tokenFcm_(); } catch (e) { de.forEach(([m, t]) => L.push(Object.assign(base(m), { tk: t.slice(-6), res: 'error', motivo: e.message }))); reqs.length = 0; }
  if (reqs.length) {
    reqs.forEach(q => { q.headers = { Authorization: 'Bearer ' + tok }; });
    let R = [];
    try { R = UrlFetchApp.fetchAll(reqs); } catch (e) { de.forEach(([m, t]) => L.push(Object.assign(base(m), { tk: t.slice(-6), res: 'error', motivo: e.message }))); }
    R.forEach((x, n) => {
      const c = x.getResponseCode(), txt = x.getContentText(), [m, t] = de[n], mot = motivoFcm_(c, txt);
      const muerto = c === 404 || (c === 400 && /UNREGISTERED|registration token/i.test(txt));
      if (!muerto && c !== 200) console.log('FCM ' + c + ': ' + txt.slice(0, 200));
      L.push(Object.assign(base(m), { tk: t.slice(-6), res: c === 200 ? 'ok' : 'error', cod: c }, mot ? { motivo: mot } : {}, muerto ? { muerto: t, borrado: 'FCM lo da por vencido (' + mot + ')' } : {}));
    });
  }
  return L;
}

/** "Enviar prueba" (v290): a ESTE celular de la cuenta. { registrado, res?, cod?, motivo?, borrado? } */
function pushPrueba_(ig, email, token) {
  token = String(token || '').trim();
  const P = leerJson_(datos_(ig), 'push.json', {});
  if (!(P[email] || []).some(x => x.t === token)) {
    conLock_(() => anotarPush_(datos_(ig), [{ f: new Date().toISOString(), a: email, tipo: 'prueba', txt: '', res: 'sin-token' }]));
    return { registrado: false };
  }
  const x = enviarPush_(ig, [{ email, tipo: 'prueba', tag: 'prueba', title: 'Cancionero', body: 'Prueba: si ves esto, las notificaciones llegan a este celular.' }], token)[0] || {};
  return { registrado: true, res: x.res, cod: x.cod || 0, motivo: x.motivo || '', borrado: !!x.borrado };
}

/** Token de acceso de la cuenta de servicio (JWT firmado RS256), guardado 50 minutos. */
function tokenFcm_() {
  const c = CacheService.getScriptCache(), hit = c.get('fcm-token'); if (hit) return hit;
  const sa = JSON.parse(PropertiesService.getScriptProperties().getProperty('FCM_SA') || 'null');
  if (!sa || !sa.private_key) throw new Error('Falta FCM_SA en las Propiedades del script.');
  const b64 = s => Utilities.base64EncodeWebSafe(s).replace(/=+$/, ''), ahora = Math.floor(Date.now() / 1000);
  const cab = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })), cue = b64(JSON.stringify({ iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: ahora, exp: ahora + 3600 }));
  const firma = Utilities.base64EncodeWebSafe(Utilities.computeRsaSha256Signature(cab + '.' + cue, sa.private_key)).replace(/=+$/, '');
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', muteHttpExceptions: true,
    payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: cab + '.' + cue + '.' + firma } });
  const j = JSON.parse(r.getContentText());
  if (!j.access_token) throw new Error('FCM: no se pudo autorizar (' + r.getResponseCode() + ').');
  c.put('fcm-token', j.access_token, 3000);
  return j.access_token;
}
