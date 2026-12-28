// v260: notificaciones en Chrome real con el sw.js de la app: el agrupado de Revisiones (pushes reales al service worker),
// la de reunión aparte, que se limpie al abrir Revisiones, y el interruptor a 375 y 412 px, claro y oscuro (motor falso, Dueño).
// Correr: node pruebas/notif.test.mjs   (CAPTURAS=carpeta para guardar las capturas del interruptor)
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, extname, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { leerSitio } from './fuentes.mjs';
import assert from 'node:assert/strict';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = createServer(async (q, r) => {
  const p = join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  try { const b = await leerSitio(p); r.writeHead(200, { 'content-type': TIPOS[extname(p)] || 'application/octet-stream' }); r.end(b); }
  catch { r.writeHead(404); r.end(); }
}).listen(0);
const PUERTO = srv.address().port;
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(Boolean);
const perfil = await mkdtemp(join(tmpdir(), 'notif-'));
const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil, '--no-first-run', '--overscroll-history-navigation=0', '--disable-features=OverscrollHistoryNavigation', 'about:blank']);
const wsUrl = await new Promise((ok, mal) => { let t = ''; ch.stderr.on('data', d => { t += d; const m = /ws:\/\/\S+/.exec(t); if (m) ok(m[0]); }); ch.on('exit', () => mal(new Error('Chrome no arrancó'))); });

const ws = new WebSocket(wsUrl); await new Promise(ok => ws.onopen = ok);
let id = 0; const esperan = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && esperan.has(m.id)) { esperan.get(m.id)(m); esperan.delete(m.id); } };
const cdp = (method, params = {}, sessionId) => new Promise(ok => { const i = ++id; esperan.set(i, ok); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { result: { targetId } } = await cdp('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId: S } } = await cdp('Target.attachToTarget', { targetId, flatten: true });
const ev = async expr => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, S); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || expr); return r.result.result.value; };
const pausa = ms => new Promise(ok => setTimeout(ok, ms));
const hasta = async (expr, ms = 8000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await pausa(100)) if (await ev(expr).catch(() => false)) return; throw new Error('no llegó: ' + expr); };



const base = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8')));
const SONGS = Array.from({ length: 60 }, (_, i) => ({ ...base[i % base.length], id: 'c' + i, titulo: 'Canción ' + String(i).padStart(2, '0') }));
const item = i => ({ id: 'c' + (i % 60), tono: 'G', quien: 'Ana' });
const REUS = [{ id: 'rl', nombre: 'Domingo largo', fecha: '2027-01-03', director: 'Ana', canciones: Array.from({ length: 30 }, (_, i) => item(i)) },
  ...Array.from({ length: 30 }, (_, i) => ({ id: 'rp' + i, nombre: 'Pasada ' + i, fecha: `2026-${String(1 + (i % 11)).padStart(2, '0')}-${String(1 + i % 27).padStart(2, '0')}`, director: 'Ana', canciones: [item(i), item(i + 1)] }))];
let CUENTAS_N = 0;   // el primer pedido, sin el aviso; los de después, con él
const motor = (a) => {
  if (a === 'todo') return { info: {}, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Ana'] };
  if (a === 'cuenta') return { email: 'd@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'L', opciones: [], instrumentos: [], google: 'L' }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: CUENTAS_N++ ? [{ id: 'a1', quien: 'Ana', que: 'cargo', titulo: 'Dos', fecha: new Date().toISOString(), leido: false }] : [], sesiones: [], borradores: [{ id: 'n-b1', titulo: 'B', interprete: '', fecha: '2026-12-20T00:00:00Z' }] };
  if (a === 'revisiones') return { cargas: [], pedidos: [], sugerencias: [], planilla: [] };
  if (a === 'misBorradores') return [{ id: 'n-b1', titulo: 'B', interprete: '', fecha: '2026-12-20T00:00:00Z' }];
  if (/^(sesiones|cuentas|avisos|pedidos|misPedidosLink|misNotas)$/.test(a)) return [];
  if (a === 'miRol') return { email: 'd@x.com', rol: 'duenio' };
  return null;
};
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }] }, S);
ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
  const q = m.params.request, u = new URL(q.url); let b = {}; try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: motor(b.a || u.searchParams.get('a')) })).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
