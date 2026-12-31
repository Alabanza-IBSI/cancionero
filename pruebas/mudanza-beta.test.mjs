// Mudanza de la beta (30-12-2026): quien tiene instalada la beta vieja no nota nada mientras la usa; al volver a abrirla ve el aviso.
// No toca lo de la alpha, que comparte el dominio. Datos inventados. CAPTURAS=<carpeta>. Correr: node pruebas/mudanza-beta.test.mjs
import { readFile } from 'node:fs/promises'; import { join } from 'node:path';
import { arrancar, SITIO, RAIZ } from './app-comun.mjs';
let MUDADA = false;
SITIO.cambia = async (p, b) => { const f = /[\\/](index\.html|sw\.js)$/.exec(p); return MUDADA && f ? readFile(join(RAIZ, 'mudanza-beta', f[1])) : b; };
const { limpio, cdp, S, ev, hasta, pausa, foto, pantalla, URL0, fin } = await arrancar(a => a === 'todo' ? { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [{ id: 'r1', nombre: 'Domingo', fecha: '2031-01-05', director: 'Eva', canciones: [] }], personas: ['Eva'] } : [], 'mudanza');
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); };
const NUEVA = 'https://alabanza-ibsi-beta.github.io/cancionero-beta/', AVISO = `document.readyState === 'complete' && !!document.querySelector('#ir')`, APP = `document.readyState === 'complete' && document.body.innerText.includes('Domingo')`;
const abrir = async (q, espera) => { await cdp('Page.navigate', { url: 'about:blank' }, S); await pausa(700); await cdp('Page.navigate', { url: URL0 + 'cancionero-beta/' + q }, S); await hasta(espera, 20000); };
try {
  await ev(`navigator.serviceWorker.ready.then(() => true)`); await limpio();
  await ev(`navigator.serviceWorker.getRegistrations().then(L => Promise.all(L.map(x => x.unregister()))).then(() => true)`);
  await abrir('', APP); await hasta(`!!navigator.serviceWorker.controller`, 20000);
  await ev(`caches.open('shell-alpha').then(() => { localStorage.setItem('cancionero.borrador-x', '1'); window.__marca = 1; dispatchEvent(new Event('pointerdown')); return true; })`);   // tocada: en uso (v357)
  MUDADA = true; await ev(`navigator.serviceWorker.getRegistration().then(r => r.update()).then(() => true)`); await hasta(`navigator.serviceWorker.getRegistration().then(r => !!r.waiting)`, 20000); await pausa(1500);
  ok(await ev(`window.__marca === 1 && ${APP} && document.querySelector('#toast').hidden`), 'con la app abierta: ni cartel ni recarga');
  await abrir('?inv=abc', AVISO); await hasta(`caches.keys().then(L => !L.some(k => k.startsWith('beta-')))`, 10000);
  ok(await ev(`document.querySelector('#ir').href`) === NUEVA + '?inv=abc', 'el botón lleva a la nueva, con la invitación');
  ok(await ev(`caches.has('shell-alpha')`), 'la caché de la alpha sigue'); ok(await ev(`localStorage.getItem('beta:cancionero.borrador-x')`) === '1', 'lo guardado en el celular no se borra');
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) { await pantalla(w, osc); await pausa(200); ok(await ev('document.documentElement.scrollWidth <= innerWidth'), w + ': entra'); await foto(`${w}-${osc ? 'oscuro' : 'claro'}`); }
  await abrir('', AVISO); ok(await ev(`document.querySelector('#ir').href`) === NUEVA, 'sin invitación, la dirección sola');
} catch (e) { fallas.push(String(e.stack || e)); }
await fin(); console.log(`mudanza-beta: ${bien} bien, ${fallas.length} mal`); fallas.forEach(f => console.log('FALLA ' + f)); if (fallas.length) process.exit(1);
