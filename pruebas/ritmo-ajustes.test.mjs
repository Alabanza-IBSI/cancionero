// v270: ritmo de Ajustes (SPEC §0 "Ritmo de Ajustes"), medido a 375 y 412 px, claro y oscuro, con sesión y perfil:
// - cada línea de sección tiene el mismo aire arriba (desde lo último visible de la sección anterior) que abajo (±1 px);
// - las filas con interruptor y una línea de ayuda miden lo mismo, sin aire extra, con el interruptor centrado;
// - título → su ayuda, igual en todas (títulos de sección, de ajuste y de fila);
// - entre grupos de una sección, 24 px; "Notificaciones" es una fila dentro de "Avisos y disponibilidad", no un título.
// Correr: node pruebas/ritmo-ajustes.test.mjs
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, extname, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { leerSitio } from './fuentes.mjs';
import { defArr } from '../js/songs.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = createServer(async (q, r) => {
  const p = join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  try { const b = await leerSitio(p); r.writeHead(200, { 'content-type': TIPOS[extname(p)] || 'application/octet-stream' }); r.end(b); }
  catch { r.writeHead(404); r.end(); }
}).listen(0);
const PUERTO = srv.address().port;
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const perfil = await mkdtemp(join(tmpdir(), 'ritmo-'));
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

const base = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8')));
const SONGS = base.slice(0, 20).map((s, i) => ({ ...s, id: 'c' + i }));
const REU = { id: 'r1', nombre: 'Domingo 27-12-2026', fecha: '2027-12-27', director: 'Benito',
  canciones: SONGS.slice(0, 3).map(s => ({ id: s.id, tono: s.tono || s.key || 'G', quien: 'Benito', arr: defArr(s) })) };
const motor = a => {
  if (a === 'todo') return { info: { nombre: 'Iglesia de prueba' }, canciones: SONGS, historial: [], reuniones: [REU], personas: ['Benito', 'Celia'] };
  if (a === 'cuenta') return { email: 'd@x.com', rol: 'admin', sid: 'a', perfil: { nombre: 'Leandro Arana', opciones: ['Guitarra', 'Bajo', 'Piano'], instrumentos: ['Guitarra'], google: 'L' }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [] };
  if (a === 'revisiones') return { cargas: [], pedidos: [], sugerencias: [], planilla: [] };
  if (a === 'directores') return [{ n: 'Benito', reuniones: 3, registro: 12 }, { n: 'Celia', reuniones: 1, registro: 0 }];
  if (/^(sesiones|cuentas|avisos|pedidos|misPedidosLink|misNotas|misBorradores)$/.test(a)) return [];
  if (a === 'miRol') return { email: 'd@x.com', rol: 'admin' };
  return null;
};
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*script.google.com*' }] }, S);
ws.addEventListener('message', async e => { const m = JSON.parse(e.data); if (m.method !== 'Fetch.requestPaused') return;
  const q = m.params.request, u = new URL(q.url); let b = {}; try { b = q.postData ? JSON.parse(q.postData) : {}; } catch {}
  cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }],
    body: Buffer.from(JSON.stringify({ ok: true, data: motor(b.a || u.searchParams.get('a')) })).toString('base64') }, S); });

const abrir = async h => { await ev(`history.replaceState(null, '', location.pathname + ${JSON.stringify(h)}); true`); await cdp('Page.reload', {}, S); await pausa(300); await hasta(`!!document.querySelector('#app') && !document.querySelector('.esq')`, 15000); await pausa(500); };

