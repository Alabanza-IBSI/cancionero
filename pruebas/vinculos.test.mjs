// v269: director ↔ cuenta y disponibilidad en bandas en la app, contra un motor simulado (cada acción un pedido aparte):
// la pregunta "¿Sos Feli?" aparece solo después de guardar el nombre, con "Aparece en:" (reuniones que dirigió y canciones
// que dirigió); "No soy yo" → "¿Estás seguro?" en rojo; "Volver" y cerrar sin elegir no guardan; "Sí, no soy Feli" guarda;
// la línea "Soy Feli" en Mi perfil → pedido en Revisiones → aprobar; "Sí, soy yo" vincula; Directores (vincular y
// desvincular); banda (aviso y sin elegir a quien no está disponible); un Administrador no puede ocultar y el Dueño sí.
// 375/412 px, claro y oscuro (CAPTURAS=<carpeta> guarda las capturas). Correr: node pruebas/vinculos.test.mjs
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, extname, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { leerSitio } from './fuentes.mjs';
import { defArr } from '../js/songs.js';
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
const perfil = await mkdtemp(join(tmpdir(), 'vinc-'));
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
const SONGS = base.slice(0, 20).map((s, i) => ({ ...s, id: 'c' + i }));
// Una reunión que todavía no pasó, con alguien en la banda que ya no está disponible (cm) y otra con cuenta (cf).
const REU = { id: 'r1', nombre: 'Navidad', fecha: '2099-12-20', director: 'Benito', banda: [{ n: 'Magdalena', c: 'cm', i: ['Voz'] }],
  canciones: SONGS.slice(0, 2).map(s => ({ id: s.id, tono: s.tono || s.key || 'G', quien: 'Benito', arr: defArr(s) })) };
const APARECE = { Feli: [{ fecha: '2026-12-20', nombre: 'Navidad', dirigio: true, canciones: [] }, { fecha: '2026-12-06', nombre: 'Domingo', dirigio: false, canciones: ['Rey de reyes'] }],
  Magui: [{ fecha: '2026-12-13', nombre: 'Santa Cena', dirigio: false, canciones: ['Rey de reyes + Way Maker'] }] };
// Motor simulado con estado, como motor/Vinculos.js: la pregunta sale solo después de guardar el nombre y sigue hasta contestar.
let ROL, EMAIL, PERF, PEDIDOS, DIRS, CUENTAS;
const reiniciar = (rol, email, nombre, google) => { ROL = rol; EMAIL = email; PEDIDOS = [];
  PERF = { nombre, google, opciones: ['Voz', 'Bajo'], instrumentos: ['Voz'], disponible: true, noSoy: [], pidio: [], preguntar: false };
  DIRS = [{ n: 'Benito', reuniones: 3, registro: 2, cuenta: 'Benito López' }, { n: 'Feli', reuniones: 1, registro: 1 }];
  CUENTAS = [{ email: 'due@x.com', nombre: 'Dueño', rol: 'duenio', cargadas: 0, c: 'cd', instrumentos: ['Voz'], bandas: 0 }, { email: 'flo@x.com', nombre: 'Felicitas', rol: 'usuario', cargadas: 0, c: 'cf', instrumentos: ['Voz'], bandas: 0, oculto: false }]; };
reiniciar('usuario', 'x@x.com', 'X', 'X');
const parecidoA = n => Object.keys(APARECE).filter(k => n.toLowerCase().slice(0, 3) === k.toLowerCase().slice(0, 3) && !PERF.noSoy.includes(k));
const vista = () => { const v = { ...PERF }; delete v.preguntar; const L = PERF.preguntar ? parecidoA(PERF.nombre) : [];
  if (L.length) v.parecidos = L.map(n => ({ n, aparece: APARECE[n] })); return v; };
