// v276: ficha de la canción, recuadro "Última vez / Tono por persona". Cerrado: solo "Ver tonos por persona" (ninguna persona
// a la vista). Abierto: la lista (la más reciente primero) con nombre, tono y fecha en columnas alineadas, un renglón cada una,
// y "Cerrar" al final; al cerrar, "Ver tonos por persona" queda en el mismo lugar de la pantalla (±1 px). Canción sin
// registro: sin recuadro (v279). Registro sin personas: fecha y tono, sin nombre. El recuadro cerrado mide lo mismo antes de
// abrir y después de cerrar (el hueco anti-salto va al final de la página). Ningún "sin registrar quién" ni "Todavía no se hizo". Sin líneas sueltas. A 360, 375 y 412 px, claro y oscuro, con toques reales. CAPTURAS=<carpeta>; SOLOFOTOS=1.
// Correr: node pruebas/ficha-tonos.test.mjs
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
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
const perfil = await mkdtemp(join(tmpdir(), 'dlg-'));
const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil, '--no-first-run', '--overscroll-history-navigation=0', '--disable-features=OverscrollHistoryNavigation', 'about:blank']);
const wsUrl = await new Promise((ok, mal) => { let t = ''; ch.stderr.on('data', d => { t += d; const m = /ws:\/\/\S+/.exec(t); if (m) ok(m[0]); }); ch.on('exit', () => mal(new Error('Chrome no arrancó'))); });

const ws = new WebSocket(wsUrl); await new Promise(ok => ws.onopen = ok);
let id = 0; const esperan = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && esperan.has(m.id)) { esperan.get(m.id)(m); esperan.delete(m.id); } };
const cdp = (method, params = {}, sessionId) => new Promise(ok => { const i = ++id; esperan.set(i, ok); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { result: { targetId } } = await cdp('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId: S } } = await cdp('Target.attachToTarget', { targetId, flatten: true });
const pausa = ms => new Promise(ok => setTimeout(ok, ms));
const hasta = async (expr, ms = 8000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await pausa(100)) if (await ev(expr).catch(() => false)) return; throw new Error('no llegó: ' + expr); };
const ev = async expr => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, S); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || expr); return r.result.result.value; };

const base = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8')));
const SONGS = base.slice(0, 20).map((s, i) => ({ ...s, id: 'c' + i })).concat({ ...base[0], id: 'c3', titulo: 'Amor sin condición', grupo: undefined });
// c0: 8 personas (una con nombre largo, y Feli en dos tonos: va el de la última vez); c1: 2; c2: nunca se hizo.
const LARGO = 'María de los Ángeles Fernández Etcheverry';
const HIST = [['2026-01-11', 'Feli', 'G'], ['2026-12-13', 'Feli', 'Bb'], ['2026-11-02', 'Ramona', 'A'], ['2026-10-05', 'Benito', 'C'], ['2026-09-07', 'Celia', 'D'],
  ['2026-08-03', 'Elio', 'E'], ['2026-07-06', 'Vilma', 'F#'], ['2026-06-01', 'Karen', 'Eb'], ['2026-05-04', LARGO, 'Ab']].map(([f, q, t]) => ({ f, id: 'c0', t, q }))
  .concat([{ f: '2026-12-06', id: 'c1', t: 'D', q: 'Celia' }, { f: '2026-04-05', id: 'c1', t: 'E', q: 'Elio' }])
  .concat([{ f: '2026-04-12', id: 'c3', t: 'F', q: '' }, { f: '2026-02-01', id: 'c3', t: 'G', q: '' }]);   // c3: Registro sin personas
const ORDEN0 = ['Feli', 'Ramona', 'Benito', 'Celia', 'Elio', 'Vilma', 'Karen', LARGO];
const motor = a => {
  if (a === 'todo') return { info: {}, canciones: SONGS, historial: HIST, reuniones: [], personas: ['Feli', 'Ramona', 'Benito', 'Celia', 'Elio', 'Vilma', 'Karen', LARGO] };
  if (/^(sesiones|cuentas|avisos|pedidos|misPedidosLink|misNotas|misBorradores)$/.test(a)) return [];
  return null;
};
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }] }, S);
ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
  const q = m.params.request, u = new URL(q.url); let b = {}; try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: motor(b.a || u.searchParams.get('a')) })).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(500); await ev('document.fonts.ready.then(() => true)'); };   // con las letras ya cargadas: si no, el renglón se corre 2 px mientras se mide
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const CAPT = process.env.CAPTURAS || '', SOLO = !!process.env.SOLOFOTOS;
const foto = async nombre => { if (!CAPT) return; await ev(`(document.querySelector('.hist') || document.body).scrollIntoView({ block: 'center' }), true`); await pausa(200);
  const c = await cdp('Page.captureScreenshot', { format: 'png' }, S); await writeFile(join(CAPT, nombre + '.png'), Buffer.from(c.result.data, 'base64')); };
