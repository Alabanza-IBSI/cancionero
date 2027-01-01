// v261: cada pestaña guarda SIEMPRE su posición al dejarla (también arriba de todo, 0) y vuelve a ella, tocando y deslizando;
// tocar la pestaña activa no redibuja nada (arriba: nada; abajo: sube suave a 0); el campo del nombre de Ajustes tiene el
// mismo ancho en todos los cuadros. Android emulado, toques reales, 375 y 412 px, claro y oscuro. Base común: la corren posicion-<ancho>-<claro|oscuro>.test.mjs (una combinación cada uno)
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, extname, dirname } from 'node:path';
import { tmpdir, freemem } from 'node:os';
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
const perfil = await mkdtemp(join(tmpdir(), 'posicion-'));
const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil, '--no-first-run', '--overscroll-history-navigation=0', '--disable-features=OverscrollHistoryNavigation', 'about:blank']);
const wsUrl = await new Promise((ok, mal) => { let t = ''; ch.stderr.on('data', d => { t += d; const m = /ws:\/\/\S+/.exec(t); if (m) ok(m[0]); }); ch.on('exit', () => mal(new Error('Chrome no arrancó'))); });

const ws = new WebSocket(wsUrl); await new Promise(ok => ws.onopen = ok);
let id = 0; const esperan = new Map();
// v364: como app-comun.mjs: si Chrome o la página se caen o se traban, corta y lo dice; antes quedaba colgada hasta el tope, sin mensaje.
let cerrando = false; const caida = q => { if (!cerrando) { console.log('SE CAYÓ O SE TRABÓ ' + q + ' · memoria libre ' + (freemem() / 2 ** 30).toFixed(1) + ' GB'); ch.kill(); process.exit(1); } };
ws.onclose = () => caida('Chrome');
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Inspector.targetCrashed') caida('la página'); if (m.id && esperan.has(m.id)) { esperan.get(m.id)(m); esperan.delete(m.id); } };
const cdp = (method, params = {}, sessionId) => new Promise(ok => { const i = ++id, t = setTimeout(() => caida(method + ' sin respuesta en 60 s: ' + String(params.expression || params.url || '').slice(0, 160)), 60000).unref();
  esperan.set(i, m => { clearTimeout(t); ok(m); }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { result: { targetId } } = await cdp('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId: S } } = await cdp('Target.attachToTarget', { targetId, flatten: true });
const ev = async expr => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, S); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || expr); return r.result.result.value; };
const pausa = ms => new Promise(ok => setTimeout(ok, ms));
const hasta = async (expr, ms = 8000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await pausa(100)) if (await ev(expr).catch(() => false)) return; throw new Error('no llegó: ' + expr); };



const base = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8')));
const SONGS = Array.from({ length: 300 }, (_, i) => ({ ...base[i % base.length], id: 'c' + i, titulo: 'Canción ' + String(i).padStart(2, '0') }));
const item = i => ({ id: 'c' + (i % 300), tono: 'G', quien: 'Ana' });
const REUS = [{ id: 'rl', nombre: 'Domingo largo', fecha: '2027-01-03', director: 'Ana', canciones: Array.from({ length: 30 }, (_, i) => item(i)) },
  ...Array.from({ length: 30 }, (_, i) => ({ id: 'rp' + i, nombre: 'Pasada ' + i, fecha: `2027-${String(1 + (i % 11)).padStart(2, '0')}-${String(1 + i % 27).padStart(2, '0')}`, director: 'Ana', canciones: [item(i), item(i + 1)] }))];
