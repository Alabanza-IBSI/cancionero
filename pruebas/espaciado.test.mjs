// v265: escala de espacios (SPEC §0). Recorre todas las pantallas a 375 y 412 px, claro y oscuro, contra un motor simulado
// (Administrador). Falla si en Ajustes → Mi perfil la etiqueta queda a más de 10 px de su campo o un grupo a menos de 20 px
// del siguiente, o si alguna pantalla se ensancha. CAPTURAS=<carpeta> guarda una captura entera de cada pantalla.
// HOJA=<archivo>: la primera vez guarda el texto y los altos de la hoja de una canción; las siguientes los compara.
// Correr: node pruebas/espaciado.test.mjs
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
const perfil = await mkdtemp(join(tmpdir(), 'esp-'));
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
const PANT = [['inicio', '#/inicio'], ['canciones', '#/canciones'], ['cancion', '#/cancion/c0'], ['hoja', '#/cancion/c0/m'], ['reuniones', '#/reuniones'],
  ['reunion', '#/reunion/r1'], ['editar-reunion', '#/reunion/r1/editar'], ['editar-canciones', '#/reunion/r1/editar'], ['nueva-reunion', '#/reuniones/nueva'], ['cargar', '#/canciones/cargar'],
  ['ajustes', '#/ajustes/perfil'], ['ajustes-indice', '#/ajustes'], ['borradores', '#/ajustes/borradores'], ['revisiones', '#/ajustes/revisiones'], ['directores', '#/ajustes/directores'],
  ['usuarios', '#/ajustes/usuarios'], ['sesiones', '#/ajustes/sesiones'], ['historial', '#/historial']];
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const CAPT = process.env.CAPTURAS || '', HOJA = process.env.HOJA || '';
const captura = async nombre => { if (!CAPT) return;
  // La pantalla entera: el alto de la ventana pasa a ser el de la página (lo pegado abajo queda al final, como al bajar).
  const w = await ev('innerWidth'), alto = Math.min(4000, Math.max(820, await ev('document.documentElement.scrollHeight')));
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: alto, deviceScaleFactor: 1, mobile: true }, S); await pausa(300);
  const r = await cdp('Page.captureScreenshot', { format: 'png' }, S);
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 820, deviceScaleFactor: 1, mobile: true }, S);
  await writeFile(join(CAPT, nombre + '.png'), Buffer.from(r.result.data, 'base64')); };
