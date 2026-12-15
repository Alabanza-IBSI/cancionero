// "(Sube a X)" se marca para ocultar solo si X es el tono del cartel de la parte (v232). Toma la línea de app.js.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const src = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8').split('\n').find(l => l.startsWith('const subeMarcada = '));
const subeMarcada = new Function(src + '; return subeMarcada;')();
const M = s => '\u0001' + s + '\u0002';
assert.equal(subeMarcada('F#m B4 B7 (Sube a E)', 'E'), 'F#m B4 B7' + M(' (Sube a E)'));      // Cara a cara
assert.equal(subeMarcada('B7 (Sube a F#)', 'E'), 'B7 (Sube a F#)');                      // otro tono: queda
assert.equal(subeMarcada('B7 (súbe a E)', 'E'), 'B7' + M(' (súbe a E)'));                 // acento y minúsculas
assert.equal(subeMarcada('B7 (Modula a Eb)', 'E♭'), 'B7' + M(' (Modula a Eb)'));          // bemol escrito distinto
assert.equal(subeMarcada('B7 (Baja a E)', 'E'), 'B7 (Baja a E)');                        // solo Sube / Modula
assert.equal(subeMarcada('B7 (Sube a E)', ''), 'B7 (Sube a E)');                         // parte sin cartel
console.log('sube: ok');
