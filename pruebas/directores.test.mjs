// v264: pantalla Directores (Ajustes, Dueño y Administradores) contra un motor simulado: lista con usos, borrar con y sin
// sus filas del Registro, renombrar (la confirmación dice cuánto cambia), unir con uno que ya existe, agregar, error del
// motor, el selector Dirige con la lista nueva y un Usuario sin acceso. Cada cambio es un pedido aparte. 375/412 px,
// claro y oscuro (CAPTURAS=<carpeta> guarda las capturas). Correr: node pruebas/directores.test.mjs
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
const perfil = await mkdtemp(join(tmpdir(), 'dirs-'));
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
const SONGS = base.slice(0, 20).map((s, i) => ({ ...s, id: 'c' + i }));
// Motor simulado con estado: cada acción es un pedido aparte y se anota (a, cuerpo) para comprobar qué mandó la app.
let DIRS, ROL, PEDIDOS;
const reiniciar = () => { ROL = 'admin'; PEDIDOS = [];
  DIRS = [{ n: 'Benito', reuniones: 3, registro: 12 }, { n: 'Celia', reuniones: 1, registro: 0 }, { n: 'Test', reuniones: 0, registro: 0 },
    { n: 'Test2', reuniones: 0, registro: 1 }, { n: 'Prueba', reuniones: 0, registro: 0 }, { n: 'Vilma', reuniones: 0, registro: 2 }]; };
