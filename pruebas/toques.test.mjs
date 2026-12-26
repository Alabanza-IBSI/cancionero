// v261: un toque en la barra de abajo nunca se pierde: ni al abrir la app, ni cuando llegan datos del motor y la pantalla se
// vuelve a dibujar, ni al tocar algo en Ajustes. Antes, cada vez que se volvía a dibujar la misma pantalla corría una View
// Transition de toda la página (fundido) y, mientras duraba, los toques caían en su capa (iban a <html>) y se perdían.
// Cuadro por cuadro: en el centro de cada pestaña, document.elementFromPoint tiene que dar la pestaña; y un toque real.
// Android emulado (412 px, CPU 4×). Correr: node pruebas/toques.test.mjs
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
const perfil = await mkdtemp(join(tmpdir(), 'toques-'));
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
const motor = (a) => {
  if (a === 'todo') return { info: {}, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Ana'] };
  if (a === 'cuenta') return { email: 'd@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'L', opciones: [], instrumentos: [], google: 'L' }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [{ id: 'n-b1', titulo: 'B', interprete: '', fecha: '2026-12-20T00:00:00Z' }] };
  if (a === 'revisiones') return { cargas: [], pedidos: [], sugerencias: [], planilla: [] };
  if (a === 'misBorradores') return [{ id: 'n-b1', titulo: 'B', interprete: '', fecha: '2026-12-20T00:00:00Z' }];
  if (/^(sesiones|cuentas|avisos|pedidos|misPedidosLink|misNotas)$/.test(a)) return [];
  if (a === 'miRol') return { email: 'd@x.com', rol: 'duenio' };
  return null;
};
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }] }, S);
ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
  const q = m.params.request, u = new URL(q.url); let b = {}; try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
  if ((b.a || u.searchParams.get('a')) === 'todo' && DEMORA_TODO) await pausa(DEMORA_TODO);
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: motor(b.a || u.searchParams.get('a')) })).toString('base64') }, S); });

let DEMORA_TODO = 0;
const URL0 = `http://localhost:${PUERTO}/`;
// Recargar recién cuando la app arrancó (guardó la ruta): si no, arranca en Inicio, como al abrirla de cero.
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(400); };
const fallas = [];
const toque = (type, x, yy) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] }, S);
// Graba en cada cuadro, durante ms, si el centro de cada pestaña recibe toques.
const MIRAR = ms => `window.__h = []; (function f(t0) { t0 ??= performance.now(); const mal = [...document.querySelectorAll('[data-tab]')].filter(a => { const r = a.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !e || !a.contains(e); }).map(a => a.dataset.tab);
  window.__h.push(Math.round(performance.now() - t0) + (mal.length ? ':' + mal.join(',') + ' a ' + (() => { const a = document.querySelector('[data-tab]').getBoundingClientRect(), e = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2); return e ? e.tagName : '-'; })() : ''));
  if (performance.now() - t0 < ${ms}) requestAnimationFrame(() => f(t0)); })(); true`;
const perdidos = async () => (await ev('window.__h')).filter(x => x.includes(':'));
const tocarTab = async a => { const r = await ev(`(() => { const b = document.querySelector('[data-tab="${a}"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`); await toque('touchStart', r[0], r[1]); await pausa(40); await toque('touchEnd'); };
// Recarga y espera a que la página NUEVA muestre Inicio (con la barra de abajo).
const recargar = async () => { await ev('window.__vieja = 1; true'); await cdp('Page.reload', {}, S); await hasta(`!window.__vieja && document.body && document.body.dataset.screen === 'inicio' && !!document.querySelector('[data-tab="c"]')`, 20000); };
const sesion = `localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'duenio', exp: 9999999999 })); true`;
try {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 412, height: 800, deviceScaleFactor: 2, mobile: true }, S);
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
  await ev('localStorage.clear(); ' + sesion);
  await abrir('#/inicio'); await hasta(`document.body.dataset.screen === 'inicio' && !document.querySelector('.esq')`, 20000); await pausa(1500);
  await cdp('Emulation.setCPUThrottlingRate', { rate: 4 }, S);
  // 1. Al abrir la app (datos guardados; los del motor llegan enseguida y la pantalla se vuelve a dibujar).
  for (let k = 0; k < 3; k++) {
    await recargar();
    await ev(MIRAR(1500)); await pausa(1700);
    const p = await perdidos(); if (p.length) fallas.push(`al abrir (${k + 1}): la barra no recibía toques en ${p.length} cuadros (${p.slice(0, 3).join(' | ')})`);
  }
  // Un toque real apenas se ve Inicio: tiene que ir a Canciones.
  await recargar();
  await tocarTab('c'); await pausa(800);
  if (await ev('document.body.dataset.screen') !== 'c') fallas.push('al abrir: el toque en Canciones se perdió (sigue en ' + await ev('document.body.dataset.screen') + ')');
  // 2. Llegan datos del motor más tarde (1,5 s después de abrir): la pantalla se vuelve a dibujar.
  DEMORA_TODO = 1500;
  await ev(`history.replaceState(null, '', location.pathname + '#/inicio'); true`); await recargar();
  await ev(MIRAR(3000)); await pausa(3300);
  let p = await perdidos(); if (p.length) fallas.push(`al llegar datos del motor: la barra no recibía toques en ${p.length} cuadros (${p.slice(0, 3).join(' | ')})`);
  DEMORA_TODO = 0;
  // 3. Ajustes: tocar "Actualizar" (vuelve a pedir los datos y redibuja) y tocar la pestaña Ajustes estando en Ajustes.
  await tocarTab('ajustes'); await pausa(1000);
  for (const [n, sel] of [['Actualizar', '#refresh'], ['la pestaña Ajustes', '[data-tab="ajustes"]']]) {
    await ev('scrollTo(0, 0); true'); await pausa(300);
    const r = await ev(`(() => { const b = document.querySelector('${sel}'); b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; })()`);
    await ev(MIRAR(1500)); await toque('touchStart', r[0], r[1]); await pausa(40); await toque('touchEnd'); await pausa(1700);
    p = await perdidos(); if (p.length) fallas.push(`Ajustes, al tocar ${n}: la barra no recibía toques en ${p.length} cuadros (${p.slice(0, 3).join(' | ')})`);
  }
  // Un toque real justo después de "Actualizar": tiene que ir a Reuniones.
  const r = await ev(`(() => { const q = document.querySelector('#refresh').getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; })()`);
  await toque('touchStart', r[0], r[1]); await pausa(40); await toque('touchEnd'); await pausa(60); await tocarTab('r'); await pausa(1000);
  if (await ev('document.body.dataset.screen') !== 'r') fallas.push('Ajustes: el toque en Reuniones justo después de Actualizar se perdió');
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('toques: FALLA', fallas); process.exit(1); }
console.log('toques: ok (la barra de abajo recibe toques en todos los cuadros: al abrir, al llegar datos del motor, al tocar Actualizar y la pestaña activa en Ajustes; toques reales en el momento; Android 412, CPU 4×)');
process.exit(0);
