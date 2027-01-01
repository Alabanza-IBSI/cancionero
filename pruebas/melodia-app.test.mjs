// v361, a 375 y 412 px: la melodía se ve como una parte más ("[Melodía]" naranja y sus notas azules, del tamaño de los acordes), con cada
// acorde de arriba sobre su nota; también en la Intro repetida, transpuesta, sola, sin acordes encima y cortada en dos renglones. No sale en Cantante.
// Correr: node pruebas/melodia-app.test.mjs   (CAPTURAS=<carpeta> guarda las pantallas)
import { arrancar } from './app-comun.mjs';
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); }, igual = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}`);
const se = v => ({ t: 'sec', v, tono: 'E' }), ch = (v, x) => ({ t: 'ch', v, ...x }), mix = (v, x) => ({ t: 'mix', v, ...x }), pr = (c, x) => ({ t: 'pair', segs: [[c, x]] }), bl = { t: 'blank' };
const LARGA = 'Melodía: ' + 'E, Eb, Db, B, A, Ab, '.repeat(4).trim();
const LINEAS = [se('Intro x2'), ch('E       B2 A2    B2', { lado: true }), mix('>>>Melody:   E.., Eb, Db, B, A, Ab, A, B, B', { cols: [0, 3, 4, 6] }), bl, se('Estrofa'), pr('E', 'Letra inventada'), bl, mix('[Melodía] E, D'), bl,
  se('Intro'), bl, se('Inter'), ch('E B'), ch('A B'), mix(LARGA, { cols: [1, 22] }), bl, se('Riff'), mix('Melodía: B A <<< suave')];
const SONGS = [{ id: 'x', titulo: 'Canción inventada', interprete: 'Grupo Inventado', bpm: 72, tono: 'E', tonos: ['E'], lineas: LINEAS, estado: 'oficial' }];
const A = await arrancar(a => a === 'todo' ? { info: {}, canciones: SONGS, historial: [], reuniones: [], personas: [] } : /^(sesiones|avisos|pedidos|misNotas|misBorradores)$/.test(a) ? [] : null, 'melodia');
const { ev, hasta, pausa, abrir, foto, pantalla, limpio } = A; let n = '';
// Cada bloque: títulos, notas, y por cada acorde, la nota que tiene debajo y cuánto se corre de ella.
const MELO = `[...document.querySelectorAll('.lines .melo')].map(m => ({ tit: [...m.querySelectorAll('.mt > *')].map(x => x.textContent), notas: m.querySelector('.pair').textContent && [...m.querySelectorAll('.sg > span')].map(x => x.textContent).join('').trim(),
  ac: [...m.querySelectorAll('.sg > b')].filter(b => b.textContent).map(b => { const r = document.createRange(); r.selectNodeContents(b); const a = r.getBoundingClientRect(), s = b.nextElementSibling; r.selectNodeContents(s); const z = r.getBoundingClientRect(); return [b.textContent, s.textContent.trim(), Math.round(a.left - z.left), a.bottom <= z.top + 4]; }),
  sale: m.scrollWidth > m.clientWidth + 1 || m.getBoundingClientRect().right > innerWidth, filas: new Set([...m.querySelectorAll('.sg')].map(x => Math.round(x.getBoundingClientRect().bottom))).size }))`;
try {
  for (const w of [375, 412]) {
    n = String(w); await pantalla(w, w === 412); await limpio(); await abrir('#/cancion/x/m'); await hasta(`document.querySelectorAll('.lines .melo').length === 5`, 15000); await pausa(300);
    const M = await ev(MELO), E4 = [['E', 'E..,'], ['B2', 'B,'], ['A2', 'A,'], ['B2', 'A,']];
    igual(M.map(m => m.tit), [['[Intro] x2', '[Melodía]'], ['[Melodía]'], ['[Intro]', '[Melodía]'], ['', '[Melodía]'], ['[Melodía]']], n + ' títulos');
    igual([M[0].ac.map(a => a.slice(0, 2)), M[2].ac.map(a => a.slice(0, 2)), M[3].ac.map(a => a.slice(0, 2))], [E4, E4, [['A', 'Eb,'], ['B', 'A,']]], n + ' acordes sobre su nota');
    ok(M.every(m => !m.sale && m.ac.every(a => Math.abs(a[2]) <= 1 && a[3])), `${n}: un acorde no quedó sobre su nota, o se sale: ${JSON.stringify(M)}`);
    ok(M[3].filas > 1, n + ': la melodía larga no bajó'); igual(M[4].notas, 'B A <<< suave', n + ' con texto al final');
    igual(await ev(`(() => { const c = (s, p) => getComputedStyle(document.querySelector(s))[p], m = '.lines .melo '; return [c(m + '.mt > span', 'color') === c('.lines .sec', 'color'), c(m + '.mt > span', 'fontSize') === c('.lines .sec', 'fontSize'), c(m + '.sg > span', 'color') === c('.lines .ch', 'color'), c(m + '.sg > span', 'fontSize') === c('.lines .ch', 'fontSize')]; })()`), [true, true, true, true], n + ' colores y tamaños');
    await foto('melodia-' + n); await ev(`document.querySelector('#up').click(); true`); await hasta(`document.querySelector('#now').textContent === 'F'`); await pausa(300);
    const T = await ev(MELO); igual([T[0].notas.replace(/\s+/g, ' '), T[0].ac.map(a => a.slice(0, 2))], ['F.., E, D, C, Bb, A, Bb, C, C', [['F', 'F..,'], ['C2', 'C,'], ['Bb2', 'Bb,'], ['C2', 'Bb,']]], n + ' transpuesta');
    await abrir('#/cancion/x/c'); await hasta(`!!document.querySelector('.lines.singer .parte')`, 15000); await pausa(200); igual(await ev(`/Melod/i.test(document.querySelector('.lines').innerText)`), false, n + ' Cantante');
  }
} catch (e) { fallas.push(n + ': ' + e.message); } finally { await A.fin(); }
if (fallas.length) { console.log('melodia-app: FALLA\n' + fallas.join('\n')); process.exit(1); }
console.log('melodia-app: ok'); process.exit(0);
