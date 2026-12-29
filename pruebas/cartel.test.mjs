// El cartel "Hay una nueva versión disponible" se ve entero y se puede tocar en cada pantalla (bug v230: quedaba detrás de la
// barra de estado de Ajustes). Abre Chrome sin ventana en modo demo, pone el cartel como lo pone la app y mira con
// elementFromPoint que en el centro del cartel esté el cartel. Sin dependencias: CDP por WebSocket (Node 22+).
// Correr: node pruebas/cartel.test.mjs   (CHROME=ruta si Chrome no está en el lugar de siempre)
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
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
const perfil = await mkdtemp(join(tmpdir(), 'cartel-'));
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

// Pone el cartel igual que avisarNueva (app.js) y devuelve qué hay en su centro.
const CARTEL = `(() => { const t = document.getElementById('toast');
  t.innerHTML = '<p>Hay una nueva versión disponible</p><div class="cbtn"><button type="button" class="tok neutro">Ahora no</button><button type="button" class="tac primary">Actualizar</button></div>'; t.classList.remove('va'); t.hidden = false; dispatchEvent(new Event('resize'));
  const r = t.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const e = document.elementFromPoint(x, y), b = t.querySelector('.tac').getBoundingClientRect();
  const eb = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
  return { ok: !!e && t.contains(e), boton: !!eb && t.contains(eb), arriba: e ? e.tagName + '.' + e.className : null,
    dentro: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth,
    fondo: getComputedStyle(t).backgroundColor }; })()`;

const PANTALLAS = [
  ['Inicio', `location.hash = '#/inicio'`, `document.body.dataset.screen === 'inicio'`],
  ['Canciones', `location.hash = '#/canciones'`, `!!document.querySelector('[data-id]')`],
  ['Reuniones', `location.hash = '#/reuniones'`, `document.body.dataset.screen === 'r'`],
  ['Ajustes', `location.hash = '#/ajustes'`, `!!document.querySelector('.status #refresh, .status')`],
  ['Cantante', `location.hash = '#/cancion/' + window.__id + '/c'`, `!!document.querySelector('.lines.singer')`],
  ['Músico', `location.hash = location.hash.replace(/\\/c$/, '/m')`, `!!document.querySelector('.lines:not(.singer)')`],
  // Editar con una hoja abierta encima (en el demo no hay reuniones próximas para el ✎ de letra y acordes; la hoja va
  // por encima de la canción, así que es el caso más alto).
  ['', `location.hash = '#/cancion/' + window.__id`, `!!document.querySelector('.datos .edd')`],
  ['Editar', `document.querySelector('.datos .edd').click()`, `!!document.querySelector('.tsheet, .acsheet, [role="dialog"]')`],
];
const SIN_VT = `!document.getAnimations().some(a => /view-transition/.test(a.effect?.pseudoElement || ''))`;
const fallas = [];
try {
  for (const tema of ['claro', 'oscuro']) for (const ancho of [375, 412, 1280]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 800, deviceScaleFactor: 1, mobile: ancho < 768 }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: tema === 'oscuro' ? 'dark' : 'light' }] }, S);
    await cdp('Page.navigate', { url: `http://localhost:${PUERTO}/?demo=1#/inicio` }, S);
    await hasta(`document.readyState === 'complete' && !!document.getElementById('toast') && !!document.body.dataset.screen`);
    await ev(`location.hash = '#/canciones'`); await hasta(`!!document.querySelector('[data-id]')`);
    await ev(`window.__id = document.querySelector('[data-id]').dataset.id`);
    for (const [nombre, ir, listo] of PANTALLAS) {
      await ev(ir); await hasta(listo); 
      if (!nombre) continue; await pausa(450);   // que terminen las transiciones
      // La capa de startViewTransition se saca un poco después de terminar la animación (más tarde con la máquina
      // cargada): sin animaciones ::view-transition no queda nada tapando. Tope 3 s.
      await hasta(SIN_VT, 3000).catch(() => { throw new Error(`${nombre} ${ancho}px ${tema}: la transición de pantalla no terminó en 3 s`); });
      const r = await ev(CARTEL);
      const msj = `${nombre} ${ancho}px ${tema}: arriba ${r.arriba}${r.dentro ? '' : ', fuera de la pantalla'}${r.boton ? '' : ', Actualizar tapado'}`;
      if (!(r.ok && r.boton && r.dentro)) fallas.push(msj);
      if (tema === 'oscuro' && /255, 255, 255/.test(r.fondo)) fallas.push(`${nombre} ${ancho}px: cartel blanco en tema oscuro (${r.fondo})`);
    }
  }
  assert.deepEqual(fallas, []);
  console.log('cartel: ok (7 pantallas × 375/412/1280 × claro/oscuro)');
} finally { ws.close(); ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