// Lo visible de un elemento: el rectángulo de sus hojas (texto, controles) que se ven.
const MEDIR = `(() => {
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.height > 0 && r.width > 0 && s.visibility !== 'hidden' && s.position !== 'absolute'; };
  const hojas = s => [...s.querySelectorAll('*')].filter(e => vis(e) && (!e.children.length || /^(INPUT|BUTTON|SELECT|TEXTAREA|LABEL)$/.test(e.tagName) || parseFloat(getComputedStyle(e).borderBottomWidth) > 0 || [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())));
  const S = [...document.querySelectorAll('#app > section')].filter(vis), lineas = [];
  for (let k = 1; k < S.length; k++) {
    const linea = S[k].getBoundingClientRect().top, ant = Math.max(...hojas(S[k - 1]).map(e => e.getBoundingClientRect().bottom)),
      sig = Math.min(...hojas(S[k]).map(e => e.getBoundingClientRect().top));
    lineas.push({ s: S[k].querySelector('h3')?.textContent || S[k].id, arriba: Math.round(linea - ant), abajo: Math.round(sig - linea - 1) });
  }
  const filas = [...document.querySelectorAll('#app .fila-aj')].filter(vis).map(f => { const b = f.querySelector('b'), sm = f.querySelector('small'), i = f.querySelector('input'), r = f.getBoundingClientRect();
    const lin = sm ? Math.round(sm.getBoundingClientRect().height / parseFloat(getComputedStyle(sm).lineHeight)) : 0;
    return { t: b.textContent, alto: Math.round(r.height), lin, ayuda: Math.round(sm.getBoundingClientRect().top - b.getBoundingClientRect().bottom),
      centro: i ? Math.round(Math.abs((i.getBoundingClientRect().top + i.getBoundingClientRect().bottom) / 2 - (r.top + r.bottom) / 2)) : 0,
      texto: Math.round(r.height - (sm.getBoundingClientRect().bottom - b.getBoundingClientRect().top)) }; });
  const tit = [...document.querySelectorAll('#app :is(h3, .aj-t) + .hint')].filter(vis).map(h => ({ t: h.previousElementSibling.textContent, d: Math.round(h.getBoundingClientRect().top - h.previousElementSibling.getBoundingClientRect().bottom) }));
  // v277: Notificaciones y Disponible están en el apartado "Avisos y disponibilidad" (el título de la pantalla).
  const nts = document.querySelector('#nt')?.parentElement, grupos = nts ? [...nts.querySelectorAll(':scope > div')].filter(vis).map(d => d.getBoundingClientRect()) : [];
  return { lineas, filas, tit, ntsTitulo: nts ? document.querySelector('.title').textContent : null, notifEsFila: !!document.querySelector('#nt .fila-aj b'),
    entreGrupos: grupos.length > 1 ? Math.round(grupos[1].top - grupos[0].bottom) : 24, h3s: [...document.querySelectorAll('#app h3')].map(h => h.textContent) };
})()`;
const CAPT = process.env.CAPTURAS || '';
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
try {
  await cdp('Page.navigate', { url: `http://localhost:${PUERTO}/` }, S); await hasta('!!document.body');
  await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000);
  await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'admin', exp: 9999999999 })); true`);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const tag = `${w} ${osc ? 'oscuro' : 'claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 820, deviceScaleFactor: 1, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S);
    // v277: Ajustes en apartados: se mide Avisos y disponibilidad y Pantalla, y las filas y títulos de los dos juntos.
    await abrir('#/ajustes/avisos'); await hasta(`!!document.querySelector('#pfd') && !!document.querySelector('#nt *')`, 15000); await pausa(400);
    const m = await ev(MEDIR);
    if (CAPT) { const r = await cdp('Page.captureScreenshot', { format: 'png' }, S); await writeFile(join(CAPT, `avisos-${w}-${osc ? 'oscuro' : 'claro'}.png`), Buffer.from(r.result.data, 'base64')); }
    await abrir('#/ajustes/pantalla'); await hasta(`!!document.querySelector('[data-tema]')`, 15000); await pausa(400);
    const m2 = await ev(MEDIR); m.lineas.push(...m2.lineas); m.filas.push(...m2.filas); m.tit.push(...m2.tit);
    if (w === 375 && !osc) console.log(JSON.stringify(m));
    m.lineas.forEach(l => ok(Math.abs(l.arriba - l.abajo) <= 1, `${tag}: línea antes de "${l.s}": ${l.arriba} arriba, ${l.abajo} abajo`));
    // Filas con la misma cantidad de renglones de ayuda: el mismo alto (a 375 px algunas ayudas ocupan dos).
    ok(m.filas.some(f => f.lin === 1), `${tag}: falta una fila con una línea de ayuda`);
    for (const n of new Set(m.filas.map(f => f.lin))) { const L = m.filas.filter(f => f.lin === n);
      L.forEach(f => ok(f.alto === L[0].alto, `${tag}: "${f.t}" mide ${f.alto}, "${L[0].t}" ${L[0].alto} (${n} renglones de ayuda)`)); }
    m.filas.forEach(f => { ok(f.texto <= 1, `${tag}: "${f.t}" tiene ${f.texto} px de más`); ok(f.centro <= 1, `${tag}: interruptor de "${f.t}" no centrado (${f.centro})`); });
    const d = [...m.filas.map(f => [f.t, f.ayuda]), ...m.tit.map(t => [t.t, t.d])];
    d.forEach(([t, x]) => ok(x === d[0][1], `${tag}: título → ayuda de "${t}" es ${x}, de "${d[0][0]}" ${d[0][1]}`));
    ok(m.ntsTitulo === 'Avisos y disponibilidad' && m.notifEsFila && !m.h3s.includes('Notificaciones'), `${tag}: Notificaciones no es una fila de "Avisos y disponibilidad"`);
    ok(m.entreGrupos === 24, `${tag}: entre "Disponible" y "Notificaciones" ${m.entreGrupos} px`);
    if (CAPT) { const alto = await ev('document.documentElement.scrollHeight');
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: alto, deviceScaleFactor: 1, mobile: true }, S); await pausa(300);
      const r = await cdp('Page.captureScreenshot', { format: 'png' }, S); await writeFile(join(CAPT, `ajustes-${w}-${osc ? 'oscuro' : 'claro'}.png`), Buffer.from(r.result.data, 'base64')); }
  }
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('ritmo-ajustes: FALLA', fallas); process.exit(1); }
console.log('ritmo-ajustes: ok (líneas con el mismo aire arriba y abajo, filas iguales, título → ayuda igual, 24 px entre grupos; 375/412 claro/oscuro)');
process.exit(0);