const motor = (a) => {
  if (a === 'todo') return { info: {}, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Ana'] };
  if (a === 'cuenta') return { email: 'd@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'L', opciones: [], instrumentos: [], google: 'L' }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [{ id: 'n-b1', titulo: 'B', interprete: '', fecha: '2026-12-20T00:00:00Z' }] };
  if (a === 'revisiones') return { cargas: [], pedidos: [], sugerencias: [], planilla: [] };
  if (a === 'misBorradores') return [{ id: 'n-b1', titulo: 'B', interprete: '', fecha: '2026-12-20T00:00:00Z' }];
  if (/^(sesiones|cuentas|avisos|pedidos|misPedidosLink|misNotas)$/.test(a)) return [];
  if (a === 'miRol') return { email: 'd@x.com', rol: 'duenio' };
  return null;
};
await cdp('Inspector.enable', {}, S);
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
let W = 412;
const tab = async a => { const r = await ev(`(() => { const b = document.querySelector('[data-tab="${a}"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`); await toque('touchStart', r[0], r[1]); await pausa(40); await toque('touchEnd'); await pausa(600); };
const ORD = ['inicio', 'c', 'r', 'ajustes'], PANT = { inicio: 'inicio', c: 'c', r: 'r', ajustes: 'ajustes' };
const deslizarA = async a => { const de = await ev('document.body.dataset.screen'), sig = ORD.indexOf(a) > ORD.indexOf(de), x0 = sig ? W - 40 : 40, x1 = sig ? 40 : W - 40;
  await toque('touchStart', x0, 400); for (let i = 1; i <= 10; i++) { await toque('touchMove', x0 + (x1 - x0) * i / 10, 400); await pausa(25); } await toque('touchEnd'); await pausa(800); };
const ir = (a, como) => como === 'deslizar' ? deslizarA(a) : tab(a);
// Desplazar con el dedo (rápido, con impulso).
const fling = async (dy, n) => { for (let k = 0; k < n; k++) { const a = dy > 0 ? 650 : 150; await toque('touchStart', 200, a); for (let i = 1; i <= 5; i++) { await toque('touchMove', 200, a - dy * i / 5); await pausa(8); } await toque('touchEnd'); await pausa(250); } await pausa(900); };
const y = () => ev('Math.round(scrollY)');
// Una combinación por archivo (posicion-375-claro.test.mjs…): cada uno entra en el tope de 5 min.
const [cw, cm] = (process.env.COMBO || '412 claro').split(' ');
try {
  for (const [w, oscuro] of [[+cw, cm === 'oscuro']]) {
    const t0 = Date.now();
    W = w; const n = `${w}${oscuro ? ' oscuro' : ' claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: oscuro ? 'dark' : 'light' }] }, S);
    await cdp('Emulation.setCPUThrottlingRate', { rate: 1 }, S);
    await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
    await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'duenio', exp: 9999999999 })); true`);
    await abrir('#/inicio'); await hasta(`document.body.dataset.screen === 'inicio' && !document.querySelector('.esq')`, 20000);
    const lleno = true;   // el caso del video (Canciones ↔ Inicio tocando) con el dedo y 3 vueltas en cada combinación
    // 1. Posición: bajar → otra → volver (igual) → subir a 0 → otra → volver (0). 3 veces, tocando y deslizando.
    for (const [p, otra] of [['c', 'inicio'], ['c', 'r'], ['r', 'ajustes'], ['ajustes', 'r']]) for (const como of ['tocar', 'deslizar']) {
      if (!lleno && otra === 'r' && p === 'c') continue;
      const dedo = lleno && p === 'c' && otra === 'inicio' && como === 'tocar';   // el caso del video, con el dedo (impulso incluido)
      await tab(p);
      for (let k = 0; k < (dedo ? 3 : 1); k++) {
        // v267: con el dedo, 4 deslizamientos: la lista todavía se mueve cuando se toca la pestaña (Chrome no manda el click).
        // Se compara con donde quedó al tocar (el toque la frena), y tiene que haber cambiado de pantalla.
        // v277: Ajustes es un índice corto: si la pantalla no tiene para bajar, no hay posición que guardar.
        if (await ev('document.documentElement.scrollHeight - innerHeight') < 300) break;
        if (dedo) { await pausa(700); await fling(450, 4); } else { await ev('scrollTo(0, 1200); true'); await pausa(300); } let y1 = await y();
        if (y1 < 300) { fallas.push(`${n} ${p}: no bajó (${y1})`); break; }
        await ev(`window.__ysal = null; window.__ys || (window.__ys = addEventListener('pointerup', e => { if (e.target.closest('#tabbar')) window.__ysal ??= Math.round(scrollY); }, true) || 1); true`);
        await ir(otra, como); const llego = await ev('document.body.dataset.screen'); if (dedo) y1 = await ev('window.__ysal') ?? y1;
        if (llego !== PANT[otra]) fallas.push(`${n} ${como} ${p} → ${otra} (${k + 1}): no cambió de pantalla (sigue en ${llego})`);
        await ir(p, como); const y2 = await y();
        if (Math.abs(y2 - y1) > 3) fallas.push(`${n} ${como} ${p} vía ${otra} (${k + 1}): dejada en ${y1}, volvió a ${y2}`);
        if (dedo) await fling(-450, 14); else { await ev('scrollTo(0, 0); true'); await pausa(300); } const y3 = await y();
        if (y3 !== 0) { fallas.push(`${n} ${p}: no subió a 0 (${y3})`); break; }
        await ir(otra, como); await ir(p, como); const y4 = await y();
        if (y4 !== 0) fallas.push(`${n} ${como} ${p} vía ${otra} (${k + 1}): dejada arriba (0), volvió a ${y4}`);
      }
    }
    // 2. Tocar la pestaña activa: arriba, nada cambia; abajo, sube a 0 sin redibujar.
    for (const p of ['inicio', 'c', 'r', 'ajustes']) {
      await tab(p); await ev('scrollTo(0, 0); true'); await pausa(300);
      const MO = `window.__m = 0; window.__ys = []; window.__mo?.disconnect(); window.__mo = new MutationObserver(L => { window.__m += L.length; }); window.__mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
        (function f() { window.__ys.push(Math.round(scrollY)); if (scrollY > 0 && window.__ys.length < 1200) requestAnimationFrame(f); })(); true`;   // hasta llegar arriba: con 80 cuadros fijos y la máquina cargada, se terminaban antes del toque
      await ev(MO); await tab(p); await pausa(400);
      const a = await ev('[window.__m, Math.round(scrollY), document.body.dataset.screen]');
      if (a[0] || a[1] || a[2] !== PANT[p]) fallas.push(`${n} tocar ${p} activa arriba: cambió algo (${a[0]} cambios, scroll ${a[1]}, ${a[2]})`);
      const alto = await ev('document.documentElement.scrollHeight - innerHeight');
      if (alto < 200) continue;
      await ev(`scrollTo(0, ${Math.min(1500, alto)}); true`); await pausa(400);
      await ev(MO.replace('window.__m = 0;', 'window.__m = 0; window.__mo0 = 1;')); await tab(p); await hasta('scrollY === 0').catch(() => {}); await pausa(600);
      const b = await ev(`[window.__m, Math.round(scrollY), window.__ys]`), ys = b[2];
      // Sin redibujar: ningún elemento puesto o sacado (los botones flotantes que se ocultan al subir cuentan como atributo).
      const sacados = await ev('0');
      if (b[1] !== 0) fallas.push(`${n} tocar ${p} activa abajo: no subió a 0 (${b[1]})`);
      else if (ys.filter((v, i) => i && v < ys[i - 1]).length < 3) fallas.push(`${n} tocar ${p} activa abajo: no subió suave (${ys.slice(0, 12).join(' ')})`);
      if (await ev('document.body.dataset.screen') !== PANT[p]) fallas.push(`${n} tocar ${p} activa abajo: cambió de pantalla`);
      await ev('window.__mo.disconnect(); window.__c = 0; true');
    }
    // Sin redibujar: contar elementos puestos/sacados en #app al tocar la activa estando abajo.
    for (const p of ['c', 'ajustes']) {
      await tab(p); await ev('scrollTo(0, 1200); true'); await pausa(400);
      await ev(`window.__k = 0; window.__mo2?.disconnect(); window.__mo2 = new MutationObserver(L => L.forEach(m => { window.__k += m.addedNodes.length + m.removedNodes.length; })); window.__mo2.observe(document.getElementById('app'), { childList: true, subtree: true }); true`);
      await tab(p); await pausa(1200);
      const k = await ev('window.__k'); if (k) fallas.push(`${n} tocar ${p} activa abajo: redibujó (${k} elementos)`);
    }
    // 3. Ajustes: la primera fila del índice (antes el campo del nombre) con el mismo ancho en todos los cuadros (tocando y deslizando desde Reuniones).
    for (const como of ['tocar', 'deslizar']) {
      await tab('r'); await ev('scrollTo(0, 0); true'); await pausa(300);
      await ev(`window.__w = []; (function f() { const i = document.querySelector('.swpane .ajrow') || (document.body.dataset.screen === 'ajustes' && document.querySelector('#app .ajrow'));   // v277: la primera fila del índice
        if (i) window.__w.push(Math.round(i.getBoundingClientRect().width)); if (window.__w.length < 120 && performance.now() < 1e12) requestAnimationFrame(f); })(); true`);
      await ir('ajustes', como); await pausa(800);
      const ws = [...new Set(await ev('window.__w'))];
      if (ws.length !== 1) fallas.push(`${n} ${como} a Ajustes: el campo del nombre cambia de ancho (${ws.join(' → ') || 'no apareció'})`);
    }
    console.log(`${w} ${oscuro ? 'oscuro' : 'claro'}: ${Math.round((Date.now() - t0) / 1000)} s`);
  }
} finally { cerrando = true; ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log(`posicion ${cw} ${cm}: FALLA`, fallas); process.exit(1); }
console.log(`posicion ${cw} ${cm}: ok (Canciones, Reuniones y Ajustes guardan siempre su posición, 0 incluido, tocando y deslizando; el caso del video con el dedo ×3; pestaña activa: arriba nada, abajo sube suave sin redibujar; nombre de Ajustes con ancho fijo; una combinación por archivo)`);
process.exit(0);
