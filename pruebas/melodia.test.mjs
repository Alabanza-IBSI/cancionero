// v358: renglón de melodía ("[Melodía] …", "Melody: …") en el conversor del motor, en lo pegado y al guardar; y el nombre del tono de la ficha.
// Correr: node pruebas/melodia.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { textoALineas, lineasATexto, melodia, juntarAcordes } from '../js/texto.js';
import { partirCancion } from '../js/pegar.js';
import { transposer } from '../js/music.js';
const ctx = {}; vm.createContext(ctx);
vm.runInContext(['Convertir', 'Tonos', 'Editar', 'Word'].map(f => fs.readFileSync(new URL(`../motor/${f}.js`, import.meta.url), 'utf8')).join('\n') + ';this.f = { convertirParrafos_, melodia_, analizarTonos_, textoWordDeLineas_, parrafosDe_ };', ctx);
const { convertirParrafos_, melodia_, analizarTonos_, textoWordDeLineas_, parrafosDe_ } = ctx.f, J = x => JSON.parse(JSON.stringify(x));
const word = s => s.split('\n').map(x => ({ runs: x ? [{ text: x }] : [] })), L = t => J(convertirParrafos_(word('Inventada [E]\n' + t)).lineas);
const se = v => ({ t: 'sec', v }), mix = v => ({ t: 'mix', v }), id = x => x;
for (const M of ['[Melodía] E.., Eb, Db', '[melodia] E.., Eb', '[MELODÍA]: E', '[Melody] E, D', 'Melody:   E.., Eb, Db, B', 'Melodía: E - D', '[Melodía]', 'Melody : E, D', 'Melodia: E', 'Melodía - E.., Eb', 'MELODÍA – E Eb', 'Melodía E.., Eb, Db', 'melody E D', '[Melody] - E, D']) {
  assert.ok(melodia(M) && melodia_(M), M);
  assert.deepEqual(L('[Intro] x2   E  B2\n' + M), [se('Intro x2'), { t: 'ch', v: 'E  B2', lado: true }, mix(M)], M);          // debajo de acordes, no es su letra
  assert.deepEqual(L('[Intro]\n' + M + '\n[Coro]\nE\nLetra'), [se('Intro'), mix(M), se('Coro'), { t: 'pair', segs: [['E', 'Letra']] }], M);
  assert.deepEqual(L('[Intro] ' + M), [se('Intro'), mix(M)], M);                                                             // al lado del título
  assert.deepEqual(textoALineas('E  B2\n' + M + '\nE\nLetra', id, id).lineas.map(l => l.t), ['ch', 'mix', 'pair'], M);
  const p = partirCancion('[Intro]\nE  B2\n' + M + '\n[Coro]\nE\nLetra').partes; assert.deepEqual(p.map(x => x.nombre), ['Intro', 'Coro'], M); assert.ok(p[0].texto.endsWith(M));
  assert.ok(juntarAcordes('E B2\nA B2\n' + M).startsWith('E B2  |  A B2\n'), M);
  // Editar y volver a leer el Word: igual, y sin negrita (no es un renglón de acordes).
  const l = L('[Intro]\nE  B2\n' + M + '\n[Coro]\nE\nLetra'), w = textoWordDeLineas_(l);
  assert.deepEqual(J(convertirParrafos_(parrafosDe_('Inventada [E]\n' + w.texto, new Set(w.negrita.map(i => i + 1)))).lineas), l, M);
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
console.log('melodia: ok');
