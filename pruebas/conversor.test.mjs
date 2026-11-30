// Pruebas del conversor de Word (motor/Convertir.js): reglas cerradas de SPEC §0 y §6.
// Correr:  node pruebas/conversor.test.mjs
import fs from 'node:fs';
import vm from 'node:vm';

const dir = new URL('.', import.meta.url);
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../motor/Convertir.js', dir), 'utf8') +
  ';this.f = { parentesis_, CH_RE, convertirParrafos_ };', ctx);
const { parentesis_, CH_RE, convertirParrafos_ } = ctx.f;

let fallas = 0, ok = 0;
const igual = (a, b, msg) => {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x === y) ok++; else { fallas++; console.log('✗ ' + msg + '\n    esperado ' + y + '\n    obtenido ' + x); }
};

// Acordes entre paréntesis (regla cerrada 29-11-2026).
[
  ['(A  D  A  F#m)', '(A)  (D)  (A)  (F#m)'],  // varios en un paréntesis: todos opcionales, cada uno con el suyo
  ['D(F#m)', 'D (F#m)'],                       // pegados se separan
  ['(Am)C9', '(Am) C9'],
  ['(Am-)G', '(Am)-G'],
  ['(Gm7  F  A# D#', '(Gm7)  F  A# D#'],       // sin cerrar: solo el primero
  ['F)', 'F'],                                 // sin abrir: se saca
  ['E7(#9)', 'E7(#9)'],                        // alteración, no opcional
  ['A9/(C#)', 'A9/(C#)'],                      // bajo entre paréntesis, no se toca
].forEach(([de, a]) => igual(parentesis_(de), a, 'paréntesis ' + de));

// Acordes que se reconocen (conversor 15) y los que no.
['A7M/C#', 'C7M/E', 'G7dim', 'Eb7aug5/C#', 'E7(#9)', 'Bbsus4', 'G#m', 'C9', 'F#m7', '(D)']
  .forEach(c => igual(CH_RE.test(c), true, 'acorde ' + c));
['H', 'Hola', 'Coro', 'x2'].forEach(c => igual(CH_RE.test(c), false, 'no acorde ' + c));

// Un Word chico: tono del primer renglón, títulos, repeticiones, acordes sobre la letra.
const word = s => s.split('\n').map(x => ({ runs: [{ text: x, bold: /^\s*\[/.test(x) }] }));
const r = convertirParrafos_(word('Prueba [G]\n[Coro] x2\nG       C\nHay poder en Jesús\n\n  [Estrofa 1]\nD  G\nHola'));
igual(r.tono, 'G', 'tono del primer renglón');
igual(r.lineas[0], { t: 'sec', v: 'Coro x2' }, 'título con repetición afuera');
igual(r.lineas[1], { t: 'pair', segs: [['G', 'Hay '], ['C', 'poder en Jesús']] }, 'acordes sobre la sílaba');
igual(r.lineas[3], { t: 'sec', v: 'Estrofa 1' }, 'título con espacios adelante (conversor 14)');
igual(r.lineas[4], { t: 'pair', segs: [['D', 'Ho'], ['G', 'la']] }, 'acordes sobre una palabra corta');

let sinTono = false; try { convertirParrafos_(word('Sin tono\nHola')); } catch (e) { sinTono = true; }
igual(sinTono, true, 'error si el primer renglón no tiene [Tono]');

// Las canciones de prueba (ya convertidas) tienen la forma que espera la app.
const SONGS = JSON.parse(fs.readFileSync(new URL('canciones-prueba.json', dir), 'utf8'));
const TIPOS = new Set(['blank', 'sec', 'pair', 'ch', 'ly']);
Object.values(SONGS).forEach(s => {
  const malas = (s.lineas || []).filter(l => !TIPOS.has(l.t));
  igual(malas.length, 0, 'tipos de renglón en ' + s.id);
});

console.log(`${ok} pruebas bien, ${fallas} fallas`);
process.exit(fallas ? 1 : 0);
