// v252: el borrador ya no queda pegado a "+ Cargar canción". App real en Chrome sin ventana (375 px) con un motor falso.
// Correr: node pruebas/borrpegado.test.mjs   (CHROME=ruta si Chrome no está en el lugar de siempre)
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
const perfil = await mkdtemp(join(tmpdir(), 'borrpeg-'));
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
const hasta = async (expr, ms = 8000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await pausa(100)) if (await ev(expr).catch(() => false)) return; throw new Error('no llegó: ' + expr); };


// Motor falso (v252): borradores en memoria; cada pedido llega por la red (Fetch del CDP), como pedidos separados.
const SONGS = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8'))).slice(0, 3);
const B = new Map(); let nb = 0; const pedidos = [];
const motor = (a, b) => {
  pedidos.push(a);
  if (a === 'todo') return { info: {}, canciones: SONGS, historial: [], reuniones: [], personas: [] };
  if (a === 'guardarBorrador') { const id = b.id || 'n-b' + (++nb); if (b.id && !B.has(b.id)) throw { code: 'no-existe', error: 'No existe ese borrador.' };
    B.set(id, { id, titulo: b.datos.titulo, interprete: '', fecha: new Date().toISOString(), datos: b.datos, texto: b.texto, original: b.original, app: b.app }); const { datos, texto, original, app, ...r } = B.get(id); return r; }
  if (a === 'misBorradores') { if (b.id) { if (!B.has(b.id)) throw { code: 'no-existe', error: 'No existe ese borrador.' }; return B.get(b.id); }
    return [...B.values()].map(({ datos, texto, original, app, ...r }) => r); }
  if (a === 'publicarBorrador') { if (!B.has(b.id)) throw { code: 'no-existe', error: 'No existe ese borrador.' }; B.delete(b.id); return { id: b.id, estado: 'publicada', motivo: '', cancion: null }; }
  if (a === 'miRol') return { email: 'u@x.com', rol: 'usuario' };
  return null;
};
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }] }, S);
ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
  const q = m.params.request, u = new URL(q.url); let b = {}; try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
  const a = b.a || u.searchParams.get('a'); let j;
  try { j = { ok: true, data: motor(a, b) }; } catch (x) { j = { ok: false, error: x.error || String(x), code: x.code || 'interno' }; }
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify(j)).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
const CARGA = { datos: { titulo: 'Prueba borrador', interprete: '', tono: 'G', bpm: '', link: '' }, partes: [{ id: 'p1', tipo: 'estrofa', nombre: '', texto: 'G        C        D        G\nHola que tal mundo hoy' }], modo: 'm', forma: 'armar', pegado: '', reconocido: false };
const local = () => ev(`JSON.parse(localStorage.getItem('cancionero.carga') || 'null')`);
// Recargar recién cuando la app arrancó (guardó la ruta): si no, arranca en Inicio, como al abrirla de cero.
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(300); };
const ir = async h => { await ev(`location.hash = ${JSON.stringify(h)}`); };
const fallas = [];
const ver = (n, c) => { if (!c) fallas.push(n); };
try {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 1, mobile: true }, S);
  await cdp('Page.navigate', { url: URL0 }, S); await hasta(`!!document.body`);
  await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'u@x.com', nombre: 'U', rol: 'usuario', exp: 9999999999 }));
    localStorage.setItem('cancionero.carga', ${JSON.stringify(JSON.stringify(CARGA))}); true`);
  await abrir('#/canciones/cargar' ); await hasta(`!!document.querySelector('#cg-bor')`, 20000);
  // 1. Guardar borrador.
  await ev(`document.querySelector('#cg-bor').click()`); await hasta(`JSON.parse(localStorage.getItem('cancionero.carga')).borrador === 'n-b1'`);
  // 2. "+ Cargar canción" abre una carga nueva vacía (no el borrador).
  await ir('#/canciones'); await hasta(`!!document.querySelector('#cg')`); await ev(`document.querySelector('#cg').click()`);
  await hasta(`document.body.dataset.screen === 'cargar' && !!document.querySelector('#cg-titulo')`);
  ver('+ Cargar abre vacía', await ev(`document.querySelector('#cg-titulo').value === ''`) && !(await local()).borrador);
  // 3. Se abre desde Borradores y se publica: ya no está en Borradores ni se abre como tal.
  await ir('#/canciones/borradores'); await hasta(`!!document.querySelector('[data-b="n-b1"]')`); await ev(`document.querySelector('[data-b="n-b1"]').click()`);
  await hasta(`document.body.dataset.screen === 'cargar' && document.querySelector('#cg-titulo')?.value === 'Prueba borrador'`);
  await ev(`document.querySelector('#cg-pub').click()`); await hasta(`!B_PUB_ && false || !JSON.parse(localStorage.getItem('cancionero.carga')).borrador`.replace('!B_PUB_ && false || ', ''));
  await pausa(300); ver('publicado: fuera del motor', !B.size);
  await ir('#/canciones/borradores'); await hasta(`/No tenés borradores/.test(document.querySelector('#bl')?.textContent || '')`);
  await ir('#/canciones'); await hasta(`!!document.querySelector('#cg')`); await ev(`document.querySelector('#cg').click()`);
  await hasta(`document.body.dataset.screen === 'cargar' && !!document.querySelector('#cg-titulo')`);
  ver('publicado: + Cargar abre vacía', await ev(`document.querySelector('#cg-titulo').value === ''`));
  // 4. Estado local viejo que apunta a un borrador publicado: se descarta solo.
  await ev(`localStorage.setItem('cancionero.carga', ${JSON.stringify(JSON.stringify({ ...CARGA, borrador: 'n-viejo' }))}); true`);
  await abrir('#/canciones/cargar');
  await hasta(`!JSON.parse(localStorage.getItem('cancionero.carga')).borrador && document.querySelector('#cg-titulo')?.value === ''`, 20000);
  // 5. Algo a medio escribir (sin borrador): se pregunta. "Empezar una nueva" la vacía; "Seguir" la conserva.
  for (const [boton, titulo] of [['#n', ''], ['#y', 'Prueba borrador']]) {
    await ev(`localStorage.setItem('cancionero.carga', ${JSON.stringify(JSON.stringify(CARGA))}); true`);
    await abrir('#/canciones'); await hasta(`!!document.querySelector('#cg')`, 20000);
    await ev(`document.querySelector('#cg').click()`); await hasta(`!!document.querySelector('#cg-seg ${boton}')`);
    ver('pregunta con dos opciones', await ev(`document.querySelector('#cg-seg #n').textContent === 'Empezar una nueva' && /Seguir/.test(document.querySelector('#cg-seg #y').textContent)`));
    await ev(`document.querySelector('#cg-seg ${boton}').click()`);
    await hasta(`document.body.dataset.screen === 'cargar' && document.querySelector('#cg-titulo')?.value === ${JSON.stringify(titulo)}`);
  }
  ver('pedidos separados', pedidos.filter(a => a === 'misBorradores').length >= 2 && pedidos.includes('publicarBorrador'));
} catch (e) { fallas.push(String(e.message || e)); try { console.log(pedidos, await ev(`localStorage.getItem('cancionero.admin') + ' | ' + document.body.dataset.screen + ' | ' + location.hash + ' | ' + (document.querySelector('#cg-pres')?.innerText || '') + ' // ' + (document.querySelector('#cg-tq')?.innerText || '')`)); } catch {} }
finally { ch.kill(); srv.close(); try { await rm(perfil, { recursive: true, force: true }); } catch {} }
if (fallas.length) { console.log('borrpegado: FALLA', fallas); process.exit(1); }
console.log('borrpegado: ok (guardar → + Cargar vacía → publicar → sin borrador; local viejo descartado; seguir/empezar)');
process.exit(0);
