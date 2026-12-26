// v254: al volver (flecha o atrás del celular) cada pantalla queda donde estaba; ir a una nueva empieza arriba.
// App real en Chrome sin ventana a 375 y 412 px reales, claro y oscuro, con un motor falso (sesión de Dueño).
// Correr: node pruebas/volver.test.mjs   (CHROME=ruta si Chrome no está en el lugar de siempre)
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
const perfil = await mkdtemp(join(tmpdir(), 'volver-'));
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
const cerca = (n, a, b) => { if (Math.abs(a - b) > 2) fallas.push(`${n}: quedó en ${a}, estaba en ${b}`); };
// Volver alternando la flecha de la app y el atrás del celular (history.back, como el gesto de Android).
let k = 0; const volver = async () => { if (k++ % 2) await ev(`history.back(); true`); else { if (!await ev(`!!document.querySelector('a.back[data-back]')`)) throw new Error('sin flecha en ' + await ev('location.hash')); await ev(`document.querySelector('a.back[data-back]').click(); true`); } await pausa(900); };
const tocar = async sel => { if (!await ev(`!!document.querySelector(${JSON.stringify(sel)})`)) throw new Error('no está ' + sel + ' en ' + await ev('location.hash')); await ev(`document.querySelector(${JSON.stringify(sel)}).click(); true`); await pausa(900); };
const y = () => ev('Math.round(scrollY)'), al = v => ev(`scrollTo(0, ${v}); true`).then(() => pausa(150));
try {
  for (const [W, oscuro] of [[375, false], [412, true], [375, true], [412, false]]) {
    const n = `${W}${oscuro ? ' oscuro' : ' claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: 800, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: oscuro ? 'dark' : 'light' }] }, S);
    await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
    await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'duenio', exp: 9999999999 })); true`);
    if (await ev('innerWidth') !== W) fallas.push(n + ': ancho ' + await ev('innerWidth'));
    // Ajustes al final → Revisiones, Sesiones, Usuarios, Borradores → volver: sigue al final.
    // v277: desde Administración (Revisiones, Sesiones, Usuarios) y Mi perfil (Borradores): vuelven a su apartado, al final.
    for (const [ap, bs] of [['admin', ['#rvb', '#seb', '#usb']], ['perfil', ['#bob']]]) {
      await abrir('#/ajustes/' + ap); await hasta(`!!document.querySelector('${bs[0]}')`, 20000);
      for (const b of bs) {
        await al(99999); const y0 = await y(); if (y0 < 1 && await ev('document.documentElement.scrollHeight - innerHeight') > 0) fallas.push(`${n}: ${ap} no baja (${await ev('document.documentElement.scrollHeight')})`);
        await tocar(b); await al(150); await volver(); await hasta(`location.hash === '#/ajustes/${ap}'`).catch(async e => { throw new Error(`${b}: volvió a ${await ev('location.hash')}`); }); await pausa(1200);
        if (!await ev('scrollY + innerHeight >= document.documentElement.scrollHeight - 2')) fallas.push(`${n} ${ap} ← ${b}: no quedó al final (${await y()}, antes ${y0})`);
      } }
    // Ir a una pantalla nueva desde el menú: empieza arriba (Ajustes → Canciones → una canción: arriba).
    await abrir('#/canciones'); await hasta(`!!document.querySelector('[data-id]')`, 20000);
    await al(1200); const yc = await y(); await tocar('[data-id="c30"]'); if (await y() !== 0) fallas.push(n + ': canción nueva no empieza arriba');
    await al(300); await volver(); await hasta(`!!document.querySelector('[data-id]')`); cerca(n + ' Canciones ← canción', await y(), yc);
    // Reuniones anteriores → una reunión → volver.
    await abrir('#/historial'); await hasta(`document.querySelectorAll('[data-r]').length > 10`, 20000);
    await al(500); const yh = await y(); const r = await ev(`[...document.querySelectorAll('[data-r]')].find(b => b.getBoundingClientRect().top > 100).dataset.r`);
    await tocar(`[data-r="${r}"]`); if (await y() !== 0) fallas.push(n + ': reunión nueva no empieza arriba');
    await volver(); await hasta(`document.querySelectorAll('[data-r]').length > 10`); cerca(n + ' Historial ← reunión', await y(), yh);
    // Reunión larga → una canción → volver.
    await abrir('#/reunion/rl'); await hasta(`!!document.querySelector('[data-mode="m"], [data-mode]') || document.querySelectorAll('[data-o]').length > 20`, 20000);
    if (await ev(`!!document.querySelector('[data-mode]')`)) { await ev(`[...document.querySelectorAll('[data-mode]')].pop().click(); true`); await pausa(900); }
    await hasta(`document.querySelectorAll('[data-o]').length > 20`);
    await al(900); const yr = await y(); const o = await ev(`[...document.querySelectorAll('[data-o]')].find(b => b.getBoundingClientRect().top > 100).dataset.o`);
    await tocar(`[data-o="${o}"]`); await al(400); await volver(); await hasta(`document.querySelectorAll('[data-o]').length > 20`); cerca(n + ' Reunión ← canción', await y(), yr);
    // Desde el menú de abajo a otra pantalla principal nueva (Reuniones nunca abierta en esta carga): arriba.
    await abrir('#/ajustes'); await hasta(`!!document.querySelector('.ajidx')`, 20000); await al(99999);
    await ev(`document.querySelector('[data-tab="r"]').click(); true`); await pausa(900); if (await y() !== 0) fallas.push(n + ': Reuniones desde el menú no empieza arriba');
  }
} catch (e) { fallas.push(String(e.message || e)); try { console.log(await ev(`location.hash + ' | ' + document.querySelector('#app').innerText.slice(0, 400)`)); } catch {} }
finally { ch.kill(); srv.close(); try { await rm(perfil, { recursive: true, force: true }); } catch {} }
if (fallas.length) { console.log('volver: FALLA', fallas); process.exit(1); }
console.log('volver: ok (Ajustes, Canciones, Historial, reunión; flecha y atrás; 375/412 claro/oscuro)');
process.exit(0);
