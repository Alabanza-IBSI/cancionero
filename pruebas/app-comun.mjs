// Arnés común de primer-ingreso.test.mjs e invitar.test.mjs (v281), igual al de miregistro-app: servidor local, Chrome sin
// ventana por CDP y el motor simulado (motor(a, b) → data, o { __err: { code, error } }). Google y el Compartir del celular
// son falsos: window.__gcb(cred) hace de "entrar con Google"; navigator.share anota en window.__share (o no existe si
// localStorage 'test.sinShare'); el portapapeles anota en window.__copia.
import { createServer } from 'node:http';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, extname, dirname } from 'node:path';
import { tmpdir, freemem } from 'node:os';
import { fileURLToPath } from 'node:url';
import { leerSitio } from './fuentes.mjs';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
export const FALSOS = `(() => {
  window.google = { accounts: { id: { initialize(o) { window.__gcb = o.callback; }, renderButton() {}, disableAutoSelect() {} } } };
  if (localStorage.getItem('test.sinShare')) { try { delete Navigator.prototype.share; } catch (e) {} Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); }
  else Object.defineProperty(navigator, 'share', { value: async d => { window.__share = d; }, configurable: true });
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.__copia = t; } }, configurable: true });
})();`;
export const SITIO = { cambia: (p, b) => b };   // para servir un archivo cambiado (por ejemplo, un sw.js nuevo)
export async function arrancar(motor, nombre) {
  const srv = createServer(async (q, r) => {
    const p = join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/^\/cancionero(-beta)?\//, '/').replace(/\/$/, '/index.html'));
    try { const b = await SITIO.cambia(p, await leerSitio(p)); r.writeHead(200, { 'content-type': TIPOS[extname(p)] || 'application/octet-stream' }); r.end(b); }
    catch { r.writeHead(404); r.end(); }
  }).listen(0);
  const PUERTO = srv.address().port;
  const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const perfil = await mkdtemp(join(tmpdir(), nombre + '-'));
  const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil, '--no-first-run', 'about:blank']);
  const wsUrl = await new Promise((ok, mal) => { let t = ''; ch.stderr.on('data', d => { t += d; const m = /ws:\/\/\S+/.exec(t); if (m) ok(m[0]); }); ch.on('exit', () => mal(new Error('Chrome no arrancó'))); });
  const ws = new WebSocket(wsUrl); await new Promise(ok => ws.onopen = ok);
  let id = 0; const esperan = new Map();
  // v326: si la página se cae (Chrome sin memoria), sus pedidos no contestan nunca y la prueba quedaba colgada hasta el tope, sin decir por qué.
  const caida = q => { if (!cerrando) { console.log('SE CAYÓ O SE TRABÓ ' + q + ' · memoria libre ' + (freemem() / 2 ** 30).toFixed(1) + ' GB'); ch.kill(); process.exit(1); } }; let cerrando = false;
  ws.onclose = () => caida('Chrome');
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Inspector.targetCrashed') caida('la página'); if (m.id && esperan.has(m.id)) { esperan.get(m.id)(m); esperan.delete(m.id); } };
  // v333: un pedido sin respuesta en 60 s (la página o Chrome trabados) corta la prueba y dice cuál fue; antes quedaba colgada en silencio.
  const cdp = (method, params = {}, sessionId) => new Promise(ok => { const i = ++id, t = setTimeout(() => caida(method + ' sin respuesta en 60 s: ' + String(params.expression || params.url || '').slice(0, 160)), 60000).unref();
    esperan.set(i, m => { clearTimeout(t); ok(m); }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { result: { targetId } } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId: S } } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const pausa = ms => new Promise(ok => setTimeout(ok, ms));
  const ev = async expr => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, S); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || expr); return r.result.result.value; };
  const hasta = async (expr, ms = 8000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await pausa(100)) if (await ev(expr).catch(() => false)) return; throw new Error('no llegó: ' + expr); };
  const PEDIDOS = [];
  await cdp('Page.enable', {}, S); await cdp('Inspector.enable', {}, S);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: FALSOS }, S);
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }, { urlPattern: '*gstatic.com/firebasejs/*' }] }, S);
  // v290: Firebase falso (getToken da window.__fcmTok o uno fijo y cuenta las veces en __fcmN).
  const FB = { 'firebase-app.js': 'export const initializeApp = () => ({});',
    'firebase-messaging.js': 'export const getMessaging = () => ({}); export const getToken = async () => { window.__fcmN = (window.__fcmN || 0) + 1; return window.__fcmTok || "tokFalso_aaaaaaaaaaaaaaaaaaaaaa"; }; export const deleteToken = async () => true;' };
  ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
    const q = m.params.request, u = new URL(q.url); let b = {};
    if (u.hostname.endsWith('gstatic.com')) { const f = FB[u.pathname.split('/').pop()] || '';
      cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
        body: Buffer.from(f).toString('base64') }, S); return; } try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
    const a = b.a || u.searchParams.get('a'); PEDIDOS.push({ a, b });
    const d = await motor(a, b);
    if (d && d.__corta) { cdp('Fetch.failRequest', { requestId: m.params.requestId, errorReason: 'ConnectionReset' }, S); return; }   // la respuesta se corta
    const j = d && d.__err ? { ok: false, error: d.__err.error, code: d.__err.code } : { ok: true, data: d };
    cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
      body: Buffer.from(JSON.stringify(j)).toString('base64') }, S); });
  const URL0 = `http://localhost:${PUERTO}/`;
  // Abre la app en h. Con ?inv=…: navegación nueva, como al tocar el link. Con una ruta (#/…): la app abre siempre en
  // Inicio, así que se abre, se cambia la ruta y se recarga (una recarga se queda donde estaba), como miregistro-app.
  const abrir = async h => { if (h.startsWith('#')) { await cdp('Page.navigate', { url: URL0 }, S); await pausa(800); await hasta("document.readyState === 'complete'", 20000); await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000);
      await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); } else await cdp('Page.navigate', { url: URL0 + h }, S); await pausa(400); await hasta('!!document.querySelector("#app") && document.readyState === "complete"', 15000); await ev('document.fonts.ready.then(() => true)'); await pausa(500); };
  const CAPT = process.env.CAPTURAS || '';
  const foto = async n => { if (!CAPT) return; const c = await cdp('Page.captureScreenshot', { format: 'png' }, S); await writeFile(join(CAPT, n + '.png'), Buffer.from(c.result.data, 'base64')); };
  const pantalla = async (w, osc) => { await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 812, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S); };
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }, S);
  await pantalla(375, false);
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
  const sesion = (rol, extra = {}) => ev(`localStorage.setItem('cancionero.admin', JSON.stringify(${JSON.stringify(Object.assign({ token: 's1.x', llave: true, sid: 'a', email: 'yo@x.com', nombre: 'Yo', rol: 'usuario', exp: 9999999999 }, { rol }, extra))})); true`);
  // v305: también el historial de la pestaña. Chrome guarda 50 entradas y, llena, tira las que la app agregó sin un toque (las de abajo
  // de un aviso): el atrás siguiente se iba de la app. Una pestaña de prueba junta esas 50; un celular que recién abre la app, no.
  // Borra todo lo del teléfono con la app cerrada (si no, la app abierta vuelve a guardar lo suyo al irse).
  const limpio = async () => { await cdp('Page.navigate', { url: URL0 + 'privacidad.html' }, S); await pausa(300); await cdp('Page.resetNavigationHistory', {}, S); await ev('localStorage.clear(), sessionStorage.clear(), true'); };
  const sinSesion = () => ev(`localStorage.removeItem('cancionero.admin'); localStorage.removeItem('cancionero.cta'); true`);
  const txt = s => ev(`[...document.querySelectorAll(${JSON.stringify(s)})].map(e => e.innerText.replace(/\\s+/g, ' ').trim())`);
  const cred = email => 'x.' + Buffer.from(JSON.stringify({ email, exp: 9999999999 })).toString('base64url') + '.y';
  const fin = async () => { cerrando = true; ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); };
  return { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, sinSesion, txt, cred, PEDIDOS, fin, URL0 };
}
