// v278: Ajustes → Mi perfil → Mi registro (motor a=miRegistro simulado). Velocidad con CPU 6× (375 px), mediana de 5:
// abrir Mi registro y sus listas < 200 ms con lo guardado (filas en el primer cuadro), volver < 150 ms, la tarea más larga
// de cada vuelta en mediana ≤ 100 ms. A 375 y 412 px, claro y oscuro: capturas; una canción por renglón (nombre · tono ·
// fecha, "—" sin tono); ⋯ → Más info con un tono distinto por línea; buscador sin acentos ni mayúsculas; cargada abre y la
// flecha vuelve a la lista; no cargada no hace nada (sin selección ni menú); Reuniones con su leyenda, abre y vuelve;
// Dueño elige persona con la hoja de la app (pide con persona); Usuario sin selector; sin vincular: mensaje y "¿Sos …?".
// CAPTURAS=<carpeta>. Correr: node pruebas/miregistro-app.test.mjs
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
const perfil = await mkdtemp(join(tmpdir(), 'mreg-'));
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
let ROL = 'duenio', PEDIDOS = [], VINC = true;
const perfilDe = () => ({ nombre: 'Leandro', opciones: ['Voz', 'Piano'], instrumentos: ['Voz'], google: 'Leandro', disponible: true });
const T = SONGS.map(s => s.titulo);
// Lo de Leandro: dos cargadas (c0 en B dos veces y C; c1 con modulación), una de antes de la app con versión entre paréntesis, tono vacío.
const MIO = { persona: 'Leandro', canciones: [
  { id: 'c0', titulo: T[0], f: '2026-11-01', t: 'C', tonos: [{ t: 'C', f: '2026-11-01', veces: 1 }, { t: 'B', f: '2025-06-01', veces: 2 }] },
  { id: 'c1', titulo: T[1], f: '2026-10-04', t: 'G→Ab→A', tonos: [{ t: 'G→Ab→A', f: '2026-10-04', veces: 1 }] },
  { id: null, titulo: 'Cordero de Dios (en vivo)', f: '2025-07-01', t: '', tonos: [{ t: '', f: '2025-07-01', veces: 1 }] },
  { id: null, titulo: 'Cordero de Dios', f: '2025-05-01', t: 'D', tonos: [{ t: 'D', f: '2025-05-01', veces: 3 }] }],
  reuniones: [{ id: 'r1', nombre: 'Domingo', fecha: '2026-12-06' }] };
const REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2026-12-06', director: 'Leandro', canciones: [{ pid: 'p1', id: 'c0', tono: 'C', quien: 'Leandro' }] }];
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Feli', 'Benito', 'Leandro'] };
  if (a === 'cuenta') return { email: 'd@x.com', rol: ROL, sid: 'a', perfil: perfilDe(), revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'miRol') return { email: 'd@x.com', rol: ROL };
  if (a === 'miRegistro') return !VINC ? { sinVincular: true, parecidos: [{ n: 'Lean', aparece: [{ fecha: '2026-12-06', nombre: 'Domingo', dirigio: true, canciones: [] }] }] }
    : b.persona ? { persona: b.persona, canciones: [{ id: 'c2', titulo: T[2], f: '2026-09-01', t: 'E', tonos: [{ t: 'E', f: '2026-09-01', veces: 1 }] }], reuniones: [] } : MIO;
  if (/^(sesiones|cuentas|avisos|pedidos|misPedidosLink|misNotas|misBorradores|directores)$/.test(a)) return [];
  return null;
};
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }] }, S);
ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
  const q = m.params.request, u = new URL(q.url); let b = {}; try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
  const a = b.a || u.searchParams.get('a'); PEDIDOS.push(a === 'miRegistro' ? 'miRegistro:' + (b.persona || '') : a);
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: motor(a, b) })).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(500); await ev('document.fonts.ready.then(() => true)'); };
const LARGAS = `window.__L || (window.__L = [], new PerformanceObserver(l => window.__L.push(...l.getEntries().map(e => ({ t: e.startTime, d: e.duration })))).observe({ type: 'longtask', buffered: false }), true)`;
const tocar = sel => ev(`new Promise(ok => { ${LARGAS}; const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('no está: ' + ${JSON.stringify(sel)});
  const t0 = performance.now(); e.click(); requestAnimationFrame(() => setTimeout(() => { const ms = performance.now() - t0;
    setTimeout(() => ok({ ms: Math.round(ms), largas: window.__L.filter(x => x.t >= t0 - 1 && x.t <= t0 + ms + 300 && x.d > 100).map(x => Math.round(x.d)) }), 400); })); })`);

