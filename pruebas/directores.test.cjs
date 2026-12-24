// Directores (v264, motor/Directores.js) sobre una planilla falsa: listar con sus usos, agregar, renombrar (Personas,
// Reuniones y Registro), unir con uno que ya existe, borrar (marca la columna B, no elimina) y borrar también del
// Registro; cada pedido por separado, como llegan del teléfono. Correr: node pruebas/directores.test.cjs
const fs = require('fs'), vm = require('vm');
const M = require('path').join(__dirname, '..', 'motor') + '/';

class Hoja {
  constructor(filas) { this.v = filas.map(f => f.slice()); }
  ancho() { return Math.max(0, ...this.v.map(f => f.length)); }
  getLastRow() { return this.v.length; }
  getLastColumn() { return this.ancho(); }
  getDataRange() { const w = this.ancho(); return { getValues: () => this.v.map(f => Array.from({ length: w }, (_, i) => f[i] === undefined ? '' : f[i])) }; }
  deleteRow(r) { this.v.splice(r - 1, 1); }
  appendRow(f) { this.v.push(f.slice()); }
  getRange(r, c, nr = 1, nc = 1) {
    const h = this, celda = (i, j) => { while (h.v.length < r + i) h.v.push([]); return [r - 1 + i, c - 1 + j]; };
    const R = {
      setNumberFormat: () => R,
      getValue: () => { const [a, b] = celda(0, 0); const x = h.v[a][b]; return x === undefined ? '' : x; },
      setValue: x => { const [a, b] = celda(0, 0); h.v[a][b] = x; return R; },
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const [a, b] = celda(i, j); return h.v[a][b] === undefined ? '' : h.v[a][b]; })),
      setValues: m => { m.forEach((f, i) => f.forEach((x, j) => { const [a, b] = celda(i, j); h.v[a][b] = x; })); return R; },
    };
    return R;
  }
}

const reu = (id, director, canciones, borrada) => [id, 'Domingo', '2026-11-29', director, 's:h', JSON.stringify(canciones), borrada ? new Date() : '', 'sí', '', '[]', '', ''];
const H = {
  Personas: new Hoja([['Nombre'], ['Camilo'], ['Carla'], ['Test'], ['Test2'], ['Prueba'], ['Virgi']]),
  Registro: new Hoja([['Fecha', 'Canción', 'Tono', 'Quién', 'Origen'],
    ['2026-11-01', 'rey-de-reyes', 'G', 'Camilo', 'reunión'], ['2026-11-25', 'rey-de-reyes', 'A', 'Test2', 'reunión'],
    ['2026-11-08', 'otra', 'D', 'Carla', ''], ['2026-11-15', 'otra', 'E', 'camilo ', 'reunión']]),
  Reuniones: new Hoja([['id'], reu('r1', 'Camilo', [{ id: 'a', quien: 'Camilo' }, { tipo: 'medley', quien: 'Carla', canciones: [{ id: 'b', quien: 'Camilo' }] }]),
    reu('r2', 'Carla', [{ id: 'a', quien: 'Carla' }, { nota: 'hola' }]), reu('r3', 'Camilo', [], true)]),
};
let respaldos = [], primeros = 0;
const ctx = { console, Date, JSON,
  SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: n => H[n] || null }) },
  Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) } };
