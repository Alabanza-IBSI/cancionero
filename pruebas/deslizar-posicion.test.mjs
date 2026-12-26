// v262: deslizar entre Canciones e Inicio deja Canciones EXACTAMENTE donde estaba (igual que tocar la pestaña), vuelta tras
// vuelta: 10 vueltas por posición (arriba, en el medio, en la E, al final), cada una ida a Inicio y vuelta deslizando.
// En la mitad de las vueltas la lista todavía se está deslizando (impulso de un fling) cuando el dedo empieza el gesto.
// Falla con 1 px de diferencia. Android emulado (412 px), gestos táctiles reales, CPU 6×. Correr: node pruebas/deslizar-posicion.test.mjs
// v254: al volver (flecha o atrás del celular) cada pantalla queda donde estaba; ir a una nueva empieza arriba.
// App real en Chrome sin ventana a 375 y 412 px reales, claro y oscuro, con un motor falso (sesión de Dueño).
// Correr: node pruebas/volver.test.mjs   (CHROME=ruta si Chrome no está en el lugar de siempre)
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
const perfil = await mkdtemp(join(tmpdir(), 'deslpos-'));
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
const W = 412;
const y = () => ev('Math.round(scrollY)'), pant = () => ev('document.body.dataset.screen');
const hastaPant = async p => { for (let t = 0; t < 80 && await pant() !== p; t++) await pausa(25); };
const libre = async () => { for (let t = 0; t < 120 && await ev('!!document.querySelector(".swpane")'); t++) await pausa(25); };
// Devuelve la posición de la lista apenas el gesto queda de costado (desde ahí la lista queda quieta bajo el dedo).
const fling = async dy => { const a = dy > 0 ? 650 : 200; await toque('touchStart', 200, a); for (let i = 1; i <= 4; i++) { await toque('touchMove', 200, a - dy * i / 4); await pausa(8); } await toque('touchEnd'); await pausa(60); };
const desl = async izq => { const a = izq ? W - 40 : 40, b = izq ? 40 : W - 40; let y1; await toque('touchStart', a, 400); for (let i = 1; i <= 6; i++) { await toque('touchMove', a + (b - a) * i / 6, 400 + 8 * i / 6); if (i === 1) y1 = await y(); await pausa(16); } await toque('touchEnd'); return y1; };
try {
  await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: 800, deviceScaleFactor: 2, mobile: true }, S);
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
  await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'duenio', exp: 9999999999 })); true`);
  await abrir('#/inicio'); await hasta(`document.body.dataset.screen === 'inicio' && !document.querySelector('.esq')`, 20000); await pausa(1000);
  await cdp('Emulation.setCPUThrottlingRate', { rate: 6 }, S);
  await ev(`document.querySelector('[data-tab="c"]').click(); true`); await hastaPant('c'); await pausa(1500);
  const E = await ev(`(() => { const li = [...document.querySelectorAll('#res [data-id]')].find(x => /^E/i.test(x.textContent.trim())); return li ? Math.round(li.getBoundingClientRect().top + scrollY - 120) : 9300; })()`);
  for (const [nom, pos] of [['arriba', 0], ['en el medio', 5000], ['en la E', E], ['al final', 1e7]]) {
    await ev(`scrollTo(0, ${pos}); true`); await pausa(700);
    for (let k = 0; k < 10; k++) {
      const imp = k % 2 ? (nom === 'al final' ? -300 : 300) : 0;
      if (imp) await fling(imp);   // la lista queda deslizándose cuando empieza el gesto
      const y0 = await desl(false); await libre(); await hastaPant('inicio');
      if (await pant() !== 'inicio') { fallas.push(`${nom}, vuelta ${k + 1}: no llegó a Inicio`); break; }
      await desl(true); await libre(); await hastaPant('c'); await pausa(400);
      const y2 = await y();
      if (y2 !== y0) fallas.push(`${nom}, vuelta ${k + 1}${imp ? ' (con impulso)' : ''}: estaba en ${y0} y volvió en ${y2}`);
      await pausa(800); const y3 = await y(); if (y3 !== y0) fallas.push(`${nom}, vuelta ${k + 1}: después se movió a ${y3} (estaba en ${y0})`);
    }
  }
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('deslizar-posicion: FALLA', fallas.slice(0, 15)); process.exit(1); }
console.log('deslizar-posicion: ok (Canciones ↔ Inicio deslizando, 10 vueltas desde arriba, el medio, la E y el final, con y sin impulso: siempre el mismo píxel; Android 412, CPU 6×)');
process.exit(0);