const hojas = {};
try {
  await cdp('Page.navigate', { url: `http://localhost:${PUERTO}/` }, S); await hasta('!!document.body');
  await hasta("!!sessionStorage.getItem('cancionero:ruta')", 20000);
  await ev(`localStorage.clear(); localStorage.setItem('cancionero.admin', JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'd@x.com', nombre: 'L', rol: 'admin', exp: 9999999999 })); true`);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const tag = `${w}-${osc ? 'oscuro' : 'claro'}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 820, deviceScaleFactor: 1, mobile: true }, S);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: osc ? 'dark' : 'light' }] }, S);
    for (const [n, h] of PANT) {
      await abrir(/^editar/.test(n) ? '#/reunion/r1' : h);
      if (/reunion$|^editar/.test(n)) { await ev(`document.querySelector('[data-mode="m"]')?.click(), true`); await pausa(500); }
      if (/^editar/.test(n)) { await ev(`document.querySelector('#ed').click(), true`); await hasta(`!!document.querySelector('[data-re="canciones"]')`, 10000); await pausa(400); }
      if (n === 'editar-canciones') { await ev(`document.querySelector('[data-re="canciones"]').click(), true`); await hasta(`!!document.querySelector('li.ed')`, 10000); await pausa(400); }
      ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `${tag} ${n}: la página se ensancha`);
      await captura(`${n}-${tag}`);
      if (n === 'reunion') {   // v266: Modo, Imprimir, Editar y Borrar en un solo renglón
        const r = await ev(`(() => { const b = [...document.querySelectorAll('.ctl:has(#sm2) > button')]; return { tops: [...new Set(b.map(x => Math.round(x.getBoundingClientRect().top)))].length,
          anchos: b.map(x => x.id + ':' + Math.round(x.getBoundingClientRect().width)).join(' '), fila: Math.round(document.querySelector('.ctl:has(#sm2)').getBoundingClientRect().width) }; })()`);
        console.log(tag, 'reunión', JSON.stringify(r));
        ok(r.tops === 1, `${tag}: los botones de la reunión no entran en un renglón (${r.anchos}; fila ${r.fila})`);
      }
      if (n === 'hoja') hojas[tag] = await ev(`(() => { const l = document.querySelector('.lines'); if (!l) return null;
        return { texto: l.innerText, alto: Math.round(l.getBoundingClientRect().height), renglones: [...l.querySelectorAll('div')].slice(0, 400).map(d => Math.round(d.getBoundingClientRect().height * 10) / 10) }; })()`);
      if (n === 'ajustes') {
        await hasta(`!!document.querySelector('#pfn')`, 10000);
        const m = await ev(`(() => { const lab = document.querySelector('label.pfn'), inp = lab.querySelector('input'), r = document.createRange();
          r.selectNodeContents(lab.firstChild); const t = r.getBoundingClientRect(), i = inp.getBoundingClientRect();
          const hint = lab.nextElementSibling.getBoundingClientRect(), inst = document.querySelector('.instt').getBoundingClientRect();
          return { etiquetaCampo: i.top - t.bottom, campoAyuda: hint.top - i.bottom, grupos: inst.top - hint.bottom }; })()`);
        console.log(tag, 'Mi perfil', JSON.stringify(m));
        ok(m.etiquetaCampo <= 10, `${tag}: etiqueta → campo ${m.etiquetaCampo} px (más de 10)`);
        ok(m.grupos >= 20, `${tag}: entre grupos ${m.grupos} px (menos de 20)`);
      }
    }
    await abrir('#/reunion/r1'); await ev(`document.querySelector('#ed').click(), true`); await hasta(`!!document.querySelector('[data-re="canciones"]')`, 10000); await ev(`document.querySelector('[data-re="canciones"]').click(), true`); await hasta(`!!document.querySelector('li.ed .edn')`, 10000); await ev(`document.querySelector('li.ed .edn').click(), true`); await hasta(`!!document.querySelector('.pc .k')`, 10000); await pausa(400); await captura(`partes-${tag}`);
    await ev(`document.querySelector('.pc .m').click(), true`); await pausa(600); await captura(`dialogo-menu-parte-${tag}`);
    // Diálogos: el menú ⋯ de una parte y la confirmación de borrar en Directores.
    await abrir('#/ajustes/directores'); await hasta(`!!document.querySelector('.dirs [data-mas]')`, 10000);
    await ev(`document.querySelector('.dirs [data-mas]').click(), true`); await pausa(150); await ev(`document.querySelector('.pop.menu [data-a="bor"]').click(), true`); await pausa(400); await captura(`dialogo-directores-${tag}`);
  }
  if (HOJA) {
    if (!existsSync(HOJA)) { await writeFile(HOJA, JSON.stringify(hojas)); console.log('hoja guardada en', HOJA); }
    else { const a = JSON.parse(await readFile(HOJA, 'utf8'));
      for (const t of Object.keys(a)) ok(JSON.stringify(a[t]) === JSON.stringify(hojas[t]), `${t}: la hoja de la canción cambió (texto o altos)`); }
  }
} finally { ch.kill(); srv.close(); await pausa(300); await rm(perfil, { recursive: true, force: true }).catch(() => {}); }
if (fallas.length) { console.log('FALLAS:\n' + fallas.join('\n')); process.exit(1); }
console.log('espaciado: todo bien');
