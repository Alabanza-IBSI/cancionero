// Deslizar entre pantallas (v226): solo un gesto claramente horizontal (>80 px, <20°) cambia de pantalla.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const src = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const linea = src.split('\n').find(l => l.startsWith('const TAN20 = '));
const { gestoHorizontal } = new Function(linea + '; return { gestoHorizontal };')();
// El que cambiaba de pantalla en Canciones: diagonal de 55 px a ~30° al bajar la lista.
assert.equal(gestoHorizontal(55, -30), false);
assert.equal(gestoHorizontal(-55, -30), false);
assert.equal(gestoHorizontal(120, -60), false);   // largo pero a 27°
assert.equal(gestoHorizontal(80, 0), false);      // justo 80 no alcanza
assert.equal(gestoHorizontal(120, 30), true);     // 14°
assert.equal(gestoHorizontal(-150, 10), true);
console.log('gesto ok');
