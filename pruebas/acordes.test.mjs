// Fase 7: cada acorde de los Word (lista de referencia/acordes-inventario.md §7) da un dibujo o, al menos, sus notas.
// Correr: node pruebas/acordes.test.mjs
import fs from 'fs';
import { leerAcorde, notasDe, nombreNota, piano, bajo, guitarra, svgPiano, svgBajo, svgGuitarra } from '../js/acordes.js';
let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };

// Ejemplos de Lautaro
eq('B2 = add2', notasDe(leerAcorde('B2')), ['B', 'C#', 'D#', 'F#']);
eq('E9 = add9 sin 7.ª', notasDe(leerAcorde('E9')), ['E', 'G#', 'B', 'F#']);
eq('Fadd9 no es latino', notasDe(leerAcorde('Fadd9')), ['F', 'A', 'C', 'G']);
eq('F#4 = add4 con 3.ª', notasDe(leerAcorde('F#4')), ['F#', 'A#', 'B', 'C#']);
eq('B7dim = dim7', notasDe(leerAcorde('B7dim')), ['B', 'D', 'F', 'Ab']);
eq('Bb74 = 7sus4', notasDe(leerAcorde('Bb74')), ['Bb', 'Eb', 'F', 'Ab']);
eq('C/E: bajo primero', notasDe(leerAcorde('C/E')), ['E', 'C', 'G']);
eq('cifrado latino', notasDe(leerAcorde('Rem7')), ['D', 'F', 'A', 'C']);
// Voicings: MI = raíz o bajo; MD según la tabla
eq('G7 = Bdim/G: B D F arriba del G', piano(leerAcorde('G7')), { mi: [7], md: [11, 14, 17] });
eq('G2/E: G A B D arriba del E', piano(leerAcorde('G2/E')), { mi: [4], md: [7, 9, 11, 14] });
eq('Cmaj7: Em sobre C', piano(leerAcorde('Cmaj7')), { mi: [0], md: [4, 7, 11] });
eq('Am7: C E G arriba del A', piano(leerAcorde('Am7')), { mi: [9], md: [12, 16, 19] });
eq('C/E: la MI toca el bajo', piano(leerAcorde('C/E')).mi, [4]);
// v199: con bajo, MI = solo el bajo; MD = el acorde X entero desde su raíz, arriba de la MI
const nn = p => ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][p % 12];
const manos = c => { const a = leerAcorde(c), p = piano(a); return [p.mi.map(x => nombreNota(a, x)).join(' '), p.md.map(x => nombreNota(a, x)).join(' ')]; };
eq('A/C#', manos('A/C#'), ['C#', 'A C# E']);
eq('C/D', manos('C/D'), ['D', 'C E G']);
eq('D/F#', manos('D/F#'), ['F#', 'D F# A']);
eq('G2/E', manos('G2/E'), ['E', 'G A B D']);
eq('G/A (Al único que es digno)', manos('G/A'), ['A', 'G B D']);
eq('Lavado: F# en fundamental, una octava arriba', manos('F#'), ['F#', 'F# A# C#']);
eq('F#: MD empieza una octava arriba de la MI', (p => p.md[0] - p.mi[0])(piano(leerAcorde('F#'))), 12);
eq('C: C | C E G', manos('C'), ['C', 'C E G']);
eq('Bb: Bb | Bb D F', manos('Bb'), ['Bb', 'Bb D F']);
eq('notas de Bb', notasDe(leerAcorde('Bb')), ['Bb', 'D', 'F']);
eq('notas de F#', notasDe(leerAcorde('F#')), ['F#', 'A#', 'C#']);
eq('notas de Eb', notasDe(leerAcorde('Eb')), ['Eb', 'G', 'Bb']);
eq('notas de B7dim', notasDe(leerAcorde('B7dim')), ['B', 'D', 'F', 'Ab']);
eq('notas de Fm', notasDe(leerAcorde('Fm')), ['F', 'Ab', 'C']);
eq('notas de A#/F (bajo como está escrito)', notasDe(leerAcorde('A#/F')), ['F', 'A#', 'D']);
eq('guitarra: bajo aparte con su nombre', guitarra(leerAcorde('G2/B')).bajoAparte, 'B');
eq('Dm11: MD b3 b7 9 11 sin 5.ª', piano(leerAcorde('Dm11')).md.map(p => p % 12).sort((a, b) => a - b), [0, 4, 5, 7]);
eq('teclas dentro de 3 octavas', [...'CDEFGAB'].every(r => ['', 'm7', 'maj11', 'm11', '11', 'add9', 'maj9'].every(t => { const p = piano(leerAcorde(r + t)); return [...p.mi, ...p.md].every(x => x >= 0 && x <= 35); })), true);
eq('bajo: la nota fuerte es el bajo', bajo(leerAcorde('D/F#')).fuerte[0], [0, 2]);
eq('guitarra C/E de la tabla', guitarra(leerAcorde('C/E')).bajoAparte, '');
eq('guitarra G2/B: add9 + bajo aparte', guitarra(leerAcorde('G2/B')).bajoAparte, 'B');
eq('guitarra F#4 = add11', !!guitarra(leerAcorde('F#4')), true);

// Los 401 acordes de los Word y los 10 que solo están en PRUEBA
const md = fs.readFileSync(new URL('../referencia/acordes-inventario.md', import.meta.url), 'utf8');
const lista = md.split('## 7.')[1].split('\n').map(l => l.split(' · ')[0].trim()).filter(x => x && !/^\(|Lista/.test(x));
const prueba = ['Abdim/B', 'Cm11', 'G#aug/D', 'Bbm7', 'Fm7/C#', 'Eb/F', 'Gadd6', 'B/F', 'A#/F', 'BbM7/D'];
const sin = [], sinGuit = [], debajo = [];
for (const c of [...lista, ...prueba]) {
  const a = leerAcorde(c);
  if (!a || !notasDe(a).length) { sin.push(c); continue; }
  const pi = piano(a); if (Math.min(...pi.md) <= pi.mi[0]) debajo.push(c);
  if (!svgPiano(a).includes('acd-md') || !svgBajo(a).includes('acd-fuerte')) sin.push(c);
  const g = guitarra(a); if (!g) sinGuit.push(c); else if (!svgGuitarra(g.pos[0]).includes('<svg')) sin.push(c);
}
eq('se leyeron los 401 del inventario', lista.length, 401);
eq('todos con piano y bajo (o notas)', sin, []);
eq('todos con guitarra', sinGuit, []);
eq('ninguna nota de la MD debajo (o en) la MI', debajo, []);
console.log(`acordes: ${ok} ok, ${bad} fallas`);
process.exitCode = bad ? 1 : 0;