const motor = (a, b) => {
  if (!/^(todo|cuenta|miRol|revisiones|sesiones|avisos|misPedidosLink|misNotas|misBorradores|directores|bandaOpciones)$/.test(a)) PEDIDOS.push({ a, ...b, idToken: undefined, iglesia: undefined, v: undefined });
  if (a === 'todo') return { info: { nombre: 'Iglesia de prueba' }, canciones: SONGS, historial: [], reuniones: [REU], personas: DIRS.map(x => x.n) };
  if (a === 'cuenta') return { email: EMAIL, rol: ROL, sid: 'a', perfil: vista(), revisiones: REVS(), avisos: [], sesiones: [] };
  if (a === 'perfil') return vista();
  if (a === 'guardarPerfil') { const n = (b.nombre || '').trim() || PERF.google, cambio = n !== PERF.nombre;
    Object.assign(PERF, { nombre: n, instrumentos: b.instrumentos || [] }); if (b.disponible !== undefined) PERF.disponible = b.disponible; if (cambio) PERF.preguntar = true; return vista(); }
  if (a === 'contestarParecido') { if (b.si) { PERF.preguntar = false; } else { PERF.noSoy.push(b.n); if (!parecidoA(PERF.nombre).length) PERF.preguntar = false; } return vista(); }
  if (a === 'pedirSoy') { PERF.pidio.push(b.n); return vista(); }
  if (a === 'revisiones') return REVS();
  return otros(a, b);
};
const REVS = () => ({ cargas: [], pedidos: ROL === 'usuario' ? [] : [{ id: 'v1', tipo: 'soy', n: 'Feli', quien: 'flo@x.com', nombre: 'Felicitas', aparece: 2, fecha: '2026-12-23T10:00:00Z' },
    { id: 'p1', cancion: 'c0', titulo: SONGS[0].titulo, quien: 'x@x.com', nombre: 'Otro', fecha: '2026-12-23T10:00:00Z' }], sugerencias: [], planilla: [] });
const otros = (a, b) => {
  if (a === 'resolverPedidoSoy') return {};
  if (a === 'cuentas') return CUENTAS;
  if (a === 'ocultarCuenta') { if (ROL !== 'duenio') return { err: 'Solo el dueño del cancionero puede hacer esto.', code: 'duenio' }; CUENTAS.find(c => c.email === b.email).oculto = b.oculto; return CUENTAS; }
  if (a === 'directores') return DIRS;
  if (a === 'cuentasVincular') return [{ c: 'cf', nombre: 'Felicitas' }, { c: 'cl', nombre: 'Benito López' }];
  if (a === 'vincularDirector') { DIRS = DIRS.map(x => x.n === b.n ? { ...x, n: 'Felicitas', cuenta: 'Felicitas' } : x); return DIRS; }
  if (a === 'desvincularDirector') { DIRS = DIRS.map(x => x.n === b.n ? { n: x.n, reuniones: x.reuniones, registro: x.registro } : x); return DIRS; }
  if (a === 'bandaOpciones') return [{ c: 'cm', nombre: 'Magdalena', instrumentos: ['Voz'], fuera: 1 }, { c: 'cf', nombre: 'Felicitas', instrumentos: ['Voz'] }, { c: 'ci', nombre: 'Sin Completar', instrumentos: [] }, { c: 'co', nombre: 'Mario Oculto', instrumentos: [], fuera: 1 }];
  if (/^(sesiones|avisos|pedidos|misPedidosLink|misNotas|misBorradores)$/.test(a)) return [];
  if (a === 'miRol') return { email: EMAIL, rol: ROL };
  return {};
};
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }] }, S);
ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
  const q = m.params.request, u = new URL(q.url); let b = {}; try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
  const d = motor(b.a || u.searchParams.get('a'), b), r = d && d.err ? { ok: false, error: d.err, code: d.code } : { ok: true, data: d };
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify(r)).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
// Se espera a que la app haya arrancado antes de cambiarle la ruta: si no, se abre en Inicio y lo que se busca no llega nunca.
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(300); await hasta(`!!document.querySelector('#app') && !document.querySelector('.esq')`, 15000); await pausa(500); };
const sesion = (rol, email, nombre) => ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: '${email}', nombre: '${nombre}', rol: '${rol}', exp: 9999999999 })); true`);
const clic = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('no está: ' + ${JSON.stringify(sel)}); e.click(); return true; })()`);
const texto = sel => ev(`((document.querySelector(${JSON.stringify(sel)}) || {}).textContent || '').replace(/\\s+/g, ' ').trim()`);
const hay = sel => ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const escribir = sel => v => ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const pedidos = a => PEDIDOS.filter(p => p.a === a);
const llegue = async (a, cond = () => true, ms = 8000) => { for (const t0 = Date.now(); Date.now() - t0 < ms && !pedidos(a).some(cond);) await pausa(50); };   // el pedido, no un tiempo fijo
const CAPT = process.env.CAPTURAS || '';
const captura = async nombre => { if (!CAPT) return; const c = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }, S); await writeFile(join(CAPT, nombre + '.png'), Buffer.from(c.result.data, 'base64')); };
// Contraste del rojo contra el fondo de la tarjeta (WCAG): texto chico, al menos 4,5.
const contraste = sel => ev(`(() => { const lum = c => { const [r, g, b] = c.match(/[\\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const e = document.querySelector(${JSON.stringify(sel)}); let f = e, bg = 'rgba(0, 0, 0, 0)'; while (f && /rgba\\(0, 0, 0, 0\\)|transparent/.test(bg)) { bg = getComputedStyle(f).backgroundColor; f = f.parentElement; }
  const a = lum(getComputedStyle(e).color), b = lum(bg); return { color: getComputedStyle(e).color, peligro: getComputedStyle(e).color === getComputedStyle(document.querySelector('.err') || e).color, ratio: Math.round((Math.max(a, b) + .05) / (Math.min(a, b) + .05) * 10) / 10 }; })()`);
