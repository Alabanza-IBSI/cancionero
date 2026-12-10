// ---------- Notificaciones en el celular (fase 5, v185) ----------
// La app se suscribe con Firebase (FCM) y manda su token; el motor lo guarda por cuenta en Datos/push.json.
// Al editar una reunión: aviso a quien entra a la banda, y a la banda (con cuenta) cuando cambian canciones, tonos,
// fecha o banda. Nunca a quien hizo el cambio. Agrupado: a cada persona, como mucho un aviso de "cambios" por reunión
// cada AGRUPAR_MIN minutos (el primero sale enseguida; los siguientes de esa racha no).
// La clave privada de la cuenta de servicio está en Propiedades del script: FCM_SA (JSON). Nunca en el código.
const FCM_PROYECTO_ = 'cancionero-516004';
const AGRUPAR_MIN_ = 10, TOKENS_POR_CUENTA_ = 6;

/** Guarda (o saca, con quitar) el token de este celular para la cuenta. */
function guardarTokenPush_(ig, email, token, quitar) {
  token = String(token || '').trim();
  if (!/^[\w:.\-]{20,400}$/.test(token)) throw apiError_('Token de aviso inválido.', 'formato');
  const d = datos_(ig), P = leerJson_(d, 'push.json', {});
  Object.keys(P).forEach(e => { P[e] = P[e].filter(x => x.t !== token); if (!P[e].length) delete P[e]; });   // un celular, una cuenta
  if (!quitar) { const L = P[email] || (P[email] = []); L.unshift({ t: token, d: new Date().toISOString() }); L.length = Math.min(L.length, TOKENS_POR_CUENTA_); }
  escribirJson_(d, 'push.json', P);
  return { activo: !quitar };
}

/** Qué cambió entre dos versiones de la reunión, para el texto del aviso. */
function cambiosReunion_(a, r) {
  const k = x => JSON.stringify(x == null ? null : x), Q = [];
  const cs = x => (x.canciones || []).map(i => [i.id || i.titulo || i.nota || '', i.tono || '', i.medley ? i.medley.map(m => [m.id || '', m.tono || '']) : 0]);
  if (k(cs(a)) !== k(cs(r))) Q.push('canciones');
  if ((a.fecha || '') !== (r.fecha || '')) Q.push('fecha');
  if (k((a.banda || []).map(x => [x.n, x.e || '', x.i])) !== k((r.banda || []).map(x => [x.n, x.e || '', x.i]))) Q.push('banda');
  return Q;
}

/**
 * A quién avisar y con qué texto (puro, se prueba sin red). env: { "rid|email": ms del último aviso de cambios }.
 * Devuelve { msgs: [{ email, title, body, rid }], env }.
 */
function planAvisos_(antes, r, actor, env, ahora) {
  actor = String(actor || '').toLowerCase();
  const ya = new Set(cuentasEnReunion_(antes)), hoy = cuentasEnReunion_(r), msgs = [], E = Object.assign({}, env);
  const q = cambiosReunion_(antes, r), titulo = r.nombre || 'Reunión';
  hoy.forEach(e => {
    if (e === actor) return;
    const key = r.id + '|' + e;
    if (!ya.has(e)) { msgs.push({ email: e, rid: r.id, title: titulo, body: 'Te agregaron a la banda.' }); E[key] = ahora; return; }
    if (!q.length || (E[key] && ahora - E[key] < AGRUPAR_MIN_ * 60000)) return;
    const que = q.join(', ').replace(/, ([^,]*)$/, ' y $1');
    msgs.push({ email: e, rid: r.id, title: titulo, body: 'Cambiaron ' + que.replace('canciones', 'las canciones').replace('fecha', 'la fecha').replace('banda', 'la banda') + '.' });
    E[key] = ahora;
  });
  Object.keys(E).forEach(k => { if (ahora - E[k] > 86400000) delete E[k]; });   // no crece para siempre
  return { msgs, env: E };
}

/** Llamado al guardar una reunión: arma los avisos y los manda. Nunca hace fallar el guardado. */
function avisarReunion_(ig, antes, r, actor) {
  try {
    if (!(antes.banda || []).length && !(r.banda || []).length) return;
    const d = datos_(ig), p = planAvisos_(antes, r, actor, leerJson_(d, 'pushenv.json', {}), Date.now());
    if (!p.msgs.length) return;
    escribirJson_(d, 'pushenv.json', p.env);
    enviarPush_(ig, p.msgs);
  } catch (e) { console.log('avisos: ' + e.message); }
}

/** Manda los avisos por la API HTTP v1 de FCM; saca los tokens que FCM da por muertos. */
function enviarPush_(ig, msgs) {
  const d = datos_(ig), P = leerJson_(d, 'push.json', {}), reqs = [], de = [];
  msgs.forEach(m => (P[m.email] || []).forEach(x => {
    de.push([m.email, x.t]);
    reqs.push({ url: 'https://fcm.googleapis.com/v1/projects/' + FCM_PROYECTO_ + '/messages:send', method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ message: { token: x.t, data: { rid: m.rid, title: m.title, body: m.body },
        webpush: { headers: { Urgency: 'high', TTL: '86400' } } } }) });
  }));
  if (!reqs.length) return 0;
  const tok = tokenFcm_();
  reqs.forEach(q => { q.headers = { Authorization: 'Bearer ' + tok }; });
  const R = UrlFetchApp.fetchAll(reqs);
  let muertos = 0;
  R.forEach((x, n) => { const c = x.getResponseCode(); if (c === 404 || (c === 400 && /UNREGISTERED|registration token/i.test(x.getContentText()))) {
    const [e, t] = de[n]; P[e] = (P[e] || []).filter(y => y.t !== t); if (!P[e].length) delete P[e]; muertos++; }
    else if (c !== 200) console.log('FCM ' + c + ': ' + x.getContentText().slice(0, 200)); });
  if (muertos) escribirJson_(d, 'push.json', P);
  return R.length;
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