// Recargar recién cuando la app arrancó (guardó la ruta): si no, arranca en Inicio, como al abrirla de cero.
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(400); };
const fallas = [];
const SP = process.env.CAPTURAS || '';
await cdp('ServiceWorker.enable', {}, S);
let REG = null; ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.method === 'ServiceWorker.workerRegistrationUpdated') for (const r of m.params.registrations) if (!r.isDeleted) REG = r.registrationId; });
await cdp('Browser.grantPermissions', { origin: URL0.slice(0, -1), permissions: ['notifications'] });
try {
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
  await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'duenio', exp: 9999999999 })); true`);
  await abrir('#/ajustes/avisos'); await hasta(`!!document.querySelector('#nt')`, 20000);   // v277: en Avisos y disponibilidad
  await hasta('navigator.serviceWorker.ready.then(r => !!r.active)', 20000);
  for (let i = 0; i < 50 && !REG; i++) await pausa(100);
  if (!REG) fallas.push('no se registró el service worker');
  // Interruptor: 375 y 412, claro y oscuro.
  for (const [W, oscuro] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${W}${oscuro ? ' oscuro' : ' claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: 800, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: oscuro ? 'dark' : 'light' }] }, S);
    await pausa(300);
    const r = await ev(`(() => { const l = document.querySelector('#nt label'); if (!l) return { txt: (document.querySelector('#nt') || {}).textContent || 'sin #nt' };
      l.scrollIntoView({ block: 'center' }); const b = l.getBoundingClientRect(), s = l.querySelector('input').getBoundingClientRect();
      return { t: l.querySelector('b').textContent, d: l.querySelector('small').textContent, izq: Math.round(b.left), der: Math.round(b.right), w: innerWidth, sw: Math.round(s.right), sh: Math.round(s.height), alto: Math.round(b.height), ancho: document.documentElement.scrollWidth }; })()`);
    if (r.t !== 'Notificaciones' || r.d !== 'Activar notificaciones') fallas.push(`${n}: interruptor dice ${JSON.stringify(r)}`);
    else if (r.izq < 0 || r.der > r.w || r.sw > r.w || r.ancho > r.w || r.alto > 90 || r.sh < 20) fallas.push(`${n}: interruptor mal ubicado ${JSON.stringify(r)}`);
    if (SP) { const { result: { data } } = await cdp('Page.captureScreenshot', { format: 'png' }, S); (await import('node:fs')).writeFileSync(`${SP}/notif-${W}-${oscuro ? 'oscuro' : 'claro'}.png`, Buffer.from(data, 'base64')); }
  }
  // Chrome sin ventana no guarda las notificaciones (getNotifications da siempre []): en el service worker real se
  // reemplaza solo el registro de notificaciones del navegador por uno en memoria que hace lo mismo (una por etiqueta:
  // la nueva reemplaza a la de igual tag; close la saca). La página le pregunta a ese registro por mensaje.
  const { result: { targetInfos } } = await cdp('Target.getTargets');
  const swT = targetInfos.find(t => t.type === 'service_worker' && t.url.startsWith(URL0));
  if (!swT) throw new Error('sin service worker');
  const { result: { sessionId: SW } } = await cdp('Target.attachToTarget', { targetId: swT.targetId, flatten: true });
  await cdp('Runtime.evaluate', { expression: `self.__N = [];
    self.registration.showNotification = async (title, o = {}) => { self.__N = self.__N.filter(n => !o.tag || n.tag !== o.tag); self.__N.push({ title, body: o.body || '', tag: o.tag || '', data: o.data }); };
    self.registration.getNotifications = async (f = {}) => self.__N.filter(n => !f.tag || n.tag === f.tag).map(n => Object.assign({}, n, { close: () => { self.__N = self.__N.filter(x => x.tag !== n.tag); } }));
    self.addEventListener('message', e => { const q = e.data && e.data.fakeN; if (!q) return; if (q.cerrar) self.__N = self.__N.filter(n => n.tag !== q.tag);
      e.ports[0].postMessage(self.__N.filter(n => !q.tag || n.tag === q.tag).map(n => ({ title: n.title, body: n.body, tag: n.tag, data: n.data }))); }); true` }, SW);
  const FALSO = `(() => { const pedir = q => navigator.serviceWorker.ready.then(r => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data); r.active.postMessage({ fakeN: q }, [c.port2]); }));
    ServiceWorkerRegistration.prototype.getNotifications = function (f) { return pedir({ tag: f && f.tag }).then(L => L.map(n => Object.assign(n, { close: () => pedir({ tag: n.tag, cerrar: true }) }))); }; return true; })()`;
  await ev(FALSO);
  // Un push como el de FCM, al manejador de sw.js (Chrome sin ventana corta los pushes de DevTools a los pocos segundos).
  const push = d => cdp('Runtime.evaluate', { expression: `self.dispatchEvent(new PushEvent('push', { data: ${JSON.stringify(JSON.stringify(d))} })); true` }, SW);
  // 8 avisos de Revisiones + 1 de reunión: UNA notificación de Revisiones con 8 líneas y aparte la de la reunión.
  const L = ['Juan cargó Amor sin condición', 'Juan cargó Canción 2', 'Juan cargó Canción 3', 'Juan cargó Canción 4', 'Juan cargó Canción 5', 'Juan pidió borrar Agnus Dei', 'Juan sugirió BPM de Lavado', 'Juan sugirió intérprete de Agnus Dei'];
  for (const x of L) { await push({ data: { tipo: 'rev', title: 'Para revisar', body: x, rid: '' } }); await pausa(150); }
  await push({ data: { rid: 'rl', title: 'Domingo largo', body: 'Te agregaron a la banda.' } }); await pausa(300);
  const N = await ev(`navigator.serviceWorker.ready.then(r => r.getNotifications()).then(L => L.map(n => ({ tag: n.tag, title: n.title, body: n.body })))`);
  const rev = N.filter(n => n.tag === 'rev');
  if (rev.length !== 1) fallas.push(`notificaciones de Revisiones: ${rev.length} (tenía que ser 1) ${JSON.stringify(N)}`);
  else {
    if (rev[0].title !== 'Para revisar: 8 cambios') fallas.push('título: ' + rev[0].title);
    if (JSON.stringify(rev[0].body.split('\n')) !== JSON.stringify(L.slice().reverse())) fallas.push('líneas: ' + JSON.stringify(rev[0].body));
  }
  if (N.filter(n => n.tag === 'r-rl').length !== 1) fallas.push('la de la reunión no salió aparte: ' + JSON.stringify(N));
  // Al abrir Revisiones se limpia la de Revisiones; la de la reunión queda.
  await ev(`location.hash = '#/ajustes/revisiones'; true`); await hasta(`document.body.dataset.screen === 'revisiones'`); await pausa(800);
  const N2 = await ev(`navigator.serviceWorker.ready.then(r => r.getNotifications()).then(L => L.map(n => n.tag))`);
  if (N2.includes('rev')) fallas.push('al abrir Revisiones no se limpió: ' + JSON.stringify(N2));
  if (!N2.includes('r-rl')) fallas.push('al abrir Revisiones se borró la de la reunión: ' + JSON.stringify(N2));
  // Después de limpiar, empieza de nuevo: "1 cambio".
  await push({ data: { tipo: 'rev', body: 'Ana cargó Otra' } }); await pausa(300);
  const N3 = await ev(`navigator.serviceWorker.ready.then(r => r.getNotifications({ tag: 'rev' })).then(L => L.map(n => n.title + '|' + n.body))`);
  if (JSON.stringify(N3) !== JSON.stringify(['Para revisar: 1 cambio|Ana cargó Otra'])) fallas.push('después de limpiar: ' + JSON.stringify(N3));
  // v332: lo de un Administrador, aparte de Revisiones y también junto; al abrir Avisos se limpia solo esa.
  for (const [que, cancion, body] of [['cargo', 'a', 'Ana cargó Uno'], ['cargo', 'b', 'Ana cargó Dos']]) { await push({ data: { tipo: 'adm', title: 'Cambios de Ana', body, quien: 'Ana', que, cancion } }); await pausa(150); }
  const adm = () => ev(`navigator.serviceWorker.ready.then(r => r.getNotifications()).then(L => L.filter(n => n.tag === 'adm' || n.tag === 'rev').map(n => n.tag + '|' + n.title + '|' + n.body))`);
  const A1 = await adm(); if (JSON.stringify(A1) !== JSON.stringify(['rev|Para revisar: 1 cambio|Ana cargó Otra', 'adm|Ana cargó 2 canciones|Ana cargó Dos\nAna cargó Uno'])) fallas.push('de un Administrador: ' + JSON.stringify(A1));
  // Al tocarla: la app abierta va a Avisos y pide lo nuevo (lo guardado en el celular todavía no lo tiene).
  await ev(`navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { abrirAvisos: true } })); true`);
  await hasta(`location.hash === '#/ajustes/avisos' && document.querySelector('#avs')?.textContent.includes('Ana cargó Dos')`); await pausa(500);
  const A2 = await adm(); if (JSON.stringify(A2) !== JSON.stringify(['rev|Para revisar: 1 cambio|Ana cargó Otra'])) fallas.push('al abrir Avisos: ' + JSON.stringify(A2));
  // v283: invitación con varios instrumentos: "se unió. Falta que elija…" y al elegir la reemplaza (mismo tag): queda una sola.
  // Con un instrumento, una sola. Las dos abren la banda (data.banda).
  const T = 'inv-c9-r1', inv = () => ev(`navigator.serviceWorker.ready.then(r => r.getNotifications()).then(L => L.filter(n => n.tag.startsWith('inv-')).map(n => ({ tag: n.tag, body: n.body, banda: n.data && n.data.banda })))`);
  await push({ data: { tipo: 'union', rid: 'r1', tag: T, title: 'Tu invitación', body: 'Mia se unió. Falta que elija qué va a tocar en Domingo.' } }); await pausa(300);
  let I = await inv();
  if (JSON.stringify(I) !== JSON.stringify([{ tag: T, body: 'Mia se unió. Falta que elija qué va a tocar en Domingo.', banda: true }])) fallas.push('invitación, primera: ' + JSON.stringify(I));
  await push({ data: { tipo: 'union', rid: 'r1', tag: T, title: 'Tu invitación', body: 'Mia quedó en la banda de Domingo con Voz y Piano.' } }); await pausa(300);
  I = await inv();
  if (JSON.stringify(I) !== JSON.stringify([{ tag: T, body: 'Mia quedó en la banda de Domingo con Voz y Piano.', banda: true }])) fallas.push('invitación, al elegir no reemplazó: ' + JSON.stringify(I));
  await push({ data: { tipo: 'union', rid: 'r1', tag: 'inv-c8-r1', title: 'Tu invitación', body: 'Uno se unió y quedó en la banda de Domingo con Bajo' } }); await pausa(300);
  I = await inv();
  if (I.length !== 2 || I.filter(n => n.tag === 'inv-c8-r1').length !== 1) fallas.push('invitación con un instrumento: ' + JSON.stringify(I));
  // v336: "X fue aprobada…": una notificación por canción y, con la app abierta, también el aviso adentro.
  await push({ data: { tipo: 'aprob', tag: 'ap-n-1', title: 'Cancionero', body: 'Uno fue aprobada y ya está en el cancionero' } });
  await hasta(`!document.querySelector('#toast').hidden && document.querySelector('#toast').textContent.includes('Uno fue aprobada y ya está en el cancionero')`);
  await hasta(`navigator.serviceWorker.ready.then(r => r.getNotifications({ tag: 'ap-n-1' })).then(L => L.length > 0)`).catch(() => {});
  const AP = await ev(`navigator.serviceWorker.ready.then(r => r.getNotifications({ tag: 'ap-n-1' })).then(L => L.map(n => n.title + '|' + n.body))`);
  if (JSON.stringify(AP) !== JSON.stringify(['Cancionero|Uno fue aprobada y ya está en el cancionero'])) fallas.push('aprobada: ' + JSON.stringify(AP));
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('notif: FALLA', fallas); process.exit(1); }
console.log('notif: ok (interruptor 375/412 claro/oscuro; 8 avisos de Revisiones = 1 notificación con 8 líneas, la de reunión aparte; se limpia al abrir Revisiones; invitación: la de elegir reemplaza a la pendiente)');
process.exit(0);
