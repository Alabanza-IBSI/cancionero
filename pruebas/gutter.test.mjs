// v268: en la compu (barras de desplazamiento clásicas) el ancho útil no cambia entre pantallas largas y cortas: html
// reserva siempre el lugar de la barra (scrollbar-gutter: stable). A 1280 px, la X de cada botón de la barra de abajo y
// del título es la misma en Inicio, Canciones (larga), Reuniones (corta) y Ajustes (diferencia 0 px).
// Correr: node pruebas/gutter.test.mjs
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
const perfil = await mkdtemp(join(tmpdir(), 'encab-'));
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
const SONGS = Array.from({ length: 300 }, (_, i) => ({ ...base[i % base.length], id: 'c' + i, titulo: 'Canción ' + String(i).padStart(2, '0') }));
Object.assign(SONGS[0], { titulo: 'Autoridad', interprete: 'Elevation Worship', tono: 'C', bpm: 72, tonoOriginal: 'D', link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' });
Object.assign(SONGS[1], { titulo: 'Larga', interprete: 'Hillsong Young & Free con Elevation Worship y Maverick City Music', tono: 'Bb', bpm: 140, link: '' });
const item = i => ({ id: 'c' + (i % 300), tono: 'G', quien: 'Ana' });
const REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2027-01-03', director: 'Ana', canciones: [item(0), item(1)] }];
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
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: motor(b.a || u.searchParams.get('a')) })).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
// Recargar recién cuando la app arrancó (guardó la ruta): si no, arranca en Inicio, como al abrirla de cero.
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(400); };
const fallas = [];
try {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, S);
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
  const X = {};
  for (const [n, h] of [['inicio', '#/inicio'], ['canciones', '#/canciones'], ['reuniones', '#/reuniones'], ['ajustes', '#/ajustes']]) {
    await abrir(h); await hasta(`document.body.dataset.screen && !document.querySelector('.esq') && !!document.querySelector('#app .title, .top h1')`, 20000); await pausa(500);
    X[n] = await ev(`(() => { const t = document.querySelector('#app .title') || document.querySelector('.top h1');
      return { titulo: t.getBoundingClientRect().x, barra: [...document.querySelectorAll('#tabbar a')].map(a => a.getBoundingClientRect().x), largo: document.documentElement.scrollHeight > innerHeight,
        util: document.documentElement.clientWidth }; })()`);
  }
  console.log(JSON.stringify(X));
  if (!X.canciones.largo || X.reuniones.largo) fallas.push('la prueba necesita Canciones larga y Reuniones corta');
  for (const n of ['canciones', 'reuniones', 'ajustes']) {
    if (X[n].titulo !== X.inicio.titulo) fallas.push(`${n}: el título está en x=${X[n].titulo}, en Inicio en x=${X.inicio.titulo}`);
    X[n].barra.forEach((x, i) => { if (x !== X.inicio.barra[i]) fallas.push(`${n}: botón ${i + 1} de la barra en x=${x}, en Inicio en x=${X.inicio.barra[i]}`); });
  }
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('gutter: FALLA', fallas); process.exit(1); }
console.log('gutter: ok (1280 px: título y barra de abajo en la misma X en Inicio, Canciones, Reuniones y Ajustes)');
process.exit(0);