// Toque real en el centro de un elemento que ya está a la vista (no se desplaza nada).
const tocar = async sel => { const p = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (!p) throw new Error('no está: ' + sel);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] }, S); await pausa(60);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(400); };
const ALTO = `Math.round(document.querySelector('.hist').getBoundingClientRect().height * 10) / 10`;
const PROHIBIDOS = /sin registrar qui|todav[ií]a no se hizo/i;
const top = sel => ev(`Math.round(document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().top * 10) / 10`);
// Personas visibles en el recuadro y líneas divisorias dentro de él.
const VISTAS = `[...document.querySelectorAll('.hist .ppn')].filter(e => e.checkVisibility()).length`;
const LINEAS = `[...document.querySelectorAll('.hist *')].filter(e => e.checkVisibility() && (parseFloat(getComputedStyle(e).borderTopWidth) || parseFloat(getComputedStyle(e).borderBottomWidth))).filter(e => !e.matches('button, .elegir, input')).length`;
const LISTA = `(() => { const L = [...document.querySelectorAll('.hist .ppl li')], r = e => e.getBoundingClientRect(), lh = e => parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) * 1.4;
  const F = L.map(li => { const [n, t, f] = li.children; return { n: n.textContent, t: t.textContent, f: f.textContent, nr: r(n), tr: r(t), fr: r(f), corta: n.scrollWidth > n.clientWidth, alto: [n, t, f].every(e => r(e).height <= lh(e) * 1.3) }; });
  return { nombres: F.map(x => x.n), tonos: F.map(x => x.t), fechas: F.map(x => x.f), unRenglon: F.every(x => x.alto), tonoDer: new Set(F.map(x => Math.round(x.tr.right))).size, fechaIzq: new Set(F.map(x => Math.round(x.fr.left))).size,
    noPisa: F.every(x => x.nr.right <= x.tr.left + 0.5 && x.tr.right <= x.fr.left + 0.5), cortaLargo: F.filter(x => x.corta).map(x => x.n), sale: document.documentElement.scrollWidth > innerWidth,
    alto44: [...document.querySelectorAll('.hist .pplk')].filter(e => e.checkVisibility()).every(e => r(e).height >= 44) }; })()`;
