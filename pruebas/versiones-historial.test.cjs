// v336: cada uso queda atado a la versión exacta de la reunión (motor/Store.js). Dos canciones inventadas con el mismo título y
// distinto intérprete, una reunión con cada una: el Registro guarda el título, y al leerlo cada fila es de la suya. También: filas
// de reuniones de antes (sin la canción en Origen), medley, filas viejas por título, un Word que ya no está, y la fecha de entrada
// del cartel "Nueva". Correr: node pruebas/versiones-historial.test.cjs
const fs = require('fs'), vm = require('vm'), M = require('path').join(__dirname, '..', 'motor') + '/';
const hoja = v => ({ v, getLastRow: () => v.length, getDataRange: () => ({ getValues: () => v.map(f => f.slice()) }),
  getRange: (r, c, n, w) => ({ setValues: m => m.forEach((f, i) => { v[r - 1 + i] = f.slice(); }) }) });
const H = { Registro: hoja([['Fecha', 'Canción', 'Tono', 'Quién', 'Origen'],
  ['2026-01-04', 'Canto inventado', 'C', 'Eva', 'domingo'],                 // vieja: por título, queda donde está hoy
  ['2026-02-01', 'Canto inventado', 'D', 'Eva', 'reunión r0#p1'],           // de una reunión, antes de v336
  ['2026-02-01', 'Canto inventado', 'E', 'Eva', 'reunión r0#p2'],           // ídem, dentro de un medley
  ['2026-02-08', 'Canto inventado', 'E', 'Eva', 'reunión perdida#p1']]) };
const JS = {}, ctx = { console, SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: n => H[n] || null }) }, Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) }, JS };
vm.createContext(ctx);
vm.runInContext('function medir_(k, f) { return f(); }\n' + ['Tonos', 'Store'].map(f => fs.readFileSync(M + f + '.js', 'utf8')).join('\n') + `
  function cacheGet_() { return null; } function cachePut_() {} function cacheDel_() {} function respaldar_() {} function datos_() { return 'D'; }
  function leerJson_(d, n, x) { return JS[n] ? JSON.parse(JS[n]) : x; } function escribirJson_(d, n, v) { JS[n] = JSON.stringify(v); }
  function cancionero_() { return SONGS; } function reunionesTodas_() { return REUS; } function apiError_(m) { return new Error(m); }
  var L = [{ t: 'sec', v: 'Coro' }, { t: 'ly', v: 'la' }];
  var SONGS = [{ id: 'canto', titulo: 'Canto inventado', interprete: 'Grupo Uno', tono: 'A', lineas: L }, { id: 'n-dos', titulo: 'Canto inventado', interprete: 'Grupo Dos', tono: 'A', lineas: L }, { id: 'otra', titulo: 'Otra', tono: 'G', lineas: L }];
  var REUS = [{ id: 'r0', canciones: [{ pid: 'p1', id: 'n-dos' }, { pid: 'p2', tipo: 'medley', canciones: [{ id: 'otra' }, { id: 'n-dos' }] }] }];
  var r1 = { id: 'r1', fecha: '2026-03-01', canciones: [{ pid: 'a', id: 'canto', tono: 'G', quien: 'Eva', arr: [] }] };
  var r2 = { id: 'r2', fecha: '2026-03-08', canciones: [{ pid: 'a', id: 'n-dos', tono: 'F', quien: 'Beto', arr: [] }, { pid: 'b', tipo: 'medley', tono: 'G', quien: 'Beto', canciones: [{ id: 'otra' }, { id: 'n-dos' }], arr: [] }] };`, ctx);
const run = s => vm.runInContext(s, ctx); let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
const filas = id => run('registro_({})').filter(x => x.id === id).map(x => [x.f, x.q]);

eq('las de antes: por reunión; sin ella, por título', run('registro_({})').map(x => x.id), ['canto', 'n-dos', 'n-dos', 'canto']);
run('registrarUso_({}, r1); registrarUso_({}, r2)');
eq('la planilla sigue con el título', H.Registro.v.slice(5).map(f => f[1]), ['Canto inventado', 'Canto inventado', 'Otra', 'Canto inventado']);
eq('Origen lleva la canción', H.Registro.v.slice(5).map(f => f[4]), ['reunión r1#a#canto', 'reunión r2#a#n-dos', 'reunión r2#b#otra', 'reunión r2#b#n-dos']);
eq('la primera versión, solo lo suyo', filas('canto').slice(2), [['2026-03-01', 'Eva']]);
eq('la segunda, solo lo suyo', filas('n-dos').slice(2), [['2026-03-08', 'Beto'], ['2026-03-08', 'Beto']]);
// Cambiar la reunión después de anotada no mueve lo registrado, ni cambiar el título de la canción.
run(`REUS.push({ id: 'r2', canciones: [{ pid: 'a', id: 'canto' }] }); SONGS[1].titulo = 'Canto con otro nombre'`);
eq('sigue atada', filas('n-dos').filter(x => x[0] === '2026-03-08').length, 2);
run(`SONGS[1].titulo = 'Canto inventado'; SONGS.splice(0, 1, { id: 'canto-nuevo', titulo: 'Canto inventado', tono: 'A', lineas: L })`);
eq('Word reemplazado: su historial vuelve por título', filas('canto').length, 0);
eq('y no se pierde ninguna fila', run('registro_({})').every(x => /^(n-dos|canto-nuevo|otra)$/.test(x.id)), true);

// Cartel "Nueva": corregirla renueva la novedad (f) pero no la fecha en que entró (d).
const nov = () => JSON.parse(JS['novedades.json'])[0];
const n1 = run(`anotarNovedad_({}, 'n-dos', 'nueva')`); eq('entra', [n1.tipo, n1.d === n1.f, run(`novedades_({})['n-dos'].d`) === n1.d], ['nueva', true, true]);
JS['novedades.json'] = JSON.stringify([{ ...nov(), f: new Date(Date.now() - 36e5).toISOString(), d: new Date(Date.now() - 36e5).toISOString() }]); const d0 = nov().d;
run(`anotarNovedad_({}, 'n-dos', 'actualizada')`); eq('corregida', [nov().tipo, nov().d === d0, nov().f > d0], ['nueva', true, true]);
run(`anotarNovedad_({}, 'canto', 'actualizada')`); eq('una vieja corregida no es nueva', [nov().tipo, nov().d], ['actualizada', undefined]);
console.log(`versiones-historial: ${ok} ok, ${bad} fallas`); process.exit(bad ? 1 : 0);
