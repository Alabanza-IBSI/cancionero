// v314: desplazamiento automático de la canción a 375 y 412 px (zoom 100 %). Cada nivel corre a sus px/s de verdad (mediana de
// 5 medidas); arranca en el 3 y recuerda el último por canción; lo guardado con la escala vieja se borra sin usarse y las
// otras preferencias del celular no cambian. Correr: node pruebas/autoplay.test.mjs
import { arrancar } from './app-comun.mjs';
const PXS = [5, 10, 16, 24, 34], VIEJA = 'cancionero-autovel', NUEVA = 'cancionero-autovel2';
const lineas = Array.from({ length: 250 }, (_, i) => ({ t: 'l', segs: [['G', 'Renglón inventado '], ['C', 'número ' + i]] }));
const SONGS = ['s1', 's2'].map((id, i) => ({ id, titulo: ['Uno', 'Dos'][i], tono: 'G', lineas }));
const motor = a => a === 'todo' ? { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: [], personas: [] } : [];
const A = await arrancar(motor, 'autoplay'), { limpio, ev, hasta, abrir, pantalla } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const nivel = () => ev(`document.querySelector('#autop span')?.textContent`), clic = s => ev(`document.querySelector(${JSON.stringify(s)}).click(); true`);
const guardada = k => ev(`localStorage.getItem('${k}')`);
const prender = async () => { await hasta(`!!document.querySelector('#auto')`, 15000); await clic('#auto'); await hasta(`!!document.querySelector('#autop')`); };
const ir = async h => { await ev(`location.hash = ${JSON.stringify(h)}; true`); await hasta(h.startsWith('#/cancion/') ? `!!document.querySelector('#auto') && !document.querySelector('#autop')` : `!document.querySelector('#auto')`); };
// px/s entre el primer y el último cambio de posición de la ventana: así no pesa el redondeo al píxel.
const medir = () => ev(`new Promise(ok => { let y = scrollY, a = null, b = null; const t0 = performance.now(); requestAnimationFrame(function f(t) {
  if (scrollY !== y) { y = scrollY; b = [t, y]; a = a || b; } if (performance.now() - t0 < 1500) return requestAnimationFrame(f); ok(a && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) * 1000 : 0); }); })`);
const OTRAS = { 'cancionero:prefs': JSON.stringify({ tema: 'dark', nombre: 'Yo', tonos: { 'r1|s1': 2 }, modos: { r1: 'm' } }), 'cancionero.prueba-ajena': 'igual' };
const leerOtras = () => ev(`(() => { const p = JSON.parse(localStorage.getItem('cancionero:prefs')); return JSON.stringify([p.tema, p.nombre, p.tonos, p.modos, localStorage.getItem('cancionero.prueba-ajena')]); })()`);
let paso = '';
try {
  for (const w of [375, 412]) {
    paso = w + ' clave vieja'; await pantalla(w, false); await limpio();
    await ev(`Object.entries(${JSON.stringify({ ...OTRAS, [VIEJA]: JSON.stringify({ s1: 4, s2: 0 }) })}).forEach(([k, v]) => localStorage.setItem(k, v)); true`); const antes = await leerOtras();
    await abrir('#/cancion/s1/m'); ok(await ev(`innerWidth === ${w} && visualViewport.scale === 1`), `${w}: ancho o zoom`);
    ok(await guardada(VIEJA) === null, `${w}: sigue la clave vieja`); await prender(); ok(await nivel() === 'Velocidad 3', `${w}: arrancó en ${await nivel()}`);
    paso = w + ' velocidades'; await clic('[data-av="-1"]'); await clic('[data-av="-1"]'); ok(await ev(`document.querySelector('[data-av="-1"]').disabled`), `${w}: hay algo más lento que el 1`);
    for (let k = 0; k < 5; k++) { if (k) await clic('[data-av="1"]'); ok(await nivel() === 'Velocidad ' + (k + 1), `${w}: nivel ${await nivel()}`);
      const m = []; for (let i = 0; i < 5; i++) m.push(await medir()); const med = m.sort((a, b) => a - b)[2];
      console.log(`${w} px · nivel ${k + 1}: ${med.toFixed(2)} px/s (esperado ${PXS[k]})`); ok(Math.abs(med - PXS[k]) <= PXS[k] * .05, `${w} nivel ${k + 1}: ${m.map(x => x.toFixed(2))}, esperado ${PXS[k]}`); }
    ok(await ev(`document.querySelector('[data-av="1"]').disabled`), `${w}: hay algo más rápido que el 5`);
    paso = w + ' recuerda'; for (let k = 0; k < 3; k++) await clic('[data-av="-1"]'); ok(await nivel() === 'Velocidad 2', `${w}: no quedó en 2`);
    await ir('#/canciones'); await ir('#/cancion/s2/m'); await prender(); ok(await nivel() === 'Velocidad 3', `${w}: la otra canción arrancó en ${await nivel()}`);
    await ir('#/canciones'); await ir('#/cancion/s1/m'); await prender(); ok(await nivel() === 'Velocidad 2', `${w}: al volver, ${await nivel()}`);
    await abrir('#/cancion/s1/m'); await prender(); ok(await nivel() === 'Velocidad 2', `${w}: al reabrir la app, ${await nivel()}`);
    ok(await guardada(NUEVA) === '{"s1":1}' && await guardada(VIEJA) === null, `${w}: guardado ${await guardada(NUEVA)}`);
    ok(await leerOtras() === antes, `${w}: cambiaron otras preferencias: ${await leerOtras()}`);
  }
} catch (e) { fallas.push(paso + ': ' + String(e.stack || e)); try { fallas.push(await ev('location.href + " " + document.body.innerText.slice(0, 200)')); } catch {} }
await A.fin();
if (fallas.length) { console.log('autoplay: FALLA', fallas); process.exit(1); }
console.log('autoplay: ok (5 velocidades medidas, arranca en 3, recuerda por canción, clave vieja borrada, preferencias intactas; 375/412)');
process.exit(0);
