// v359 (el Dueño): las veces de un renglón de acordes ("x2", "(x2)", "2x", "(2x)", "(x 2)"), al pegar y en los Word. Con la parte de un solo
// renglón van al título; con varios, quedan en su renglón; nunca sobre la letra. "// … //" queda tal cual. Correr: node pruebas/repeticiones.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { textoALineas, lineasATexto, vecesDeParte } from '../js/texto.js';
import { partirCancion } from '../js/pegar.js';
const ctx = {}; vm.createContext(ctx);
vm.runInContext(['Convertir', 'Tonos', 'Editar', 'Cargas'].map(f => fs.readFileSync(new URL(`../motor/${f}.js`, import.meta.url), 'utf8')).join('\n') + ';this.f = { convertirParrafos_, textoWordDeLineas_, parrafosDe_, vecesTitulo_ };', ctx);
const { convertirParrafos_, textoWordDeLineas_, parrafosDe_, vecesTitulo_ } = ctx.f, J = x => JSON.parse(JSON.stringify(x)), id = x => x;
const word = s => J(convertirParrafos_(('Inventada [C]\n' + s).split('\n').map(x => ({ runs: x ? [{ text: x }] : [] }))).lineas);
const pega = s => partirCancion('Inventada [C]\n' + s).partes.map(p => ({ n: p.nombre, rep: p.rep, L: textoALineas(p.texto, id, id) }));
const ac = l => l.t === 'pair' ? l.segs.map(x => x[0]).filter(Boolean).join(' ') : l.v, letra = l => l.segs.map(x => x[1]).join('');
/** Lo mismo por los dos caminos: [título, veces, renglones de acordes]. */
const igual = (s, tit, rep, filas) => {
  const w = word(s), p = pega(s)[0], rens = L => L.filter(l => l.t !== 'blank' && l.t !== 'sec').map(ac);
  assert.deepEqual([w[0].v, rens(w)], [tit + (rep > 1 ? ' x' + rep : ''), filas], 'Word: ' + s);
  assert.deepEqual([p.n, p.rep, rens(p.L.lineas), p.L.avisos], [tit, rep, filas, []], 'pegar: ' + s);
  return [w, p];
};
for (const n of [2, 3, 4, 12]) for (const v of [`x${n}`, `(x${n})`, `${n}x`, `(${n}x)`, `(x ${n})`, `x ${n}`, `X${n}`, `(${n} X)`, `×${n}`]) {
  for (const s of [`[Intro] C Am F G ${v}`, `[Intro]\nC Am F G ${v}`, `[Intro]\n${v} C Am F G`, `Intro C Am F G ${v}`, `Intro: C Am F G ${v}`]) igual(s, 'Intro', n, ['C Am F G']);
  // Solas al lado del título, las veces de la parte. "(x2)" entre paréntesis en un Word sigue como estaba: un renglón que la app ya muestra en el título.
  if (!v.startsWith('(')) igual(`[Intro] ${v}\nC Am\nF G`, 'Intro', n, ['C Am', 'F G']);
  else { assert.equal(pega(`[Intro] ${v}\nC Am\nF G`)[0].rep, n); assert.deepEqual(word(`[Intro] ${v}\nC Am\nF G`).slice(0, 2), [{ t: 'sec', v: 'Intro' }, { t: 'ly', v }]); }
}
// Pegadas al último acorde, y un solo acorde.
igual('[Intro] C C/E Fsus2(x2)', 'Intro', 2, ['C C/E Fsus2']); igual('Intro: C x2', 'Intro', 2, ['C']);
// Varios renglones: en su renglón.
igual('[Intro] C Am x2\nF G', 'Intro', 1, ['C Am x2', 'F G']); igual('Intro C Am (x2)\nF G 3x', 'Intro', 1, ['C Am (x2)', 'F G 3x']);
// "// … //" es otra cosa: queda tal cual; y se puede juntar con las veces de todo el renglón.
igual('Intro //Am F// C G', 'Intro', 1, ['//Am F// C G']); igual('[Intro] //Am F// C G x2', 'Intro', 2, ['//Am F// C G']);
// Con letra abajo: nunca sobre la letra. Un solo renglón, al título; con más, al lado del último acorde, con la letra y los demás acordes en su lugar.
{ const [w, p] = igual('[Coro]\nC    G    x2\nLetra de prueba', 'Coro', 2, ['C G']); const s = J(word('[Coro]\nC    G\nLetra de prueba'))[1].segs; assert.deepEqual(w[1].segs, s); assert.equal(letra(p.L.lineas[0]), 'Letra de prueba'); }
for (const v of ['x2', '(2x)', '(x 2)']) {
  const sin = '[Coro]\nC    G\nLetra de prueba\nF\nOtra', [w, p] = igual(`[Coro]\nC    G    ${v}\nLetra de prueba\nF\nOtra`, 'Coro', 1, ['C G ' + v, 'F']), a = word(sin)[1].segs, b = pega(sin)[0].L.lineas[0].segs;
  assert.deepEqual([w[1].segs.map(x => x[1]), p.L.lineas[0].segs.map(x => x[1])], [a.map(x => x[1]), b.map(x => x[1])], 'las sílabas no cambian');
  igual(`[Coro]\n${v}  C    G\nLetra de prueba\nF\nOtra`, 'Coro', 1, ['C G ' + v, 'F']);                          // al principio: con el último acorde
  // Ida y vuelta por el Word y por el recuadro de Corregir.
  const t = textoWordDeLineas_(w, true); assert.deepEqual(J(convertirParrafos_(parrafosDe_('Inventada [C]\n' + t.texto, new Set(t.negrita.map(i => i + 1)))).lineas), w);
  const L = w.slice(1); assert.deepEqual(textoALineas(lineasATexto(L, id, id), id, id).lineas.map(ac), L.map(ac));
}
// El título que ya dice sus veces no cambia, ni lo de antes del primer título, ni una letra que termina en "x2".
igual('[Coro x3]\nC G x2', 'Coro', 3, ['C G x2']);
assert.deepEqual(pega('C G x2')[0].rep, 1);
// Un renglón de melodía en la parte es una indicación: no cuenta como otro renglón.
assert.deepEqual(J(vecesTitulo_([{ t: 'sec', v: 'Intro' }, { t: 'ch', v: 'C G x2' }, { t: 'mix', v: 'Melodía: E D' }])), [{ t: 'sec', v: 'Intro x2' }, { t: 'ch', v: 'C G' }, { t: 'mix', v: 'Melodía: E D' }]);
assert.deepEqual(vecesDeParte('C G x2\nMelodía - E D'), { n: 2, texto: 'C G\nMelodía - E D' });
 assert.equal(vecesDeParte('Una letra inventada x2'), null); assert.equal(vecesDeParte('C x2\nLetra\nC\nOtra'), null);
// Las líneas que manda una app abierta de antes: el motor aplica la misma regla.
assert.deepEqual(J(vecesTitulo_([{ t: 'sec', v: 'Inter' }, { t: 'mix', v: 'C G (x2)' }])), [{ t: 'sec', v: 'Inter x2' }, { t: 'ch', v: 'C G' }]);
console.log('repeticiones: ok');
