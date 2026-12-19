// v250: renglón de solo acordes debajo de una letra, anclado a su letra (texto de la app, Word de ida y vuelta).
import fs from 'node:fs'; import vm from 'node:vm';
import { textoALineas, lineasATexto } from '../js/texto.js';
let f = 0, ok = 0; const eq = (a, b, m) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { f++; console.log('✗ ' + m, JSON.stringify(a), JSON.stringify(b)); } };
const T = '     D               Bm      A\nQué inmenso amor, qué gran milagro que hayas venido por mí.\n                           (G)                           (A)';
for (const ex of [true, false]) {
  const L = textoALineas(T, c => c, l => l, false, ex).lineas, t = L[0].segs.map(x => x[1]).join('');
  eq(L[1].cols.map(c => t.slice(c, c + 3)), ['mil', 'í.'], 'cols en la letra ' + ex);
  eq(lineasATexto(L, c => c, l => l), T, 'ida y vuelta del texto ' + ex);
}
eq(textoALineas('[Intro]\nD  A  G', c => c, l => l).lineas.some(l => l.cols), false, 'intro suelto sin anclar');
// Word: el motor escribe el renglón con medidas Times y anclarAbajo_ lo vuelve a leer en el mismo lugar.
const ctx = {}; vm.createContext(ctx);
const imp = fs.readFileSync('motor/Importar.js', 'utf8');
vm.runInContext(['Convertir', 'Editar'].map(n => fs.readFileSync(`motor/${n}.js`, 'utf8')).join('\n') + '\n' + imp.slice(imp.indexOf('function anclarAbajo_'), imp.indexOf('/** Canción a partir'))
  + ';this.f={convertirParrafos_, anclarAbajo_, textoWordDeLineas_, parrafosDe_};', ctx);
const L = textoALineas(T, c => c, l => l, false, false).lineas, w = ctx.f.textoWordDeLineas_(L);
const ps = ctx.f.parrafosDe_('Prueba [D]\n' + w.texto, new Set(w.negrita.map(i => i + 1)));
const R = ctx.f.anclarAbajo_(ps, ctx.f.convertirParrafos_(JSON.parse(JSON.stringify(ps))).lineas), ch = R.find(l => l.t === 'ch'), lt = R[R.indexOf(ch) - 1].segs.map(x => x[1]).join('');
eq(ch.cols.map(c => lt.slice(c, c + 3)), ['mil', 'í.'], 'Word ida y vuelta');
console.log(f ? `abajo: ${f} FALLAS, ${ok} bien` : `abajo: ${ok} bien`); process.exitCode = f ? 1 : 0;