reiniciar();
const k = n => n.trim().toLowerCase();
const motor = (a, b) => {
  if (/Director|^directores$/.test(a)) PEDIDOS.push({ a, ...b, idToken: undefined, iglesia: undefined, v: undefined });
  if (a === 'todo') return { info: {}, canciones: SONGS, historial: [], reuniones: [], personas: DIRS.map(x => x.n) };
  if (a === 'cuenta') return { email: 'd@x.com', rol: ROL, sid: 'a', perfil: { nombre: 'L', opciones: [], instrumentos: [], google: 'L' }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [] };
  if (a === 'revisiones') return { cargas: [], pedidos: [], sugerencias: [], planilla: [] };
  if (/^(sesiones|cuentas|avisos|pedidos|misPedidosLink|misNotas|misBorradores)$/.test(a)) return [];
  if (a === 'miRol') return { email: 'd@x.com', rol: ROL };
  if (a === 'directores') return DIRS;
  if (a === 'agregarDirector') { if (DIRS.some(x => k(x.n) === k(b.nombre))) return { err: 'Ya está en la lista.', code: 'existe' }; DIRS = [...DIRS, { n: b.nombre.trim(), reuniones: 0, registro: 0 }]; return DIRS; }
  if (a === 'borrarDirector') { DIRS = DIRS.filter(x => x.n !== b.nombre); return DIRS; }
  if (a === 'renombrarDirector') { const x = DIRS.find(o => o.n === b.nombre), o = DIRS.find(y => y !== x && k(y.n) === k(b.nuevo));
    if (o && !b.unir) return { err: 'Ya existe.', code: 'existe' };
    DIRS = o ? DIRS.filter(y => y !== x).map(y => y === o ? { ...o, reuniones: o.reuniones + x.reuniones, registro: o.registro + x.registro } : y) : DIRS.map(y => y === x ? { ...x, n: b.nuevo } : y); return DIRS; }
  return null;
};
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }] }, S);
ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
  const q = m.params.request, u = new URL(q.url); let b = {}; try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
  const d = motor(b.a || u.searchParams.get('a'), b), r = d && d.err ? { ok: false, error: d.err, code: d.code } : { ok: true, data: d };
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify(r)).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(400); };
const sesion = rol => ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: '${rol}', exp: 9999999999 })); true`);
const clic = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('no está: ' + ${JSON.stringify(sel)}); e.click(); return true; })()`);
const texto = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ''`);
const fila = n => `[...document.querySelectorAll('.dirs li')].find(li => li.querySelector('b').textContent === ${JSON.stringify(n)})`;
// v271: las acciones están en el menú ⋯ de la fila.
const boton = async (n, que) => { await ev(`${fila(n)}.querySelector('[data-mas]').click(), true`); await pausa(150);
  await ev(`document.querySelector('.pop.menu [data-a="${que}"]').click(), true`); await pausa(250); };
const nombres = () => ev(`[...document.querySelectorAll('.dirs li b')].map(b => b.textContent)`);
const escribir = async (sel, v) => { await ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.value = ${JSON.stringify(v)}; return true; })()`); };
const enviarForm = sel => ev(`document.querySelector(${JSON.stringify(sel)}).requestSubmit(), true`);
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const ultimo = () => PEDIDOS[PEDIDOS.length - 1] || {};
const CAPT = process.env.CAPTURAS || '';
try {
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
  await sesion('admin'); await abrir('#/ajustes/admin'); await hasta(`!!document.querySelector('#drb')`, 20000);   // v277: en Administración
  // El botón está en Ajustes para un Administrador y lleva a la pantalla.
  await clic('#drb'); await hasta(`document.body.dataset.screen === 'directores' && document.querySelectorAll('.dirs li').length === 6`, 15000);
  ok(JSON.stringify(await nombres()) === JSON.stringify(['Benito', 'Celia', 'Test', 'Test2', 'Prueba', 'Vilma']), 'lista inicial');
  ok((await ev(`${fila('Benito')}.querySelector('span').textContent`)) === '3 reuniones · 12 en el Registro', 'usos de Benito');
  ok((await ev(`${fila('Test')}.querySelector('span').textContent`)) === '0 reuniones · 0 en el Registro', 'usos de Test');

  // v271: a 360, 375 y 412 px, claro y oscuro: filas del mismo alto, nombre y usos en un renglón cada uno (un nombre largo se corta
  // con "…"), ⋯ de 44 px como mínimo, que abre Renombrar, Vincular y Borrar (rojo, último, separado).
  for (const [w, osc] of [[360, false], [360, true], [375, false], [375, true], [412, false], [412, true]]) {
    const tag = `${w} ${osc ? 'oscuro' : 'claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 820, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S); await pausa(200);
    const m = await ev(`(() => { const L = [...document.querySelectorAll('.dirs li')];
      const lb = L[0].querySelector('b'), viejo = lb.textContent; lb.textContent = 'María de los Ángeles Fernández Rodríguez de la Santísima Trinidad';
      const r = L.map(li => { const s = li.querySelector('.ctan span'), b = li.querySelector('b'), k = li.querySelector('[data-mas]').getBoundingClientRect();
        return { alto: Math.round(li.getBoundingClientRect().height), sp: Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)),
          bn: Math.round(b.getBoundingClientRect().height / parseFloat(getComputedStyle(b).lineHeight)), bder: b.getBoundingClientRect().right, kw: k.width, kh: k.height, kizq: k.left }; });
      const corta = lb.scrollWidth > lb.clientWidth && getComputedStyle(lb).textOverflow === 'ellipsis'; lb.textContent = viejo; return { r, corta, ancho: document.documentElement.scrollWidth <= innerWidth }; })()`);
    ok(m.r.every(f => f.alto === m.r[0].alto), `${tag}: filas de distinto alto ${m.r.map(f => f.alto)}`);
    ok(m.r.every(f => f.sp === 1 && f.bn === 1), `${tag}: texto en más de un renglón ${JSON.stringify(m.r.map(f => [f.bn, f.sp]))}`);
    ok(m.r.every(f => f.kw >= 44 && f.kh >= 44 && f.bder <= f.kizq), `${tag}: ⋯ chico o tapado`);
    ok(m.corta && m.ancho, `${tag}: el nombre largo no se corta con "…" o la página se ensancha`);
    await ev(`${fila('Benito')}.querySelector('[data-mas]').click(), true`); await pausa(200);
    const mn = await ev(`(() => { const p = document.querySelector('.pop.menu'); return p ? { t: [...p.querySelectorAll('button')].map(b => b.textContent), del: p.lastElementChild.classList.contains('del'), sep: !!p.querySelector('.sep + .del'), color: getComputedStyle(p.lastElementChild).color === getComputedStyle(document.documentElement).getPropertyValue('--danger').trim() || getComputedStyle(p.lastElementChild).color } : null; })()`);
    ok(mn && JSON.stringify(mn.t) === '["Renombrar","Vincular a una cuenta","Borrar"]' && mn.del && mn.sep, `${tag}: menú ⋯ ${JSON.stringify(mn)}`);
    if (CAPT) { const c = await cdp('Page.captureScreenshot', { format: 'png' }, S); await writeFile(join(CAPT, `directores-menu-${w}-${osc ? 'oscuro' : 'claro'}.png`), Buffer.from(c.result.data, 'base64')); }
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), true`); await pausa(200);
    ok(!(await ev(`!!document.querySelector('.pop')`)), `${tag}: Escape no cierra el menú`);
    if (CAPT) { const c = await cdp('Page.captureScreenshot', { format: 'png' }, S); await writeFile(join(CAPT, `directores-lista-${w}-${osc ? 'oscuro' : 'claro'}.png`), Buffer.from(c.result.data, 'base64')); }
  }
  // Capturas a 375 y 412 px, claro y oscuro (con una confirmación abierta).
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 820, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S);
    await boton('Test2', 'bor'); await pausa(300);
    const r = await ev(`({ ancho: document.documentElement.scrollWidth <= innerWidth, btn: [...document.querySelectorAll('.dirs [data-mas]')].every(d => d.getBoundingClientRect().right <= innerWidth) })`);
    ok(r.ancho && r.btn, `${w} ${osc ? 'oscuro' : 'claro'}: la página se ensancha o los botones se salen`);
    if (CAPT) { const c = await cdp('Page.captureScreenshot', { format: 'png' }, S); await writeFile(join(CAPT, `directores-${w}-${osc ? 'oscuro' : 'claro'}.png`), Buffer.from(c.result.data, 'base64')); }
    await ev(`document.querySelector('[data-ask] #n').click(), true`); await pausa(300);
  }
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 820, deviceScaleFactor: 2, mobile: true }, S);

  // Borrar Test: confirma, sin casilla del Registro (no tiene filas); "No" no manda nada.
  let n0 = PEDIDOS.length; await boton('Test', 'bor');
  ok(/¿Borrar a Test de la lista\?/.test(await texto('[data-ask] .cq')), 'confirmación de borrar');
  ok(!(await ev(`!!${fila('Test')}.querySelector('#drr')`)), 'Test no tiene filas del Registro: sin casilla');   // v270: en su fila (la confirmación de Test2 puede estar saliendo)
  await clic('[data-ask] #n'); await pausa(300); ok(PEDIDOS.length === n0, '"No" no manda nada');
  await boton('Test', 'bor'); await clic('[data-ask] #y'); await hasta(`!${fila('Test')}`);
  ok(ultimo().a === 'borrarDirector' && ultimo().nombre === 'Test' && ultimo().registro === false, 'borrar Test: pedido ' + JSON.stringify(ultimo()));

  // Borrar Test2 con su fila del Registro.
  await boton('Test2', 'bor'); ok(/Borrar también su fila del Registro/.test(await texto('[data-ask] .cq')), 'casilla del Registro de Test2');
  await clic('#drr'); await clic('[data-ask] #y'); await hasta(`!${fila('Test2')}`);
  ok(ultimo().a === 'borrarDirector' && ultimo().nombre === 'Test2' && ultimo().registro === true, 'borrar Test2: pedido ' + JSON.stringify(ultimo()));
  await boton('Prueba', 'bor'); await clic('[data-ask] #y'); await hasta(`!${fila('Prueba')}`);

  // Renombrar: la confirmación dice cuánto cambia; manda nombre y nuevo, sin unir.
  await boton('Benito', 'ren'); await escribir('#drv', 'Benito R.'); await enviarForm('#drf'); await pausa(200);
  ok(await texto('[data-ask] .cq') === '¿Cambiar Benito por Benito R.? También cambia en 3 reuniones y 12 filas del Registro.', 'confirmación de renombrar: ' + await texto('[data-ask] .cq'));
  await clic('[data-ask] #y'); await hasta(`!!${fila('Benito R.')}`);
  ok(ultimo().a === 'renombrarDirector' && ultimo().nombre === 'Benito' && ultimo().nuevo === 'Benito R.' && ultimo().unir === false, 'renombrar: pedido ' + JSON.stringify(ultimo()));

  // Renombrar a uno que ya existe (sin mayúsculas): ofrece unir y manda unir: true con el nombre que ya estaba.
  await boton('Celia', 'ren'); await escribir('#drv', 'benito r.'); await enviarForm('#drf'); await pausa(200);
  ok(/Benito R\. ya está en la lista\. ¿Unir a Celia con Benito R\.\?/.test(await texto('[data-ask] .cq')), 'ofrece unir: ' + await texto('[data-ask] .cq'));
  await clic('[data-ask] #y'); await hasta(`!${fila('Celia')}`);
  ok(ultimo().a === 'renombrarDirector' && ultimo().nuevo === 'Benito R.' && ultimo().unir === true, 'unir: pedido ' + JSON.stringify(ultimo()));
  ok((await ev(`${fila('Benito R.')}.querySelector('span').textContent`)) === '4 reuniones · 12 en el Registro', 'unir: usos juntos');

  // Agregar; repetido muestra el error del motor.
  await escribir('#drn', 'Magui'); await enviarForm('#dra'); await hasta(`!!${fila('Magui')}`);
  ok(ultimo().a === 'agregarDirector' && ultimo().nombre === 'Magui', 'agregar: pedido');
  await escribir('#drn', 'vilma'); await enviarForm('#dra'); await hasta(`document.querySelector('#dre').textContent === 'Ya está en la lista.'`);
  ok(JSON.stringify(await nombres()) === JSON.stringify(['Benito R.', 'Vilma', 'Magui']), 'lista final: ' + JSON.stringify(await nombres()));
  ok(PEDIDOS.filter(p => p.a !== 'directores').length === 7, 'un pedido por cambio: ' + PEDIDOS.map(p => p.a).join(','));

  // El selector de "Dirige" (Nueva reunión) ya usa la lista nueva.
  await ev(`location.hash = '#/reuniones/nueva', true`); await hasta(`!!document.querySelector('#fp')`);
  const op = await ev(`[...document.querySelector('#fp').options].map(o => o.value).filter(v => v !== '__new')`);
  ok(JSON.stringify(op) === JSON.stringify(['Benito R.', 'Vilma', 'Magui']), 'selector Dirige: ' + JSON.stringify(op));

  // Un Usuario no ve el botón ni la pantalla.
  reiniciar(); ROL = 'usuario'; await sesion('usuario'); await abrir('#/ajustes'); await pausa(1500);
  ok(!(await ev(`!!document.querySelector('#drb')`)), 'Usuario: sin botón Directores');
  await abrir('#/ajustes/directores'); await pausa(800);
  ok(!(await ev(`!!document.querySelector('.dirs')`)) && PEDIDOS.length === 0, 'Usuario: sin lista ni pedidos');
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('directores: FALLA', fallas); process.exit(1); }
console.log('directores: ok (lista con usos, borrar con y sin Registro, renombrar, unir, agregar, error, selector, Usuario sin acceso; 375/412 claro/oscuro)');
process.exit(0);
