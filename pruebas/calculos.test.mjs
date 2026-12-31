// Cálculos chicos de js/app.js sacados del código tal cual (unidos en v310: gesto, sube y tonopropio). Correr: node pruebas/calculos.test.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { shiftTo, enTonos } from '../js/music.js';
const APP = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

{
// Deslizar entre pantallas (v226): solo un gesto claramente horizontal (>80 px, <20°) cambia de pantalla.
const linea = APP.split('\n').find(l => l.startsWith('const TAN20 = '));
const { gestoHorizontal } = new Function(linea + '; return { gestoHorizontal };')();
// El que cambiaba de pantalla en Canciones: diagonal de 55 px a ~30° al bajar la lista.
assert.equal(gestoHorizontal(55, -30), false);
assert.equal(gestoHorizontal(-55, -30), false);
assert.equal(gestoHorizontal(120, -60), false);   // largo pero a 27°
assert.equal(gestoHorizontal(80, 0), false);      // justo 80 no alcanza
assert.equal(gestoHorizontal(120, 30), true);     // 14°
assert.equal(gestoHorizontal(-150, 10), true);
console.log('gesto ok');
}
{
// "(Sube a X)" se marca para ocultar solo si X es el tono del cartel de la parte (v232). Toma la línea de app.js.
const src = APP.split('\n').find(l => l.startsWith('const subeMarcada = '));
const subeMarcada = new Function(src + '; return subeMarcada;')();
const M = s => '\u0001' + s + '\u0002';
assert.equal(subeMarcada('F#m B4 B7 (Sube a E)', 'E'), 'F#m B4 B7' + M(' (Sube a E)'));      // Cara a cara
assert.equal(subeMarcada('B7 (Sube a F#)', 'E'), 'B7 (Sube a F#)');                      // otro tono: queda
assert.equal(subeMarcada('B7 (súbe a E)', 'E'), 'B7' + M(' (súbe a E)'));                 // acento y minúsculas
assert.equal(subeMarcada('B7 (Modula a Eb)', 'E♭'), 'B7' + M(' (Modula a Eb)'));          // bemol escrito distinto
assert.equal(subeMarcada('B7 (Baja a E)', 'E'), 'B7' + M(' (Baja a E)'));                   // también Baja (v356, el Dueño)
assert.equal(subeMarcada('B7 (Sube a E)', ''), 'B7 (Sube a E)');                         // parte sin cartel
console.log('sube: ok');
}
{
// Tono propio en una reunión (v211): indicador "+½ → C" y título impreso "[B] (+½)".

const difTeclado = eval(APP.match(/const difTeclado = (d => \{[^\n]*\});/)[1]);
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
assert.match(APP, /tonos: prefs\.tonos \|\| \{\}/);
assert.match(APP, /shift: shiftTo\(s, c\.tono\) \+ tonoPropio\(r, c\)/);
console.log('tonopropio: ok');
}
