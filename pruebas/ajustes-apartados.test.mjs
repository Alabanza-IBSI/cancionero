// v277: Ajustes en apartados. El índice (Instalar la app si no está instalada, Mi perfil, Avisos y disponibilidad, Pantalla,
// Administración solo Dueño/Admin) y cada apartado se dibujan con lo que la app ya tiene: ningún pedido al motor al abrirlos.
// Velocidad con CPU 6× (Android emulado, 375 px), mediana de 5: primer cuadro del índice y de cada apartado < 200 ms, volver
// al índice < 150 ms, y la tarea más larga de cada vuelta, en mediana, ≤ 100 ms (las que aparezcan se muestran igual). Después, a 375 y 412 px, claro y oscuro: capturas, cada ajuste en su
// apartado, volver deja el índice en la misma posición y el Usuario común no ve Administración.
// ANTES=1: solo mide el Ajustes de antes (Inicio → Ajustes, Ajustes → Directores → volver). CAPTURAS=<carpeta>.
// Correr: node pruebas/ajustes-apartados.test.mjs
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
const perfil = await mkdtemp(join(tmpdir(), 'ajap-'));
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
let ROL = 'duenio', PEDIDOS = [];
const perfilDe = () => ({ nombre: 'Leandro', opciones: ['Voz', 'Piano', 'Guitarra acústica'], instrumentos: ['Voz'], google: 'Leandro', disponible: true });
const motor = a => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: [], personas: ['Feli', 'Benito'] };
  if (a === 'cuenta') return { email: 'd@x.com', rol: ROL, sid: 'a', perfil: perfilDe(), revisiones: { cargas: [], pedidos: [], sugerencias: [] },
    avisos: ROL === 'usuario' ? [] : [{ que: 'dato', quien: 'Ana', titulo: 'Hay poder', campos: ['bpm'], antes: '70', despues: '72', fecha: new Date().toISOString(), leido: false },
      { que: 'planilla', borrada: true, quien: 'Ana', titulo: 'Lavado', error: 'hoja protegida', fecha: new Date().toISOString(), leido: true }], sesiones: [], borradores: [{ id: 'n-b1', titulo: 'B', interprete: '', fecha: '2026-12-20T00:00:00Z' }] };
  if (a === 'miRol') return { email: 'd@x.com', rol: ROL };
  if (a === 'guardarPerfil') return { ...perfilDe(), parecidos: [] };
  if (a === 'misCargasDetalle') return [{ titulo: 'Mi canción', estado: 'pendiente', fecha: '2026-12-20T10:00:00Z' }];
  if (/^(sesiones|cuentas|avisos|pedidos|misPedidosLink|misNotas|misBorradores|directores)$/.test(a)) return [];
  if (a === 'revisiones') return { cargas: [], pedidos: [], sugerencias: [], planilla: [] };
  return null;
};
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }] }, S);
ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
  const q = m.params.request, u = new URL(q.url); let b = {}; try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
  const a = b.a || u.searchParams.get('a'); PEDIDOS.push(a);
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: motor(a) })).toString('base64') }, S); });

const URL0 = `http://localhost:${PUERTO}/`;
const abrir = async h => { await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000); await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(500); await ev('document.fonts.ready.then(() => true)'); };
const sesion = rol => ev(`localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'Leandro', rol: '${rol}', exp: 9999999999 })); true`);
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const CAPT = process.env.CAPTURAS || '', ANTES = !!process.env.ANTES;
const foto = async nombre => { if (!CAPT) return; const c = await cdp('Page.captureScreenshot', { format: 'png' }, S); await writeFile(join(CAPT, nombre + '.png'), Buffer.from(c.result.data, 'base64')); };
const med = v => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)];
// Del toque al primer cuadro de la pantalla nueva, y las tareas largas (> 100 ms) que empezaron en ese lapso.
const LARGAS = `window.__L || (window.__L = [], new PerformanceObserver(l => window.__L.push(...l.getEntries().map(e => ({ t: e.startTime, d: e.duration })))).observe({ type: 'longtask', buffered: false }), true)`;
const tocar = sel => ev(`new Promise(ok => { ${LARGAS}; const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('no está: ' + ${JSON.stringify(sel)});
  const t0 = performance.now(); e.click(); requestAnimationFrame(() => setTimeout(() => { const ms = performance.now() - t0;
    setTimeout(() => ok({ ms: Math.round(ms), largas: window.__L.filter(x => x.t >= t0 - 1 && x.t <= t0 + ms + 300 && x.d > 100).map(x => Math.round(x.d)) }), 400); })); })`);
