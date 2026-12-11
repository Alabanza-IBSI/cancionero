// Tono propio en una reunión (v211): indicador "+½ → C" y título impreso "[B] (+½)".
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { shiftTo, enTonos } from '../js/music.js';

const src = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const difTeclado = eval(src.match(/const difTeclado = (d => \{[^\n]*\});/)[1]);
const s = { tono: 'C' };   // canción en C; los tonos se miden como desplazamientos desde ahí
const ind = (reu, leo) => { const d = difTeclado(shiftTo(s, reu) - shiftTo(s, leo)); return d ? `${enTonos(d)} → ${reu}` : ''; };
const tit = (reu, leo) => { const d = difTeclado(shiftTo(s, reu) - shiftTo(s, leo)); return `[${leo}]${d ? ` (${enTonos(d)})` : ''}`; };
const casos = [['C', 'B', '+½ → C', '[B] (+½)'], ['C', 'C#', '−½ → C', '[C#] (−½)'], ['C', 'A', '+1½ → C', '[A] (+1½)'],
  ['C', 'Eb', '−1½ → C', '[Eb] (−1½)'], ['G', 'G', '', '[G]']];
for (const [reu, leo, a, i] of casos) { assert.equal(ind(reu, leo), a); assert.equal(tit(reu, leo), i); }
assert.equal(enTonos(difTeclado(6)), '+3'); assert.equal(enTonos(difTeclado(-6)), '+3'); assert.equal(difTeclado(7), -5);

// Lo guardado es la distancia: si el director pasa de C a D, leo en C# y el teclado sigue +½.
const guardado = difTeclado(shiftTo(s, 'B') - shiftTo(s, 'C'));
assert.equal(ind('D', ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][(shiftTo(s, 'D') + guardado + 12) % 12]), '+½ → D');

// Sobrevive a cerrar la app: se guarda en las preferencias (localStorage) y se lee al abrir.
assert.match(src, /tonos: prefs\.tonos \|\| \{\}/);
assert.match(src, /shift: shiftTo\(s, c\.tono\) \+ tonoPropio\(r, c\)/);
console.log('tonopropio: ok');
