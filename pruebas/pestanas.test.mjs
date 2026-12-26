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
const perfil = await mkdtemp(join(tmpdir(), 'pestanas-'));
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
const toque = (type, x, yy) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] }, S);
// Página aparte para decodificar los cuadros: cada imagen se achica a 48 columnas y se pasa a grises.
const { result: { targetId: T2 } } = await cdp('Target.createTarget', { url: 'about:blank', background: true });
await cdp('Target.activateTarget', { targetId });
const { result: { sessionId: S2 } } = await cdp('Target.attachToTarget', { targetId: T2, flatten: true });
const grises = async (b64s, recorte) => { const r = await cdp('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `Promise.all(${JSON.stringify(b64s)}.map(b => new Promise(ok => { const i = new Image(); i.onload = () => {
  const W = 48, H = Math.round(48 * ${recorte} * i.height / i.width / ${recorte}) , c = new OffscreenCanvas(W, Math.round(W * i.height * ${recorte} / i.width)), x = c.getContext('2d');
  x.drawImage(i, 0, 0, i.width, i.height * ${recorte}, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data, g = [];
  for (let k = 0; k < d.length; k += 4) g.push((d[k] + d[k + 1] + d[k + 2]) / 3); ok(g); }; i.src = 'data:image/jpeg;base64,' + b; })))` }, S2);
  if (r.result.exceptionDetails) throw new Error('grises: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
const dif = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
const plano = a => { const m = a.reduce((s, v) => s + v, 0) / a.length; return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length) < 3; };
let cuadros = [];
// Grabación de Chrome (Tracing, categoría screenshot): un cuadro por cada cuadro que se dibuja, no muestras.
let traza = null, marca = 0, suelta = 0;
ws.addEventListener('message', e => { const m = JSON.parse(e.data);
  if (m.method === 'Tracing.dataCollected') for (const x of m.params.value) { if (x.name === 'Screenshot' && x.args?.snapshot) cuadros.push({ d: x.args.snapshot, t: x.ts / 1e6 }); if (x.name === 'accion') marca = x.ts / 1e6; if (x.name === 'suelta') suelta = x.ts / 1e6; }
  if (m.method === 'Tracing.tracingComplete' && traza) traza(); });
const foto = async () => (await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 70 }, S)).result.data;
const fallas = [], res = [], TIEMPOS = [];
const TABS = { inicio: 0, c: 1, r: 2, ajustes: 3 };
async function cambio(n, de, a, modo, W) {
  const RECORTE = 0.9;   // sin la barra de abajo (fija; solo cambia la pestaña marcada)
  await pausa(400); const viejo = await foto(); const y0 = await ev('Math.round(scrollY)');
  cuadros = []; marca = 0; suelta = 0; await cdp('Tracing.start', { categories: '-*,disabled-by-default-devtools.screenshot,blink.user_timing', transferMode: 'ReportEvents' }, S); await pausa(200);
  // Un cuadro de la vieja quieta para la grabación: un cambio invisible en la barra de abajo (fuera de lo que se compara).
  await ev(`new Promise(ok => { const b = document.querySelector('#tabbar'); b.style.outline = '1px solid transparent'; requestAnimationFrame(() => requestAnimationFrame(() => { b.style.outline = ''; requestAnimationFrame(() => requestAnimationFrame(ok)); })); })`); await pausa(200); await ev("performance.mark('accion'); true");
  const t0 = Date.now();
  if (modo === 'tocar') await ev(`document.querySelector('[data-tab="${a}"]').click(); true`);
  else { const izq = TABS[a] > TABS[de], x0 = izq ? W - 50 : 50, x1 = izq ? 50 : W - 50; await toque('touchStart', x0, 450); for (let i = 1; i <= 8; i++) { await toque('touchMove', x0 + (x1 - x0) * i / 8, 450); await pausa(16); } await ev("performance.mark('suelta'); true"); await toque('touchEnd'); }
  await pausa(2500); await new Promise(ok => { traza = ok; cdp('Tracing.end', {}, S); }); traza = null; cuadros.sort((a, b) => a.t - b.t);
  const nuevo = await foto(), pant = await ev('document.body.dataset.screen');
  const nom = `${n} ${modo} ${de}→${a}`;
  if (pant !== a) { fallas.push(`${nom}: quedó en ${pant}`); return; }
  // Referencias de la misma grabación: la vieja = el último cuadro antes de actuar; la nueva = el último de todos.
  const nAntes = marca ? cuadros.filter(c => c.t <= marca).length || 1 : 1;
  if (cuadros.length <= nAntes) { fallas.push(`${nom}: sin cuadros grabados (${cuadros.length}, antes ${nAntes})`); return; }
  cuadros.splice(0, nAntes - 1);
  const gs = await grises(cuadros.map(c => c.d), RECORTE), gv = gs[0], gn = gs[gs.length - 1];
  if (dif(gv, gn) < 4) { fallas.push(`${nom}: la vieja y la nueva se ven iguales (no se puede medir)`); return; }
  // Cada cuadro: V (la vieja quieta), N (la nueva quieta), M (moviéndose: mezcla), B (en blanco).
  // Igual a una = mucho más cerca de esa que de la otra (los cuadros de la grabación tienen otra compresión que las fotos).
  const D = dif(gv, gn), tipo = g => { const a = dif(g, gv), b = dif(g, gn); return plano(g) ? 'B' : b < D * .12 && b < a ? 'N' : a < D * .12 && a < b ? 'V' : 'M'; };
  const seq = gs.map(tipo); const s = seq.join('').replace(/(.)\1+/g, (m, c) => c + m.length).replace(/(\D)(?=\D|$)/g, '$11');
  let empezo = false, llego = false, mal = '';
  seq.forEach((k, i) => { if (k === 'B') mal ||= 'cuadro en blanco'; if (k !== 'V') empezo = true; else if (empezo) mal ||= 'volvió a verse la vieja'; if (k === 'N') llego = true; else if (llego && k !== 'N') mal ||= 'se movió después de llegar (salto o flash)'; });
  if (!llego) mal ||= 'nunca quedó quieta la nueva';
  // Tiempo: desde el toque (o desde que se suelta el dedo, al deslizar) hasta el primer cuadro con la nueva completa y quieta.
  const iN = seq.indexOf('N'), ms = iN > 0 ? Math.round((cuadros[iN].t - (suelta || marca)) * 1000) : 0;
  // Solo informativo: los cuadros de la grabación llegan espaciados con CPU 6× (el tiempo real se mide con Event Timing).
  TIEMPOS.push(`${nom} ${ms}`);
  console.log(`${nom}: ${s} (${cuadros.length} cuadros, quieta a los ${ms} ms${mal ? ', ' + mal : ''}) y ${await ev('Math.round(scrollY)')}`);
  if (mal) fallas.push(`${nom}: ${mal} [${s}]`);
  return y0;
}
try {
  for (const [W, H, oscuro] of [[412, 915, false], [375, 812, true]]) {
    const n = `${W}${oscuro ? ' oscuro' : ' claro'}`;
    await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }, S);
    await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: oscuro ? 'dark' : 'light' }] }, S);
    await cdp('Emulation.setCPUThrottlingRate', { rate: 1 }, S);
    await cdp('Emulation.setFocusEmulationEnabled', { enabled: true }, S); await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
    await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'duenio', exp: 9999999999 })); true`);
    await abrir('#/inicio'); await hasta(`document.body.dataset.screen === 'inicio' && !document.querySelector('.esq')`, 20000); await pausa(2000);
    await cdp('Emulation.setCPUThrottlingRate', { rate: 6 }, S);
    // Tocando: ida y vuelta por las 4; Canciones queda bajada en 2000 y Ajustes en 300 (posiciones a respetar).
    const pos = { inicio: 0, c: 0, r: 0, ajustes: 0 };
    const ruta = [['inicio', 'c'], ['c', 'r'], ['r', 'ajustes'], ['ajustes', 'r'], ['r', 'c'], ['c', 'inicio']];
    const lejos = [['inicio', 'r'], ['r', 'inicio'], ['inicio', 'ajustes'], ['ajustes', 'inicio'], ['inicio', 'c'], ['c', 'ajustes'], ['ajustes', 'c'], ['c', 'inicio']];
    for (const [modo, lista] of [['tocar', ruta], ['tocar', lejos], ['deslizar', ruta]]) for (const [de, a] of lista) {
      if (await ev('document.body.dataset.screen') !== de) { pos[await ev('document.body.dataset.screen')] = await ev('Math.round(scrollY)'); await ev(`document.querySelector('[data-tab="${de}"]').click(); true`); await pausa(1200); }
      if (de === 'c' && modo === 'tocar' && a === 'r') { await ev('scrollTo(0, 2000); true'); await pausa(500); }
      if (de === 'ajustes' && modo === 'tocar') { await ev('scrollTo(0, 300); true'); await pausa(500); }
      pos[de] = await ev('Math.round(scrollY)');
      await cambio(n, de, a, modo, W);
      const y = await ev('Math.round(scrollY)'); if (Math.abs(y - pos[a]) > 2) fallas.push(`${n} ${modo} ${de}→${a}: posición ${y}, la había dejado en ${pos[a]}`);
    }
  }
} catch (e) { fallas.push(String(e.stack || e)); }
finally { ch.kill(); srv.close(); try { await rm(perfil, { recursive: true, force: true }); } catch {} }

if (fallas.length) { console.log('pestanas: FALLA', [...new Set(fallas)].slice(0, 20)); process.exit(1); }
console.log('pestanas: ok (Android emulado, CPU 6×, toques y gestos táctiles, cuadro por cuadro: Inicio↔Canciones↔Reuniones↔Ajustes tocando y deslizando; 412 claro, 375 oscuro)');
process.exit(0);
