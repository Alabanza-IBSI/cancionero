// v358: la búsqueda. Las palabras coinciden en orden, enteras, y la última como comienzo de palabra; arriba por título/intérprete, abajo por letra.
// Correr: node pruebas/busqueda.test.mjs
import assert from 'node:assert/strict';
import { prepare, search } from '../js/songs.js';
const C = (titulo, interprete, ...letra) => ({ id: titulo, titulo, interprete, lineas: letra.map(v => ({ t: 'ly', v })) });
const S = prepare([C('Digno de gloria', 'Alguien', 'Cantamos hoy'), C('Digno', 'Otro', 'Digno es él', 'de gozo y de paz'), C('Rey de gloria', 'Nadie', 'Un digno canto de ganas'),
  C('Dios de amor', 'Nadie', 'gloria de digno'), C('Indigno de gracia', 'Nadie', ''), C('Mañana', 'Eva', 'Señor, te alabo')]);
const b = q => search(S, q).map(x => [x.s.titulo, x.rank]);
assert.deepEqual(b('digno de g'), [['Digno de gloria', 0], ['Rey de gloria', 1]]);
assert.deepEqual(b('digno es él de g'), [['Digno', 1]]);                        // la frase cruza al renglón siguiente
assert.equal(search(S, 'digno es él de g')[0].snip, 'Digno es él');             // y se muestra donde empieza
assert.deepEqual(b('rey glo'), [['Rey de gloria', 0]]);                         // puede faltar una palabra en el medio
assert.deepEqual(b('gloria rey'), []);                                          // desordenadas, no
assert.deepEqual(b('dig glo'), []);                                             // solo la última puede estar incompleta
assert.deepEqual(b('igno'), []);                                                // el comienzo de la palabra, no el medio
assert.deepEqual(b('SEÑOR te ala'), [['Mañana', 1]]);
assert.deepEqual(b('digno alg'), [['Digno de gloria', 0]]);                     // título e intérprete
assert.equal(search(S, ' ').length, S.length);
console.log('busqueda: ok');
