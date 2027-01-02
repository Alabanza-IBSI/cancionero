// v343: al borrar una canción se borra su fila de la pestaña Canciones, salvo que la use otro tono de la misma canción (la fila
// queda y su "Abrir" pasa a ese Word). Código real de Borrar.js, Planilla.js y Store.js; Drive y planilla falsos, canciones inventadas.
// Correr: node pruebas/borrar-fila.test.cjs
const fs = require('fs'), vm = require('vm'), M = require('path').join(__dirname, '..', 'motor') + '/';
let ok = 0, bad = 0; const eq = (n, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { bad++; console.log('FALLA', n, x, '≠', y); } };
const W = n => 'word' + n + '_'.repeat(20 - String(n).length), link = w => w ? `=HYPERLINK("https://drive.google.com/file/d/${w}/view","Abrir")` : '';
const verso = t => [{ t: 'ly', v: t }], A1 = 'montaña inventada sobre arroyos tranquilos', B1 = 'distinta completamente ninguna palabra coincide';
// [id, título, Word, letra]
const CANC = [['c1', 'Uno', 'Uno [C].docx', A1], ['c2', 'Uno', 'Uno [D].docx', A1], ['c3', 'Uno', 'Uno [E].docx', A1], ['c4', 'Uno', 'Uno (Otra) [G].docx', B1],
  ['c5', 'Dos', 'Dos [A].docx', A1], ['c6', 'Dos', 'Dos [B].docx', A1], ['c7', 'Tres', 'Tres [C].docx', A1], ['c8', 'Cuatro', 'Cuatro [C].docx', A1], ['c9', 'Cuatro', 'Cuatro [D].docx', B1]];
