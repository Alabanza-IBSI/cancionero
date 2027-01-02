// v369: una reunión que usa un Word borrado lleva la misma canción en otra versión (reemplazoDe_, motor/Store.js), en la app, el PDF y el Registro, sin
// cambiar la reunión guardada; sin otra versión, queda como estaba y la app dice "Esta canción fue borrada". Borrar e importar anotan qué canción era
// (anotarBorradas_, Borrar.js). Canciones inventadas. Correr: node pruebas/cancion-borrada.test.cjs
const fs = require('fs'), vm = require('vm'), M = require('path').join(__dirname, '..', 'motor') + '/';
const JS = {}, ctx = { console, JS };
vm.createContext(ctx);
vm.runInContext('function medir_(k, f) { return f(); }\n' + ['Convertir', 'Importar', 'Tonos', 'Store', 'Borrar'].map(f => fs.readFileSync(M + f + '.js', 'utf8')).join('\n') + `
  function cacheGet_() { return null; } function cachePut_() {} function cacheDel_() {} function datos_() { return 'D'; } function cargasTodas_() { return CARGAS; }
  function leerJson_(d, n, x) { return JS[n] ? JSON.parse(JS[n]) : x; } function escribirJson_(d, n, v) { JS[n] = JSON.stringify(v); }
  function cancionero_() { return SONGS; } function cancioneroConDatos_() { return SONGS; } function reunionesTodas_() { return REUS; }
  var CARGAS = [], REUS = [], L = (...p) => [].concat(...p.map(v => [{ t: 'sec', v }, { t: 'ly', v: 'la ' + v }]));
  var S = (id, titulo, interprete, tono, ...p) => ({ id, titulo, interprete, tono, lineas: L(...(p.length ? p : ['Intro', 'Coro', 'Inter', 'Final'])) });
  var SONGS = [S('canto', 'Canto', 'Uno', 'A'), S('canto-3', 'Canto', 'Dos', 'D'), S('canto-4', 'Canto', 'Dos', 'E'), S('luz-simple', 'Luz (Simple)', 'Uno', 'C'), S('salmo', 'Salmo', 'Uno', 'C'), S('otra', 'Otra', 'Uno', 'G')];`, ctx);
const run = s => vm.runInContext(s, ctx); let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
const de = it => { ctx.it_ = it; return run(`REUS = [{ id: 'r', canciones: [it_] }]; reuniones_({})[0].canciones[0]`); }, id = x => de({ pid: 'p', id: x, tono: 'B' }).id;
// Borrada antes de la v369: el título sale del id.
eq('copia "-2": la que quedó', id('canto-2'), 'canto'); eq('otra variante si no hay el mismo título', [id('luz'), id('luz-new-2')], ['luz-simple', 'luz-simple']);
eq('"salmo-23" no es una copia de "Salmo"', id('salmo-23'), 'salmo-23'); eq('sin ninguna, queda el id', id('nada'), 'nada'); eq('la que existe no cambia', id('canto-3'), 'canto-3');
// Anotada al borrarla: primero el mismo intérprete, después el mismo tono; sirve aunque el id no diga el título y para las cargadas desde la app.
run(`SONGS.push(S('viejo', 'Canto', 'Dos', 'E')); anotarBorradas_({}, ['viejo', 'no-esta']); SONGS.pop()`);
eq('qué se anota', JSON.parse(JS['borradas.json']), { viejo: { t: 'Canto', i: 'Dos', k: 'E' } }); eq('mismo intérprete y tono', id('viejo'), 'canto-4');
run(`CARGAS = [{ id: 'n-1', estado: 'rechazada', song: { titulo: 'Canto', interprete: 'Uno', tono: 'G' } }]`); eq('carga rechazada', id('n-1'), 'canto');
run(`{ const c = cancioneroConDatos_; cancioneroConDatos_ = () => { throw new Error('no abre'); }; console.error = () => {}; anotarBorradas_({}, ['canto']); cancioneroConDatos_ = c; }`); eq('si no se puede anotar, no frena el borrado', Object.keys(JSON.parse(JS['borradas.json'])), ['viejo']);
// Las partes y lo propio de la reunión.
const arr = [['Intro', 0], ['Coro', 1], ['Inter 1', 2], ['Puente', 7], ['Coro', 5]].map(([label, src], i) => ({ label, src, rep: 1, pid: 'q' + i, tono: 'B' }));
const it = { pid: 'p', id: 'canto-2', tono: 'B', quien: 'Eva', ordenPropio: true, arr }, antes = JSON.stringify(it), d = de(it);
eq('partes: cada una en la suya; la que no tiene, no va', d.arr.map(p => [p.label, p.src]), [['Intro', 0], ['Coro', 1], ['Inter 1', 2], ['Coro', 1]]);
eq('tono, director y lo propio quedan', [d.tono, d.quien, d.pid, d.arr[0].tono, d.arr[0].pid], ['B', 'Eva', 'p', 'B', 'q0']); eq('la reunión guardada no cambia', JSON.stringify(it), antes);
const m = de({ pid: 'm', tipo: 'medley', tono: 'G', canciones: [{ id: 'otra' }, { id: 'canto-2' }], arr: [{ cancion: 'otra', src: 1, label: 'Coro', rep: 1 }, { cancion: 'canto-2', src: 1, label: 'Coro', rep: 1 }] });
eq('medley', [m.canciones.map(c => c.id), m.arr.map(p => p.cancion)], [['otra', 'canto'], ['otra', 'canto']]); eq('una nota pasa igual', de({ pid: 'x', nota: 'Hola' }), { pid: 'x', nota: 'Hola' });
ctx.it_ = it; eq('el Registro anota la que existe', run(`itemsPlanos_({}, { id: 'r', canciones: [it_] })`).map(x => [x.id, x.ref]), [['canto', 'reunión r#p#canto']]);
const fte = f => fs.readFileSync(M + f + '.js', 'utf8'); eq('borrar, importar y el PDF lo usan', [/anotarBorradas_\(ig, \[id\]\)/.test(fte('Borrar')), /anotarBorradas_\(ig, idos\)/.test(fte('Importar')), /map\(vigente\)/.test(fte('PdfReunion'))], [true, true, true]);
console.log(`cancion-borrada: ${ok} ok, ${bad} fallas`); process.exit(bad ? 1 : 0);
