// v342. A− / A+ de Pantalla libre: el tamaño es de cada canción y de cada vista (Músico / Cantante), se recuerda en el aparato y no toca la
// vista normal; los botones muestran siempre los topes de la canción que se ve. Con toques y gestos reales a 375 y 412 px.
// Correr: node pruebas/libre-tamano.test.mjs
import { arrancar } from './app-comun.mjs';
const lineas = largo => ['Estrofa', 'Coro', 'Puente', 'Final'].flatMap(n => [{ t: 'sec', v: n }, ...Array.from({ length: 4 }, () => ({ t: 'pair', segs: [['D', 'Un renglón '], ['G', largo]] })), { t: 'blank' }]);
const SONGS = [['Canción de ejemplo', 'inventado'], ['Canto inventado de prueba', 'mucho más largo que los otros, para que la letra salga chica'], ['Otra canción', 'de prueba']].map(([titulo, x], i) => ({ id: 's' + i, titulo, interprete: 'Grupo Inventado', bpm: 72, tono: 'D', tonos: ['D'], tonoOriginal: 'D', lineas: lineas(x), estado: 'oficial' }));
const REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2030-01-03', director: 'Feli', canciones: SONGS.map((s, i) => ({ pid: 'p' + i, id: s.id, tono: 'D', quien: 'Feli', arr: [] })) }];
const A = await arrancar(a => a === 'todo' ? { info: {}, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Feli'] } : /^(sesiones|avisos|pedidos|misNotas|misBorradores)$/.test(a) ? [] : null, 'libretam');
const { cdp, S, ev, hasta, pausa, abrir, foto, pantalla, limpio } = A, fallas = [];
const dedo = (type, x, y) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }, S);
const toque = async (x, y) => { await dedo('touchStart', x, y); await pausa(30); await dedo('touchEnd'); await pausa(80); };
const tocar = async sel => toque(...await ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`));
const fs = () => ev(`parseFloat(getComputedStyle(document.querySelector('.lines')).fontSize)`);
const libre = `document.body.classList.contains('libre')`, bot = k => ev(`document.querySelector('#librec [data-l="${k}"]').disabled`);
let n = '';
const eq = (q, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) fallas.push(`${n}: ${q}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
try {
  for (const [w, modo] of [[375, 'm'], [412, 'c'], [375, 'c'], [412, 'm']]) {
    n = `${w}-${modo}`; const min = modo === 'm' ? 9 : 10;
    const ir = async (de, a) => { const [x0, x1] = a > de ? [w - 60, 60] : [60, w - 60]; await dedo('touchStart', x0, 400); for (let k = 1; k <= 6; k++) { await dedo('touchMove', x0 + (x1 - x0) * k / 6, 400); await pausa(16); }
      await pausa(150); await dedo('touchMove', x1, 401); await pausa(50); await dedo('touchEnd');   // v358: el dedo se detiene antes de levantarse; si no, queda inercia y el toque siguiente solo la frena (sin clic)
      await hasta(`location.hash === '#/reunion/r1/${a}' && document.querySelector('.snav .pos')?.textContent === '${a + 1} de 3'`); await pausa(400); };
    const controles = () => toque(w / 2, 300);   // los muestra o los deja 3 s más
    const entrar = async () => { await tocar('#libre'); await hasta(libre); await pausa(350); };
    const salir = async () => { await ev('document.fullscreenElement ? document.exitFullscreen() : history.back(); true'); await hasta('!' + libre); await pausa(350); };
    const prefs = () => ev(`(p => [p.adj || 0, p.sadj || 0])(JSON.parse(localStorage.getItem('cancionero:prefs')))`);
    await pantalla(w, false); await limpio(); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: '${modo}' } })); true`);
    await abrir('#/reunion/r1/0'); await hasta(`!!document.querySelector('#libre')`, 15000); await pausa(400);
    eq('ancho', await ev('innerWidth'), w); const norm = [await fs()], p0 = await prefs();
    await entrar(); eq('entrar no cambia el tamaño (1A)', await fs(), norm[0]);
    // Subir 3 en la primera.
    await controles(); for (let k = 0; k < 3; k++) await tocar('#librec [data-l="bg"]'); const f0 = await fs(); eq('A+ tres veces', Math.round((f0 - norm[0]) * 10) / 10, 3); await foto('subida-' + n);
    // La segunda abre con el suyo; bajarla al mínimo.
    await ir(0, 1); norm[1] = await fs(); await controles(); eq('segunda, A− disponible', await bot('sm'), false);
    for (let k = 0; k < 20 && !await bot('sm'); k++) await tocar('#librec [data-l="sm"]'); const f1 = await fs(); eq('segunda al mínimo', [f1 < min + 1 && f1 >= min, await bot('sm'), await bot('bg')], [true, true, false]); await foto('minimo-' + n);
    // La tercera, con los controles todavía a la vista: su tamaño y sus botones.
    await controles(); await ir(1, 2); norm[2] = await fs(); eq('los controles siguen a la vista', await ev(`!!document.querySelector('#librec')`), true);
    eq('tercera: botones propios', [await bot('sm'), await bot('bg')], [false, false]); eq('tercera: no hereda', norm[2] > min + 1, true); await foto('tercera-' + n);
    await controles(); await tocar('#librec [data-l="sm"]'); const f2 = await fs(); eq('tercera, A− anda', Math.round((norm[2] - f2) * 10) / 10, 1);
    // Volver: cada una, el suyo.
    await controles(); await ir(2, 1); eq('volver a la segunda', [await fs(), await bot('sm')], [f1, true]); await controles(); await ir(1, 0); eq('volver a la primera', [await fs(), await bot('sm'), await bot('bg')], [f0, false, false]);
    // Salir: la vista normal, intacta. Volver a entrar: el propio, y el renglón que se lee no se corre.
    await salir(); eq('vista normal al salir', await fs(), norm[0]); eq('ajuste de la vista normal', await prefs(), p0); await foto('normal-' + n); await entrar(); eq('volver a entrar', await fs(), f0); await salir();
    const reng = () => ev(`(() => { const L = [...document.querySelectorAll('.lines .parte > *')], i = L.findIndex(x => x.getBoundingClientRect().bottom > 0); return [i, L[i].getBoundingClientRect().top]; })()`);
    await ev('scrollTo(0, 250); true'); await pausa(150); const r0 = await reng(); await ev(`document.querySelector('#libre').click(); true`); await hasta(libre); await pausa(350); const r1 = await reng(); eq('entrar a mitad no corre el renglón', r0[0] === r1[0] && Math.abs(r0[1] - r1[1]) <= 2, true); if (fallas.length && r0[0] !== r1[0]) fallas.push(JSON.stringify([r0, r1])); await salir();
    // A+ de la vista normal sigue como siempre (de todas) y no pisa la que tiene tamaño propio.
    await ev(`scrollTo(0, 0); document.querySelector('#bg').click(); true`); eq('A+ normal', Math.round((await fs() - norm[0]) * 10) / 10, 1); eq('A+ normal se guarda ahí', (await prefs())[modo === 'm' ? 0 : 1], 1);
    // La otra vista de la misma canción no lo toma (2A).
    await ev(`document.querySelector('#sw').click(); true`); await hasta(`!!document.querySelector('.lines.singer') === ${modo === 'm'}`); await pausa(500); const otra = await fs(); await entrar(); eq('la otra vista abre con el suyo (2A)', await fs(), otra); await salir();
    // Cerrar y volver a abrir la app.
    await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: '${modo}' } })); true`);
    await abrir('#/reunion/r1/0'); await hasta(`!!document.querySelector('#libre')`, 15000); await pausa(400); await entrar(); eq('al reabrir la app, primera', await fs(), f0); await ir(0, 1); eq('al reabrir, segunda', await fs(), f1); await salir();
  }
} catch (e) { fallas.push(n + ': ' + e.message); } finally { await A.fin(); }
if (fallas.length) { console.log('libre-tamano: FALLA\n' + fallas.join('\n')); process.exit(1); }
console.log('libre-tamano: ok (375/412, Músico y Cantante)'); process.exit(0);
