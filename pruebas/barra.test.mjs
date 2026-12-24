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
const perfil = await mkdtemp(join(tmpdir(), 'barra-'));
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
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: motor(b.a || u.searchParams.get('a')) })).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
// Recargar recién cuando la app arrancó (guardó la ruta): si no, arranca en Inicio, como al abrirla de cero.
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(400); };
const fallas = [];
const toque = (type, x, yy) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] }, S);
// Mide: la página no queda más ancha que el teléfono, la ventana no se corre y la barra sigue pegada abajo, entera.
const medir = async (n, cuando) => { const m = await cdp('Page.getLayoutMetrics', {}, S), v = m.result.cssVisualViewport;
  const r = await ev(`(() => { const t = document.querySelector('#tabbar'); if (!t) return { falta: location.href + ' ' + document.readyState + ' ' + document.body?.innerHTML.slice(0, 200) }; const b = t.getBoundingClientRect(); return { ancho: document.documentElement.scrollWidth, w: innerWidth, h: innerHeight, sx: scrollX, top: Math.round(b.top), bot: Math.round(b.bottom), vis: getComputedStyle(document.querySelector('#tabbar')).display }; })()`);
  if (r.falta) return fallas.push(`${n} ${cuando}: sin barra: ${r.falta}`);
  if (r.ancho > r.w + 1 || r.sx || v.pageX > 1 || v.offsetX > 1) fallas.push(`${n} ${cuando}: página más ancha (${r.ancho} > ${r.w}, scrollX ${r.sx}, ventana corrida ${v.pageX})`);
  if (r.vis === 'none' || Math.abs(r.bot - r.h) > 1) fallas.push(`${n} ${cuando}: barra fuera de lugar (abajo en ${r.bot}, pantalla ${r.h}, ${r.vis})`); };
try {
  for (const [W, oscuro] of [[375, false], [412, true], [375, true], [412, false]]) {
    const n = `${W}${oscuro ? ' oscuro' : ' claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: 800, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: oscuro ? 'dark' : 'light' }] }, S);
    await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
    await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'duenio', exp: 9999999999 })); true`);
    await abrir('#/ajustes'); await hasta(`!!document.querySelector('.ajidx')`, 20000);   // v277: Ajustes es el índice await ev('scrollTo(0, 99999); true'); await pausa(300);
    // Ajustes → Reuniones (hacia la derecha) a medio gesto, al soltar y durante el cambio; después vuelta a Ajustes.
    for (const [x0, x1, dest] of [[60, W - 40, 'r'], [W - 60, 40, 'ajustes']]) {
      await toque('touchStart', x0, 400);
      for (let i = 1; i <= 8; i++) { await toque('touchMove', x0 + (x1 - x0) * i / 8, 400 + i); await pausa(16); }
      await medir(n, 'a medio gesto'); await toque('touchEnd');
      for (const ms of [60, 120, 200, 300, 500, 900]) { await pausa(ms === 60 ? 60 : ms - [60, 120, 200, 300, 500, 900][[60, 120, 200, 300, 500, 900].indexOf(ms) - 1]); await medir(n, `${ms} ms después de soltar`); }
      if (await ev('document.body.dataset.screen') !== dest) fallas.push(`${n}: el gesto no llevó a ${dest}`);
    }
  }
} catch (e) { fallas.push(String(e.message || e)); }
finally { ch.kill(); srv.close(); try { await rm(perfil, { recursive: true, force: true }); } catch {} }
if (fallas.length) { console.log('barra: FALLA', [...new Set(fallas)].slice(0, 12)); process.exit(1); }
console.log('barra: ok (deslizar entre pantallas: la página no se ensancha y la barra de abajo no se mueve; 375/412 claro/oscuro)');
process.exit(0);
