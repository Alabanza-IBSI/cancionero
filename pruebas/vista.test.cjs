// v364: la pestaña "Reuniones (vista)" (motor/Vista.js) sobre una planilla falsa, con datos inventados. Correr: node pruebas/vista.test.cjs
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert/strict');
const J = x => JSON.parse(JSON.stringify(x)), hojas = {}; let puestas = 0;
const hoja = nombre => { const h = { v: [], fijas: 0, filas: 1000, cols: 26, anchos: {}, avisa: false, texto: '',
  getMaxRows: () => h.filas, getMaxColumns: () => h.cols, deleteColumns: (d, n) => { h.cols -= n; }, insertRowsAfter: (d, n) => { h.filas += n; },
  getLastRow: () => { let n = h.v.length; while (n && !(h.v[n - 1] || []).some(x => x !== '' && x != null)) n--; return n; }, setFrozenRows: n => { h.fijas = n; }, setColumnWidth: (c, w) => { h.anchos[c] = w; },
  protect: () => ({ setDescription() { return this; }, setWarningOnly: x => { h.avisa = x; } }),
  getRange: (f, c, nf, nc) => { const r = { setNumberFormat: x => { h.formato = x; return r; }, setWrap: x => { h.ajusta = x; return r; }, setVerticalAlignment: () => r, setFontWeight: () => r,
    setValues: V => { assert.deepEqual([V.length, V[0].length], [nf, nc]); assert.ok(f + nf - 1 <= h.filas); V.forEach((x, i) => { h.v[f - 1 + i] = [...x]; }); puestas++; return r; } }; return r; } }; hojas[nombre] = h; return h; };
const ctx = { console: { error: m => { ctx.error = m; } }, SpreadsheetApp: { flush() {} }, medir_: (n, f) => f(), DIAS_: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
  INSTRUMENTOS_: ['Voz', 'Piano', 'Guitarra acústica', 'Otro'], planilla_: () => ({ getSheetByName: n => hojas[n] || null, insertSheet: n => hoja(n), getNumSheets: () => 3 }),
  cancionero_: () => [{ id: 'a', titulo: 'Alaba', tono: 'G' }, { id: 'b', titulo: 'Bendito', tono: 'D' }], reunionesTodas_: () => ctx.R, fotoBanda_: (ig, r) => (r.banda || []).map(x => ({ ...x, n: x.n + '*' })) };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../motor/Vista.js'), 'utf8'), ctx);
const armar = (ig = { prueba: true }) => { ctx.ig = ig; vm.runInContext('vistaReuniones_(ig)', ctx); }, V = () => J(hojas['Reuniones (vista)'].v);
const r1 = { _row: 2, fecha: '2027-01-03', nombre: 'Domingo', director: 'Eva', canciones: [{ id: 'a', tono: 'A' }, { nota: 'secreta', priv: true }, { tipo: 'medley', canciones: [{ id: 'a' }, { id: 'b' }], tono: 'D' }, { id: 'z', tono: 'C' }],
  banda: [{ n: 'Ana', i: ['Voz', 'Piano'] }, { n: 'Beto', i: ['Piano'] }, { n: 'Caro', i: [] }], ensayo: { f: '2027-01-02', h: '19:30' } };
ctx.R = [r1, { _row: 3, fecha: '2027-01-10', nombre: '=Culto', director: '', canciones: [{ id: 'b' }] }, { _row: 4, fecha: '2027-01-17', nombre: 'Borrada', borrada: true },
  { _row: 5, fecha: '2026-12-27', nombre: 'Vieja', director: 'Eva', registrada: true, banda: [{ n: 'Nadie', i: ['Voz'] }], bandaFoto: [{ n: 'Foto', i: ['Voz'] }], canciones: [] }];
armar({}); assert.equal(hojas['Reuniones (vista)'], undefined, 'solo en PRUEBA');
armar(); const h = hojas['Reuniones (vista)'];
assert.deepEqual(V(), [['Fecha', 'Reunión', 'Director', 'Canciones', 'Voces', 'Instrumentos', 'Ensayo'],
  ['Dom 10-01-2027', "'=Culto", '', '1. Bendito (D)', '', '', ''],
  ['Dom 03-01-2027', 'Domingo', 'Eva', '1. Alaba (A)\n2. Alaba + Bendito (D)\n3. Canción borrada (C)', 'Ana*', 'Piano: Ana*\nPiano: Beto*\nCaro*', 'Sáb 02-01-2027\n19:30'],
  ['Dom 27-12-2026', 'Vieja', 'Eva', '', 'Foto', '', '']]);
assert.deepEqual([h.fijas, h.cols, h.ajusta, h.formato, h.avisa, Object.keys(h.anchos).length], [1, 7, true, '@', true, 7]);
ctx.R = [Object.assign({}, r1, { borrada: true }), ...ctx.R.slice(1)]; puestas = 0; armar();
assert.deepEqual([V().map(x => x[1]), puestas], [['Reunión', "'=Culto", 'Vieja', ''], 1], 'al borrar, sale y no queda su fila; una sola escritura');
ctx.R = Array.from({ length: 1200 }, (_, i) => ({ _row: i, fecha: '2027-01-03', nombre: 'n' + i })); armar(); assert.equal(h.filas, 1201, 'entran todas');
ctx.reunionesTodas_ = () => { throw new Error('planilla'); }; armar(); assert.match(ctx.error, /vistaReuniones_: planilla/, 'si falla, no frena el guardado');
console.log('vista: ok');
