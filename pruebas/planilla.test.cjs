// La app alimenta la planilla (motor/Planilla.js, 05-12-2026) sobre una planilla falsa en memoria.
// Correr:  node pruebas/planilla.test.cjs
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const M = require('path').join(__dirname, '..', 'motor') + '/';
let ok = 0, bad = 0;
const igual = (a, b, msg) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { bad++; console.log('✗ ' + msg + '\n    esperado ' + y + '\n    obtenido ' + x); } };

// Planilla falsa: valores y fórmulas por celda (fila y columna desde 1), como SpreadsheetApp.
function hoja(filas) {
  const V = filas.map(r => r.slice()), F = {};
  const ancho = () => Math.max(...V.map(r => r.length));
  const set = (r, c, v) => { while (V.length < r) V.push([]); V[r - 1][c - 1] = v; };
  const rango = (r, c, nr = 1, nc = 1) => ({
    setValue(v) { set(r, c, v); delete F[r + ':' + c]; },
    setFormula(f) { F[r + ':' + c] = f; set(r, c, '(f)'); },
    getFormulas() { return [...Array(nr)].map((_, i) => [...Array(nc)].map((_, j) => F[(r + i) + ':' + (c + j)] || '')); },
    copyTo(d) { for (let j = 0; j < nc; j++) { const f = F[r + ':' + (c + j)];
      if (f) d._f(c + j, f.replace(/(\$?)([A-Z]+)(\$?)(\d+)/g, (m, a, col, b, n) => b ? m : a + col + (+n + d.r - r)));
      else set(d.r, c + j, (V[r - 1] || [])[c + j - 1]); } },
    r, _f(cc, f) { F[d2(r, cc)] = f; set(r, cc, '(f)'); },
  });
  const d2 = (r, c) => r + ':' + c;
  return { V, F, getRange: rango, getLastRow: () => V.length,
    getDataRange: () => ({ getValues: () => V.map(r => [...Array(ancho())].map((_, j) => r[j] == null ? '' : r[j])) }) };
}

function motor(sh, prueba = true) {
  const ctx = { console, CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {}, getAll: () => ({}), putAll() {}, removeAll() {} }) },
    Utilities: { computeDigest: (a, s) => [...crypto.createHash('sha256').update(s).digest()].map(x => x > 127 ? x - 256 : x), DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 } } };
  vm.createContext(ctx);
  for (const f of ['Store', 'Links', 'Planilla']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
  vm.runInContext(fs.readFileSync(M + 'Editar.js', 'utf8').match(/const DE_CAMPO_ = [\s\S]*?\n}\r?\n/)[0] + 'var ENVIOS = []; function enviarPush_(ig, m) { m.forEach(x => ENVIOS.push([x.email, x.tipo, x.body])); }', ctx);   // v353: aviso de rechazo
  ctx.SH = sh; ctx.ig = { rootId: 'r', prueba };
  vm.runInContext(`function avisarRevision_() {} function quienAviso_() { return ''; }   // v260 (revaviso.test.cjs)

    function apiError_(m, c) { const e = new Error(m); e.code = c; e.api = true; return e; }
    function planilla_() { return { getSheetByName: n => n === 'Canciones' ? SH : null }; }
    function datos_() { return 'D'; } var F = {}, AV = [];
    function leerJson_(d, n, def) { return F[n] ? JSON.parse(F[n]) : def; } function escribirJson_(d, n, v) { F[n] = JSON.stringify(v); }
    function cancionero_() { return [{ id: 'e', titulo: 'Este es mi deseo', fuente: 'Este es mi deseo [G].docx', interprete: 'Hillsong' },
      { id: 's', titulo: 'Santo', fuente: 'Santo [B].docx' }, { id: 'x', titulo: 'Sin fila', fuente: 'Sin fila [C].docx' }]; }
    function rolDe_(ig, e) { return e === 'duenio@x' ? 'duenio' : e === 'admin@x' ? 'admin' : 'usuario'; }
    function agregarAviso_(ig, a) { AV.push(a); } function medir_(k, fn) { return fn(); }
    function pedidos_() { return F["pedidos.json"] ? JSON.parse(F["pedidos.json"]) : []; }
  `, ctx);
  return ctx;
}
const run = (c, s) => vm.runInContext(s, c);
const base = () => hoja([
  ['Ver tonos de:', 'Benito'], [],
  ['Canción', 'Intérprete', 'Tono original', 'BPM', 'Última vez', 'Letra y acordes', 'Link'],
  ['Este es mi deseo', 'Claudio Freidzon', 'G', 144, '', '', 'https://youtu.be/AAAAAAAAAAA'],
  ['Este es mi deseo', 'Andrea Francisco', 'C#', 142, '', '', ''],
  ['Santo', 'UPPERROOM', 'B', '-', '', '', 'https://youtu.be/BBBBBBBBBBB https://open.spotify.com/track/0xty6YeLPRkjvfeCyvwtnn'],
]);
const prep = sh => { [4, 5, 6].forEach(r => { sh.F[r + ':5'] = 'IF(MAXIFS(Registro!A:A,Registro!B:B,A' + r + ')=0,"—",1)'; sh.F[r + ':6'] = 'HYPERLINK("x","Abrir")'; }); return sh; };

