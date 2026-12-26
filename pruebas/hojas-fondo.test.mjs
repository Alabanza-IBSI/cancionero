// v310: con una hoja o diálogo de abajo abierto, la pantalla de atrás no se mueve (toques simulados, 375 claro y 412 oscuro):
// deslizar en la hoja, en el velo o pasarse del final de su lista no la corre; al cerrar está en el mismo píxel, y sin hoja se
// desplaza normal. La lista larga de una hoja sí se desplaza. Además Directores → Vincular → "Cuenta": solo las cuentas libres, la
// propia como "actual" y, si no hay ninguna, el renglón. Correr: node pruebas/hojas-fondo.test.mjs   CAPTURAS=<carpeta>
import { readFileSync } from 'node:fs';
import { arrancar, RAIZ } from './app-comun.mjs';
const NOMBRES = Array.from({ length: 40 }, (_, i) => 'Persona ' + String(i + 1).padStart(2, '0'));
const LIBRES = NOMBRES.map((nombre, i) => ({ c: 'l' + i, nombre, de: '' })), VINC = [{ c: 'va', nombre: 'Ana Vinculada', de: 'Ana' }, { c: 'vc', nombre: 'Celia Vinculada', de: 'Celia' }];
let CTAS, ELEGIR = false;
const DIRS = ['Ana', 'Celia', ...NOMBRES].map((n, i) => ({ n, reuniones: 0, registro: 0, ...(i ? {} : { cuenta: 'Ana Vinculada' }) }));   // Celia: la lista de este teléfono todavía no sabe que otro la vinculó
const REU = { id: 'r1', nombre: 'Domingo', fecha: '2031-01-05', director: 'Ana', canciones: [], banda: [] };
const motor = a => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [{ id: 's1', titulo: 'Uno', tono: 'G', lineas: [{ t: 'l', segs: [['G', 'Hola']] }] }], historial: [], reuniones: [REU], personas: DIRS.map(x => x.n) };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true, ...(ELEGIR ? { elegir: { reunion: { id: 'r1', nombre: 'Domingo', fecha: '2031-01-05' }, opciones: ['Voz', 'Piano', 'Bajo'] } } : {}) }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'directores') return DIRS;
  if (a === 'cuentasVincular') return CTAS;
  if (a === 'bandaOpciones') return NOMBRES.map((nombre, i) => ({ c: 'l' + i, nombre, instrumentos: ['Voz'] }));
  return [];
};
const A = await arrancar(motor, 'hojas'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt } = A;
let bien = 0; const fallas = [], ok = (c, m) => { if (c) bien++; else fallas.push(m); }, igual = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}`);
// Las hojas cuelgan de #app o de body: de eso depende el bloqueo (css/app.css). Una nueva colgada de otro lado falla acá.
{ const src = readFileSync(RAIZ + '/js/app.js', 'utf8'), n = src.split("className = 'tsheetw'").length - 1, m = src.match(/(?:app|document\.body)\.append\(w\)/g).length; ok(n >= 18 && m >= n, `hojas ${n}, colgadas de app o body ${m}`); }
const T = (type, p) => cdp('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] }, S), y = () => ev('scrollY');
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`);
const H = '.tsheetw:not(.cierra)';
const tocar = async sel => { await hasta(`!!document.querySelector(${JSON.stringify(sel)})`); await quieto(); const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); let b = e.getBoundingClientRect(); if (b.top < 60 || b.bottom > innerHeight - 90) { e.scrollIntoView({ block: 'center' }); b = e.getBoundingClientRect(); } return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`); await pausa(120); const y0 = await y(); await T('touchStart', r); await T('touchEnd'); return y0; };
// Un dedo que baja o sube dy píxeles y suelta con envión; espera a que nada se mueva más.
const dedo = async (x, y1, dy) => { await T('touchStart', { x, y: y1 }); for (let k = 1; k <= 8; k++) { await T('touchMove', { x, y: y1 + dy * k / 8 }); await pausa(16); } await T('touchEnd');
  await ev(`new Promise(ok => { let a = null, t = performance.now(); (function f() { const s = scrollY + '|' + [...document.querySelectorAll('.tsheet, .rueda')].map(e => e.scrollTop).join(); if (s !== a) { a = s; t = performance.now(); } performance.now() - t > 250 ? ok(true) : requestAnimationFrame(f); })(); })`); };
// Con la hoja abierta: en ella hacia arriba y hacia abajo (dos veces: la segunda ya está en la punta) y en el velo. y0: dónde estaba el fondo al tocar.
const probar = async (n, y0, larga) => {
  await hasta(`!!document.querySelector('${H} .tsheet')`); await quieto(); const w = await ev('innerWidth'), r = await ev(`(() => { const r = document.querySelector('${H} .tsheet').getBoundingClientRect(); return { t: r.top, b: r.bottom, alto: innerHeight }; })()`);
  ok(y0 > 50, `${n}: el fondo no estaba bajado (${y0})`); ok(r.t >= 0, `${n}: la hoja se sale por arriba`); ok(await y() === y0, `${n}: al abrir, el fondo pasó de ${y0} a ${await y()}`);
  const medio = Math.min((r.t + r.b) / 2, r.alto - 160), st = () => ev(`document.querySelector('${H} .tsheet').scrollTop`), s0 = await st(); let s1 = s0;
  for (const [x, yy, dy, q] of [[w / 2, medio + 60, -200, 'arriba'], [w / 2, medio + 60, -200, 'arriba otra vez'], [w / 2, medio - 40, 220, 'abajo'], [w / 2, medio - 40, 220, 'abajo otra vez'], [8, r.t + 20, -150, 'el borde'], ...(r.t > 120 ? [[w / 2, r.t - 20, -90, 'el velo hacia arriba'], [w / 2, 20, 90, 'el velo hacia abajo']] : [])]) {
    await dedo(x, yy, dy); if (q === 'arriba') s1 = await st(); ok(await y() === y0, `${n}: deslizar ${q} movió el fondo de ${y0} a ${await y()}`); if (!await ev(`!!document.querySelector('${H}')`)) { ok(false, `${n}: deslizar ${q} cerró la hoja`); return; } }
  if (larga) { ok(s1 > s0 + 50, `${n}: la lista larga no se desplaza (${s0} → ${s1})`);
    await ev(`document.querySelector('${H} .tsheet').scrollTop = 1e6; true`); await dedo(w / 2, medio + 60, -200); ok(await y() === y0, `${n}: pasarse del final movió el fondo`); } };
const cerrar = async (n, y0, sel = ' .neutro, ' + H + ' .ok') => { await ev(`document.querySelector('${H + sel}').click(); true`); await hasta(`!document.querySelector('.tsheetw')`); await pausa(150); ok(await y() === y0, `${n}: al cerrar quedó en ${await y()}, estaba en ${y0}`); };
const LARGA = `document.querySelector('style.lr') || document.head.insertAdjacentHTML('beforeend', '<style class="lr">#app { padding: 500px 0 1200px !important; }</style>'); scrollTo(0, 400); true`;   // el fondo, siempre más largo que la pantalla
const ir = async (h, listo) => { await abrir(h); await hasta(`!!document.querySelector(${JSON.stringify(listo)})`, 15000); await quieto(); await ev(LARGA); await pausa(150); };
const vincular = async quien => { await ev(`(() => { const li = [...document.querySelectorAll('.dirs li')].find(l => l.querySelector('b').textContent === '${quien}'); li.scrollIntoView({ block: 'center' }); li.querySelector('[data-mas]').click(); document.querySelector('.pop.menu [data-a="vin"]').click(); return true; })()`); await hasta(`!!document.querySelector('#dvc')`); await quieto(); };
const cuentas = () => ev(`[...document.querySelectorAll('${H} [data-op]')].map(b => [b.textContent, b.getAttribute('aria-pressed')])`);
let paso = '';
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [412, true]]) { const n = `${w}-${osc ? 'oscuro' : 'claro'}`; let y0;
    paso = n + ' cuentas'; ELEGIR = false; CTAS = [...VINC, ...LIBRES]; await pantalla(w, osc); await limpio(); await sesion('duenio', { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`);
    await ir('#/ajustes/directores', '.dirs li'); ok(await ev('innerWidth') === w, `${n}: ancho`);
    // Sin hoja, el mismo dedo sí la desplaza (si no, lo de abajo no probaría nada).
    const a0 = await y(); await dedo(w / 2, 500, -200); ok(await y() > a0 + 100, `${n}: sin hoja no se desplaza`);
    await vincular('Persona 20'); await hasta(`document.querySelectorAll('#dvc option').length === 41`); y0 = await tocar('#dvc + .elegir'); await hasta(`!!document.querySelector('${H}')`);
    igual(await cuentas(), NOMBRES.map(x => [x, 'false']), n + ' solo las libres'); await probar(n + ' Cuenta', y0, true); await foto('cuenta-' + n); await cerrar(n + ' Cuenta', y0);
    // Celia ya tiene una: la suya, como actual y marcada; la de Ana no.
    await vincular('Celia'); await hasta(`document.querySelector('#dvc').options.length === 42`); await tocar('#dvc + .elegir'); await hasta(`!!document.querySelector('${H}')`); await quieto();
    igual((await cuentas()).slice(0, 2), [['Celia Vinculada · actual', 'true'], ['Persona 01', 'false']], n + ' la suya, actual'); ok(!(await cuentas()).some(x => /Ana/.test(x[0])), `${n}: aparece la de Ana`); await ev(`document.querySelector('${H} .ok').click(); true`); await hasta(`!document.querySelector('.tsheetw')`);
    await ev(`document.querySelector('#dvy').click(); true`); await hasta(`!document.querySelector('#dvf')`); ok(await ev(`!document.querySelector('[data-ask] #y')`), `${n}: vincular la actual preguntó`);
    // Todas vinculadas: el renglón.
    CTAS = [VINC[0]]; await ev(`localStorage.removeItem('cancionero.cuentasVincular'); true`); await vincular('Persona 20'); await hasta(`!document.querySelector('#dvc').disabled`); y0 = await tocar('#dvc + .elegir'); await hasta(`!!document.querySelector('${H}')`); await quieto();
    igual([await cuentas(), await txt(H + ' .tsheet p'), await ev(`document.querySelector('#dvy').disabled`)], [[], ['No hay cuentas sin vincular.'], true], n + ' sin libres'); ok(await ev(`document.querySelector('${H} .tsheet p').getBoundingClientRect().height < 26`), `${n}: no entra en un renglón`); await foto('sin-cuentas-' + n); await cerrar(n + ' sin libres', y0);
    // Las demás hojas.
    paso = n + ' reunión'; await ir('#/reunion/r1', '#ed'); await ev(`document.querySelector('#ed').click(); true`); await hasta(`!!document.querySelector('[data-re="datos"]')`); await ev(`document.querySelector('[data-re="datos"]').click(); true`); await hasta(`!!document.querySelector('#ensd + .elegir')`); await quieto();
    for (const [sel, q] of [['#ensd + .elegir', 'Fecha'], ['#ensh + .elegir', 'Hora'], ['#ensm', 'Aviso personalizado']]) { if (q === 'Aviso personalizado') { await ev(`(() => { const d = document.querySelector('#ensd'); d.value = '2031-01-04'; d.dispatchEvent(new Event('input')); return true; })()`); }
      paso = `${n} ${q}`; await hasta(`!!document.querySelector('${sel}')`); y0 = await tocar(sel); await probar(paso, y0); await cerrar(paso, y0); }
    paso = n + ' salir sin guardar'; await ev('scrollTo(0, 300); true'); await pausa(100); y0 = await y(); await ev(`document.querySelector('a.back').click(); true`); await probar(paso, y0); await foto('salir-' + n); await ev(`document.querySelector('${H} #edq').click(); true`); await hasta(`!document.querySelector('.tsheetw')`); await pausa(150); ok(await y() === y0, `${paso}: al cerrar quedó en ${await y()}, estaba en ${y0}`);
    await ev(`document.querySelector('a.back').click(); true`); await hasta(`!!document.querySelector('#eds')`); await ev(`document.querySelector('#eds').click(); true`); await hasta(`!document.querySelector('.tsheetw')`); await pausa(600); await ev(`localStorage.removeItem('cancionero.reunion.r1'); true`);   // v316: Salir igual deja el borrador; acá no se prueba eso
    paso = n + ' Agregar persona'; await ir('#/reunion/r1', '#ed'); await ev(`document.querySelector('#ed').click(); true`); await hasta(`!!document.querySelector('[data-re="banda"]')`); await ev(`document.querySelector('[data-re="banda"]').click(); true`); await hasta(`!!document.querySelector('#bad')`); await quieto(); await ev('scrollTo(0, 300); true'); y0 = await tocar('#bad'); await hasta(`!!document.querySelector('#bps [data-pc]')`); await probar(paso, y0, true); await cerrar(paso, y0, ' .ok');
    paso = n + ' Dirige'; await ir('#/reuniones/nueva', '#fp + .elegir'); y0 = await tocar('#fp + .elegir'); await probar(paso, y0, true); await cerrar(paso, y0);
    paso = n + ' vista previa del tema'; await ir('#/ajustes/pantalla', 'button[data-estilo="escenario"]'); y0 = await tocar('button[data-estilo="escenario"]'); await hasta(`!!document.querySelector('.vista')`); await quieto(); for (const dy of [-200, 200]) { await dedo(w / 2, 400, dy); ok(await y() === y0, `${paso}: el fondo pasó de ${y0} a ${await y()}`); }
    await ev(`document.querySelector('#vista-no').click(); true`); await hasta(`!document.querySelector('.vista')`); ok(y0 > 50 && await y() === y0, `${paso}: al cerrar quedó en ${await y()}, estaba en ${y0}`);
    paso = n + ' ¿Qué vas a tocar?'; ELEGIR = true; await ir('#/ajustes/avisos', '#ntsw'); await hasta(`!!document.querySelector('${H} [data-tc]')`, 15000); y0 = await y(); await probar(paso, y0); await foto('instrumento-' + n); await cerrar(paso, y0, ' .neutro');
    ok(await ev('document.documentElement.scrollWidth <= innerWidth'), `${n}: se ensancha`); }
} catch (e) { fallas.push(paso + ': ' + String(e.stack || e)); await foto('hojas-error'); }
await A.fin();
if (fallas.length) { console.log('hojas-fondo: FALLA', fallas); process.exit(1); }
console.log(`hojas-fondo: ok (${bien}: el fondo quieto con cada hoja y Vincular solo con las libres; 375 claro y 412 oscuro)`);
process.exit(0);
