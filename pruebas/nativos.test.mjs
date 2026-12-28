// v275: ningún control nativo genérico (SPEC §0 "Sin controles nativos"). En un celular emulado, con toques reales: "Dirige" y
// la fecha de Nueva reunión abren la hoja de elegir y el calendario de la app (nunca la lista ni el calendario de Android);
// elegir cambia el campo; "+ Agregar otro nombre…" abre "Agregar un nombre" y vuelve con ese nombre elegido. Falla si queda
// algún <select> o input de fecha/hora visible, o si la app llama a alert/confirm/prompt. En PC (1280 y 1920 px) la columna
// de cada pantalla queda centrada en la ventana (±2 px, sin contar la barra reservada). CAPTURAS=<carpeta>; SOLOFOTOS=1 solo saca fotos.
// Correr: node pruebas/nativos.test.mjs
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
const SONGS = base.slice(0, 20).map((s, i) => ({ ...s, id: 'c' + i }));
const PERS = ['Benito', 'Celia', 'Elio', 'Vilma'];
const motor = a => {
  if (a === 'todo') return { info: {}, canciones: SONGS, historial: [], reuniones: [], personas: PERS };
  if (a === 'cuenta') return { email: 'd@x.com', rol: 'admin', sid: 'a', perfil: { nombre: 'L', opciones: [], instrumentos: [], google: 'L' }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [] };
  if (a === 'revisiones') return { cargas: [], pedidos: [], sugerencias: [], planilla: [] };
  if (/^(sesiones|cuentas|avisos|pedidos|misPedidosLink|misNotas|misBorradores)$/.test(a)) return [];
  if (a === 'miRol') return { email: 'd@x.com', rol: 'admin' };
  if (a === 'directores') return PERS.map(n => ({ n, reuniones: 0, registro: 0 }));
  if (a === 'cuentasVincular') return [{ c: 'cf', nombre: 'Felicitas' }, { c: 'cl', nombre: 'Benito López' }];
  return null;
};
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }] }, S);
ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
  const q = m.params.request, u = new URL(q.url); let b = {}; try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
  const d = motor(b.a || u.searchParams.get('a'), b);
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: d })).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`localStorage.removeItem('cancionero.reunion.nueva'); history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(500); };
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const CAPT = process.env.CAPTURAS || '', SOLO = !!process.env.SOLOFOTOS;
const foto = async nombre => { if (!CAPT) return; const c = await cdp('Page.captureScreenshot', { format: 'png' }, S); await writeFile(join(CAPT, nombre + '.png'), Buffer.from(c.result.data, 'base64')); };
// Toque real (touchStart/touchEnd) en el centro de un elemento.
const tocar = async sel => { const p = await ev(`(() => { const e = typeof ${JSON.stringify(sel)} === 'string' ? document.querySelector(${JSON.stringify(sel)}) : null; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (!p) throw new Error('no está: ' + sel); await pausa(150);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] }, S); await pausa(60);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(450); };
// Lo que quedó de cada campo: el texto del campo de la app y el valor que se guarda.
const campo = id => ev(`(() => { const m = document.querySelector('#${id}'), b = m && m.parentElement.querySelector('.elegir'); return { muestra: b ? b.textContent.trim() : null, valor: m ? m.value : null }; })()`);
const hoja = () => ev(`(() => { const h = document.querySelector('.tsheetw:not(.cierra) .tsheet'); return h ? { t: h.querySelector('h3')?.textContent, n: h.querySelectorAll('[data-op], [data-dia]').length, elegido: h.querySelector('[aria-pressed="true"], [aria-selected="true"]')?.textContent.trim() || '', hoy: !!h.querySelector('[aria-current="date"]') } : null; })()`);
// Controles nativos visibles y llamadas a los carteles del sistema.
const NATIVOS = `[...document.querySelectorAll('select, input[type=date], input[type=time], input[type=datetime-local], input[type=month], input[type=week], input[type=color]')].filter(e => e.checkVisibility()).map(e => e.outerHTML.slice(0, 60))`;
const ESPIA = `(() => { window.__carteles = []; for (const k of ['alert', 'confirm', 'prompt']) window[k] = (...a) => { window.__carteles.push(k + ': ' + a[0]); return false; }; return true; })()`;
try {
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
  await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'duenio', exp: 9999999999 })); true`);
  // 1) Celular emulado (Android, toques), 375 y 412 px, claro y oscuro.
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }, S);
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const tag = `${w}-${osc ? 'oscuro' : 'claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 812, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S);
    await abrir('#/reuniones/nueva'); await hasta(`!!document.querySelector('#fp')`, 15000); await ev(ESPIA); await pausa(300);
    await foto(`nueva-${tag}`);
    if (SOLO) continue;
    ok((await ev(NATIVOS)).length === 0, `${tag}: controles nativos visibles en Nueva reunión: ${JSON.stringify(await ev(NATIVOS))}`);
    // Dirige: hoja de la app, con el elegido marcado y "+ Agregar otro nombre…" al final.
    await tocar('#fp + .elegir');
    const h = await hoja(); ok(h && h.t === 'Dirige' && h.n === PERS.length + 1 && h.elegido === 'Benito', `${tag}: Dirige no abrió la hoja de la app: ${JSON.stringify(h)}`);
    await foto(`dirige-${tag}`);
    if (h) { await tocar('.tsheetw:not(.cierra) [data-op="Celia"]'); await pausa(300);
      const c = await campo('fp'); ok(c.muestra === 'Celia' && c.valor === 'Celia', `${tag}: elegir Celia: ${JSON.stringify(c)}`);
      // + Agregar otro nombre… → "Agregar un nombre" → queda elegido.
      await tocar('#fp + .elegir'); await tocar('.tsheetw:not(.cierra) [data-op="__new"]'); await pausa(300);
      ok(await ev(`!!document.querySelector('.newp input')`), `${tag}: "+ Agregar otro nombre…" no abrió "Agregar un nombre"`);
      await ev(`(() => { const i = document.querySelector('.newp input'); i.value = 'Magui ${w}${osc ? 'o' : 'c'}'; return true; })()`);
      await tocar('.newp .cbtn .primary'); await pausa(300);
      const c2 = await campo('fp'); ok(c2.muestra === `Magui ${w}${osc ? 'o' : 'c'}` && c2.valor === c2.muestra, `${tag}: agregar nombre: ${JSON.stringify(c2)}`);
      // Escape cierra la hoja y el foco vuelve al campo.
      await tocar('#fp + .elegir'); await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }, S); await pausa(400);
      ok(!(await hoja()) && await ev(`document.activeElement === document.querySelector('#fp + .elegir')`), `${tag}: Escape no cerró la hoja de Dirige o el foco no volvió`); }
    // Fecha: calendario de la app (hoy marcado), elegir un día cambia el campo (dd-mm-aaaa) y el nombre de la reunión.
    await tocar('#fd + .elegir');
    // Abre en el mes del día elegido (el próximo domingo): a fin de mes puede ser el que viene, y ahí hoy no está.
    const mesDeHoy = await ev(`(() => { const d = new Date(), m = d.getMonth(); d.setDate(d.getDate() + (7 - d.getDay()) % 7); return d.getMonth() === m; })()`);
    const cal = await hoja(); ok(cal && cal.t === 'Fecha' && cal.n >= 28 && cal.hoy === mesDeHoy && cal.elegido, `${tag}: la fecha no abrió el calendario de la app: ${JSON.stringify(cal)}`);
    await foto(`fecha-${tag}`);
    if (cal) { const v0 = (await campo('fd')).valor, [y, m] = v0.split('-');
      await tocar(`.tsheetw:not(.cierra) [data-dia="${y}-${m}-15"]`); await pausa(300);
      const f = await campo('fd'), nom = await ev(`document.querySelector('#fn').value`);
      ok(f.valor === `${y}-${m}-15` && f.muestra === `15-${m}-${y}` && nom.endsWith(`15-${m}-${y}`), `${tag}: elegir el 15: ${JSON.stringify(f)} · nombre ${nom}`); }
    // Directores → Vincular: la cuenta se elige con la hoja de la app.
    await abrir('#/ajustes/directores'); await hasta(`document.querySelectorAll('.dirs li').length === ${PERS.length}`, 15000); await ev(ESPIA);
    await ev(`[...document.querySelectorAll('.dirs li')].find(li => li.querySelector('b').textContent === 'Celia').querySelector('[data-mas]').click(), true`); await pausa(200);
    await ev(`document.querySelector('.pop.menu [data-a="vin"]').click(), true`); await hasta(`document.querySelectorAll('#dvc option').length > 1`);
    ok((await ev(NATIVOS)).length === 0, `${tag}: controles nativos visibles en Vincular: ${JSON.stringify(await ev(NATIVOS))}`);
    await tocar('#dvc + .elegir'); const hv = await hoja(); ok(hv && hv.n === 2, `${tag}: Vincular no abrió la hoja de la app: ${JSON.stringify(hv)}`);
    if (hv) { await tocar('.tsheetw:not(.cierra) [data-op="cl"]'); await pausa(300); const c = await campo('dvc'); ok(c.valor === 'cl' && c.muestra === 'Benito López', `${tag}: elegir cuenta: ${JSON.stringify(c)}`); }
    await foto(`vincular-${tag}`);
    ok((await ev('window.__carteles')).length === 0, `${tag}: carteles del sistema: ${JSON.stringify(await ev('window.__carteles'))}`);
  }
  // 2) Ninguna llamada a alert/confirm/prompt en el código de la app (el aviso de instalar de Chrome, e.prompt(), no se reemplaza).
  for (const f of ['js/app.js', 'js/datasource.js', 'js/apidatasource.js']) {
    const t = await readFile(join(RAIZ, f), 'utf8'), m = t.match(/(^|[^.\w])(alert|confirm|prompt)\s*\(|window\.(alert|confirm|prompt)\s*\(/g);
    ok(!m, `${f}: llama a carteles del sistema: ${m}`); }
  // 3) PC: la columna de cada pantalla, centrada (1280 y 1920, claro y oscuro).
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }, S);
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' }, S);
  for (const [w, osc] of [[1280, false], [1280, true], [1920, false], [1920, true]]) {
    const tag = `${w}-${osc ? 'oscuro' : 'claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: w === 1920 ? 917 : 800, deviceScaleFactor: 1, mobile: false }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S);
    for (const r of ['#/inicio', '#/canciones', '#/reuniones', '#/reuniones/nueva', '#/ajustes', '#/ajustes/directores', '#/ajustes/usuarios', '#/historial', '#/canciones/cargar', '#/canciones/corregir']) {
      // Corregir no tiene ruta propia: se abre con ✎ desde la canción (modo Músico).
      if (r === '#/canciones/corregir') { await abrir('#/cancion/c0/m'); await hasta(`!!document.querySelector('#edm')`, 15000); await ev(`document.querySelector('#edm').click(), true`);
        await hasta(`location.hash === '#/canciones/corregir' && !!document.querySelector('#cgf, .cgdat')`, 15000); await pausa(900); } else { await abrir(r); await pausa(900); }
      if (/nueva|cargar|corregir/.test(r) || r === '#/ajustes') await foto(`pc-${r.split('/').pop()}-${tag}`);
      if (SOLO) continue;
      // Columna: lo que ocupa el contenido de main (campos, botones, filas y tarjetas; sin la vuelta atrás ni lo fijo o puesto aparte, como deshacer/rehacer de Cargar), contra el
      // centro de la ventana sin la barra reservada (el ancho de <body>). Si no hay nada de eso, el ancho de main.
      const m = await ev(`(() => { const M = document.querySelector('main'), cs = getComputedStyle(M), c = M.getBoundingClientRect();
        const L = [...M.querySelectorAll('input, button, textarea, li, .card, .sheet')].filter(e => e.checkVisibility() && !e.closest('.back') && !(() => { for (let x = e; x && x !== M; x = x.parentElement) if (/fixed|absolute/.test(getComputedStyle(x).position)) return true; return false; })() && e.getBoundingClientRect().width > 0).map(e => e.getBoundingClientRect());
        const izq = L.length ? Math.min(...L.map(r => r.left)) : c.left + parseFloat(cs.paddingLeft), der = L.length ? Math.max(...L.map(r => r.right)) : c.right - parseFloat(cs.paddingRight);
        return { izq: Math.round(izq), der: Math.round(der), centro: (izq + der) / 2, ventana: document.body.getBoundingClientRect().width / 2 }; })()`);
      ok(Math.abs(m.centro - m.ventana) <= 2, `${tag} ${r}: columna ${m.izq}–${m.der}, centro ${m.centro}, ventana ${m.ventana}`);
    }
  }
} catch (e) { fallas.push(String(e.stack || e)); }
finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('nativos: FALLA', fallas); process.exit(1); }
console.log('nativos: ok (Dirige, fecha y Vincular con componentes de la app, sin controles nativos ni carteles del sistema; columna centrada a 1280 y 1920)');
process.exit(0);