// 1. Dueño cambia un dato que ya tiene valor: se escribe en su fila, aunque la celda tenga valor; nada más cambia.
{
  const sh = prep(base()), antes = JSON.stringify(sh.V.slice(0, 3)), c = motor(sh);
  run(c, `editarDatos_(ig, 'e', { bpm: 150, tonoOriginal: 'A' }, 'duenio@x', { email: 'duenio@x' })`);
  igual([sh.V[3][2], sh.V[3][3]], ['A', 150], 'dueño: tono y BPM en la fila de la canción');
  igual([sh.V[4][2], sh.V[4][3]], ['C#', 142], 'la otra versión no cambia');
  igual(JSON.stringify(sh.V.slice(0, 3)), antes, 'filas 1 a 3 sin cambios');
  igual(sh.F['4:5'], 'IF(MAXIFS(Registro!A:A,Registro!B:B,A4)=0,"—",1)', 'fórmulas sin cambios');
  igual(JSON.parse(run(c, 'F["datos-canciones.json"]')).e.bpm, 150, 'queda también en la app');
}
// 2. Usuario completa un dato vacío: queda en la app, la planilla no se toca.
{
  const sh = base(), c = motor(sh), antes = JSON.stringify(sh.V);
  run(c, `editarDatos_(ig, 's', { bpm: 120 }, null, null)`);
  igual(JSON.stringify(sh.V), antes, 'usuario: la planilla no cambia');
  igual(JSON.parse(run(c, 'F["datos-canciones.json"]')).s.bpm, 120, 'usuario: queda en la app');
}
// 3. Links: YouTube cambia y Spotify de la misma celda se conserva.
{
  const sh = base(), c = motor(sh);
  run(c, `editarDatos_(ig, 's', { link: 'https://youtu.be/CCCCCCCCCCC' }, 'admin@x', { email: 'admin@x', nombre: 'A' })`);
  igual(sh.V[5][6], 'https://youtu.be/CCCCCCCCCCC https://open.spotify.com/track/0xty6YeLPRkjvfeCyvwtnn', 'link: YouTube nuevo y Spotify igual');
}
// 4. Intérprete: el Dueño lo cambia aunque venga de la planilla, y va a la planilla.
{
  const sh = base(), c = motor(sh);
  const r = run(c, `editarDatos_(ig, 'e', { interprete: 'Claudio Freidzon y otros' }, 'duenio@x', { email: 'duenio@x' })`);
  igual(sh.V[3][1], 'Claudio Freidzon y otros', 'intérprete en la planilla');
  igual(r.interprete, 'Claudio Freidzon y otros', 'la app lo muestra');
}
// 5. Versión: escribe en la fila de esa versión (por su intérprete); la app no guarda nada en el Word.
{
  const sh = base(), c = motor(sh);
  run(c, `editarDatos_(ig, 'e', { tonoOriginal: 'D', interprete: 'Andrea F.' }, 'admin@x', { email: 'admin@x' }, { version: 'Andrea Francisco' })`);
  igual([sh.V[4][1], sh.V[4][2], sh.V[3][2]], ['Andrea F.', 'D', 'G'], 'versión: solo su fila');
  igual(run(c, 'F["datos-canciones.json"]'), undefined, 'versión: nada en los datos del Word');
  let e = null; try { run(c, `editarDatos_(ig, 'e', { bpm: 90 }, null, null, { version: 'Andrea F.' })`); } catch (x) { e = x.code; }
  igual(e, 'planilla', 'versión: un Usuario no la cambia');
}
// 6. Si escribir falla (canción sin fila), el dato queda en la app y el Dueño recibe un aviso.
{
  const sh = base(), c = motor(sh);
  run(c, `editarDatos_(ig, 'x', { bpm: 100 }, 'admin@x', { email: 'admin@x' })`);
  igual(JSON.parse(run(c, 'F["datos-canciones.json"]')).x.bpm, 100, 'falla: el dato queda en la app');
  igual(run(c, 'AV.map(a => [a.que, a.cancion, a.campos])'), [['planilla', 'x', ['bpm']]], 'falla: aviso al Dueño');
  const c2 = motor(null); run(c2, `editarDatos_(ig, 'e', { bpm: 101 }, 'duenio@x', { email: 'duenio@x' })`);
  igual(run(c2, 'AV.length'), 1, 'falla sin pestaña Canciones: aviso');
}
// 7. Pase a estable (el Dueño): en IBSI también se escribe, igual que en prueba; el intérprete que vino de la planilla, también.
{
  const sh = base(), c = motor(sh, false);
  run(c, `editarDatos_(ig, 's', { bpm: 99, interprete: 'Otro' }, 'duenio@x', { email: 'duenio@x' })`);
  igual([sh.V[5][3], sh.V[5][1]], [99, 'Otro'], 'IBSI: la fila cambia');
}
// 8. Canción aprobada: fila al final con sus datos, fórmulas de la fila de arriba ajustadas y "Abrir" a su Word.
{
  const sh = prep(base()), c = motor(sh);
  sh.V[5][7] = 'nota';   // una celda con valor fuera de las columnas de datos: no se copia
  c.S = { titulo: 'Glorioso Día', interprete: 'Passion Music', tonoOriginal: 'D', bpm: 110, link: 'https://youtu.be/DDDDDDDDDDD', spotify: '' };
  const f = run(c, `agregarFilaPlanilla_(ig, S, { id: 'W1', nombre: 'Glorioso Día [D].docx' })`);
  igual(f, 7, 'fila nueva al final');
  igual(sh.V[6].slice(0, 4).concat(sh.V[6][6]), ['Glorioso Día', 'Passion Music', 'D', 110, 'https://youtu.be/DDDDDDDDDDD'], 'datos de la fila nueva');
  igual(sh.F['7:5'], 'IF(MAXIFS(Registro!A:A,Registro!B:B,A7)=0,"—",1)', 'fórmula de E ajustada a la fila 7');
  igual(sh.F['7:6'], '=HYPERLINK("https://drive.google.com/file/d/W1/view","Abrir")', '"Abrir" a su Word');
  igual(sh.V[6][7], '', 'lo demás de la fila de arriba no se copia');
  igual(sh.V.length, 7, 'una sola fila nueva');
}
// 9. Dato de un Usuario: se ve en la app y queda en revisión; aprobar escribe en la planilla; rechazar lo borra; cambiado después, no se pisa.
{
  const prepU = c => run(c, `function pedidos_() { return F["pedidos.json"] ? JSON.parse(F["pedidos.json"]) : []; }`);
  const sh = base(), c = motor(sh); prepU(c);
  run(c, `editarDatos_(ig, 's', { bpm: 120 }, null, { email: 'u@x', nombre: 'U' })`);
  const P = () => JSON.parse(run(c, 'F["pedidos.json"]'));
  igual(P().map(p => [p.tipo, p.campo, p.valor, p.cancion]), [['dato', 'bpm', 120, 's']], 'usuario: pedido en revisión');
  run(c, `resolverPedidoDato_(ig, '${P()[0].id}', 'admin@x', true)`);
  igual(sh.V[5][3], 120, 'aprobado: va a la planilla');
  igual(P()[0].resuelto, 'aceptado', 'aprobado: pedido resuelto'); igual(run(c, 'ENVIOS'), [], 'aprobado: sin aviso de rechazo');

  const sh2 = base(), c2 = motor(sh2); prepU(c2); const ant = JSON.stringify(sh2.V);
  run(c2, `editarDatos_(ig, 's', { bpm: 125 }, null, { email: 'u@x' })`);   // v251: el tono original de la planilla (B) ya es un dato cargado
  const id2 = JSON.parse(run(c2, 'F["pedidos.json"]'))[0].id;
  run(c2, `resolverPedidoDato_(ig, '${id2}', 'admin@x', false)`);
  igual('bpm' in JSON.parse(run(c2, 'F["datos-canciones.json"]')).s, false, 'rechazado: se borra de la app');
  igual(JSON.stringify(sh2.V), ant, 'rechazado: la planilla no cambia');
  igual(run(c2, 'ENVIOS'), [['u@x', 'aprob', 'Tu sugerencia del BPM para Santo no fue aceptada']], 'v353: rechazado: avisa a quien lo sugirió');

  const sh3 = base(), c3 = motor(sh3); prepU(c3);
  run(c3, `editarDatos_(ig, 's', { bpm: 130 }, null, { email: 'u@x' })`);
  const id3 = JSON.parse(run(c3, 'F["pedidos.json"]'))[0].id;
  run(c3, `editarDatos_(ig, 's', { bpm: 131 }, 'duenio@x', { email: 'duenio@x' })`);
  run(c3, `resolverPedidoDato_(ig, '${id3}', 'admin@x', false)`);
  igual(JSON.parse(run(c3, 'F["datos-canciones.json"]')).s.bpm, 131, 'cambiado después: el rechazo no lo pisa');
}
// 10. Un Usuario corrige su dato pendiente: una sola revisión con el valor nuevo; no corrige datos de otros ni aprobados.
{
  const sh = base(), c = motor(sh), P = () => JSON.parse(run(c, 'F["pedidos.json"]')), D = () => JSON.parse(run(c, 'F["datos-canciones.json"]'));
  run(c, `editarDatos_(ig, 's', { bpm: 120 }, null, null, { autor: 'A1' })`);
  run(c, `editarDatos_(ig, 's', { bpm: 122 }, null, null, { autor: 'A1' })`);
  igual([P().length, P()[0].valor, P()[0].antes, D().s.bpm], [1, 122, null, 122], 'corrección: una revisión, valor nuevo, en la app');
  let e = null; try { run(c, `editarDatos_(ig, 's', { bpm: 99 }, null, null, { autor: 'OTRO' })`); } catch (x) { e = x.code; }
  igual(e, 'admin', 'otro dispositivo no lo corrige');
  run(c, `editarDatos_(ig, 'x', { tonoOriginal: 'A' }, null, { email: 'u@x' }, { autor: 'A2' })`);
  run(c, `editarDatos_(ig, 'x', { tonoOriginal: 'Ab' }, null, { email: 'u@x' }, { autor: 'otro' })`);
  igual(D().x.tonoOriginal, 'Ab', 'misma cuenta en otro dispositivo: lo corrige');
  const idb = P().find(p => p.campo === 'bpm').id; run(c, `resolverPedidoDato_(ig, '${idb}', 'admin@x', true)`);
  e = null; try { run(c, `editarDatos_(ig, 's', { bpm: 125 }, null, null, { autor: 'A1' })`); } catch (x) { e = x.code; }
  igual(e, 'admin', 'ya aprobado: no lo corrige');
}
// 11. v251: cada fila va al Word de su link "Abrir", no al título. Falla si se vuelve a unir solo por título.
{
  const c = motor(base());
  const L = (...t) => t.map(v => ({ t: 'pair', segs: [['C', v]] }));
  const songs = [
    { id: 'asc', titulo: 'Amor sin condición', fuente: 'Amor sin condición [F].docx', lineas: L('Antes de hablar cantaste sobre mí', 'Oh tu amor me envuelve me sostiene') },
    { id: 'de', titulo: 'Digno', fuente: 'Digno (Elevation) [C].docx', lineas: L('Cargaste Tú mi cruz', 'Mi vergüenza llevaste') },
    { id: 'de2', titulo: 'Digno', fuente: 'Digno (Elevation) [D].docx', lineas: L('Cargaste Tú mi cruz', 'Mi vergüenza llevaste') },
    { id: 'dm', titulo: 'Digno', fuente: 'Digno (Marcos Brunet) [E-A].docx', lineas: L('No tengo nada para ofrecer', 'nada que te pueda sorprender') },
    { id: 'lq', titulo: 'Lo único que quiero', fuente: 'Lo único que quiero [C].docx', lineas: L('Anhelo conocerte más', 'Vivir en santidad en intimidad') },
    { id: 'lq2', titulo: 'Lo único que quiero', fuente: 'Lo único que quiero [G].docx', lineas: L('Anhelo conocerte más', 'Vivir en santidad en intimidad') },
    { id: 'lqx', titulo: 'Lo único que quiero', fuente: 'Lo unico que quiero [G].docx', lineas: L('Lo único que quiero es cuando veas mi vida', 'Encuentres algo verdadero') },
  ];
  const ab = id => `=HYPERLINK("https://drive.google.com/file/d/${id}/view","Abrir")`;
  const rows = [
    ['Amor sin condición', 'Marco Barrientos', 'G', 144, '', '', ''],                                    // sin link: no se pega
    ['Amor sin condición', 'TWICE', '-', '-', '', 'Abrir', 'https://www.youtube.com/watch?v=5hC5nKr-yUY'],
    ['Digno', 'Marco Barrientos ft. Yvonne Muñoz y Marcos Brunet', 'E-A', 130, '', '', ''],
    ['Digno (Elevation)', 'Elevation Worship', 'Eb', 135, '', 'Abrir', ''],
    ['Lo único que quiero', 'Marco Barrientos ft. Marcela Gándara', 'A', 68, '', 'Abrir', ''],
  ], abrir = ['', ab('W_asc_000000000000000000'), '', ab('W_de_0000000000000000000'), ab('W_lq_0000000000000000000')];
  c.SONGS = songs; c.ROWS = rows; c.ABRIR = abrir;
  const r = run(c, `(() => { const P = filasPlanilla_(ROWS, { cT: 0, cI: 1, cK: 2, cB: 3, cL: 6 }, ABRIR, 4, w => ({ W_asc_000000000000000000: 'asc', W_de_0000000000000000000: 'de', W_lq_0000000000000000000: 'lq' })[w] || null);
    return unirPlanilla_(SONGS, P); })()`);
  const v = {}; r.songs.forEach(x => { v[x.id] = x; });
  igual([v.asc.interprete, v.asc.tonoOriginal || '', v.asc.bpm || null, v.asc.link], ['TWICE', '', null, 'https://www.youtube.com/watch?v=5hC5nKr-yUY'], 'link: Amor sin condición es la de TWICE, sin el tono ni el BPM de Marco Barrientos');
  igual([v.de.interprete, v.de2.interprete], ['Elevation Worship', 'Elevation Worship'], 'link: Digno (Elevation) y su otro tono');
  igual(v.dm.interprete || '', '', 'Digno (Marcos Brunet): sin fila, no toma la de "Digno"');
  igual([v.lq.interprete, v.lq2.interprete], ['Marco Barrientos ft. Marcela Gándara', 'Marco Barrientos ft. Marcela Gándara'], 'link: Lo único que quiero y su otro tono (misma letra)');
  igual(v.lqx.interprete || '', '', '"Lo unico que quiero [G]" (otra letra): no toma la fila');
  igual(r.rev.some(x => x.que === 'letra' && /Lo único/.test(x.titulo)), true, 'mismo título con letra distinta: a revisar');
}
// 12. v251: ✎ Intérprete. Un Usuario completa uno vacío: va a Revisiones (Datos cargados), queda en el historial; uno de la planilla, no lo cambia.
{
  const sh = base(), c = motor(sh), antes = JSON.stringify(sh.V);
  run(c, `editarDatos_(ig, 'x', { interprete: 'Grupo X' }, null, { email: 'u@x', nombre: 'U' })`);
  igual(JSON.parse(run(c, 'F["pedidos.json"]')).map(p => [p.tipo, p.campo, p.valor]), [['dato', 'interprete', 'Grupo X']], 'usuario: intérprete a Revisiones');
  igual(JSON.parse(run(c, 'F["datos-canciones.json"]')).x.cambios[0].campo, 'interprete', 'usuario: en el historial');
  igual(JSON.stringify(sh.V), antes, 'usuario: la planilla no cambia');
  let e = null; try { run(c, `editarDatos_(ig, 'e', { interprete: 'Otro' }, null, { email: 'u@x' })`); } catch (x) { e = x.code; }
  igual(e, 'admin', 'usuario: no cambia el intérprete que viene de la planilla');
}
console.log(ok + ' bien, ' + bad + ' fallas');
process.exit(bad ? 1 : 0);
