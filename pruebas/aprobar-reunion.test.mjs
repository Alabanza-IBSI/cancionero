// v359 (el Dueño): al aprobar una canción corregida se ve al instante suelta y en las reuniones, aunque una lectura de antes llegue después; y Actualizar
// pone en la pantalla lo que ya había llegado al teléfono. Motor simulado, datos inventados. Correr: node pruebas/aprobar-reunion.test.mjs
import { arrancar } from './app-comun.mjs';
const P = ms => new Promise(r => setTimeout(r, ms)), se = v => ({ t: 'sec', v, tono: 'G' }), pr = v => ({ t: 'pair', segs: [['G', v]] });
const S = (lineas, o) => ({ id: 'n-1', titulo: 'Inventada', interprete: 'Nadie', tono: 'G', tonos: ['G'], tonoOriginal: 'G', lineas, ...o });
const vieja = S([se('Estrofa'), pr('Letra vieja uno')], { estado: 'nueva' }), nueva = S([se('Intro'), { t: 'ch', v: 'G C' }, se('Estrofa 1'), pr('Letra corregida uno'), se('Coro'), pr('Letra corregida dos')]);
const fecha = new Date(Date.now() + 864e5).toISOString().slice(0, 10), R = (arr, o) => [{ id: 'r', fecha, nombre: 'Domingo', director: 'Eva', canciones: [{ pid: 'p', id: 'n-1', tono: 'G', quien: 'Eva', arr }], banda: [], ...o }];
const RV = R([{ src: 0, label: 'Estrofa', rep: 1 }]), RN = R([[0, 'Intro'], [1, 'Estrofa 1'], [2, 'Coro']].map(([src, label]) => ({ src, label, rep: 1 })));
let E = 'vieja', DEM = 0, SIN = false, PED = [];
const rev = () => ({ cargas: E === 'vieja' ? [{ id: 'n-1', titulo: 'Inventada', interprete: 'Nadie', nombre: 'Ana', email: 'Ana', fecha: new Date().toISOString(), estado: 'publicada', texto: 'x', original: 'x', datos: { titulo: 'Inventada', tono: 'G' } }] : [], pedidos: [], sugerencias: [] });
const todo = () => ({ info: {}, canciones: [E === 'vieja' ? vieja : nueva], historial: [], reuniones: E === 'vieja' ? RV : RN, personas: ['Eva'] });
const { ev, hasta, abrir, limpio, sesion, fin } = await arrancar(async a => {
  PED.push(a);
  if (a === 'todo') { const d = JSON.parse(JSON.stringify(todo())); await P(DEM); return d; }   // lo que había cuando salió el pedido
  if (a === 'aprobarCarga') { E = 'nueva'; return { id: 'n-1', cancion: nueva, ...(SIN ? {} : { reuniones: RN }), word: 'x' }; }
  if (a === 'revisiones') return rev(); if (a === 'cuenta') return { rol: 'duenio', perfil: { nombre: 'Yo', instrumentos: [] }, revisiones: rev(), notas: {} }; return []; }, 'aprobar');
let bien = 0; const mal = [], igual = (a, b, n) => JSON.stringify(a) === JSON.stringify(b) ? bien++ : mal.push(n + ': ' + JSON.stringify(a));
const ver = () => ev(`[...document.querySelectorAll('.lines .sec, .lines .pair')].map(e => e.innerText.replace(/\\s+/g, ' ').trim()).join(' / ')`), ir = async h => { await ev(`location.hash = '${h}', true`); await hasta(`location.hash === '${h}' && !!document.querySelector('.lines .sec')`); await P(300); return ver(); };
const BIEN = '[Intro] G C / [Estrofa 1] / G Letra corregida uno / [Coro] / G Letra corregida dos';
try {
  await limpio(); await sesion('duenio'); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r: 'm' } })), true`);
  await abrir('#/ajustes/revisiones'); await hasta(`!!document.querySelector('[data-apr]')`, 15000); await P(800);
  // Una lectura de antes (Actualizar) sigue en camino mientras se aprueba, y su respuesta llega después.
  DEM = 2500; PED = []; await ev(`document.querySelector('#refresh')?.click(), document.querySelector('[data-apr]').click(), true`); await hasta(`/Aprobada/.test(document.querySelector('#toast')?.innerText || '')`);
  // v365: la aprobada sale de la lista sin volver a pedir las revisiones, y no vuelve con una copia de antes.
  igual(await ev(`[document.querySelectorAll('[data-apr]').length, /No hay canciones para revisar/.test(document.querySelector('#rvs').innerText), !!document.querySelector('[data-tab="ajustes"] .rvn')].join()`), '0,true,false', 'sale de la lista y del numerito');
  igual(PED.filter(a => a === 'revisiones' || a === 'cuenta'), [], 'no vuelve a pedir las revisiones');
  igual(await ev(`Object.entries(localStorage).filter(([k]) => /v:revisiones:/.test(k)).map(([, v]) => JSON.parse(v).cargas.length).join()`), '0', 'tampoco queda en la copia guardada');
  igual(await ir('#/cancion/n-1/m'), BIEN, 'suelta, al instante'); igual(await ir('#/reunion/r/0'), BIEN, 'en la reunión, al instante');
  igual(await ev(`JSON.stringify(Object.entries(localStorage).filter(([k]) => /:reuniones$|:canciones$/.test(k)).map(([, v]) => /Estrofa 1/.test(v)))`), '[true,true]', 'la copia del celular');
  await P(3200); igual(await ver(), BIEN, 'la lectura de antes no la pisa');
  // Una respuesta que trae solo la canción (motor de antes): la reunión se pone al día con la lectura que sigue, o con Actualizar si esa se descartó.
  for (const descartada of [false, true]) { E = 'vieja'; SIN = true; DEM = 0; await abrir('#/ajustes/revisiones'); await hasta(`!!document.querySelector('[data-apr]')`, 15000); await P(1200); igual(await ir('#/reunion/r/0'), '[Estrofa] / G Letra vieja uno', 'arranca con la de antes');
    await ev(`location.hash = '#/ajustes/revisiones', true`); await hasta(`!!document.querySelector('[data-apr]')`); DEM = 1200; await ev(`document.querySelector('[data-apr]').click(), true`); await hasta(`/Aprobada/.test(document.querySelector('#toast')?.innerText || '')`);
    if (descartada) { await ev(`location.hash = '#/ajustes', true`); await hasta(`!!document.querySelector('#refresh:not([disabled])')`); DEM = 0; await P(300); await ev(`document.querySelector('#refresh').click(), true`); }
    await P(2200); if (descartada) { await ev(`location.hash = '#/ajustes', true`); await hasta(`!!document.querySelector('#refresh:not([disabled])')`); await ev(`document.querySelector('#refresh').click(), true`); await P(900); }
    igual(await ir('#/reunion/r/0'), BIEN, 'sin las reuniones en la respuesta' + (descartada ? ', con Actualizar' : '')); }
} catch (e) { mal.push(String(e.stack || e)); }
await fin(); console.log(`aprobar-reunion: ${bien} bien, ${mal.length} mal`); mal.forEach(f => console.log('FALLA ' + f)); process.exit(mal.length ? 1 : 0);