try {
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body'); await ev('localStorage.clear(), true');
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }, S);
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[360, false], [360, true], [375, false], [375, true], [412, false], [412, true]]) {
    const tag = `${w}-${osc ? 'oscuro' : 'claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 812, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S);
    // c0: 8 personas.
    await abrir('#/cancion/c0'); await hasta(`!!document.querySelector('.hist')`, 15000); await pausa(300);
    await foto(`c0-cerrado-${tag}`);
    if (SOLO) { const s = await ev(`!!document.querySelector('#pp + .elegir, #pp')`); if (s) { await ev(`(() => { const p = document.querySelector('#pp'); p.value = 'Feli'; p.dispatchEvent(new Event('change')); return true; })()`); await pausa(200); await foto(`c0-elegido-${tag}`); }
      await abrir('#/cancion/c2'); await hasta(`!!document.querySelector('.hist')`, 15000); await foto(`c2-sin-registro-${tag}`); continue; }
    ok(await ev(VISTAS) === 0, `${tag}: cerrado se ven personas (${await ev(VISTAS)})`);
    ok(await ev(`document.querySelector('#ppb')?.textContent.trim()`) === 'Ver tonos por persona', `${tag}: falta "Ver tonos por persona"`);
    ok(await ev(LINEAS) <= 1, `${tag}: líneas en el recuadro cerrado: ${await ev(LINEAS)}`);
    await ev(`document.querySelector('#ppb').scrollIntoView({ block: 'center' }), true`); await pausa(200);
    const h0 = await ev(ALTO); await tocar('#ppb');
    const L = await ev(LISTA);
    ok(JSON.stringify(L.nombres) === JSON.stringify(ORDEN0), `${tag}: orden ${JSON.stringify(L.nombres)}`);
    ok(L.tonos[0] === 'Bb' && L.fechas[0] === '· 13-12-2026', `${tag}: Feli debe ir con el tono de la última vez: ${L.tonos[0]} ${L.fechas[0]}`);
    ok(L.unRenglon && L.tonoDer === 1 && L.fechaIzq === 1 && L.noPisa && !L.sale && L.alto44, `${tag}: columnas ${JSON.stringify(L)}`);
    ok(L.cortaLargo.length === 1 && L.cortaLargo[0] === LARGO, `${tag}: el nombre largo no se corta con …: ${JSON.stringify(L.cortaLargo)}`);
    ok(await ev(`document.querySelector('#ppc')?.textContent.trim()`) === 'Cerrar', `${tag}: falta "Cerrar"`);
    await foto(`c0-abierto-${tag}`);
    // Cerrar sin desplazar: "Ver tonos por persona" vuelve al mismo lugar.
    await ev(`document.querySelector('#ppc').scrollIntoView({ block: 'nearest' }), true`); await pausa(150);
    const yL = await top('#ppl'); await tocar('#ppc'); const y1 = await top('#ppb');
    ok(Math.abs(y1 - yL) <= 1, `${tag}: al cerrar saltó: lista en ${yL}, "Ver tonos" en ${y1}`);
    ok(await ev(VISTAS) === 0, `${tag}: después de cerrar se ven personas`);
    ok(Math.abs(await ev(ALTO) - h0) <= 1, `${tag}: recuadro cerrado midió ${h0} antes y ${await ev(ALTO)} después`);
    // Abrir y cerrar sin moverse: mismo lugar que antes de abrir.
    await ev(`document.querySelector('#ppb').scrollIntoView({ block: 'center' }), true`); await pausa(150);
    const y2 = await top('#ppb'); await tocar('#ppb'); await tocar('#ppc'); const y3 = await top('#ppb');
    ok(Math.abs(y3 - y2) <= 1, `${tag}: abrir y cerrar movió "Ver tonos" de ${y2} a ${y3}`);
    // Abierto con Cerrar abajo de todo (la página se acorta al cerrar): igual no salta.
    await tocar('#ppb'); await ev(`scrollTo(0, document.documentElement.scrollHeight), true`); await pausa(200);
    const yL2 = await top('#ppl'); await tocar('#ppc'); const y4 = await top('#ppb');
    ok(Math.abs(y4 - yL2) <= 1, `${tag}: al cerrar desde abajo saltó: lista en ${yL2}, "Ver tonos" en ${y4}`);
    ok(Math.abs(await ev(ALTO) - h0) <= 1, `${tag}: desde abajo, recuadro cerrado midió ${h0} antes y ${await ev(ALTO)} después`);
    ok(await ev(`!document.querySelector('.hist .ppesp')`), `${tag}: hueco dentro del recuadro`);
    // Al desplazar hacia arriba el hueco se va (deja de hacer falta).
    await ev(`scrollTo(0, 0), true`); await pausa(300);
    ok(await ev(`!document.querySelector('.ppesp')`), `${tag}: el hueco quedó después de desplazar`);
    // Siempre arranca cerrado.
    await tocar('#ppb'); await abrir('#/cancion/c0'); await hasta(`!!document.querySelector('.hist')`, 15000);
    ok(await ev(VISTAS) === 0, `${tag}: al volver a entrar no arranca cerrado`);
    // c1: 2 personas.
    await abrir('#/cancion/c1'); await hasta(`!!document.querySelector('#ppb')`, 15000); await ev(`document.querySelector('#ppb').scrollIntoView({ block: 'center' }), true`); await pausa(150); await tocar('#ppb');
    const L1 = await ev(LISTA); ok(JSON.stringify(L1.nombres) === '["Celia","Elio"]' && L1.unRenglon && L1.tonoDer === 1 && L1.fechaIzq === 1 && L1.noPisa, `${tag}: 2 personas ${JSON.stringify(L1)}`);
    ok(!PROHIBIDOS.test(await ev('document.body.innerText')), `${tag}: c1 con texto prohibido`);
    // c2: nunca se hizo → no hay recuadro.
    await abrir('#/cancion/c2'); await hasta(`!!document.querySelector('.songhead')`, 15000); await pausa(200); await foto(`c2-sin-registro-${tag}`);
    ok(await ev(`!document.querySelector('.hist')`), `${tag}: sin registro hay recuadro`);
    ok(!PROHIBIDOS.test(await ev('document.body.innerText')), `${tag}: c2 con texto prohibido`);
    // c3: Registro sin personas → "Última vez" con fecha y tono, sin nombre ni link; sin "Ver tonos por persona".
    await abrir('#/cancion/c3'); await hasta(`!!document.querySelector('.hist')`, 15000); await foto(`c3-sin-personas-${tag}`);
    const h3 = await ev(`(() => { const h = document.querySelector('.hist'), r = h.querySelectorAll('.hist-row'); return { u: r[0]?.innerText.replace(/\\s+/g, ' ').trim(), t: r[1]?.querySelector('b')?.textContent, a: !!h.querySelector('a'), ppb: !!h.querySelector('#ppb'), todo: document.body.innerText }; })()`);
    ok(/^Última vez ?Domingo 12-04-2026$/i.test(h3.u) && h3.t === 'F' && !h3.a && !h3.ppb && !PROHIBIDOS.test(h3.todo), `${tag}: sin personas ${JSON.stringify({ ...h3, todo: undefined })}`);
  }
} catch (e) { fallas.push(String(e.stack || e)); }
finally { ch.kill();
  // En ningún lado de la app (ficha, reunión, historial, Mi registro, PDF/impresión): el código no tiene esos textos.
  const { readdir } = await import('node:fs/promises');
  for (const f of ['index.html', ...(await readdir(join(RAIZ, 'js'))).filter(x => x.endsWith('.js')).map(x => 'js/' + x)])
    if (PROHIBIDOS.test(await readFile(join(RAIZ, f), 'utf8'))) fallas.push('texto prohibido en ' + f); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('ficha-tonos: FALLA', fallas); process.exit(1); }
console.log('ficha-tonos: ok (cerrado sin personas, abierto en columnas, cerrar sin saltar ni cambiar el alto, sin registro sin recuadro, sin personas solo fecha; 360/375/412 claro/oscuro)');
process.exit(0);
