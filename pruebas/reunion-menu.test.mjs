// v267: menú ⋯ de la reunión (v266). Con toques reales: el ⋯ abre el menú, muestra "Borrar reunión"; tocarlo pide la
// clave del director (Administrador, no Dueño); Cancelar cierra sin borrar: no sale ningún pedido "borrarReunion", la
// reunión sigue. También: Escape cierra el menú. 375 px. Correr: node pruebas/reunion-menu.test.mjs
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, extname, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { leerSitio } from './fuentes.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = createServer(async (q, r) => {
  const p = join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  try { const b = await leerSitio(p); r.writeHead(200, { 'content-type': TIPOS[extname(p)] || 'application/octet-stream' }); r.end(b); }
  catch { r.writeHead(404); r.end(); }
}).listen(0);
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const perfil = await mkdtemp(join(tmpdir(), 'rmenu-'));
const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil, '--no-first-run', 'about:blank']);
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
const SONGS = base.slice(0, 5).map((s, i) => ({ ...s, id: 'c' + i }));
const REU = { id: 'r1', nombre: 'Domingo 27-12-2026', fecha: '2027-12-27', director: 'Benito', canciones: [{ id: 'c0', tono: 'G', quien: 'Benito' }] };
const PEDIDOS = [];
const motor = a => {
  PEDIDOS.push(a);
  if (a === 'todo') return { info: {}, canciones: SONGS, historial: [], reuniones: [REU], personas: ['Benito'] };
  if (a === 'cuenta') return { email: 'd@x.com', rol: 'admin', sid: 'a', perfil: { nombre: 'L', opciones: [], instrumentos: [], google: 'L' }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [] };
  if (a === 'revisiones') return { cargas: [], pedidos: [], sugerencias: [], planilla: [] };
  if (/^(sesiones|cuentas|avisos|pedidos|misPedidosLink|misNotas|misBorradores)$/.test(a)) return [];
  if (a === 'miRol') return { email: 'd@x.com', rol: 'admin' };
  return null;
};
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }] }, S);
ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
  const q = m.params.request, u = new URL(q.url); let b = {}; try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: motor(b.a || u.searchParams.get('a')) })).toString('base64') }, S); });

// Toque real en el centro de un elemento (como el dedo).
const toque = async sel => { const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
  if (!r) throw new Error('no está: ' + sel);
  for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: r[0], y: r[1], button: 'left', clickCount: 1 }, S); await pausa(300); };
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
try {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 820, deviceScaleFactor: 2, mobile: true }, S);
  await cdp('Page.navigate', { url: `http://localhost:${srv.address().port}/` }, S); await hasta('!!document.body');
  await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000);
  await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'admin', exp: 9999999999 })); history.replaceState(null, '', location.pathname + '#/reunion/r1'); true`);
  await cdp('Page.reload', {}, S); await pausa(400); await hasta(`!!document.querySelector('[data-mode="m"], #rmas')`, 15000);
  if (await ev(`!!document.querySelector('[data-mode="m"]')`)) { await toque('[data-mode="m"]'); await hasta(`!!document.querySelector('#rmas')`); }

  ok(await ev(`!document.querySelector('.ctl #del')`), 'Borrar sigue suelto en la fila de botones');
  await toque('#rmas');
  ok(await ev(`document.querySelector('#rmas').getAttribute('aria-expanded') === 'true'`), 'el ⋯ no quedó abierto (aria-expanded)');
  const item = await ev(`(document.querySelector('.pop.menu #del') || {}).textContent || ''`);
  ok(item === 'Borrar reunión', `el menú no muestra "Borrar reunión" (dice "${item}")`);
  await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), true`); await pausa(200);
  ok(await ev(`!document.querySelector('.pop.menu')`), 'Escape no cerró el menú');

  await toque('#rmas'); await toque('.pop.menu #del');
  ok(await ev(`!document.querySelector('.pop.menu')`), 'el menú no se cerró al elegir Borrar');
  ok(await ev(`!!document.querySelector('#ask #kk')`), 'no pide la clave del director');
  await toque('#ask #cx'); await pausa(400);
  ok(await ev(`!document.querySelector('#ask #kk')`), 'Cancelar no cerró el pedido de clave');
  ok(!PEDIDOS.includes('borrarReunion'), 'se pidió borrar la reunión');
  ok(await ev(`document.body.dataset.screen !== 'r' && location.hash === '#/reunion/r1' && !!document.querySelector('.ctl #sm2')`), 'ya no está en la reunión');
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('reunion-menu: FALLA', fallas); process.exit(1); }
console.log('reunion-menu: ok (⋯ abre "Borrar reunión", Escape cierra, pide la clave, Cancelar no borra)');
process.exit(0);
