// v263/v266 (SPEC §0 "Encabezado de la canción"): en la ficha y en la hoja de la canción, debajo del título va
// intérprete · BPM en UN solo renglón; el tono (ni el original) nunca va en el texto: lo dice el cuadro de la derecha.
// "▶ Escuchar" SIEMPRE en su propio renglón, abajo. El BPM nunca baja solo; si no entra, el intérprete se acorta con "…".
// El cuadro del tono no se corre y la página no se ensancha. 360/375/412/1280 px, claro y oscuro.
// Correr: node pruebas/encabezado.test.mjs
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
const perfil = await mkdtemp(join(tmpdir(), 'encab-'));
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
const SONGS = Array.from({ length: 300 }, (_, i) => ({ ...base[i % base.length], id: 'c' + i, titulo: 'Canción ' + String(i).padStart(2, '0') }));
Object.assign(SONGS[0], { titulo: 'Autoridad', interprete: 'Elevation Worship', tono: 'C', bpm: 72, tonoOriginal: 'D', link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' });
Object.assign(SONGS[1], { titulo: 'Larga', interprete: 'Hillsong Young & Free con Elevation Worship y Maverick City Music', tono: 'Bb', bpm: 140, link: '' });
const item = i => ({ id: 'c' + (i % 300), tono: 'G', quien: 'Ana' });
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
try {
  await cdp('Page.navigate', { url: URL0 }, S); await hasta('!!document.body');
  await abrir('#/inicio'); await hasta(`document.body.dataset.screen === 'inicio' && !document.querySelector('.esq')`, 20000);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true], [360, false], [1280, false]]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 2, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S);
    for (const ruta of ['c0', 'c1', 'c0/m', 'c1/m']) { const id = ruta.split('/')[0];
      await abrir('#/cancion/' + ruta); await hasta(`!!document.querySelector('.songhead .mrow')`, 15000); await pausa(300);
      const r = await ev(`(() => { const row = document.querySelector('.songhead .mrow'), mt = row.querySelector('.mt'), mi = row.querySelector('.mi'), lh = parseFloat(getComputedStyle(row).lineHeight) || 20;
        const k = document.querySelector('.songhead > :last-child').getBoundingClientRect(), a = mt.getBoundingClientRect(), b = row.getBoundingClientRect();
        return { alto: row.getBoundingClientRect().height, lh, texto: row.textContent, mtEntero: a.right <= b.right + 0.5 && mt.scrollWidth <= Math.ceil(a.width) + 1,
          acortado: mi ? mi.scrollWidth > mi.clientWidth : false, tono: k.right <= innerWidth + 0.5, ancho: document.documentElement.scrollWidth <= innerWidth,
          textoCab: document.querySelector('.songhead > div').textContent,
          esc: (() => { const e = document.querySelector('.songhead .escuchar'); if (!e) return null; const q = e.getBoundingClientRect();
            return { debajo: q.top >= b.bottom - 0.5, solo: !!e.closest('.mesc') && !e.closest('.meta') }; })() }; })()`);
      const n = `${w} ${osc ? 'oscuro' : 'claro'} ${ruta}`;
      if (id === 'c0' && !r.esc) fallas.push(`${n}: falta ▶ Escuchar`);
      if (r.esc && !(r.esc.debajo && r.esc.solo)) fallas.push(`${n}: ▶ Escuchar no está en su propio renglón, abajo del intérprete`);
      if (/Tono|\bD\b/.test(r.textoCab)) fallas.push(`${n}: el tono aparece en el texto del encabezado: ${r.textoCab}`);
      if (r.alto > r.lh * 1.5) fallas.push(`${n}: el renglón ocupa ${r.alto} px (más de un renglón): ${r.texto}`);
      if (!r.mtEntero) fallas.push(`${n}: el tono y el BPM no se ven enteros`);
      if (!/BPM$/.test(r.texto.trim())) fallas.push(`${n}: el renglón no termina en BPM: ${r.texto}`);
      if (!r.tono || !r.ancho) fallas.push(`${n}: el tono de la derecha se corre o la página se ensancha`);
      if (/Tono/.test(r.texto)) fallas.push(`${n}: el renglón repite el tono: ${r.texto}`);
      if (id === 'c0' && r.texto.replace(/\s+/g, ' ').trim() !== 'Elevation Worship · 72 BPM') fallas.push(`${n}: dice "${r.texto}"`);
      if (id === 'c1' && w < 800 && !r.acortado) fallas.push(`${n}: el intérprete largo no se acortó`);
    }
  }
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('encabezado: FALLA', fallas); process.exit(1); }
console.log('encabezado: ok (ficha y hoja: intérprete · BPM en un renglón, sin tono en el texto, ▶ Escuchar abajo; intérprete largo con "…"; 360/375/412/1280, claro/oscuro)');
process.exit(0);
