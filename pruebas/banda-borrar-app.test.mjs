// v291: la banda en la app, con toques reales a 375 y 412 px (claro y oscuro). El motor simulado junta con el código de verdad.
// - Un borrado se aplica una vez y no vuelve: recargar (con el guardado en viaje, sin conexión con el motor, o con una lectura
//   vieja que llegó después) no muestra al borrado en NINGÚN momento: un observador mira cada cambio de la pantalla desde el primero.
// - Varios borrados seguidos quedan todos. - "Elegir su cuenta": si la cuenta ya está, se unen; si no, la fila pasa a ser la cuenta.
// CAPTURAS=<carpeta>. Correr: node pruebas/banda-borrar-app.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import vm from 'node:vm';
import { arrancar, RAIZ } from './app-comun.mjs';

const cx = vm.createContext({});
vm.runInContext((await readFile(join(RAIZ, 'motor/Banda.js'), 'utf8')) + `\nvar INSTRUMENTOS_ = ['Voz', 'Piano', 'Teclado', 'Guitarra acústica', 'Guitarra eléctrica', 'Bajo', 'Batería', 'Saxo'];`, cx);
const juntar = (...a) => JSON.parse(vm.runInContext(`JSON.stringify(juntarBanda_(...${JSON.stringify(a)}))`, cx));
const SONGS = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8'))).slice(0, 5).map((s, i) => ({ ...s, id: 'c' + i }));
const espera = ms => new Promise(ok => setTimeout(ok, ms)), copia = x => JSON.parse(JSON.stringify(x));
const NAT = { c: 'nat000000000', nombre: 'Natalia Cebey', instrumentos: ['Voz'] };
let REUS, LENTO = 0, LENTO_T = 0, CAIDO = false;
const reiniciar = banda => { REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2027-12-27', director: 'Ana', canciones: [{ pid: 'p1', id: 'c0', tono: 'C', quien: 'Ana', arr: [] }], banda }]; LENTO = LENTO_T = 0; CAIDO = false; };
const motor = async (a, b) => {
  if (a === 'todo') { const d = copia({ info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Ana'] }); if (LENTO_T) await espera(LENTO_T); return d; }   // la foto es de cuando se pidió
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'bandaOpciones') return [NAT];
  if (a === 'editarReunion') { if (CAIDO) return { __err: { code: 'red', error: 'No se pudo conectar.' } };
    if (LENTO) await espera(LENTO); REUS[0].banda = juntar(REUS[0].banda, b.cambios.bandaBase, b.cambios.banda); return copia(REUS[0]); }
  if (/^(sesiones|misNotas|misBorradores|directores|avisos|pedidos)$/.test(a)) return [];
  return null;
};
reiniciar([]);
const A = await arrancar(motor, 'bborrar'), { limpio, cdp, S, ev, hasta, pausa, foto, pantalla, sesion, txt, PEDIDOS, URL0 } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const tocar = async sel => { const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  if (!r) throw new Error('no está: ' + sel); await pausa(100);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }, S);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(150); };
const P = (n, i, c = '') => ({ n, c, i: [i] }), nombres = () => REUS[0].banda.map(x => x.n);
const banda0 = () => [P('Camilo Ochoa', 'Bajo'), P('Daniel Miranda', 'Saxo'), P('Andy Castillo', 'Batería'), P('John Arias', 'Voz')];
const quitar = async n => { await tocar(`[aria-label="Quitar a ${n} de la banda"]`); if (await ev(`!!document.querySelector('[aria-label="Quitar a ${n} de la banda"]')`)) throw new Error('el toque no quitó a ' + n + ' ' + await ev(`JSON.stringify({ y: scrollY, t: document.querySelector('[aria-label="Quitar a ${n} de la banda"]').getBoundingClientRect().top, a: document.querySelector('#app').getAnimations({ subtree: true }).length })`)); };
// Hasta que la pantalla deja de moverse (al abrir, el editor baja solo hasta la banda).
const quieta = async () => { let a = '', k = 0; while (k < 4) { const b = await ev(`(e => e ? e.getBoundingClientRect().top + '|' + scrollY : '')(document.querySelector('#bad'))`); k = b && b === a ? k + 1 : 0; a = b; await pausa(100); } };
const editar = async () => { await cdp('Page.navigate', { url: URL0 + '?r=r1&b=1' }, S); await pausa(400); await hasta(`!!document.querySelector('#bad')`, 15000); if (!process.env.SIN_ESPERA) await quieta(); };
// Recarga en la vista de la reunión y mira desde el primer cambio de la pantalla si aparece alguno de los nombres.
const recargar = async () => { await cdp('Page.navigate', { url: URL0 + '?r=r1' }, S); await pausa(300); await hasta(`/#\\/reunion\\/r1$/.test(location.hash) && document.querySelector('#app').innerText.includes('John Arias')`, 15000); };
const vistos = () => ev(`window.__vistos.filter(x => !/John/.test(x))`);
try {
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `addEventListener('beforeunload', e => e.stopImmediatePropagation()); window.__vistos = [];
    new MutationObserver(() => { const t = document.body ? document.body.textContent : ''; for (const n of ['Camilo Ochoa', 'Daniel Miranda', 'Andy Castillo', 'John Arias']) if (t.includes(n) && !__vistos.includes(n)) __vistos.push(n); }).observe(document, { childList: true, subtree: true, characterData: true });` }, S);
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; await pantalla(w, osc);
    const empezar = async b => { reiniciar(b); await limpio(); await sesion('duenio', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`); await editar(); };
    // 1. Tres borrados seguidos con el motor lento y recarga enseguida, con el guardado en viaje.
    await empezar(banda0()); ok(await ev('innerWidth') === w, `${n}: ancho`);
    LENTO = 1500; for (const x of ['Camilo Ochoa', 'Daniel Miranda', 'Andy Castillo']) await quitar(x);
    await recargar(); await pausa(4500);
    ok(!(await vistos()).length, `${n}: al recargar aparecieron ${await vistos()}`);
    ok(JSON.stringify(nombres()) === '["John Arias"]', `${n}: en el motor quedaron ${nombres()}`);
    LENTO = 0; await recargar(); await pausa(800); ok(!(await vistos()).length, `${n}: segunda recarga: ${await vistos()}`);
    ok(await ev(`Object.keys(JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('cancionero.bandaPend'))) || '{}')).length`) === 0, `${n}: quedó un cambio pendiente`);
    // 2. El motor no contesta: el borrado no vuelve al recargar y se guarda solo cuando contesta.
    await empezar(banda0()); CAIDO = true; await quitar('Daniel Miranda'); await pausa(500);
    ok(nombres().includes('Daniel Miranda'), `${n}: la prueba no simuló la caída`);
    CAIDO = false; await recargar(); await pausa(2500);
    ok(!(await vistos()).includes('Daniel Miranda'), `${n}: tras una caída reapareció`);
    ok(!nombres().includes('Daniel Miranda'), `${n}: tras una caída no se guardó`);
    // 3. Lectura vieja: salió antes del borrado y llega después. Ni la pantalla ni la copia del celular lo traen de vuelta.
    await empezar(banda0()); await pausa(500); LENTO_T = 2500; await editar(); await quitar('Daniel Miranda'); await pausa(3200);
    ok(!(await ev(`document.querySelector('#app').innerText.includes('Daniel Miranda')`)), `${n}: la lectura vieja lo trajo a la pantalla`);
    await recargar(); await pausa(3000); ok(!(await vistos()).includes('Daniel Miranda'), `${n}: la lectura vieja quedó en la copia del celular`);
    // 4. Mientras borro, otro suma a alguien: quedan los dos cambios.
    await empezar(banda0()); REUS[0].banda.push(P('Lu', 'Piano')); await quitar('Daniel Miranda'); await pausa(700);
    ok(nombres().includes('Lu') && !nombres().includes('Daniel Miranda'), `${n}: borrar y sumar a la vez: ${nombres()}`);
    ok((await txt('#bnd .bndh b')).includes('Lu'), `${n}: el editor no muestra lo que sumó el otro`);
    await quitar('John Arias'); await pausa(500); ok(JSON.stringify(nombres()) === '["Camilo Ochoa","Andy Castillo","Lu"]', `${n}: el siguiente borrado sacó a otro: ${nombres()}`);
    // 5. Elegir su cuenta: la cuenta ya está → se unen (instrumentos sin repetir).
    const naty = { n: 'Naty Cebey', c: '', i: ['Voz', 'Saxo'] };
    await empezar([naty, P('John Arias', 'Bajo'), { n: 'Natalia Cebey', c: NAT.c, i: ['Voz'] }]);
    await tocar('[data-bv="0"]'); await hasta(`!!document.querySelector('#bps [data-pc]')`); await pausa(400);
    ok((await txt('#bps [data-pc]'))[0] === 'Natalia Cebey Ya está en la banda: se unen', `${n}: opción ${await txt('#bps [data-pc]')}`); await foto('unir-' + n);
    await tocar('#bps [data-pc]'); await pausa(900);
    ok(JSON.stringify(REUS[0].banda) === JSON.stringify([P('John Arias', 'Bajo'), { n: 'Natalia Cebey', c: NAT.c, i: ['Voz', 'Saxo'] }]), `${n}: unir → ${JSON.stringify(REUS[0].banda)}`);
    ok(JSON.stringify(await txt('#bnd .bndh b')) === '["John Arias","Natalia Cebey"]', `${n}: editor ${await txt('#bnd .bndh b')}`);
    // 6. La cuenta no estaba: la fila pasa a ser esa cuenta.
    await empezar([naty]); await tocar('[data-bv="0"]'); await hasta(`!!document.querySelector('#bps [data-pc]')`); await pausa(400); await tocar('#bps [data-pc]'); await pausa(900);
    ok(JSON.stringify(REUS[0].banda) === JSON.stringify([{ n: 'Natalia Cebey', c: NAT.c, i: ['Voz', 'Saxo'] }]), `${n}: vincular → ${JSON.stringify(REUS[0].banda)}`);
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `${n}: se ensancha`);
  }
} catch (e) { fallas.push('error: ' + e.message + ' ' + JSON.stringify(PEDIDOS.slice(-6).map(p => p.a))); }
await A.fin();
if (fallas.length) { console.log('FALLAS:\n' + fallas.join('\n')); process.exit(1); }
console.log('banda-borrar-app: todo bien (375/412, claro/oscuro, toques reales)');
