// v272: molde de diálogos y formularios cortos (SPEC §0 "Diálogos"), en Directores contra un motor simulado, a 360, 375 y
// 412 px, claro y oscuro: en Vincular la etiqueta va arriba del selector, el selector mide y redondea igual que un campo de
// texto (con flecha propia, no la nativa), y los botones van en un renglón (secundario a la izquierda, principal a la derecha)
// o apilados a lo ancho con el principal arriba. Mismo relleno en todos. CAPTURAS=<carpeta> guarda Vincular, Renombrar y Borrar.
// Correr: node pruebas/dialogos.test.mjs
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
  if (a === 'cuentasVincular') return CTAS_FALLA ? { err: 'Sin conexión con el motor.' } : CTAS;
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
  if ((b.a || u.searchParams.get('a')) === 'cuentasVincular' && DEMORA) await pausa(DEMORA);   // v273: motor lento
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

// v273: lista de cuentas que devuelve el motor, cuánto tarda en contestarla y si falla.
let CTAS = [{ c: 'cf', nombre: 'Felicitas', de: '' }, { c: 'cl', nombre: 'Benito López', de: '' }], DEMORA = 0, CTAS_FALLA = false;
const MEDIR = `(() => { const a = document.querySelector('[data-ask] .askf'), r = e => e.getBoundingClientRect();
  const lab = a.querySelector('.acn'), sel = a.querySelector('.elegir, input:not([hidden])'), t = document.querySelector('#drn'), cs = getComputedStyle(sel), ct = getComputedStyle(t);
  const B = [...a.querySelectorAll('.cbtn button')], pr = B.find(b => b.matches('.primary, .danger')), se = B.find(b => b !== pr), ca = getComputedStyle(a);
  const txt = lab ? (() => { const g = document.createRange(); g.selectNodeContents(lab.firstChild); return g.getBoundingClientRect(); })() : null;
  return { titulo: a.querySelector('.dlgt')?.textContent || '', arriba: txt ? txt.bottom <= r(sel).top : null, etq: lab ? Math.round(r(sel).top - r(lab).top - parseFloat(getComputedStyle(lab).lineHeight)) : null,   // desde el renglón de la etiqueta (no el dibujo de las letras)
    alto: [Math.round(r(sel).height), Math.round(r(t).height)], radio: [cs.borderTopLeftRadius, ct.borderTopLeftRadius], fondo: [cs.backgroundColor, ct.backgroundColor],
    borde: [cs.borderTopColor, ct.borderTopColor], nativo: a.querySelector('select')?.checkVisibility() ? 'select visible' : cs.appearance, flecha: cs.backgroundImage !== 'none',   // v275: el campo de elegir de la app (el select queda oculto)
    bt: [pr.textContent, se.textContent], fila: Math.abs(r(pr).top - r(se).top) < 1, izq: r(se).left < r(pr).left, arribaP: r(pr).bottom <= r(se).top,
    ancho: Math.round(r(pr).width) === Math.round(r(se).width) && Math.round(r(pr).width) === Math.round(a.clientWidth - parseFloat(ca.paddingLeft) - parseFloat(ca.paddingRight)),
    pad: ca.padding, sale: document.documentElement.scrollWidth > innerWidth }; })()`;
