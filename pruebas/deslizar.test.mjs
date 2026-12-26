// v255-v262: deslizar entre pantallas. Las dos se ven juntas y se mueven igual, sin huecos ni vuelta de la vieja; umbral, extremos y gesto
// inclinado; cada una queda en su posición. La página no se ensancha y la barra de abajo no se mueve (unida acá en v310).
// App real en Chrome sin ventana, toques reales a 375 y 412 px, claro y oscuro, con un motor falso (sesión de Dueño).
// Correr: node pruebas/deslizar.test.mjs   (CHROME=ruta si Chrome no está en el lugar de siempre)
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
const perfil = await mkdtemp(join(tmpdir(), 'deslizar-'));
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
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: motor(b.a || u.searchParams.get('a')) })).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
// Recargar recién cuando la app arrancó (guardó la ruta): si no, arranca en Inicio, como al abrirla de cero.
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(400); };
const fallas = [];
const toque = async (type, x, yy) => { if (type === 'touchEnd') await ev("window.__fase = 'soltado'; true"); return cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] }, S); };
// Cuadro por cuadro (requestAnimationFrame): pantalla, si está la vecina y dónde está cada una (transform calculado).
const GRABAR = `window.__q = []; window.__lt = []; (function f() { const c = document.querySelector('#app').firstElementChild, p = document.querySelector('.swpane');
  const x = el => el ? new DOMMatrix(getComputedStyle(el).transform).m41 : null;
  window.__q.push({ t: Math.round(performance.now()), s: document.body.dataset.screen, c: x(c), p: p ? x(p) : null, w: innerWidth }); if (window.__q.length < 400) requestAnimationFrame(f); })(); true`;
const titulo = `(() => { const t = document.body.dataset.screen === 'inicio' ? document.querySelector('.top h1') : document.querySelector('#app .title'); const p = document.querySelector('.swpane'); const q = p && p.querySelector('.top h1, main .title');
  return { t: t && Math.round(t.getBoundingClientRect().left), p: q && Math.round(q.getBoundingClientRect().left), top: document.querySelector('.top').style.transform, swy: p && p.querySelector('.swin').scrollTop }; })()`;
const ANG = 0;
async function deslizar(n, x0, x1, { dy = 0, pasos = 10, soltar = true, cada = 30, y = 400 } = {}) {
  await ev("window.__fase = 'gesto'; true"); await toque('touchStart', x0, y);
  for (let i = 1; i <= pasos; i++) { await toque('touchMove', x0 + (x1 - x0) * i / pasos, y + dy * i / pasos); await pausa(cada); }
  const medio = await ev(titulo); if (soltar) { await toque('touchEnd'); await ev("window.__fase = 'soltado'; true"); } return medio;
}
// Mide: la página no queda más ancha que el teléfono, la ventana no se corre y la barra sigue pegada abajo, entera.
const medir = async (n, cuando) => { const m = await cdp('Page.getLayoutMetrics', {}, S), v = m.result.cssVisualViewport;
  const r = await ev(`(() => { const t = document.querySelector('#tabbar'); if (!t) return { falta: location.href + ' ' + document.readyState + ' ' + document.body?.innerHTML.slice(0, 200) }; const b = t.getBoundingClientRect(); return { ancho: document.documentElement.scrollWidth, w: innerWidth, h: innerHeight, sx: scrollX, top: Math.round(b.top), bot: Math.round(b.bottom), vis: getComputedStyle(document.querySelector('#tabbar')).display }; })()`);
  if (r.falta) return fallas.push(`${n} ${cuando}: sin barra: ${r.falta}`);
  if (r.ancho > r.w + 1 || r.sx || v.pageX > 1 || v.offsetX > 1) fallas.push(`${n} ${cuando}: página más ancha (${r.ancho} > ${r.w}, scrollX ${r.sx}, ventana corrida ${v.pageX})`);
  if (r.vis === 'none' || Math.abs(r.bot - r.h) > 1) fallas.push(`${n} ${cuando}: barra fuera de lugar (abajo en ${r.bot}, pantalla ${r.h}, ${r.vis})`); };