const FILAS = [['Suelta', 'X', ''], ['Uno', 'Ana', W(1)], ['Dos', 'Beto', W(5)], ['Dos', 'Beto', W(6)], ['Tres', 'Ciro', W(7)], ['Tres', 'Dina', W(7)], ['Cuatro', 'Eva', W(8)], ['Uno (Otra)', 'Fede', W(4)]];
function armar({ prueba = true, falla = '' } = {}) {
  const V = [['Ver tonos'], ['Canción', 'Intérprete', 'Tono original', 'BPM', 'Letra y acordes', 'Link'], ...FILAS.map(([t, i, w]) => [t, i, 'C', 100, link(w), ''])], papelera = [];
  const rango = (r, c, nr = 1) => ({ getFormula: () => String(V[r - 1][c - 1]), setFormula: f => { V[r - 1][c - 1] = f; }, getFormulas: () => [...Array(nr)].map((_, i) => [String(V[r - 1 + i][c - 1])]) });
  const sh = { getLastRow: () => V.length, getDataRange: () => ({ getValues: () => V.map(r => [...Array(6)].map((_, j) => r[j] == null ? '' : r[j])) }), getRange: rango,
    deleteRow: r => { if (falla === 'fila') throw new Error('hoja protegida'); V.splice(r - 1, 1); } };
  const F = { 'import-estado.json': { archivos: Object.fromEntries(CANC.map((c, i) => [W(i + 1), { id: c[0], nombre: c[2] }])), canciones: Object.fromEntries(CANC.map(c => [c[0], {}])) },
    'cancionero.json': CANC.map(([id, titulo, fuente, l]) => ({ id, titulo, fuente, lineas: verso(l) })) };
  const ctx = { console, F, sh, CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {}, getAll: () => ({}), putAll() {}, removeAll() {} }) }, SpreadsheetApp: { flush() {} },
    DriveApp: { getFileById: i => ({ setTrashed: si => { if (falla.includes('drive')) throw new Error('sin permiso'); if (si) papelera.push(i); else papelera.splice(papelera.indexOf(i), 1); }, getLastUpdated: () => new Date(0) }) } };
  vm.createContext(ctx); for (const f of ['Store', 'Links', 'Planilla', 'Avisos', 'Borrar']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
  ctx.ig = { rootId: 'r', planillaId: 'p', prueba };
  vm.runInContext(`function quienAviso_(ig, e) { return e; } function apiError_(m, c) { return Object.assign(new Error(m), { code: c }); } var AV = []; function agregarAviso_(ig, a) { AV.push(a); } function medir_(k, fn) { return fn(); }
    function planilla_() { ${falla.includes('leer') ? "throw new Error('no abre')" : 'return { getSheetByName: n => n === "Canciones" ? sh : null }'}; } function datos_() { return 'D'; } function rolDe_(ig, e) { return e === 'adm@x' ? 'admin' : 'duenio'; }
    function leerJson_(d, n, def) { return F[n] ? JSON.parse(JSON.stringify(F[n])) : def; } function escribirJson_(d, n, v) { F[n] = JSON.parse(JSON.stringify(v)); }
    // v365: borrar va por todoONada_ (el de verdad se prueba en todo-o-nada): si falla, los archivos vuelven y se deshace lo del Word; la fila, después.
    var DESH = [], DESP = []; function alDeshacer_(f) { DESH.push(f); } function trasGuardar_(f) { DESP.push(f); }
    function todoONada_(ig, fn) { const antes = JSON.stringify(F); DESH = []; DESP = []; let x; try { x = fn(); } catch (e) { Object.assign(F, JSON.parse(antes)); DESH.forEach(f => f()); throw e; } DESP.forEach(f => f()); return x; }
    function cancionero_() { return leerJson_('D', 'cancionero.json', []); } function cancioneroConDatos_() { return cancionero_(); } function cargasTodas_() { return leerJson_('D', 'cargas.json', []); }`, ctx);
  const filas = () => V.slice(2).map(r => [r[0], r[1], (/d\/(word\d+)/.exec(r[4]) || ['', ''])[1]].join('|'));
  return { ctx, F, papelera, filas, borrar: (id, q = 'due@x') => { try { return vm.runInContext(`borrarCancion_(ig, ${JSON.stringify(id)}, ${JSON.stringify(q)})`, ctx).id; } catch (e) { return e.code || String(e); } }, av: () => vm.runInContext('AV', ctx) };
}
const T0 = armar().filas(), sin = (...k) => T0.filter((_, i) => !k.includes(i));
{ const m = armar(); m.borrar('c1'); eq('compartida: la fila queda y Abrir pasa al otro tono', m.filas(), T0.map(x => x === 'Uno|Ana|word1' ? 'Uno|Ana|word2' : x)); eq('el Word, a la papelera', m.papelera, [W(1)]);
  eq('historial del que hereda, con nombres', m.F['datos-canciones.json'].c2.cambios[0].antes + ' → ' + m.F['datos-canciones.json'].c2.cambios[0].despues, 'fila 4: Uno [C].docx → fila 4: Uno [D].docx');
  m.borrar('c2'); eq('después, al tercero', m.filas()[1], 'Uno|Ana|word3'); m.borrar('c3'); eq('sin más tonos: se borra (la de otra letra queda)', m.filas(), sin(1)); eq('sin avisos', m.av(), []); }
{ const m = armar(); m.borrar('c3'); eq('un tono sin fila propia: la planilla no cambia', m.filas(), T0); }
{ const m = armar(); m.borrar('c5'); eq('el otro tono tiene su fila: se borra solo la suya', m.filas(), sin(2)); }
{ const m = armar(); m.borrar('c7'); eq('dos filas del mismo Word: las dos', m.filas(), sin(4, 5)); }
{ const m = armar(); m.borrar('c8'); eq('mismo nombre con otra letra no hereda', m.filas(), sin(6)); }
{ const m = armar({ falla: 'fila' }); eq('la fila falla: la canción se borra igual', [m.borrar('c7', 'adm@x'), m.papelera.length, m.F['cancionero.json'].some(s => s.id === 'c7')], ['c7', 1, false]); eq('el aviso dice que se borró', [m.av()[1].borrada, vm.runInContext('lineaAviso_(ig, AV[1])', m.ctx)], [true, 'Se borró Tres, pero falló su fila de la planilla']); eq('y avisa', m.av().map(a => [a.que, a.error || '']), [['borro', ''], ['planilla', 'hoja protegida']]); }
{ const m = armar({ falla: 'leer' }); eq('la planilla no abre: igual', [m.borrar('c7'), m.papelera.length, m.av().map(a => a.que)], ['c7', 1, ['planilla']]); }
{ const m = armar({ falla: 'leer drive' }); eq('fallan la planilla y el Word: no se borró y no avisa', [m.borrar('c1'), m.F['cancionero.json'].length, m.av()], ['drive', 9, []]); }
{ const m = armar({ falla: 'drive' }); eq('el Word no se pudo borrar: no cambia nada', [m.borrar('c1'), m.filas(), m.F['cancionero.json'].length], ['drive', T0, 9]); }
{ const m = armar(); vm.runInContext(`{ const f0 = filasAlBorrar_; filasAlBorrar_ = (...a) => { const x = f0(...a); x.filas = x.filas.map(n => n + 1); return x; }; }`, m.ctx); m.borrar('c1'); eq('la fila se movió a mano: no toca otra y avisa', [m.filas(), m.av()[0].que], [T0, 'planilla']); }
{ const m = armar({ prueba: false }); m.borrar('c1'); m.borrar('c5'); eq('en la iglesia real (ESTABLE), igual', m.filas(), T0.map(x => x === 'Uno|Ana|word1' ? 'Uno|Ana|word2' : x).filter((_, i) => i !== 2)); }
console.log(`borrar-fila: ${ok} ok, ${bad} fallas`); process.exit(bad ? 1 : 0);
