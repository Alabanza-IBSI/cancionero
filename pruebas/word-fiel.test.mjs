// v356, a 375 px, con una canción inventada: la letra nunca se mueve (si dos acordes no entran, se corre el segundo), los guiones quedan,
// la Intro de varios renglones va al lado del título y sangrada, "// … //" queda junto, y las indicaciones se ven distintas (no en Cantante).
// CAPTURAS=<carpeta>. Correr: node pruebas/word-fiel.test.mjs
import { arrancar } from './app-comun.mjs';
const se = (v, tono = 'G') => ({ t: 'sec', v, tono }), bl = { t: 'blank' }, ch = (v, m) => ({ t: 'ch', v, ...m }), mix = (v, m) => ({ t: 'mix', v, ...m });
const LINEAS = [se('Intro'), mix('D4 {B-C F#-G} x2', { lado: true }), ch('G/E F/D D4/C'), ch('Em9 Am'), bl,
  se('Coro'), { t: 'pair', segs: [['Gmaj7', 'Un'], ['D/F#', 'a l'], ['{F#-G}', 'etra   inventada'], ['C', '']] }, mix('(2da vez F – Eb y A la segunda)'), bl, mix('Subida a F: (Bb/C C), Subida a F#: (C#/B C#)'), bl,
  se('Estrofa'), { t: 'pair', segs: [['G', 'Palabra '], ['Bbaug/E', 'larga y '], ['Baug/C#', 'otra '], ['Gadd9/D#', 'fin']] }, bl,
  se('Inter 2'), ch('A  D  A  F#m | E4  E | //A/C#  D | F#m  D  E  A//'), bl, se('Inter 3', 'F'), mix('Dm/Bb – C/Bb | Bb/G – F/A – F/D – Aaug/B (Baja a F)'), bl,
  se('Final', 'F'), { t: 'pair', segs: [['G (suave y después más fuerte, todos juntos)', 'Fin de la letra']] }];
const S = { id: 'x', titulo: 'Canción inventada', interprete: 'Nadie', tono: 'G', tonos: ['G', 'F'], modulante: true, tonoOriginal: 'G', lineas: LINEAS, estado: 'oficial' };
const SIN = { ...S, id: 's', titulo: 'Canción sin acordes', lineas: LINEAS.map(l => l.t === 'pair' ? { t: 'pair', segs: [['G', l.segs.map(x => x[1]).join('')]] } : l) };
const { ev, hasta, pausa, abrir, foto, pantalla, limpio, fin } = await arrancar(a => a === 'todo' ? { info: {}, canciones: [S, SIN], historial: [], reuniones: [], personas: ['Eva'] } : [], 'fiel');
const fallas = []; let bien = 0; const ok = (c, m) => { if (c) bien++; else fallas.push(m); };
// Ancho de cada renglón de letra, en letras: igual con muchos acordes que con uno solo.
const LETRA = `[...document.querySelectorAll('.lines .pair')].map(p => { const S = [...p.querySelectorAll('.sg > span')].filter(x => x.textContent.trim()), f = parseFloat(getComputedStyle(p).fontSize);
  return [p.querySelectorAll('.salto').length, +(S.reduce((a, s) => a + s.getBoundingClientRect().width, 0) / f).toFixed(1), S.map(x => x.textContent).join('')]; })`;