const REST = {};
await cdp('Runtime.enable', {}, S); ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') console.log('ERROR página:', m.params.exceptionDetails.exception?.description?.slice(0, 300)); });
try {
  for (const [W, oscuro] of [[375, false], [412, true], [375, true], [412, false]]) {
    const n = `${W}${oscuro ? ' oscuro' : ' claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: 800, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: oscuro ? 'dark' : 'light' }] }, S);
    await cdp('Emulation.setCPUThrottlingRate', { rate: 1 }, S);
    await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
    await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'duenio', exp: 9999999999 })); true`);
    await abrir('#/inicio'); await hasta(`document.body.dataset.screen === 'inicio' && !document.querySelector('.esq')`, 20000);
    // Recorrer las 4 con la barra de abajo (quedan sus copias) y dejar Canciones bajada en 600.
    for (const t of ['c', 'r', 'ajustes', 'r', 'c']) { await ev(`document.querySelector('[data-tab="${t}"]').click(); true`); await pausa(600); }
    await ev('scrollTo(0, 600); true'); await pausa(200); const yC = await ev('Math.round(scrollY)');
    await ev(`document.querySelector('[data-tab="r"]').click(); true`); await pausa(600);
    for (const s of ['inicio', 'c', 'r', 'ajustes']) { }
    await cdp('Emulation.setCPUThrottlingRate', { rate: 4 }, S);
    await ev(`window.__lt = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(Math.round(e.duration) + '@' + (window.__fase || '?')))).observe({ type: 'longtask', buffered: false }); true`);
    // Reuniones → Canciones (dedo a la derecha): a medio gesto las dos se ven, misma distancia, título incluido.
    const pos0 = await ev(titulo);
    const m = await deslizar(n, 60, 260, { soltar: false });
    if (m.p == null) fallas.push(`${n} Reuniones→Canciones: a medio gesto no se ve la de al lado`);
    else if (Math.abs((m.t - pos0.t) - (m.p + W - pos0.t)) > 3) fallas.push(`${n} Reuniones→Canciones: no se mueven igual (actual ${m.t - pos0.t}, vecina ${m.p + W - pos0.t})`);
    if (m.swy !== yC) fallas.push(`${n}: la vecina no está en su posición guardada (${m.swy}, guardada ${yC})`);
    await ev(GRABAR); await toque('touchEnd'); await pausa(900);
    const q = await ev('window.__q');
    // Cada cuadro: o está la vecina pegada al lado de la actual, o ya está la nueva quieta; nunca la vieja de vuelta.
    let llego = false;
    for (const f of q) {
      if (f.s === 'c') { llego = true; if (f.p != null || Math.abs(f.c || 0) > 1) { fallas.push(`${n}: al llegar quedó corrida o con la copia (${JSON.stringify(f)})`); break; } }
      else if (llego) { fallas.push(`${n}: volvió a verse la pantalla vieja`); break; }
      else if (f.p == null || Math.abs(Math.abs((f.c || 0) - f.p) - W) > 2) { fallas.push(`${n}: cuadro con hueco o sin la vecina (${JSON.stringify(f)})`); break; }
    }
    if (!llego) fallas.push(`${n}: no pasó a Canciones`);
    if (Math.abs(await ev('Math.round(scrollY)') - yC) > 2) fallas.push(`${n}: Canciones no quedó en su posición (${await ev('Math.round(scrollY)')}, guardada ${yC})`);
    const ms = q.findIndex(f => f.s === 'c'); REST[n] = ms;
    // Canciones → Reuniones (dedo a la izquierda): igual del otro lado.
    const p1 = await ev(titulo); const m2 = await deslizar(n, W - 60, W - 260, { soltar: false });
    if (m2.p == null || Math.abs((m2.t - p1.t) - (m2.p - W - p1.t)) > 3) fallas.push(`${n} Canciones→Reuniones: no se mueven igual (${JSON.stringify(m2)})`);
    await toque('touchEnd'); await pausa(900); if (await ev('document.body.dataset.screen') !== 'r') fallas.push(`${n}: no pasó a Reuniones`);
    // v258: hacia Inicio, la copia lleva su título arriba (antes salía sin él y al soltar todo bajaba).
    await ev(`document.querySelector('[data-tab="c"]').click(); true`); await pausa(900);
    await deslizar(n, 60, 260, { soltar: false });
    const ti = await ev(`(() => { const p = document.querySelector('.swpane'), t = p && p.querySelector('.top'); return t ? getComputedStyle(t).display + ' ' + Math.round(t.getBoundingClientRect().height) : 'sin copia'; })()`);
    if (!/^flex [1-9]/.test(ti)) fallas.push(`${n}: la copia de Inicio no muestra el título (${ti})`);
    await toque('touchEnd'); await pausa(900); if (await ev('document.body.dataset.screen') !== 'inicio') fallas.push(`${n}: no pasó a Inicio`);
    await ev(`document.querySelector('[data-tab="r"]').click(); true`); await pausa(900);
    // v260: en las 4 pestañas y en los dos sentidos, la copia que entra muestra todo lo que muestra la pantalla real
    // (título de Inicio, barra de estado de Ajustes, lo de #app), a la misma altura; nada aparece después de soltar.
    await cdp('Emulation.setCPUThrottlingRate', { rate: 6 }, S);
    const VIS = `(sel => { const out = [], root = sel ? document.querySelector(sel) : document.body; if (!root) return null;
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let x;
      while ((x = w.nextNode())) { const t = x.textContent.trim(), e = x.parentElement; if (!t || e.closest('.tabbar, .toast') || (!sel && e.closest('.swpane'))) continue;
        if (getComputedStyle(e).visibility === 'hidden') continue; const r = e.getBoundingClientRect();
        if (!r.height || r.bottom <= 2 || r.top >= innerHeight - 60) continue; out.push(Math.round(r.top) + ' ' + t.slice(0, 40)); }
      return out; })`;
    const ORD = ['inicio', 'c', 'r', 'ajustes'];
    for (const [de, a] of [['inicio', 'c'], ['c', 'r'], ['r', 'ajustes'], ['ajustes', 'r'], ['r', 'c'], ['c', 'inicio']]) {
      await ev(`document.querySelector('[data-tab="${de}"]').click(); true`); await pausa(900);
      const sig = ORD.indexOf(a) > ORD.indexOf(de);
      await deslizar(n, sig ? W - 40 : 40, sig ? 40 : W - 40, { soltar: false, pasos: 12 });
      const cop = await ev(VIS + "('.swpane')");
      await toque('touchEnd'); await pausa(1500);
      const real = await ev(VIS + '()'), falta = real.filter(r => !(cop || []).some(c => c.slice(c.indexOf(' ')) === r.slice(r.indexOf(' ')) && Math.abs(parseInt(c) - parseInt(r)) <= 3));
      if (await ev('document.body.dataset.screen') !== a) fallas.push(`${n} deslizar ${de}→${a}: no llegó`);
      else if (falta.length) fallas.push(`${n} deslizar ${de}→${a}: en la copia faltaba o estaba en otro lugar: ${falta.slice(0, 4).join(' | ')} — copia: ${(cop || []).filter(c => /Actualiz|motor/.test(c)).join(' | ') || 'nada de eso'}`);
    }
    await cdp('Emulation.setCPUThrottlingRate', { rate: 1 }, S); await ev('window.__lt = []; true');
    // Inicio: el título (fuera de #app) se mueve con su pantalla.
    await ev(`document.querySelector('[data-tab="inicio"]').click(); true`); await pausa(900);
    const i0 = await ev(titulo); const mi = await deslizar(n, W - 60, W - 200, { soltar: false });
    if (Math.abs((mi.t - i0.t) + 140) > 3) fallas.push(`${n}: en Inicio el título no se mueve con la pantalla (${mi.t - i0.t})`);
    await toque('touchEnd'); await pausa(900); if (await ev('document.body.dataset.screen') !== 'c') fallas.push(`${n}: Inicio no pasó a Canciones`);
    // Antes del umbral: vuelve.
    await deslizar(n, W - 60, W - 110, { pasos: 6, cada: 60 }); await pausa(600);
    if (await ev(`document.body.dataset.screen !== 'c' || !!document.querySelector('.swpane') || !!document.querySelector('#app').firstElementChild.style.transform`)) fallas.push(`${n}: antes del umbral no volvió`);
    // Inclinado (>20°): no se mueve de costado.
    const mInc = await deslizar(n, W - 60, W - 160, { dy: -90, soltar: false }); const tr = await ev(`document.querySelector('#app').firstElementChild.style.transform`);
    await toque('touchEnd'); await pausa(600);
    if (tr || await ev(`document.body.dataset.screen`) !== 'c') fallas.push(`${n}: el gesto inclinado movió de costado`);
    // Extremos: Inicio hacia la derecha y Ajustes hacia la izquierda: resistencia y vuelve.
    for (const [tab, a, b] of [['inicio', 60, 260], ['ajustes', W - 60, W - 260]]) {
      await ev(`document.querySelector('[data-tab="${tab}"]').click(); true`); await pausa(900);
      const e0 = await ev(titulo), me = await deslizar(n, a, b, { soltar: false, y: 120 }), mov = Math.abs(me.t - e0.t);   // v270: a y=400 en Ajustes está un interruptor (un gesto sobre un control no desliza)
      if (me.p != null || mov < 10 || mov > 60) fallas.push(`${n} ${tab}: sin resistencia (${mov} px de 200)`);
      await toque('touchEnd'); await pausa(600);
      if (await ev(`document.body.dataset.screen !== ${JSON.stringify(tab)} || !!document.querySelector('.swpane') || !!document.querySelector('#app').firstElementChild.style.transform`)) fallas.push(`${n} ${tab}: no volvió`);
    }
    const lt = await ev('window.__lt'); if (lt.some(d => parseInt(d) > 100 && /gesto/.test(d))) fallas.push(`${n}: tareas largas durante los gestos: ${lt.join(', ')} ms`);
    REST[n] = { msHastaLlegar: q[ms].t - q[0].t, cuadros: ms, tareas: lt };
    // v255 (antes en barra.test.mjs): desde Ajustes bajado del todo, Ajustes → Reuniones → Ajustes: a medio gesto, al soltar y durante el
    // cambio, la página no se ensancha y la barra de abajo no se mueve. Pantalla baja (560) para que Ajustes tenga adónde bajar.
    await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: 560, deviceScaleFactor: 2, mobile: true }, S);
    await abrir('#/ajustes'); await hasta(`!!document.querySelector('.ajidx')`, 20000); await ev('scrollTo(0, 99999); true'); await pausa(300);
    if (!await ev('scrollY > 20 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2')) fallas.push(`${n}: Ajustes no quedó bajado (${await ev('scrollY')})`);
    for (const [x0, x1, dest] of [[60, W - 40, 'r'], [W - 60, 40, 'ajustes']]) {
      await toque('touchStart', x0, 400);
      for (let i = 1; i <= 8; i++) { await toque('touchMove', x0 + (x1 - x0) * i / 8, 400 + i); await pausa(16); }
      await medir(n, 'a medio gesto'); await toque('touchEnd');
      let t0 = 0; for (const t of [60, 120, 200, 300, 500, 900]) { await pausa(t - t0); t0 = t; await medir(n, `${t} ms después de soltar`); }
      if (await ev('document.body.dataset.screen') !== dest) fallas.push(`${n}: el gesto no llevó a ${dest}`);
    }
  }
} catch (e) { fallas.push(String(e.stack || e)); }
finally { ch.kill(); srv.close(); try { await rm(perfil, { recursive: true, force: true }); } catch {} }
if (fallas.length) { console.log('deslizar: FALLA', [...new Set(fallas)].slice(0, 14)); process.exit(1); }
console.log('deslizar: ok (las dos pantallas juntas a los dos lados, sin huecos ni vuelta de la vieja, umbral, extremos, inclinado, posición, la barra de abajo quieta y la página sin ensancharse; 375/412 claro/oscuro, CPU 4×)', JSON.stringify(REST));
process.exit(0);