vm.createContext(ctx);
for (const f of ['Store', 'Directores']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext(`
  function apiError_(m, c) { const e = new Error(m); e.code = c; return e; }
  function cacheGet_() { return null; } function cachePut_() {} function cacheDel_() {}
  function playlistDeTexto_() { return null; } function cancionero_() { return []; }
`, ctx);
ctx.respaldar_ = () => { primeros++; };
ctx.respaldoAhora_ = (ig, m) => { respaldos.push(m); };
ctx.IG = { rootId: 'A', planillaId: 'P' };
const run = s => vm.runInContext(s, ctx);
let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
const err = (n, s, code) => { try { run(s); bad++; console.log('FALLA (no tiró)', n); } catch (e) { if (e.code === code) ok++; else { bad++; console.log('FALLA', n, e.code, e.message); } } };
const nombres = () => run('personas_(IG)');
const reunion = id => run(`reunionesTodas_(IG)`).find(r => r.id === id);
const quien = () => H.Registro.v.slice(1).map(f => f[3]);

// Listar: usos por persona (reuniones vigentes donde dirige o elige el tono; filas del Registro).
eq('lista', run('directores_(IG)'), [{ n: 'Camilo', reuniones: 1, registro: 2 }, { n: 'Carla', reuniones: 2, registro: 1 },
  { n: 'Test', reuniones: 0, registro: 0 }, { n: 'Test2', reuniones: 0, registro: 1 }, { n: 'Prueba', reuniones: 0, registro: 0 }, { n: 'Virgi', reuniones: 0, registro: 0 }]);

// Borrar: marca la columna B, no elimina; sale del selector; la fila sigue.
run(`borrarDirector_(IG, 'Test', false)`);
eq('borrar: encabezado B', H.Personas.v[0][1], 'borrada');
eq('borrar: fila sigue', H.Personas.v.length, 7);
eq('borrar: marcada', H.Personas.v[3][1] instanceof Date, true);
eq('borrar: sale del selector', nombres(), ['Camilo', 'Carla', 'Test2', 'Prueba', 'Virgi']);
eq('borrar sin Registro: sin respaldo extra', respaldos.length, 0);
// Editar una reunión vieja con ese nombre no lo vuelve a sumar.
run(`agregarPersonas_(IG, ['Test', 'Flor'])`);
eq('agregarPersonas_ no revive', nombres(), ['Camilo', 'Carla', 'Test2', 'Prueba', 'Virgi', 'Flor']);
err('borrar uno que no está', `borrarDirector_(IG, 'Test', false)`, 'no-existe');

// Borrar con sus filas del Registro (Test2: 1 fila), con respaldo antes.
const lr = run(`borrarDirector_(IG, 'test2 ', true)`);
eq('borrar+Registro: respaldo', respaldos.length, 1);
eq('borrar+Registro: filas', quien(), ['Camilo', 'Carla', 'camilo ']);
eq('borrar+Registro: lista devuelta', lr.map(x => x.n), ['Camilo', 'Carla', 'Prueba', 'Virgi', 'Flor']);

// Agregar: nuevo al final; repetido da error; uno borrado vuelve (sin fila nueva).
err('agregar repetido', `agregarDirector_(IG, ' camilo')`, 'existe');
err('agregar vacío', `agregarDirector_(IG, '  ')`, 'formato');
run(`agregarDirector_(IG, 'Magui')`);
eq('agregar nuevo', nombres().slice(-1), ['Magui']);
const filas = H.Personas.v.length; run(`agregarDirector_(IG, 'Test')`);
eq('agregar borrado: vuelve', nombres().includes('Test') && H.Personas.v.length === filas, true);
run(`borrarDirector_(IG, 'Test', false)`);

// Renombrar: Personas, Reuniones (director y quién, también en medley y en las borradas) y Registro.
respaldos = [];
run(`renombrarDirector_(IG, 'Camilo', 'Camilo R.', false)`);
eq('renombrar: respaldo', respaldos.length, 1);
eq('renombrar: Personas', nombres()[0], 'Camilo R.');
eq('renombrar: director', reunion('r1').director, 'Camilo R.');
eq('renombrar: quién y medley', [reunion('r1').canciones[0].quien, reunion('r1').canciones[1].quien, reunion('r1').canciones[1].canciones[0].quien], ['Camilo R.', 'Carla', 'Camilo R.']);
eq('renombrar: reunión borrada también', reunion('r3').director, 'Camilo R.');
eq('renombrar: Registro (sin mayúsculas ni espacios)', quien(), ['Camilo R.', 'Carla', 'Camilo R.']);
eq('renombrar: la otra reunión intacta', reunion('r2').director, 'Carla');
err('renombrar a vacío', `renombrarDirector_(IG, 'Carla', ' ', false)`, 'formato');

// Unir: el nombre nuevo ya existe → hace falta unir; después queda uno solo con todo.
err('renombrar a uno que existe', `renombrarDirector_(IG, 'Carla', 'camilo r.', false)`, 'existe');
const lu = run(`renombrarDirector_(IG, 'Carla', 'Camilo R.', true)`);
eq('unir: lista', lu.map(x => x.n), ['Camilo R.', 'Prueba', 'Virgi', 'Flor', 'Magui']);
eq('unir: usos juntos', lu[0], { n: 'Camilo R.', reuniones: 2, registro: 3 });
eq('unir: Registro', quien(), ['Camilo R.', 'Camilo R.', 'Camilo R.']);
eq('unir: reunión de Carla', [reunion('r2').director, reunion('r2').canciones[0].quien], ['Camilo R.', 'Camilo R.']);
eq('unir: la nota no cambia', reunion('r2').canciones[1], { nota: 'hola', pid: 'i1' });

console.log(bad ? `${bad} FALLAS, ${ok} bien` : `OK directores: ${ok} comprobaciones`);
process.exit(bad ? 1 : 0);