const menu = async (n, que) => { await ev(`${fila(n)}.querySelector('[data-mas]').click(), true`); await pausa(150); await ev(`document.querySelector('.pop.menu [data-a="${que}"]').click(), true`); await pausa(400); };
const cerrar = async () => { await ev(`(document.querySelector('[data-ask] #dvx, [data-ask] #drc, [data-ask] #n') || {}).click?.(), true`); await pausa(350); };
const foto = async nombre => { if (!CAPT) return; const c = await cdp('Page.captureScreenshot', { format: 'png' }, S); await writeFile(join(CAPT, nombre + '.png'), Buffer.from(c.result.data, 'base64')); };
try {
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
  await sesion('admin'); await abrir('#/ajustes/directores'); await hasta(`document.querySelectorAll('.dirs li').length === 6`, 20000);
  const pads = new Set();
  for (const [w, osc] of [[360, false], [360, true], [375, false], [375, true], [412, false], [412, true]]) {
    const tag = `${w}-${osc ? 'oscuro' : 'claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 820, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S); await pausa(200);
    await menu('Celia', 'vin'); await hasta(`!!document.querySelector('#dvc')`); await foto(`vincular-${tag}`);
    // SOLOFOTOS=1: solo las capturas (para sacar el "antes" con el código viejo, que no se puede medir igual).
    if (process.env.SOLOFOTOS) { await cerrar(); await menu('Benito', 'ren'); await foto(`renombrar-${tag}`); await cerrar(); await menu('Vilma', 'bor'); await foto(`borrar-${tag}`); await cerrar(); continue; }
    const m = await ev(MEDIR); if (w === 375 && !osc) console.log(JSON.stringify(m));
    ok(m.titulo === 'Vincular a Celia', `${tag}: título "${m.titulo}"`);
    ok(m.arriba && m.etq === 8, `${tag}: la etiqueta no está arriba del selector a 8 px (${m.etq})`);
    ok(m.alto[0] === m.alto[1] && m.radio[0] === m.radio[1] && m.fondo[0] === m.fondo[1] && m.borde[0] === m.borde[1], `${tag}: el selector no es como un campo ${JSON.stringify(m)}`);
    ok(m.nativo === 'none' && m.flecha, `${tag}: selector nativo (${m.nativo})`);
    ok(m.bt[0] === 'Vincular' && m.bt[1] === 'Cancelar', `${tag}: botones ${m.bt}`);
    ok(m.fila ? m.izq : (m.arribaP && m.ancho), `${tag}: botones desordenados ${JSON.stringify(m)}`);
    ok(!m.sale, `${tag}: la página se ensancha`); pads.add(m.pad);
    await cerrar();
    await menu('Benito', 'ren'); await foto(`renombrar-${tag}`); const r = await ev(MEDIR); pads.add(r.pad);
    ok(r.titulo === 'Renombrar a Benito' && r.arriba && r.bt[0] === 'Renombrar' && (r.fila ? r.izq : r.arribaP && r.ancho), `${tag}: Renombrar ${JSON.stringify(r)}`);
    await cerrar();
    await menu('Vilma', 'bor'); pads.add(await ev(`getComputedStyle(document.querySelector('[data-ask] .askf')).padding`));
    await foto(`borrar-${tag}`); await cerrar();
  }
  ok(pads.size === 1, 'relleno distinto entre diálogos: ' + [...pads]);
  // v273: con el motor lento (3 s), Vincular abre al instante: sin lista guardada, "Cargando cuentas…" y Vincular apagado
  // hasta que llega; con lista guardada, la muestra enseguida y la cambia por la nueva sin perder la elegida. Error, adentro.
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 820, deviceScaleFactor: 2, mobile: true }, S);
  const abreEn = async () => { const t0 = Date.now(); await ev(`${fila('Celia')}.querySelector('[data-mas]').click(), true`); await pausa(100);
    await ev(`document.querySelector('.pop.menu [data-a="vin"]').click(), true`); await hasta(`!!document.querySelector('#dvc')`, 5000); return Date.now() - t0 - 100; };
  const estado = () => ev(`({ ops: [...document.querySelectorAll('#dvc option')].map(o => o.textContent), sel: document.querySelector('#dvc').disabled, si: document.querySelector('#dvy').disabled, err: document.querySelector('#dve').textContent })`);
  await ev(`localStorage.removeItem('cancionero.cuentasVincular'), true`); DEMORA = 3000;
  let ms = await abreEn(), e1 = await estado();
  ok(ms < 600, `Vincular sin lista guardada tardó ${ms} ms en abrir`);
  ok(JSON.stringify(e1.ops) === '["Cargando cuentas…"]' && e1.sel && e1.si, 'sin lista: ' + JSON.stringify(e1));
  await hasta(`document.querySelectorAll('#dvc option').length === 3`, 6000); const e2 = await estado();
  ok(!e2.sel && !e2.si && e2.ops[1] === 'Felicitas', 'al llegar la lista: ' + JSON.stringify(e2)); await cerrar();
  CTAS = [...CTAS, { c: 'cn', nombre: 'Nueva Persona', de: '' }];
  ms = await abreEn(); const e3 = await estado();
  ok(ms < 600 && JSON.stringify(e3.ops) === '["Elegí una cuenta","Felicitas","Benito López"]' && !e3.si, `con lista guardada (${ms} ms): ` + JSON.stringify(e3));
  await ev(`(() => { const s = document.querySelector('#dvc'); s.value = 'cl'; return true; })()`);
  await hasta(`document.querySelectorAll('#dvc option').length === 4`, 6000);
  ok(await ev(`document.querySelector('#dvc').value`) === 'cl', 'la lista nueva borró la cuenta elegida'); await cerrar();
  await ev(`localStorage.removeItem('cancionero.cuentasVincular'), true`); DEMORA = 0; CTAS_FALLA = true;
  await abreEn(); await hasta(`!!document.querySelector('#dve').textContent`, 5000);
  ok(/No se pudo traer la lista de cuentas: Sin conexión con el motor\./.test((await estado()).err), 'error: ' + JSON.stringify(await estado())); await cerrar();
  CTAS_FALLA = false;
  // Lo que hace sigue igual: vincular (con su confirmación) manda el pedido.
  await menu('Celia', 'vin'); await hasta(`document.querySelectorAll('#dvc option').length > 1`);
  await ev(`(() => { const s = document.querySelector('#dvc'); s.value = 'cf'; return true; })()`); await ev(`document.querySelector('#dvf').requestSubmit(), true`); await pausa(200);
  ok(/¿Vincular a Celia con la cuenta de Felicitas\?/.test(await texto('[data-ask] .cq')), 'confirmación de vincular: ' + await texto('[data-ask] .cq'));
  // v274: "+ Agregar otro nombre…" del selector Dirige (Nueva reunión): también con el molde (título, etiqueta arriba,
  // Cancelar | Agregar en un renglón o apilados con Agregar arriba), a 360, 375 y 412 px, claro y oscuro.
  await abrir('#/reuniones/nueva'); await hasta(`!!document.querySelector('#fp')`, 15000);
  for (const [w, osc] of [[360, false], [360, true], [375, false], [375, true], [412, false], [412, true]]) {
    const tag = `${w}-${osc ? 'oscuro' : 'claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 820, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S); await pausa(200);
    await ev(`(() => { const s = document.querySelector('#fp'); s.value = '__new'; s.dispatchEvent(new Event('change')); return true; })()`); await pausa(300);
    await ev(`(document.querySelector('.newp') || document.body).scrollIntoView({ block: 'center' }), true`); await pausa(200); await foto(`agregar-nombre-${tag}`);
    if (!process.env.SOLOFOTOS) {
      const m = await ev(`(() => { const a = document.querySelector('.newp'), r = e => e.getBoundingClientRect(), lab = a.querySelector('.acn'), i = a.querySelector('input'), t = document.querySelector('#fn');
        const B = [...a.querySelectorAll('.cbtn button')], pr = a.querySelector('.cbtn .primary'), se = B.find(b => b !== pr);
        return { t: a.querySelector('.dlgt')?.textContent, etq: Math.round(r(i).top - r(lab).top - parseFloat(getComputedStyle(lab).lineHeight)), alto: [Math.round(r(i).height), Math.round(r(t).height)],
          bt: [pr.textContent, se.textContent], fila: Math.abs(r(pr).top - r(se).top) < 1, izq: r(se).left < r(pr).left, arribaP: r(pr).bottom <= r(se).top, pad: getComputedStyle(a).padding, sale: document.documentElement.scrollWidth > innerWidth }; })()`);
      ok(m.t === 'Agregar un nombre' && m.etq === 8 && m.alto[0] === m.alto[1] && m.bt[0] === 'Agregar' && m.bt[1] === 'Cancelar' && (m.fila ? m.izq : m.arribaP) && m.pad === '16px' && !m.sale, `${tag}: Agregar un nombre ${JSON.stringify(m)}`);
    }
    await ev(`[...document.querySelectorAll('.newp button')].find(b => /Cancelar|✕/.test(b.textContent + b.getAttribute('aria-label'))).click(), true`); await pausa(200);
  }
  // Agregar sigue igual: queda elegido en el selector.
  await ev(`(() => { const s = document.querySelector('#fp'); s.value = '__new'; s.dispatchEvent(new Event('change')); return true; })()`); await pausa(200);
  await ev(`(() => { const i = document.querySelector('.newp input'); i.value = 'Magui'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return true; })()`); await pausa(800);
  if (!process.env.SOLOFOTOS) ok(await ev(`document.querySelector('#fp') && document.querySelector('#fp').value`) === 'Magui', 'Agregar un nombre con Enter: ' + await ev(`document.querySelector('#fp')?.value`));
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('dialogos: FALLA', fallas); process.exit(1); }
console.log('dialogos: ok (Vincular: etiqueta arriba, selector como un campo, botones en un renglón o apilados; Renombrar; mismo relleno; 360/375/412 claro/oscuro)');
process.exit(0);
