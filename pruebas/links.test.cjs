const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const M = require('path').join(__dirname, '..', 'motor') + '/';
const files = {};
const ctx = {
  console,
  CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {}, getAll: () => ({}), putAll() {}, removeAll() {} }) },
  Utilities: { computeDigest: (a, s) => [...crypto.createHash('sha256').update(s).digest()].map(x => x > 127 ? x - 256 : x),
    DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 } },
};
vm.createContext(ctx);
for (const f of ['Store', 'Links', 'Borrar', 'Planilla']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(M + 'Editar.js', 'utf8').match(/const DE_CAMPO_ = [\s\S]*?\n}\r?\n/)[0] + 'var ENVIOS = []; function enviarPush_(ig, m) { m.forEach(x => ENVIOS.push([x.email, x.tipo, x.body])); }', ctx);   // v353
vm.runInContext(`function avisarRevision_() {} function quienAviso_() { return ''; }   // v260 (revaviso.test.cjs)

  function apiError_(m, c) { const e = new Error(m); e.code = c; return e; }

  function datos_() { return 'D'; }
  function leerJson_(d, n, def) { return F[n] ? JSON.parse(F[n]) : def; }
  function escribirJson_(d, n, v) { F[n] = JSON.stringify(v); }
  var F = {};
  function cancionero_() { return [{ id: 's1', titulo: 'Roca firme', interprete: 'X' }, { id: 's2', titulo: 'Otra', fuente: 'Otra.docx' }]; }
  function datosPlanilla_() { return { t: { otra: { l: 'https://youtu.be/AAAAAAAAAAA' } }, f: [] }; }

  function rolDe_(ig, e) { return e === 'admin@x' ? 'admin' : 'usuario'; }
  function agregarAviso_() {} function medir_(k, fn) { return fn(); }
`, ctx);
const run = s => vm.runInContext(s, ctx);
const ig = {}; ctx.ig = ig;
let ok = 0, bad = 0;
const t = (n, fn, esperaError) => { try { const r = fn(); if (esperaError) { bad++; console.log('FALLA (no tiró)', n); } else { ok++; } return r; }
  catch (e) { if (esperaError && e.code === esperaError) ok++; else { bad++; console.log('FALLA', n, e.code, e.message); } } };