const APART = [['perfil', 'Mi perfil'], ['avisos', 'Avisos y disponibilidad'], ['pantalla', 'Pantalla'], ['admin', 'Administración']];
try {
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body'); await ev('localStorage.clear(), true'); await sesion('duenio');
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }, S);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true }, S);
  // Datos de la cuenta ya guardados (como al usar la app): Ajustes y Mi perfil una vez, con la CPU normal.
  await abrir('#/ajustes'); await pausa(3000); await abrir('#/inicio'); await pausa(2500);
  await cdp('Emulation.setCPUThrottlingRate', { rate: 6 }, S);
  if (process.env.TRAZA) { const ev2 = []; ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.method === 'Tracing.dataCollected') ev2.push(...m.params.value); });
    for (const sel of ['[data-tab="ajustes"]', '.ajidx [href="#/ajustes/avisos"]']) { ev2.length = 0;
      await cdp('Tracing.start', { categories: 'devtools.timeline,blink.user_timing', transferMode: 'ReportEvents' }, S); const r = await tocar(sel);
      const fin = new Promise(ok => ws.addEventListener('message', function f(e) { if (JSON.parse(e.data).method === 'Tracing.tracingComplete') { ws.removeEventListener('message', f); ok(); } }));
      await cdp('Tracing.end', {}, S); await fin;
      const t = new Map(); ev2.filter(x => x.ph === 'X' && x.dur > 1000).forEach(x => t.set(x.name, (t.get(x.name) || 0) + x.dur / 1000));
      const largos = ev2.filter(x => x.ph === 'X' && x.dur > 15000 && x.name !== 'RunTask' && x.name !== 'ThreadControllerImpl::RunTask').map(x => `${x.name} ${(x.dur / 1000).toFixed(0)}${x.args?.data?.url ? ' ' + x.args.data.url.split('/').pop() + ':' + x.args.data.lineNumber : ''}${x.args?.data?.functionName ? ' ' + x.args.data.functionName : ''}${x.args?.data?.type ? ' ' + x.args.data.type : ''}`);
      console.log(sel, JSON.stringify(r), [...t].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(' | '), '\n  >15ms:', largos.slice(0, 15).join(' | ')); await pausa(1500); }
    throw 'solo antes'; }
  if (process.env.PERFIL) { await cdp('Profiler.enable', {}, S); await cdp('Profiler.setSamplingInterval', { interval: 200 }, S);
    for (const sel of ['[data-tab="ajustes"]', '.ajidx [href="#/ajustes/avisos"]']) { await cdp('Profiler.start', {}, S); const r = await tocar(sel); const { result: { profile } } = await cdp('Profiler.stop', {}, S);
      const self = new Map(), dt = profile.timeDeltas, byId = new Map(profile.nodes.map(n => [n.id, n]));
      profile.samples.forEach((id, i) => { const n = byId.get(id), k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + (dt[i] || 0) / 1000); });
      console.log(sel, JSON.stringify(r), [...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(' | ')); await pausa(1500); }
    throw 'solo antes'; }
  // Por vuelta, la tarea más larga (0 si no hubo): contra el tope de 100 ms va la mediana, como el tiempo (una suelta de la compu no hace fallar).
  const M = {}, apunta = (k, r) => { (M[k] = M[k] || { ms: [], largas: [], peor: [], pedidos: [] }).ms.push(r.ms); M[k].largas.push(...r.largas); M[k].peor.push(Math.max(0, ...r.largas)); };
  for (let i = 0; i < 5; i++) {
    let p0 = PEDIDOS.length; apunta('índice', await tocar('[data-tab="ajustes"]')); await pausa(1200); M['índice'].pedidos.push(...PEDIDOS.slice(p0));
    if (ANTES) {
      p0 = PEDIDOS.length; apunta('Directores (antes)', await tocar('#drb')); await pausa(1500); M['Directores (antes)'].pedidos.push(...PEDIDOS.slice(p0));
      apunta('volver al índice', await tocar('.back')); await pausa(1200);
    } else for (const [k] of APART) {
      p0 = PEDIDOS.length; apunta(k, await tocar(`.ajidx [href="#/ajustes/${k}"]`)); await pausa(1200); M[k].pedidos.push(...PEDIDOS.slice(p0));
      p0 = PEDIDOS.length; apunta('volver al índice', await tocar('.back')); await pausa(1200); M['volver al índice'].pedidos.push(...PEDIDOS.slice(p0));
    }
    await tocar('[data-tab="inicio"]'); await pausa(1200);
  }
  await cdp('Emulation.setCPUThrottlingRate', { rate: 1 }, S);
  for (const [k, x] of Object.entries(M)) {
    const tope = k === 'volver al índice' ? 150 : 200;
    console.log(`${k}: mediana ${med(x.ms)} ms (${x.ms.join(', ')})${x.largas.length ? ' · tareas largas ' + x.largas.join(', ') : ''}${x.pedidos.length ? ' · pedidos ' + x.pedidos.join(', ') : ''}`);
    if (ANTES) continue;
    ok(med(x.ms) < tope, `${k}: mediana ${med(x.ms)} ms (tope ${tope}; ${x.ms.join(', ')})`);
    ok(med(x.peor) <= 100, `${k}: tareas largas (mediana de la peor por vuelta ${med(x.peor)} ms): ${x.largas.join(', ')} ms`);
    ok(!x.pedidos.length, `${k}: pidió al motor: ${x.pedidos.join(', ')}`);
  }
  if (ANTES) throw 'solo antes';
  // Capturas y funcionamiento, 375 y 412, claro y oscuro (Dueño).
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const tag = `${w}-${osc ? 'oscuro' : 'claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 640, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S);
    await abrir('#/ajustes'); await hasta(`!!document.querySelector('.ajidx')`, 15000); await pausa(300);
    const idx = await ev(`[...document.querySelectorAll('.ajidx a')].map(a => a.querySelector('b').textContent)`);
    ok(JSON.stringify(idx) === JSON.stringify(['Instalar la app', ...APART.map(x => x[1]), 'Mis invitaciones']), `${tag}: índice ${JSON.stringify(idx)}`);
    ok(await ev(`!!document.querySelector('.privl a') && !!document.querySelector('.status')`), `${tag}: falta la política o la barra de versión`);
    await foto(`indice-${tag}`);
    for (const [k, t] of APART) {
      await ev(`document.querySelector('.ajidx [href="#/ajustes/${k}"]').click(), true`); await hasta(`location.hash === '#/ajustes/${k}' && !!document.querySelector('.title')`); await pausa(400);
      ok(await ev(`document.querySelector('.title').textContent`) === t && await ev(`document.querySelector('.back span')?.textContent`) === 'Ajustes', `${tag}: ${k} sin título o sin "‹ Ajustes"`);
      await foto(`${k}-${tag}`);
      await ev(`document.querySelector('.back').click(), true`); await hasta(`location.hash === '#/ajustes'`); await pausa(400);
    }
  }
  // Qué hay en cada apartado (Dueño, 375 claro).
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 640, deviceScaleFactor: 2, mobile: true }, S);
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }, S);
  const textos = async k => { await abrir('#/ajustes/' + k); await pausa(500); return ev(`document.querySelector('main').innerText`); };
  const tP = await textos('perfil');
  for (const x of ['Nombre en la app', 'Instrumentos', 'Mi registro', 'Borradores (1)', 'Mis canciones cargadas', 'Ingresaste como', 'Mis dispositivos', 'Cerrar sesión'])
    ok(tP.includes(x), `Mi perfil: falta "${x}"`);
  ok(tP.indexOf('Mi registro') < tP.indexOf('Borradores') && tP.indexOf('Borradores') < tP.indexOf('Mis canciones cargadas') && tP.indexOf('Mis canciones cargadas') < tP.indexOf('Ingresaste como'), 'Mi perfil: orden');
  const tA = await textos('avisos');
  ok(tA.includes('Se borró Lavado, pero falló su fila de la planilla') && tA.includes('Revisala en la planilla · hoja protegida') && !tA.includes('quedó guardado en la app'), 'Aviso de la planilla al borrar: ' + tA); await foto('aviso-planilla-borrar');   // v344
  for (const x of ['Disponible para reuniones', 'Notificaciones', 'Avisos']) ok(tA.includes(x), `Avisos y disponibilidad: falta "${x}"`);
  const tPa = await textos('pantalla');
  for (const x of ['Modo', 'Tema']) ok(tPa.includes(x), `Pantalla: falta "${x}"`);
  const tAd = await textos('admin'), orden = ['Importar canciones de Drive', 'Revisiones pendientes', 'Usuarios', 'Sesiones', 'Directores', 'Medidor (temporal)'];
  ok(orden.every((x, i) => tAd.includes(x) && (!i || tAd.indexOf(orden[i - 1]) < tAd.indexOf(x))), `Administración: orden ${JSON.stringify(orden.map(x => tAd.indexOf(x)))}`);
  // Mi registro (v278): sus dos botones.
  await abrir('#/ajustes/perfil'); await pausa(400); await ev(`[...document.querySelectorAll('main button, main a')].find(b => b.textContent.trim() === 'Mi registro').click(), true`); await pausa(500);
  ok((await ev('location.hash')) === '#/ajustes/registro' && await ev(`!!document.querySelector('[data-ir="#/ajustes/registro/canciones"]')`), 'Mi registro no abre con Canciones y Reuniones');
  // Pantalla: el modo se cambia desde su apartado y el resumen del índice lo dice.
  await abrir('#/ajustes/pantalla'); await pausa(400); await ev(`document.querySelector('[data-tema="dark"]').click(), true`); await pausa(200);
  ok(await ev(`document.documentElement.dataset.tema || getComputedStyle(document.body).colorScheme || ''`) !== null && await ev(`JSON.parse(localStorage.getItem('cancionero:prefs') || '{}').tema`) === 'dark', 'Pantalla: Oscuro no quedó guardado');
  await ev(`document.querySelector('.back').click(), true`); await hasta(`location.hash === '#/ajustes'`); await pausa(300);
  ok((await ev(`document.querySelector('.ajidx [href="#/ajustes/pantalla"] small').textContent`)).startsWith('Oscuro'), 'Pantalla: el resumen no dice Oscuro');
  await ev(`(() => { const p = JSON.parse(localStorage.getItem('cancionero:prefs') || '{}'); delete p.tema; localStorage.setItem('cancionero:prefs', JSON.stringify(p)); return true; })()`);
  // Volver desde un apartado deja el índice en la misma posición (ventana baja para que haya que desplazarse).
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 480, deviceScaleFactor: 2, mobile: true }, S);
  await abrir('#/ajustes'); await pausa(400); await ev(`scrollTo(0, document.documentElement.scrollHeight), true`); await pausa(300);
  const y0 = await ev('Math.round(scrollY)'); ok(y0 > 0, 'el índice no se puede desplazar a 480 px de alto');
  await ev(`document.querySelector('.ajidx [href="#/ajustes/admin"]').click(), true`); await hasta(`location.hash === '#/ajustes/admin'`); await pausa(500);
  await ev(`document.querySelector('.back').click(), true`); await hasta(`location.hash === '#/ajustes'`); await pausa(600);
  const y1 = await ev('Math.round(scrollY)'); ok(Math.abs(y1 - y0) <= 2, `volver al índice: estaba en ${y0}, quedó en ${y1}`);
  // Usuario común: sin Administración (ni en el índice ni por dirección).
  ROL = 'usuario'; await sesion('usuario'); await ev(`localStorage.removeItem('cancionero.cta'), true`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true }, S);
  await abrir('#/ajustes'); await pausa(2500); await abrir('#/ajustes'); await pausa(500);
  const iu = await ev(`[...document.querySelectorAll('.ajidx a')].map(a => a.querySelector('b').textContent)`);
  ok(!iu.includes('Administración') && iu.includes('Mi perfil'), `Usuario: índice ${JSON.stringify(iu)}`);
  await foto('indice-usuario-375-claro');
  await abrir('#/ajustes/admin'); await pausa(500); ok(await ev('location.hash') !== '#/ajustes/admin' || !(await ev(`document.querySelector('main').innerText`)).includes('Importar'), 'Usuario: entra a Administración por dirección');
} catch (e) { if (e !== 'solo antes') fallas.push(String(e.stack || e)); }
finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('ajustes-apartados: FALLA', fallas); process.exit(1); }
console.log(ANTES ? 'ajustes-apartados: medido el Ajustes de antes' : 'ajustes-apartados: ok (índice y apartados sin pedir al motor y en tiempo; capturas; volver en el mismo lugar; Usuario sin Administración)');
process.exit(0);