const medidas = async (w, osc) => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 820, deviceScaleFactor: 2, mobile: true }, S);
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S);
  await pausa(250);
};
try {
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
  await medidas(375, false);

  // ---- Felicitas: la pregunta aparece solo después de guardar el nombre ----
  reiniciar('usuario', 'flo@x.com', 'Felicitas Gómez', 'Felicitas Gómez');
  await sesion('usuario', 'flo@x.com', 'Felicitas Gómez'); await abrir('#/ajustes/perfil'); await hasta(`!!document.querySelector('#pfn')`, 15000); await pausa(800);
  ok(!(await hay('#pfsoy .soyq')), 'al entrar no pregunta');
  await escribir('#pfn')('Feli Gómez'); await clic('#pfg'); await hasta(`!!document.querySelector('#pfsoy .soyq')`);
  ok(pedidos('guardarPerfil').length === 1, 'guardar: un pedido');
  ok(await texto('#soyt') === '¿Sos Feli?', 'título: ' + await texto('#soyt'));
  ok(await texto('.soya') === 'Aparece en:', 'Aparece en');
  const items = await ev(`[...document.querySelectorAll('.soyl li')].map(li => li.textContent.replace(/\\s+/g, ' ').trim())`);
  ok(items.length === 2 && /Navidad.*Dirigió la reunión/.test(items[0]) && /Domingo.*Dirigió Rey de reyes/.test(items[1]), 'lista de reuniones: ' + JSON.stringify(items));
  ok(await ev(`document.querySelector('#soysi').classList.contains('primary') && document.querySelector('#soysi').textContent === 'Sí, soy yo'`), '"Sí, soy yo" principal');
  ok(await ev(`!document.querySelector('#soyno').classList.contains('primary') && document.querySelector('#soyno').textContent === 'No soy yo'`), '"No soy yo" secundario');
  const sep = await ev(`document.querySelector('#soyno').getBoundingClientRect().top - document.querySelector('#soysi').getBoundingClientRect().bottom`);
  ok(sep >= 24, '"No soy yo" separado del principal: ' + sep);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    await medidas(w, osc); await ev(`document.querySelector('#pfsoy').scrollIntoView(), true`);
    const r = await ev(`({ ancho: document.documentElement.scrollWidth <= innerWidth, dentro: [...document.querySelectorAll('#pfsoy button')].every(b => b.getBoundingClientRect().right <= innerWidth) })`);
    ok(r.ancho && r.dentro, `${w} ${osc ? 'oscuro' : 'claro'}: la pregunta se sale`);
    await captura(`soy-pregunta-${w}-${osc ? 'oscuro' : 'claro'}`);
  }
  await medidas(375, false);

  // "No soy yo" → "¿Estás seguro?" en rojo → "Volver" no guarda nada.
  await clic('#soyno'); await hasta(`!!document.querySelector('#soyct')`);
  ok(await texto('#soyct') === '¿Estás seguro?', 'título de la confirmación');
  ok(await texto('#soycd') === 'No te lo vamos a volver a preguntar. Si en realidad eras vos, podés corregirlo después desde Mi perfil.', 'texto de la confirmación: ' + await texto('#soycd'));
  ok(await texto('#soyv') === 'Volver' && await texto('#soyok') === 'Sí, no soy Feli', 'botones de la confirmación');
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    await medidas(w, osc); await ev(`document.querySelector('#pfsoy').scrollIntoView(), true`);
    for (const s of ['#soyct', '#soycd']) { const c = await contraste(s); ok(c.peligro && c.ratio >= 4.5, `${w} ${osc ? 'oscuro' : 'claro'}: ${s} rojo legible ${JSON.stringify(c)}`); }
    await captura(`soy-confirma-${w}-${osc ? 'oscuro' : 'claro'}`);
  }
  await medidas(375, false);
  await clic('#soyv'); await hasta(`!!document.querySelector('#soysi')`);
  ok(pedidos('contestarParecido').length === 0, '"Volver" no manda nada');

  // Cerrar sin elegir (salir de la pantalla con la confirmación abierta): no se guarda y vuelve a preguntar.
  await clic('#soyno'); await hasta(`!!document.querySelector('#soyct')`);
  await abrir('#/inicio'); await abrir('#/ajustes/perfil'); await hasta(`!!document.querySelector('#pfsoy .soyq')`, 15000);
  ok(pedidos('contestarParecido').length === 0 && await texto('#soyt') === '¿Sos Feli?', 'cerrar sin elegir: no guarda y vuelve a preguntar');

  // "Sí, no soy Feli": guarda y no vuelve a preguntar; aparece la línea para corregir.
  await clic('#soyno'); await hasta(`!!document.querySelector('#soyok')`); await clic('#soyok');
  await hasta(`!document.querySelector('#pfsoy .soyq')`);
  ok(JSON.stringify(pedidos('contestarParecido').map(p => [p.n, p.si])) === '[["Feli",false]]', 'No confirmado: pedido ' + JSON.stringify(pedidos('contestarParecido')));
  await abrir('#/ajustes/perfil'); await hasta(`!!document.querySelector('#pfn')`, 15000); await pausa(800);
  await hasta(`!!document.querySelector('.soyc')`);
  ok(!(await hay('#pfsoy .soyq')), 'después del No: no vuelve a preguntar');
  ok(/^Dijiste que no eras Feli\. ¿Era un error\? Soy Feli$/.test(await texto('.soyc')), 'línea en Mi perfil: ' + await texto('.soyc'));
  await captura('soy-linea-375-claro');
  await clic('[data-soy]'); await hasta(`/Pediste que te vinculen con Feli/.test(document.querySelector('.soyc')?.textContent)`);
  ok(JSON.stringify(pedidos('pedirSoy').map(p => p.n)) === '["Feli"]', '"Soy Feli": pedido a Revisiones');

  // Disponible para bandas: se guarda al tocar.
  await abrir('#/ajustes/avisos'); await hasta(`!!document.querySelector('#pfd')`, 15000);   // v277: en Avisos y disponibilidad
  await clic('#pfd'); await llegue('guardarPerfil', p => p.disponible === false);
  ok(pedidos('guardarPerfil').some(p => p.disponible === false), 'disponible apagado: pedido');

  // Usuario sin la línea: Magdalena no dijo "No".
  reiniciar('usuario', 'mag@x.com', 'Magdalena', 'Magdalena');
  await sesion('usuario', 'mag@x.com', 'Magdalena'); await abrir('#/ajustes/perfil'); await hasta(`!!document.querySelector('#pfn')`, 15000); await pausa(800);
  ok(!(await hay('.soyc')), 'quien no dijo "No" no ve la línea');
  // Magui ↔ Magdalena (cambio de instrumento: no pregunta; cambio de nombre: sí): la lista trae la canción que dirigió.
  await escribir('#pfn')('Magda'); await clic('#pfg'); await hasta(`!!document.querySelector('#pfsoy .soyq')`);
  ok(await texto('#soyt') === '¿Sos Magui?' && /Santa Cena.*Dirigió Rey de reyes \+ Way Maker/.test(await texto('.soyl')), 'Magui: canciones sin dirigir la reunión: ' + await texto('.soyl'));
  await clic('#soysi'); await hasta(`!document.querySelector('#pfsoy .soyq')`);
  ok(JSON.stringify(pedidos('contestarParecido').map(p => [p.n, p.si])) === '[["Magui",true]]', '"Sí, soy yo": vincula');

  // ---- Administrador: Revisiones (aprobar vincula), Directores (vincular / desvincular), banda, sin ocultar ----
  reiniciar('admin', 'adm@x.com', 'Ana', 'Ana');
  await sesion('admin', 'adm@x.com', 'Ana'); await abrir('#/ajustes/revisiones'); await hasta(`!!document.querySelector('[data-sa]')`, 15000).catch(async e => { console.log('rvs:', await texto('#app')); throw e; });
  ok(/Felicitas dice que es Feli/.test(await texto('#rvs')), 'Revisiones: pedido de vincular');
  ok(await ev(`[...document.querySelectorAll('h3.ctah')].find(h => /Pedidos de borrar/.test(h.textContent)).textContent.includes('(1)')`), 'el pedido de vincular no va a "Pedidos de borrar"');
  await captura('soy-revisiones-375-claro');
  await clic("[data-sa]"); await llegue('resolverPedidoSoy');
  ok(JSON.stringify(pedidos('resolverPedidoSoy').map(p => [p.pid, p.acepta])) === '[["v1",true]]', 'aprobar: ' + JSON.stringify(pedidos('resolverPedidoSoy')));

  await abrir('#/ajustes/directores'); await hasta(`document.querySelectorAll('.dirs li').length === 2`, 15000);
  // v271: "· vinculado" en el renglón (la cuenta, en el title y en el menú ⋯); las acciones, en el menú.
  ok(/· vinculado$/.test(await texto('.dirs li span')) && await ev(`document.querySelector('.dirs li span').title`) === 'Cuenta: Benito López', 'Directores: muestra la cuenta');
  await ev(`[...document.querySelectorAll('.dirs li')][1].querySelector('[data-mas]').click(), true`); await pausa(150); await clic('.pop.menu [data-a="vin"]'); await hasta(`!!document.querySelector('#dvc option[value="cf"]')`);   // el selector aparece antes que las cuentas
  await ev(`(() => { const s = document.querySelector('#dvc'); s.value = 'cf'; return true; })()`); await ev(`document.querySelector('#dvf').requestSubmit(), true`); await hasta(`!!document.querySelector('[data-ask] #y')`);
  ok(/¿Vincular a Feli con la cuenta de Felicitas\? El nombre pasa a ser Felicitas\./.test(await texto('[data-ask] .cq')), 'confirmación de vincular: ' + await texto('[data-ask] .cq'));
  await clic('[data-ask] #y'); await hasta(`[...document.querySelectorAll('.dirs li span')].some(s => s.title === 'Cuenta: Felicitas')`);
  ok(JSON.stringify(pedidos('vincularDirector').map(p => [p.n, p.c])) === '[["Feli","cf"]]', 'vincular: pedido');
  await ev(`document.querySelector('.dirs li [data-mas]').click(), true`); await pausa(150);
  ok(await texto('.pop.menu [data-a="dsv"]') === 'Desvincular de Benito López', 'menú: desvincular con la cuenta'); await clic('.pop.menu [data-a="dsv"]'); await hasta(`!!document.querySelector('[data-ask] #y')`); await clic('[data-ask] #y'); await llegue('desvincularDirector');
  ok(JSON.stringify(pedidos('desvincularDirector').map(p => p.n)) === '["Benito"]', 'desvincular: pedido');
  await captura('soy-directores-375-claro');

  // Un Administrador ve "Usuarios" (v295) pero no puede ocultar.
  await abrir('#/ajustes/admin'); await hasta(`!!document.querySelector('#rvb')`, 15000); await pausa(300);
  ok(await hay('#rvb') && await hay('#usb'), 'Admin: con botón Usuarios');
  await abrir('#/ajustes/usuarios'); await hasta(`document.querySelectorAll('.usrs li').length === 2`, 15000);
  ok(!(await hay('[data-oc]')) && !(await hay('[data-cta]')), 'Admin: sin "Ocultar" ni "Administrador" en Usuarios');

  // Banda de una reunión que no pasó: quien no está disponible sigue, con aviso; no se puede elegir a nadie fuera.
  await abrir('#/reunion/r1'); await ev(`[...document.querySelectorAll('#app button')].find(b => /^Músico/.test(b.textContent.trim()))?.click(), true`); await hasta(`!!document.querySelector('#ed')`, 15000); await clic('#ed'); await hasta(`!!document.querySelector('[data-re="banda"]')`, 15000); await clic('[data-re="banda"]'); await hasta(`!!document.querySelector('.bndav')`, 15000);
  ok(await texto('.bndav') === 'Magdalena ya no está disponible para bandas.', 'aviso en la banda: ' + await texto('.bndav'));
  await clic('#bad'); await hasta(`!!document.querySelector('#bpq')`); await pausa(300);
  const elegibles = await ev(`[...document.querySelectorAll('#bps [data-pc] b')].map(b => b.textContent)`);
  ok(JSON.stringify(elegibles) === '["Felicitas"]', 'para elegir, solo las disponibles: ' + JSON.stringify(elegibles));
  await ev(`document.querySelector('.bndav').scrollIntoView({ block: 'center' }), true`); await captura('soy-banda-375-claro');
  ok(PEDIDOS.every(p => p.a !== 'ocultarCuenta'), 'Admin: ningún pedido de ocultar');

  // ---- Dueño: ocultar en Usuarios ----
  reiniciar('duenio', 'due@x.com', 'Dueño', 'Dueño');
  await sesion('duenio', 'due@x.com', 'Dueño'); await abrir('#/ajustes/usuarios'); await hasta(`!!document.querySelector('[data-oc="flo@x.com"]')`, 15000);
  await clic('[data-oc="flo@x.com"]'); await llegue('ocultarCuenta');
  ok(JSON.stringify(pedidos('ocultarCuenta').map(p => [p.email, p.oculto])) === '[["flo@x.com",true]]', 'Dueño oculta: pedido');
  for (const [w, osc] of [[375, false], [412, true]]) { await medidas(w, osc); await captura(`soy-usuarios-${w}-${osc ? 'oscuro' : 'claro'}`);
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `Usuarios ${w}: se ensancha`); }
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('vinculos (app): FALLA', fallas); process.exit(1); }
console.log('vinculos (app): ok (pregunta solo al guardar, Aparece en, No → ¿Estás seguro? en rojo, Volver y cerrar no guardan, línea "Soy Feli" → Revisiones → aprobar, Sí vincula, Directores, banda, Admin sin ocultar, Dueño oculta; 375/412 claro/oscuro)');
process.exit(0);