const C = { email: 'carlitos@x', nombre: 'Carlitos' }, P = { email: 'pedrito@x', nombre: 'Pedrito' }, A = { email: 'admin@x', nombre: 'Admin' };
ctx.C = C; ctx.P = P; ctx.A = A;
const Y1 = 'https://youtu.be/dQw4w9WgXcQ', Y2 = 'https://youtu.be/BBBBBBBBBBB';
ctx.Y1 = Y1; ctx.Y2 = Y2;
t('sin cuenta no agrega', () => run(`editarDatos_(ig, 's1', { link: Y1 }, null, null)`), 'cuenta');
t('link inválido', () => run(`editarDatos_(ig, 's1', { link: 'https://google.com' }, null, C)`), 'formato');
let s = t('carlitos agrega', () => run(`editarDatos_(ig, 's1', { link: Y1 }, null, C)`));
// v366: de quién es cada link no va en la canción (se lee sin cuenta): solo lo sabe esa cuenta.
const mios = e => JSON.stringify(run(`misLinks_(ig, '${e}@x')`)), dueno = (n, e, x) => { if (mios(e) === JSON.stringify(x)) ok++; else { bad++; console.log('FALLA', n, mios(e)); } };
const privada = (n, s) => { if (/carlitos|pedrito|@|linkDe|quien/i.test(JSON.stringify(s))) { bad++; console.log('FALLA dato personal', n, s); } else ok++; };
if (s.link !== Y1 || s.datosCambios.length !== 1) { bad++; console.log('FALLA link', s); } privada('agregar', s); dueno('carlitos tiene el suyo', 'carlitos', ['s1|link']); dueno('pedrito, ninguno', 'pedrito', []);
t('pedrito no cambia', () => run(`editarDatos_(ig, 's1', { link: Y2 }, null, P)`), 'ajeno');
t('pedrito no borra', () => run(`editarDatos_(ig, 's1', { link: '' }, null, P)`), 'ajeno');
t('carlitos cambia', () => run(`editarDatos_(ig, 's1', { link: Y2 }, null, C)`));
t('carlitos vuelve', () => run(`editarDatos_(ig, 's1', { link: Y1 }, null, C)`));
let r = t('pedrito pide', () => run(`pedirCambioLink_(ig, 's1', 'link', Y2, P, 'el bueno')`));
if (!r || !r.aDuenio) { bad++; console.log('FALLA aDuenio', r); }
r = t('pedrito pide de nuevo', () => run(`pedirCambioLink_(ig, 's1', 'link', Y2, P, '')`)); if (!r.ya) { bad++; console.log('FALLA ya'); }
t('carlitos no se pide a sí mismo', () => run(`pedirCambioLink_(ig, 's1', 'link', Y2, C, '')`), 'propio');
const mis = t('carlitos ve el pedido', () => run(`misPedidosLink_(ig, 'carlitos@x')`));
if (mis.length !== 1 || mis[0].nombre !== 'Pedrito' || 'quien' in mis[0]) { bad++; console.log('FALLA mis', mis); }
t('pedrito no ve pedidos ajenos', () => { if (run(`misPedidosLink_(ig, 'pedrito@x')`).length) throw new Error('ve'); });
ctx.pid = mis[0].id;
t('otro no resuelve', () => run(`resolverPedidoLink_(ig, pid, { email: 'otro@x' }, true)`), 'admin');
r = t('carlitos acepta', () => run(`resolverPedidoLink_(ig, pid, C, true)`));
if (r.cancion.link !== Y2 ) { bad++; console.log('FALLA aceptar', r.cancion); } privada('aceptar', r.cancion); dueno('ahora es de pedrito', 'pedrito', ['s1|link']); dueno('y no de carlitos', 'carlitos', []);
t('ahora carlitos no puede', () => run(`editarDatos_(ig, 's1', { link: Y1 }, null, C)`), 'ajeno');
t('admin sí puede', () => run(`editarDatos_(ig, 's1', { link: Y1 }, 'admin@x', A)`));
// link de la planilla, sin dueño: solo admins
t('planilla: pedrito no cambia', () => run(`editarDatos_(ig, 's2', { link: Y2 }, null, P)`), 'ajeno');
r = t('planilla: pedrito pide', () => run(`pedirCambioLink_(ig, 's2', 'link', Y2, P, '')`)); if (r.aDuenio) { bad++; console.log('FALLA aDuenio planilla'); }
ctx.pid2 = JSON.parse(run('F["pedidos.json"]')).find(p => p.cancion === 's2').id;
t('planilla: carlitos no resuelve', () => run(`resolverPedidoLink_(ig, pid2, C, true)`), 'admin');
r = t('planilla: admin acepta', () => run(`resolverPedidoLink_(ig, pid2, A, true)`));
if (r.cancion.link !== Y2) { bad++; console.log('FALLA planilla aceptar', r.cancion); }
// otros datos siguen igual
t('bpm vacío lo completa cualquiera', () => run(`editarDatos_(ig, 's1', { bpm: 100 }, null, null)`));
t('bpm con valor: no admin', () => run(`editarDatos_(ig, 's1', { bpm: 90 }, null, P)`), 'admin');
// Planilla sin columna Confianza y en otro orden (05-12-2026): se lee por encabezado y el BPM cuenta siempre.
{
  const c2 = { console, CacheService: ctx.CacheService }; vm.createContext(c2);
  vm.runInContext(fs.readFileSync(M + 'Store.js', 'utf8'), c2, { filename: 'Store' });
  c2.V = [['Ver tonos de:', 'Benito'], [], ['Link', 'Canción', 'BPM', 'Intérprete', 'Tono original'],
    ['https://youtu.be/AAAAAAAAAAA https://open.spotify.com/track/0xty6YeLPRkjvfeCyvwtnn', 'Glorioso Día', 110, 'Passion Music', 'D'],
    ['', 'Este es mi deseo', 70, 'Claudio Freidzon', 'G'], ['https://youtu.be/BBBBBBBBBBB', 'Este es mi deseo', '-', 'Andrea Francisco', 'C#'],
    ['', 'Digno es el Señor', 80, 'Vino Nuevo', 'A'], ['https://youtu.be/CCCCCCCCCCC', 'Digno es el Señor', '-', '-', '-']];
  vm.runInContext(`function planilla_() { return { getSheetByName: () => ({ getLastRow: () => 4, getDataRange: () => ({ getValues: () => V }) }) }; }
    function medir_(k, fn) { return fn(); }`, c2);
  const P = vm.runInContext(`datosPlanilla_({}, true)`, c2), g = P.t['glorioso dia'] || {};
  if (g.b === 110 && g.i === 'Passion Music' && g.t === 'D' && g.l && g.sp) ok++; else { bad++; console.log('FALLA planilla por encabezado', P); }
  // Varias filas, un Word: otro intérprete = otra versión; sin intérprete = la misma (completa el link).
  const d = P.t['digno es el senor'], e = P.t['este es mi deseo'];
  if (d.i === 'Vino Nuevo' && d.l && !d.otras && e.i === 'Claudio Freidzon' && e.otras.length === 1 && e.otras[0].i === 'Andrea Francisco' && e.otras[0].t === 'C#') ok++;
  else { bad++; console.log('FALLA filas repetidas', JSON.stringify([d, e])); }
  const S = vm.runInContext(`conPlanilla_([{ id: 'e', titulo: 'Este es mi deseo', fuente: 'Este es mi deseo [G].docx', interprete: 'Hillsong' }], ${JSON.stringify(P)})`, c2)[0];
  if (S.interprete === 'Claudio Freidzon' && S.versiones.length === 1 && S.versiones[0].interprete === 'Andrea Francisco' && S.versiones[0].link) ok++;
  else { bad++; console.log('FALLA versiones del Word', S); }
}
console.log(ok + ' bien, ' + bad + ' fallas');
