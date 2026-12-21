// v262: el medidor (temporal) anota la posición de la lista en cada cambio de pestaña, deslizando y tocando: al empezar,
// si se movía y a qué velocidad, la guardada, la de la copia, la real después de soltar y los cambios de los 2 s siguientes
// con quién los hizo. Guarda los últimos 300 registros. Android emulado (412 px). Correr: node pruebas/medidor.test.mjs
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, extname, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = createServer(async (q, r) => {
  const p = join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  try { const b = await readFile(p); r.writeHead(200, { 'content-type': TIPOS[extname(p)] || 'application/octet-stream' }); r.end(b); }
  catch { r.writeHead(404); r.end(); }
}).listen(0);
const PUERTO = srv.address().port;
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(Boolean);
const perfil = await mkdtemp(join(tmpdir(), 'medidor-'));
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
const hasta = async (expr, ms = 8000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await pausa(100)) if (await ev(expr)) return; throw new Error('no llegó: ' + expr); };



const base = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8')));
const SONGS = Array.from({ length: 300 }, (_, i) => ({ ...base[i % base.length], id: 'c' + i, titulo: 'Canción ' + String(i).padStart(2, '0') }));
const item = i => ({ id: 'c' + (i % 300), tono: 'G', quien: 'Ana' });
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
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: motor(b.a || u.searchParams.get('a')) })).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
// Recargar recién cuando la app arrancó (guardó la ruta): si no, arranca en Inicio, como al abrirla de cero.
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(400); };
const fallas = [];
const toque = (type, x, yy) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] }, S);
const W = 412, pant = () => ev('document.body.dataset.screen');
const desl = async izq => { const a = izq ? W - 40 : 40, b = izq ? 40 : W - 40; await toque('touchStart', a, 400); for (let i = 1; i <= 6; i++) { await toque('touchMove', a + (b - a) * i / 6, 400); await pausa(16); } await toque('touchEnd'); };
const tocar = async t => { const r = await ev(`(() => { const b = document.querySelector('[data-tab="${t}"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`); await toque('touchStart', r[0], r[1]); await pausa(40); await toque('touchEnd'); };
const log = () => ev(`JSON.parse(localStorage.getItem('cancionero.medidor.log') || '[]').filter(r => r.tipo === 'pos')`);
try {
  await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: 800, deviceScaleFactor: 2, mobile: true }, S);
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
  await ev(`localStorage.clear(); localStorage.setItem('cancionero.medidor.on', '1'); true`);
  await abrir('#/canciones'); await hasta(`document.body.dataset.screen === 'c' && !document.querySelector('.esq')`, 20000); await pausa(1200);
  await ev('scrollTo(0, 5000); true'); await pausa(500);
  // 1. Deslizar Canciones → Inicio → Canciones.
  await desl(false); await pausa(3500); await desl(true); await pausa(3500);
  let L = await log();
  if (L.length !== 2) fallas.push(`deslizando: ${L.length} registros de posición (tenían que ser 2)`);
  else {
    const [ida, vuelta] = L;
    if (ida.como !== 'deslizar' || ida.de !== '#/canciones' || ida.a !== '#/inicio' || ida.y0 !== 5000 || ida.guardada !== 5000 || ida.real !== 0) fallas.push('deslizar a Inicio: ' + JSON.stringify(ida));
    if (vuelta.de !== '#/inicio' || vuelta.a !== '#/canciones' || vuelta.guardada !== 0 || vuelta.copia !== 5000 || vuelta.real !== 5000 || !Array.isArray(vuelta.cambios)) fallas.push('deslizar a Canciones: ' + JSON.stringify(vuelta));
  }
  // 2. Tocar Inicio y Canciones; el cambio que hace la app al volver queda anotado con quién lo hizo.
  await tocar('inicio'); await pausa(3000); await tocar('c'); await pausa(3000);
  L = (await log()).slice(2);
  if (L.length !== 2 || L.some(r => r.como !== 'tocar')) fallas.push('tocando: ' + JSON.stringify(L));
  else if (L[1].real !== 5000 || L[1].guardada !== 0) fallas.push('tocar Canciones: ' + JSON.stringify(L[1]));
  // 3. La lista moviéndose cuando empieza el gesto: anota la velocidad.
  await ev(`scrollBy({ top: 1500, behavior: 'smooth' }); true`); await pausa(60); await desl(false); await pausa(3500);
  const m = (await log()).pop(); if (!m || !m.vel) fallas.push('con la lista moviéndose no anotó la velocidad: ' + JSON.stringify(m));
  // 4. Un cambio de posición después de llegar (lo hace la app con scrollTo): queda anotado con quién.
  await tocar('c'); await ev(`setTimeout(() => scrollTo(0, 777), 900); true`); await pausa(3200);
  const c = (await log()).pop(); if (!c || !c.cambios.some(x => /→777 por scrollTo/.test(x))) fallas.push('no anotó el cambio posterior con quién: ' + JSON.stringify(c && c.cambios));
  const txt = await ev(`import('./js/medidor.js').then(m => m.medidorTexto())`);
  if (!/POSICIÓN deslizar #\/canciones → #\/inicio · al empezar 5000 \(quieta\) · guardada 5000 · copia 0 · real 0 a los \d+ ms/.test(txt)) fallas.push('texto del registro: ' + txt.split('\n').find(l => l.includes('POSICI')));
  // 5. Guarda los últimos 300.
  const n = await ev(`(async () => { const m = await import('./js/medidor.js'); localStorage.setItem('cancionero.medidor.log', JSON.stringify(Array.from({ length: 299 }, (_, i) => ({ tipo: 'pos', hora: '2026-01-01T00:00:00', i, cambios: [] })))); await new Promise(ok => { scrollTo(0, 300); setTimeout(ok, 300); });
    document.querySelector('[data-tab="inicio"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); location.hash = '#/inicio'; await new Promise(ok => setTimeout(ok, 6000)); const L = JSON.parse(localStorage.getItem('cancionero.medidor.log')); return [L.length, L[0].i]; })()`);
  if (n[0] !== 300) fallas.push(`guarda ${n[0]} registros (tenían que ser 300)`);
  console.log('ej:', txt.split('\n').filter(l => l.includes('POSICI')).slice(0, 2).join(' || '));
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('medidor: FALLA', fallas); process.exit(1); }
console.log('medidor: ok (posición en cada cambio de pestaña deslizando y tocando: al empezar, velocidad, guardada, copia, real y cambios con quién; últimos 300)');
process.exit(0);
