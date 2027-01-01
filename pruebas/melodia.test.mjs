// v358: renglón de melodía ("[Melodía] …", "Melody: …") en el conversor del motor, en lo pegado y al guardar; y el nombre del tono de la ficha.
// Correr: node pruebas/melodia.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { textoALineas, lineasATexto, melodia, notasMel, juntarAcordes } from '../js/texto.js';
import { partirCancion } from '../js/pegar.js';
import { transposer } from '../js/music.js';
const ctx = {}; vm.createContext(ctx);
vm.runInContext(['Convertir', 'Tonos', 'Editar', 'Word'].map(f => fs.readFileSync(new URL(`../motor/${f}.js`, import.meta.url), 'utf8')).join('\n') + ';this.f = { convertirParrafos_, melodia_, analizarTonos_, textoWordDeLineas_, parrafosDe_, notasMel_ };', ctx);
const { convertirParrafos_, melodia_, analizarTonos_, textoWordDeLineas_, parrafosDe_ } = ctx.f, J = x => JSON.parse(JSON.stringify(x));
const word = s => s.split('\n').map(x => ({ runs: x ? [{ text: x }] : [] })), L = t => J(convertirParrafos_(word('Inventada [E]\n' + t)).lineas);
const se = v => ({ t: 'sec', v }), mix = v => ({ t: 'mix', v }), id = x => x;
const junta = l => l.v ? { ...l, v: l.v.replace(/ +/g, ' ') } : l;   // los espacios para alinear no cuentan
const sinCols = L => L.map(({ cols, ...l }) => l);   // v361: sobre qué nota va cada acorde se prueba aparte, abajo
for (const M of ['[Melodía] E.., Eb, Db', '[melodia] E.., Eb', '[MELODÍA]: E', '[Melody] E, D', 'Melody:   E.., Eb, Db, B', 'Melodía: E - D', '[Melodía]', 'Melody : E, D', 'Melodia: E', 'Melodía - E.., Eb', 'MELODÍA – E Eb', 'Melodía E.., Eb, Db', 'melody E D', '[Melody] - E, D', '>>>Melody :  E.., Eb, Db', '>> [Melodía] E, D']) {
  assert.ok(melodia(M) && melodia_(M), M);
  assert.deepEqual(sinCols(L('[Intro] x2   E  B2\n' + M)), [se('Intro x2'), { t: 'ch', v: 'E  B2', lado: true }, mix(M)], M);          // debajo de acordes, no es su letra
  assert.deepEqual(L('[Intro]\n' + M + '\n[Coro]\nE\nLetra'), [se('Intro'), mix(M), se('Coro'), { t: 'pair', segs: [['E', 'Letra']] }], M);
  assert.deepEqual(L('[Intro] ' + M), [se('Intro'), mix(M)], M);                                                             // al lado del título
  assert.deepEqual(textoALineas('E  B2\n' + M + '\nE\nLetra', id, id).lineas.map(l => l.t), ['ch', 'mix', 'pair'], M);
  const p = partirCancion('[Intro]\nE  B2\n' + M + '\n[Coro]\nE\nLetra').partes; assert.deepEqual(p.map(x => x.nombre), ['Intro', 'Coro'], M); assert.ok(p[0].texto.endsWith(M));
  assert.ok(juntarAcordes('E B2\nA B2\n' + M).startsWith('E B2  |  A B2\n'), M);
  // Editar y volver a leer el Word: igual, y sin negrita (no es un renglón de acordes).
  const l = L('[Intro]\nE  B2\n' + M + '\n[Coro]\nE\nLetra'), w = textoWordDeLineas_(l);
  assert.deepEqual(J(convertirParrafos_(parrafosDe_('Inventada [E]\n' + w.texto, new Set(w.negrita.map(i => i + 1)))).lineas).map(junta), l.map(junta), M);
  assert.ok(!w.negrita.includes(2), M);
}
for (const M of ['Melodía: canta mi corazón', 'La melodía E', 'Melodías nuevas', 'Melodía - canta mi corazón', 'Melodía - A Dios', 'Melodía A Dios canto', 'Melodía', 'Melody -']) assert.ok(!melodia(M) && !melodia_(M), M);
assert.equal(L('[Melodía final]\nE  B2')[0].t, 'sec');   // otro título que empieza parecido sigue siendo título
// Las notas de la melodía no cuentan para el tono de la parte.
{ const s = { tono: 'E', lineas: L('[Intro]\nE  B2\n[Melodía] Eb Db Bb Ab Eb Db Bb Ab') }; analizarTonos_(s, 'E'); assert.deepEqual(J(s.tonos), ['E']); assert.ok(!s.lineas.some(l => l.modula)); }
// Se transponen las notas; los signos quedan.
const T = (de, sh, nom) => transposer({ tono: de }, sh, 0, nom);
assert.equal(lineasATexto([mix('[Melodía] E.., Eb, Db, B')], id, T('E', 1).line), '[Melodía] F.., E, D, C');
// El tono de la ficha: los acordes con su nombre, también sin transportar; E#, B#, Fb y Cb, siempre F, C, E y B.
const cs = () => 'C#', db = () => 'Db';
assert.equal(T('G', 6, cs).line('G  D/F#  Em7  C  B7').replace(/ +/g, ' '), 'C# G#/C A#m7 F# F7');
assert.equal(T('G', 6).line('G  D/F#  Em7  C').replace(/ +/g, ' '), 'Db Ab/C Bbm7 Gb');
assert.equal(T('C#', 0, db).line('C#  G#/F  A#m7  F#'), 'Db  Ab/F  Bbm7  Gb');
assert.equal(T('C#', 0, cs).line('C#  E#m  B#  Fb/Cb'), 'C#  Fm  C  E/B');
assert.equal(T('C#', 0).key, 'C#'); assert.equal(T('E#', 0).key, 'F');
// v361: cada acorde, sobre la nota que tiene debajo en el Word (cols: número de nota).
{ const neg = (a, b) => ({ runs: [{ text: a }, { text: b, bold: true }] }), P = [{ runs: [{ text: 'Inventada [E]' }] }, neg('[Intro] x2   ', 'E             B2 A2        B2'), ...word('Melody:   E.., Eb, Db, B, A, Ab, A, B, B')];
  const l = J(convertirParrafos_(P).lineas); assert.deepEqual(l[2].cols, [0, 3, 4, 6]); assert.deepEqual(l[1], { t: 'ch', v: 'E             B2 A2        B2', lado: true });
  // Ida y vuelta: por el Word, y por el editor en otro tono. La nota de cada acorde no cambia.
  const w = textoWordDeLineas_(l, true), z = J(convertirParrafos_(parrafosDe_('Inventada [E]\n' + w.texto, new Set(w.negrita.map(i => i + 1)))).lineas);
  assert.deepEqual(z[2].cols, l[2].cols); assert.match(w.texto, /^\[Intro x2\] E +B2 A2 +B2\nMelody:/);
  const T1 = transposer({ tono: 'E' }, 1, 0), T2 = transposer({ tono: 'F' }, -1, 0), tx = lineasATexto(l.slice(1), T1.chord, T1.line), [a, b] = tx.split('\n');
  ['F', 'C2', 'Bb2'].forEach((c, k) => assert.equal(a.indexOf(c), b.indexOf(['F..', 'C,', 'Bb,'][k]), c));
  const e = textoALineas(tx, T2.chord, T2.line).lineas; assert.deepEqual(e.map(x => x.t), ['ch', 'mix']); assert.deepEqual(e[1].cols, l[2].cols);
  // Acordes largos sobre notas seguidas: la melodía se estira y cada uno sigue en la suya.
  const g = [{ t: 'ch', v: 'Bsus4/D# F#m7(b5) E' }, { ...mix('Melodía: B, A, E'), cols: [0, 1, 2] }]; assert.deepEqual(textoALineas(lineasATexto(g, id, id), id, id).lineas[1].cols, [0, 1, 2]);
  const gw = textoWordDeLineas_(g, true); assert.deepEqual(J(convertirParrafos_(parrafosDe_('Inventada [E]\n' + gw.texto, new Set(gw.negrita.map(i => i + 1)))).lineas)[1].cols, [0, 1, 2]);
  const dos = [{ t: 'ch', v: 'E Esus4 B' }, { ...mix('Melodía: E, D, C'), cols: [0, 0, 1] }], dw = textoWordDeLineas_(dos, true); assert.deepEqual(textoALineas(lineasATexto(dos, id, id), id, id).lineas[1].cols, [0, 0, 1]);
  assert.deepEqual(J(convertirParrafos_(parrafosDe_('Inventada [E]\n' + dw.texto, new Set(dw.negrita.map(i => i + 1)))).lineas)[1].cols, [0, 0, 1]);
  // Las veces que pasan al título dejan de contar.
  assert.deepEqual(L('[Intro]\nE  B2  x2\nMelodía: E, B').map(x => x.cols), [undefined, undefined, L('[Intro]\nE  B2\nMelodía: E, B')[2].cols]);
  // Con una separación en blanco no van encima; y las notas del conversor y de la app son las mismas.
  assert.equal(L('[Intro]\nE  B2\n\nMelodía: E, B')[3].cols, undefined);
  for (const v of ['Melodía: E.., Eb (B) | -A – C#', 'Melody: E, D <<<< Esto se repite', '[Melodía] A la E y D']) assert.deepEqual(notasMel(v), J(ctx.f.notasMel_(v)), v); }
console.log('melodia: ok');