const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const CAPT = process.env.CAPTURAS || '';
const foto = async n => { if (!CAPT) return; const c = await cdp('Page.captureScreenshot', { format: 'png' }, S); await writeFile(join(CAPT, n + '.png'), Buffer.from(c.result.data, 'base64')); };
const med = v => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)];
const sesion = rol => ev(`localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'Leandro', rol: '${rol}', exp: 9999999999 })); true`);
const hash = () => ev('location.hash');
const txt = s => ev(`[...document.querySelectorAll(${JSON.stringify(s)})].map(e => e.innerText.replace(/\\s+/g, ' ').trim())`);
try {
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body'); await ev('localStorage.clear(), true'); await sesion('duenio');
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }, S);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true }, S);
  // Lo guardado (como después de abrirlo una vez): Mi registro con la CPU normal.
  await abrir('#/ajustes/registro'); await hasta(`/Canciones \\(4\\)/.test(document.querySelector('#mrb')?.textContent)`, 15000);
  // La app abre en Inicio (ahí se prepara de antemano el maquetado de Ajustes) y se llega a Mi perfil tocando.
  await abrir('#/inicio'); await pausa(5000);
  await ev(`document.querySelector('[data-tab="ajustes"]').click(); true`); await hasta(`!!document.querySelector('.ajidx [href="#/ajustes/perfil"]')`);
  await ev(`document.querySelector('.ajidx [href="#/ajustes/perfil"]').click(); true`); await hasta(`!!document.querySelector('[data-ir="#/ajustes/registro"]')`); await pausa(800);
  // 1. Velocidad.
  await cdp('Emulation.setCPUThrottlingRate', { rate: 6 }, S);
  const M = {}, apunta = (k, r) => { (M[k] = M[k] || { ms: [], largas: [], peor: [] }).ms.push(r.ms); M[k].largas.push(...r.largas); M[k].peor.push(Math.max(0, ...r.largas)); };
  for (let v = 0; v < 5; v++) {
    apunta('Mi registro', await tocar('[data-ir="#/ajustes/registro"]'));
    ok(/Canciones \(4\)/.test(await ev(`document.querySelector('#mrb').textContent`)), 'Mi registro: sin lo guardado al abrir');
    for (const sub of ['canciones', 'reuniones']) {
      apunta(sub, await tocar(`[data-ir="#/ajustes/registro/${sub}"]`));
      ok(await ev(`document.querySelectorAll('#mrl .ajrow').length`) === (sub === 'canciones' ? 4 : 1), `${sub}: las filas no están en el primer cuadro`);
      apunta('volver a Mi registro', await tocar('.back'));
    }
    apunta('volver a Mi perfil', await tocar('.back')); await pausa(300);
  }
  await cdp('Emulation.setCPUThrottlingRate', { rate: 1 }, S);
  for (const [k, x] of Object.entries(M)) { const tope = /^volver/.test(k) ? 150 : 200;
    console.log(`${k}: mediana ${med(x.ms)} ms (${x.ms.join(', ')})${x.largas.length ? ' · tareas largas ' + x.largas.join(', ') : ''}`);
    ok(med(x.ms) < tope, `${k}: mediana ${med(x.ms)} ms (tope ${tope})`);
    ok(med(x.peor) <= 100, `${k}: tareas largas (mediana de la peor por vuelta ${med(x.peor)} ms): ${x.largas.join(', ')}`); }

  // 2. Pantallas a 375 y 412, claro y oscuro.
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 812, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S);
    ok(await ev('innerWidth') === w, `${n}: ancho ${await ev('innerWidth')}`);
    await abrir('#/ajustes/registro'); await hasta(`!!document.querySelector('#mrp') && /Canciones \\(4\\)/.test(document.querySelector('#mrb').textContent)`, 15000);
    ok(await ev(`!!document.querySelector('#mrp').hidden || getComputedStyle(document.querySelector('#mrp')).display === 'none'`) && await ev(`!!document.querySelector('.mrpl .elegir')`), `${n}: el selector de persona no es la hoja de la app`);
    ok(JSON.stringify(await txt('#mrb .rvbtn')) === '["Canciones (4)","Reuniones (1)"]', `${n}: botones ${await txt('#mrb .rvbtn')}`);
    await foto('registro-' + n);
    // Canciones.
    await ev(`document.querySelector('[data-ir="#/ajustes/registro/canciones"]').click(); true`); await hasta(`document.querySelectorAll('#mrl .mrc').length === 4`);
    const filas = await txt('#mrl .mrc .ajrow');
    ok(JSON.stringify(filas) === JSON.stringify([`${T[0]} C · 01-11-2026`, `${T[1]} G→Ab→A · 04-10-2026`, 'Cordero de Dios (en vivo) — · 01-07-2025', 'Cordero de Dios D · 01-05-2025']), `${n}: filas ${JSON.stringify(filas)}`);
    ok(await ev(`document.querySelector('#mrl .mrc .ajrow').tagName === 'A' && document.querySelectorAll('#mrl .nocarg').length === 2 && [...document.querySelectorAll('#mrl .nocarg > .ajrow')].every(e => e.tagName === 'DIV')`), `${n}: cargadas como link, no cargadas como texto`);
    const nc = await ev(`(() => { const e = document.querySelector('#mrl .nocarg > .ajrow'), s = getComputedStyle(e); return { sel: s.userSelect, call: s.webkitTouchCallout || s.getPropertyValue('-webkit-touch-callout'), cur: s.cursor }; })()`);
    ok(nc.sel === 'none' && nc.cur === 'default', `${n}: no cargada seleccionable ${JSON.stringify(nc)}`);
    const h0 = await hash();
    const menu = await ev(`(() => { const e = document.querySelector('#mrl .nocarg > .ajrow b'); e.click(); const c = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); e.dispatchEvent(c); return c.defaultPrevented; })()`);
    await pausa(300); ok(await hash() === h0 && menu, `${n}: tocar una no cargada hizo algo (hash ${await hash()}, menú ${!menu})`);
    ok(await ev(`!document.querySelector('.mrinfo') && String(getSelection()) === ''`), `${n}: tocar una no cargada abrió o seleccionó algo`);
    // ⋯ → Más info.
    await ev(`document.querySelector('#mrl .mrx').click(); true`); await hasta(`!!document.querySelector('.mrinfo')`);
    const info = await txt('.mrinfo li');
    ok(JSON.stringify(info) === '["C 1 vez · la última el 01-11-2026","B 2 veces · la última el 01-06-2025"]', `${n}: Más info ${JSON.stringify(info)}`);
    ok(await ev(`document.querySelector('#mrl .mrx').getAttribute('aria-expanded')`) === 'true', `${n}: ⋯ sin aria-expanded`);
    await foto('canciones-' + n);
    await ev(`document.querySelector('#mrl .mrx').click(); true`); await pausa(200); ok(!(await ev(`!!document.querySelector('.mrinfo')`)), `${n}: ⋯ no cierra`);
    // Buscador sin acentos ni mayúsculas.
    const busca = async q => { await ev(`(() => { const i = document.querySelector('#mrq'); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event('input')); return true; })()`); return (await txt('#mrl .mrc b')).length; };
    ok(await busca('CORDÉRO') === 2 && await busca('vivo') === 1 && await busca('zzz') === 0, `${n}: buscador`);
    ok(/No hay canciones/.test(await ev(`document.querySelector('#mrl').textContent`)), `${n}: sin resultados sin mensaje`);
    await busca('');
    // Cargada: abre y la flecha vuelve a la lista.
    await ev(`document.querySelector('#mrl a.ajrow').click(); true`); await hasta(`location.hash === '#/cancion/c0'`);
    await hasta(`!!document.querySelector('a.back')`); ok((await ev(`document.querySelector('a.back').textContent.trim()`)) === 'Canciones', `${n}: la flecha de la canción dice ${await ev(`document.querySelector('a.back').textContent.trim()`)}`);
    await ev(`document.querySelector('a.back').click(); true`); await hasta(`location.hash === '#/ajustes/registro/canciones'`).catch(async () => fallas.push(`${n}: desde la canción volvió a ${await hash()}`));
    // Reuniones.
    await abrir('#/ajustes/registro/reuniones'); await hasta(`document.querySelectorAll('#mrl .ajrow').length === 1`);
    ok((await txt('#app .hint')).includes('Reuniones desde que se usa la app.'), `${n}: sin la leyenda`);
    await foto('reuniones-' + n);
    await ev(`document.querySelector('#mrl .ajrow').click(); true`); await hasta(`location.hash === '#/reunion/r1'`);
    await hasta(`!!document.querySelector('a.back')`); await ev(`document.querySelector('a.back').click(); true`);
    await hasta(`location.hash === '#/ajustes/registro/reuniones'`).catch(async () => fallas.push(`${n}: desde la reunión volvió a ${await hash()}`));
  }
  // 3. Dueño elige persona (la hoja de elegir de la app) → pide con persona.
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true }, S);
  await abrir('#/ajustes/registro'); await hasta(`!!document.querySelector('.mrpl .elegir')`, 15000);
  PEDIDOS.length = 0;
  await ev(`document.querySelector('.mrpl .elegir').click(); true`); await hasta(`!!document.querySelector('[data-op="Benito"]')`);
  await foto('persona-375-claro');
  await ev(`document.querySelector('[data-op="Benito"]').click(); true`); await hasta(`/Canciones \\(1\\)/.test(document.querySelector('#mrb')?.textContent)`, 15000);
  ok(PEDIDOS.includes('miRegistro:Benito'), 'Dueño: no pidió con persona ' + PEDIDOS.join(','));
  await ev(`document.querySelector('[data-ir="#/ajustes/registro/canciones"]').click(); true`); await hasta(`document.querySelectorAll('#mrl .mrc').length === 1`);
  ok(/Benito/.test(await ev(`document.querySelector('#mrm').textContent`)), 'Dueño: la lista no dice de quién es');
  await ev(`sessionStorage.removeItem('cancionero:mrPer'); true`);
  // 4. Usuario: sin selector.
  ROL = 'usuario'; await sesion('usuario'); await ev(`localStorage.removeItem('cancionero.cta'); true`);
  await abrir('#/ajustes/registro'); await hasta(`/Canciones \\(4\\)/.test(document.querySelector('#mrb')?.textContent)`, 15000);
  ok(!(await ev(`!!document.querySelector('#mrp, .mrpl')`)), 'Usuario: ve el selector de persona');
  // 5. Sin vincular: mensaje y "¿Sos Lean?".
  VINC = false; await ev(`Object.keys(localStorage).filter(k => k.startsWith('cancionero.v:miRegistro')).forEach(k => localStorage.removeItem(k)); true`);
  await abrir('#/ajustes/registro'); await hasta(`!!document.querySelector('#pfsoy .soyq')`, 15000);
  ok(await ev(`document.querySelector('#mrb').hidden && /no está vinculada/.test(document.querySelector('#mrsv').textContent)`), 'sin vincular: sin mensaje');
  ok(/¿Sos Lean\?/.test(await ev(`document.querySelector('.soyq').textContent`)), 'sin vincular: sin "¿Sos Lean?"');
  await foto('sinvincular-375-claro');
} catch (e) { fallas.push(String(e.stack || e)); }
finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('miregistro-app: FALLA', fallas); process.exit(1); }
console.log('miregistro-app: ok (rápido con lo guardado; canciones, Más info, buscador, no cargadas sin respuesta, reuniones, persona del Dueño, Usuario, sin vincular; 375/412 claro/oscuro)');
process.exit(0);