const HUECO = `[...document.querySelectorAll('.lines .sg')].filter(s => parseFloat(s.style.marginLeft || 0) && s.querySelector('span').textContent.trim()).length`;
const CHOCAN = `[...document.querySelectorAll('.lines .pair')].some(p => { const B = [...p.querySelectorAll('.sg > b')].filter(b => b.textContent).map(b => b.getBoundingClientRect()); return B.some((r, i) => i && Math.abs(r.top - B[i - 1].top) < 4 && r.left < B[i - 1].right - 1); })`;
const ver = id => abrir('#/cancion/' + id + '/m').then(() => hasta(`document.querySelectorAll('.lines .pair').length === 3 && location.hash.includes('/${id}/')`, 15000)).then(() => pausa(500));
try {
  await pantalla(375, true); await limpio(); await ver('s'); const base = await ev(LETRA); await ver('x'); await foto('fiel');
  const L = await ev(LETRA); ok(JSON.stringify(L.map(x => x[2])) === JSON.stringify(base.map(x => x[2])), 'letra ' + JSON.stringify(L));
  L.forEach((x, i) => ok(Math.abs(x[1] - base[i][1]) < .5, `el renglón ${i} cambió de ancho: ${x[1]} y ${base[i][1]}`));
  ok(await ev(HUECO) === 0, 'hay huecos en la letra'); ok(!await ev(CHOCAN), 'dos acordes se pisan');
  ok(await ev(`document.querySelector('.lines .pair').innerText.includes('{F#-G}')`), 'se perdió el guion');
  const inl = await ev(`[...document.querySelectorAll('.lines .ch, .lines .mix')].map(e => e.innerText.split('\\n'))`);   // el Inter 3, debajo del título (lleva "↓ F")
  ok(JSON.stringify(inl[0]) === JSON.stringify(['D4 {B-C F#-G} x2', 'G/E F/D D4/C', 'Em9 Am']), 'Intro ' + JSON.stringify(inl[0]));
  ok(inl[1] && inl[1].some(x => /^\s*\/\/A\/C#  D \| F#m  D  E  A\/\/$/.test(x)), 'el bloque "//" se partió ' + JSON.stringify(inl[1]));
  ok(inl[2] && inl[2].length === 2 && inl[2][0].endsWith('|') && !/Baja/.test(inl[2].join()), 'Inter 3 ' + JSON.stringify(inl[2]));
  const ind = await ev(`(() => { const e = document.querySelector('.lines .ind'), c = x => getComputedStyle(x).color; return [e.textContent, [...e.querySelectorAll('.nac')].map(x => x.textContent), c(e) !== c(e.querySelector('.nac')), c(e.querySelector('.nac')) === c(document.querySelector('.lines .sg > b'))]; })()`);
  ok(JSON.stringify(ind) === JSON.stringify(['(2da vez F – Eb y A la segunda)', ['F', 'Eb'], true, true]), 'indicación ' + JSON.stringify(ind));
  ok(await ev(`document.querySelector('.lines').scrollWidth <= document.querySelector('.lines').clientWidth + 2`), 'se desliza al costado: ' + JSON.stringify(await ev(`(() => { const L = document.querySelector('.lines'), x = L.getBoundingClientRect().left + L.clientWidth; return [...L.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > x + 2).map(e => [e.className, e.textContent.slice(0, 40)]); })()`)));
  // v364: indicación con palabras y acordes, no toda entre paréntesis: en azul, también los tonos nombrados, y se transpone con la canción.
  const sub = () => ev(`(() => { const e = document.querySelectorAll('.lines .ind')[1]; return [e.textContent, [...e.querySelectorAll('.nac')].map(x => x.textContent).join(' ')]; })()`);
  ok(JSON.stringify(await sub()) === JSON.stringify(['Subida a F: (Bb/C C), Subida a F#: (C#/B C#)', 'F Bb/C C F# C#/B C#']), 'subida ' + JSON.stringify(await sub()));
  for (let i = 0; i < 3; i++) await ev(`document.querySelector('#up').click(), true`); await hasta(`document.querySelectorAll('.lines .ind')[1]?.textContent.includes('Ab')`, 15000); ok(JSON.stringify(await sub()) === JSON.stringify(['Subida a Ab: (Db/Eb Eb), Subida a A: (E/D E)', 'Ab Db/Eb Eb A E/D E']), 'subida +3 ' + JSON.stringify(await sub())); await foto('fiel-mas3');
  await abrir('#/cancion/x/c'); await hasta(`!!document.querySelector('.lines.singer')?.textContent.includes('Fin de la letra')`, 15000); await pausa(300); await foto('fiel-cantante');
  ok(await ev(`!/2da vez|suave|Subida/.test(document.querySelector('.lines').innerText) && document.querySelector('.lines').textContent.includes('Una letra   inventada')`), 'Cantante ' + await ev(`document.querySelector('.lines').innerText`));
} catch (e) { fallas.push(String(e.stack || e)); }
await fin(); console.log(`word-fiel: ${bien} bien, ${fallas.length} mal`); fallas.forEach(f => console.log('FALLA ' + f.slice(0, 600))); if (fallas.length) process.exit(1);
