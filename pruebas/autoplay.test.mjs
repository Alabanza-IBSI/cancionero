// v314: desplazamiento automático de la canción a 375 y 412 px (zoom 100 %). Cada nivel corre a sus px/s de verdad (mediana de
// 5 medidas); arranca en el 3 y recuerda el último por canción; lo guardado con la escala vieja se borra sin usarse y las
// otras preferencias del celular no cambian. v324: con el procesador limitado 4× y con trabas de 250 ms da lo mismo (±3 %), un
// cuadro atrasado no hace saltar la hoja y el tiempo con la app oculta no cuenta. Correr: node pruebas/autoplay.test.mjs
import { arrancar } from './app-comun.mjs';
const PXS = [5, 10, 16, 24, 34], VIEJA = 'cancionero-autovel', NUEVA = 'cancionero-autovel2';
const lineas = Array.from({ length: 250 }, (_, i) => ({ t: 'l', segs: [['G', 'Renglón inventado '], ['C', 'número ' + i]] }));
const SONGS = ['s1', 's2'].map((id, i) => ({ id, titulo: ['Uno', 'Dos'][i], tono: 'G', lineas }));
const motor = a => a === 'todo' ? { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: [], personas: [] } : [];
const A = await arrancar(motor, 'autoplay'), { limpio, ev, hasta, abrir, pantalla, cdp, S } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const nivel = () => ev(`document.querySelector('#autop span')?.textContent`), clic = s => ev(`document.querySelector(${JSON.stringify(s)}).click(); true`);
const guardada = k => ev(`localStorage.getItem('${k}')`);
const prender = async () => { await hasta(`!!document.querySelector('#auto')`, 15000); await clic('#auto'); await hasta(`!!document.querySelector('#autop')`); };
const ir = async h => { await ev(`location.hash = ${JSON.stringify(h)}; true`); await hasta(h.startsWith('#/cancion/') ? `!!document.querySelector('#auto') && !document.querySelector('#autop')` : `!document.querySelector('#auto')`); };
// px/s entre el primer y el último cambio de posición de la ventana: así no pesa el redondeo al píxel.
// Los dos extremos, tras 10 cuadros sin atrasos: con la hoja al día (el tiempo perdido en el medio cuenta igual).
const medir = () => ev(`new Promise(ok => { let y = scrollY, a = null, b = null, ant = 0, n = 0; const t0 = performance.now(); requestAnimationFrame(function f(t) {
  n = t - ant < 50 ? n + 1 : 0; ant = t; if (scrollY !== y) { y = scrollY; if (n >= 10) { b = [t, y]; a = a || b; } } if (performance.now() - t0 < 1500) return requestAnimationFrame(f); ok(a && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) * 1000 : 0); }); })`);
const mediana = async () => { const m = []; for (let i = 0; i < 5; i++) m.push(await medir()); return m.sort((a, b) => a - b); };
const cpu = rate => cdp('Emulation.setCPUThrottlingRate', { rate }, S);
const trabajo = () => ev(`(() => { const a = performance.now(); let x = 0; for (let i = 0; i < 2e7; i++) x += Math.sqrt(i); return performance.now() - a + (x < 0); })()`);
// v355 alpha: el menor de 3; con otras pruebas al lado, una sola medida sin límite podía salir el doble de larga.
const minimo = async () => Math.min(await trabajo(), await trabajo(), await trabajo());
// v364: termina con la hoja al día (10 cuadros sin atrasos) y descuenta lo que corrió de más; cortando justo al segundo, un atraso de la máquina al final se contaba como perdido.
// Traba la página ms una vez y mira 1 s más: cuánto bajó en total y cuánto en el cuadro que más bajó. oculta: como si la app no se viera.
const trabar = (ms, oculta) => ev(`new Promise(ok => { const ver = h => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
  requestAnimationFrame(() => { const y0 = scrollY; let y = y0, max = 0; if (${!!oculta}) ver(true); const a = performance.now(); while (performance.now() - a < ${ms}); if (${!!oculta}) ver(false); const t0 = performance.now(); let ant = t0, n = 0;
    requestAnimationFrame(function f(t) { max = Math.max(max, scrollY - y); y = scrollY; n = t - ant < 50 ? n + 1 : 0; ant = t; const de = performance.now() - t0;
      de < 1000 || n < 10 ? requestAnimationFrame(f) : ok([Math.round(y - y0 - ${PXS[4]} * (de - 1000) / 1000), max]); }); }); })`);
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
      const m = await mediana(), med = m[2];
      console.log(`${w} px · nivel ${k + 1}: ${med.toFixed(2)} px/s (esperado ${PXS[k]})`); ok(Math.abs(med - PXS[k]) <= PXS[k] * .05, `${w} nivel ${k + 1}: ${m.map(x => x.toFixed(2))}, esperado ${PXS[k]}`);
      await cpu(4); const c = await mediana(); await cpu(1); console.log(`${w} px · nivel ${k + 1} con el procesador a 1/4: ${c[2].toFixed(2)} px/s`); ok(Math.abs(c[2] - PXS[k]) <= PXS[k] * .03, `${w} nivel ${k + 1}, 4×: ${c.map(x => x.toFixed(2))}, esperado ${PXS[k]}`); }
    ok(await ev(`document.querySelector('[data-av="1"]').disabled`), `${w}: hay algo más rápido que el 5`);
    paso = w + ' trabas'; const n1 = await minimo(); await cpu(4); const n4 = await minimo(); await cpu(1); ok(n4 > n1 * 2, `${w}: el límite del procesador no se aplicó (${n1} → ${n4} ms)`);
    await ev(`window.__traba = setInterval(() => { const a = performance.now(); while (performance.now() - a < 250); }, 350); true`); const tr = await mediana(); await ev(`clearInterval(__traba); true`);
    console.log(`${w} px · nivel 5 con trabas de 250 ms: ${tr[2].toFixed(2)} px/s`); ok(Math.abs(tr[2] - 34) <= 34 * .03, `${w} con trabas: ${tr.map(x => x.toFixed(2))}, esperado 34`);
    const [b1, s1] = await trabar(600), [b2, s2] = await trabar(3000), [b3, s3] = await trabar(900, true); console.log(`${w} px · traba de 0,6 s: bajó ${b1} (paso ${s1}); de 3 s: ${b2} (paso ${s2}); 0,9 s oculta: ${b3} (paso ${s3})`);
    ok(b1 > 50 && s1 <= 4, `${w}: traba de 0,6 s, bajó ${b1} con paso ${s1}`); ok(b2 < 75 && s2 <= 4, `${w}: traba de 3 s, bajó ${b2} con paso ${s2}`); ok(b3 < 40 && s3 <= 4, `${w}: oculta, bajó ${b3} con paso ${s3}`);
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
console.log('autoplay: ok (5 velocidades medidas, igual con el procesador a 1/4 y con trabas, sin saltos, arranca en 3, recuerda por canción, clave vieja borrada, preferencias intactas; 375/412)');
process.exit(0);
