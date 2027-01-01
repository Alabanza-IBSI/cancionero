// Banda de cada reunión (motor/Banda.js, fase 4) sobre datos falsos: validar, cuentas con id opaco, perfil, sin emails
// hacia la app, y lo que usan las fases 5 (quién está) y 7 (qué toca). Correr: node pruebas/banda.test.cjs
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const M = require('path').join(__dirname, '..', 'motor') + '/';
const ctx = { console, PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'secreto de prueba' }) },
  Utilities: { computeDigest: (a, s) => [...crypto.createHash('sha256').update(String(s)).digest()].map(x => x > 127 ? x - 256 : x), DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 } } };
vm.createContext(ctx);
vm.runInContext(`
  function apiError_(m, c) { const e = new Error(m); e.code = c; return e; }
  var F = {}; const ck_ = (ig, w) => ig.rootId + ':' + w;
  function cacheGet_() { return null; } function cachePut_() {} function cacheDel_() {}
  function datos_(ig) { return ig.rootId; }
  function leerJson_(d, n, def) { return F[d + '/' + n] ? JSON.parse(F[d + '/' + n]) : def; }
  function escribirJson_(d, n, v) { F[d + '/' + n] = JSON.stringify(v); }
  const sinAcentos_ = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  function duenioDe_(ig) { return ig.duenio; }
  var FILAS = { A: [{ email: 'ana@x', nombre: 'Ana G' }, { email: 'beto@x', nombre: 'Beto' }], B: [{ email: 'ana@x', nombre: 'Ana G' }] };
  function filasCuentas_(ig) { return FILAS[ig.rootId] || []; }
`, ctx);
for (const f of ['Perfiles', 'Banda']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(M + 'Store.js', 'utf8').match(/const conPrivadas_ = [\s\S]*?function versiones_.*\r?\n/)[0], ctx);
const run = s => vm.runInContext(s, ctx);
const A = { rootId: 'A', duenio: 'duenio@x', admins: ['admin@x'] }, B = { rootId: 'B', duenio: 'otro@x' };
ctx.A = A; ctx.B = B;
let ok = 0, bad = 0;
const t = (n, fn, err) => { try { fn(); if (err) { bad++; console.log('FALLA (no tiró)', n); } else ok++; } catch (e) { if (err && e.code === err) ok++; else { bad++; console.log('FALLA', n, e.code, e.message); } } };
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };

run(`guardarPerfil_(A, 'ana@x', 'Ana G', { nombre: 'Anita', instrumentos: ['Voz', 'Piano'] })`);
eq('v292: sin completar el perfil no se ofrece (tampoco dueño ni admin)', run(`opcionesBanda_(A)`).map(x => x.nombre), ['Anita']);
run(`guardarPerfil_(A, 'beto@x', 'Beto', { nombre: '', instrumentos: ['Bajo'] }); guardarPerfil_(A, 'admin@x', 'admin', { nombre: '', instrumentos: ['Voz'] }); guardarPerfil_(B, 'ana@x', 'Ana G', { nombre: '', instrumentos: ['Voz'] })`);
const O = run(`opcionesBanda_(A, true)`);
eq('opciones: cuentas, dueño y admins, por nombre', O.map(x => x.nombre), ['admin', 'Anita', 'Beto']);
// v292: dos que se llaman igual (sin mirar tildes ni mayúsculas): el email, solo a Dueño y Admins
run(`FILAS.D = [{ email: 'mari@x', nombre: 'Mariela Perez' }, { email: 'mary@x', nombre: 'mariela pérez' }, { email: 'ana@x', nombre: 'Ana' }, { email: 'inc@x', nombre: 'Ana' }]`);
ctx.D = { rootId: 'D', duenio: 'mari@x' }; run(`['mari@x', 'mary@x', 'ana@x'].forEach((e, i) => guardarPerfil_(D, e, FILAS.D[i].nombre, { nombre: '', instrumentos: ['Voz'] }))`);
eq('mismo nombre: con email para Dueño/Admin', run(`opcionesBanda_(D, true)`).map(x => x.email || ''), ['', 'mari@x', 'mary@x']);
eq('mismo nombre: sin email para los demás', JSON.stringify(run(`opcionesBanda_(D)`)).includes('@'), false);
eq('opciones sin emails', JSON.stringify(O).includes('@'), false);
eq('opciones con el perfil', O.find(x => x.nombre === 'Anita').instrumentos, ['Voz', 'Piano']);
const cAna = O.find(x => x.nombre === 'Anita').c, cBeto = O.find(x => x.nombre === 'Beto').c;
eq('id opaco', /^k[0-9a-f]{12}$/.test(cAna), true);
eq('id distinto en otra iglesia', run(`opcionesBanda_(B)`).find(x => x.nombre === 'Ana G').c !== cAna, true);
ctx.cAna = cAna; ctx.cBeto = cBeto;

let b = run(`limpiarBanda_(A, [{ c: cAna, n: 'Anita', i: ['Piano', 'Voz', 'Ukelele'] }, { n: '  Juan   Pérez ', i: ['Bajo'] }, { c: cBeto, i: [] }, { c: cAna, i: ['Saxo'] }], [])`);
eq('banda limpia (orden de la lista, sin repetidos ni inventados)', b.map(x => [x.n, x.i]), [['Anita', ['Voz', 'Piano', 'Saxo']], ['Juan Pérez', ['Bajo']], ['Beto', []]]);
eq('guarda el email en el motor', b.map(x => x.e || ''), ['ana@x', '', 'beto@x']);
t('cuenta que no existe', () => run(`limpiarBanda_(A, [{ c: 'ffffffffffff' }], [])`), 'formato');
t('nombre vacío sin cuenta', () => run(`limpiarBanda_(A, [{ n: ' ' }], [])`), 'formato');
t('nombre largo', () => run(`limpiarBanda_(A, [{ n: 'x'.repeat(41) }], [])`), 'formato');
t('demasiadas personas', () => run(`limpiarBanda_(A, Array.from({ length: 41 }, (_, k) => ({ n: 'P' + k })), [])`), 'formato');
t('no es lista', () => run(`limpiarBanda_(A, 'x', [])`), 'formato');

// Cambiar el instrumento en la reunión no toca el perfil
ctx.b = b;
const b2 = run(`limpiarBanda_(A, [{ c: cAna, n: 'Anita', i: ['Teclado'] }], b)`);
eq('instrumento solo en la reunión', b2[0].i, ['Teclado']);
eq('el perfil no cambia', run(`perfilDe_(A, 'ana@x', 'Ana G').instrumentos`), ['Voz', 'Piano']);
// Reemplazar a alguien agregado por nombre por su cuenta
const b3 = run(`limpiarBanda_(A, [{ n: 'Juan Pérez', i: ['Bajo'] }].map(x => Object.assign(x, { c: cBeto, n: '' })), b)`);
eq('nombre reemplazado por la cuenta', [b3[0].n, b3[0].e, b3[0].i], ['Beto', 'beto@x', ['Bajo']]);

// Lo que ve la app y las fases 5 y 7
const r = { id: 'r1', nombre: 'Domingo', fecha: '2026-12-13', director: 'Ana', canciones: [], banda: b };
ctx.r = r;
const pub = run(`publica_(r)`);
eq('la app ve la banda sin emails', JSON.stringify(pub.banda).includes('@'), false);
eq('la app ve n, c, i', pub.banda[1], { n: 'Juan Pérez', c: '', i: ['Bajo'] });
eq('reunión vieja sin banda', 'banda' in run(`publica_({ id: 'v', canciones: [] })`), false);
eq('fase 5: cuentas en la reunión', run(`cuentasEnReunion_(r)`), ['ana@x', 'beto@x']);
eq('fase 5: sin banda, nadie', run(`cuentasEnReunion_({})`), []);
eq('fase 7: instrumento por email', run(`instrumentosEn_(r, 'ANA@x')`), ['Voz', 'Piano', 'Saxo']);
eq('fase 7: sin cuenta, por nombre', run(`instrumentosEn_(r, 'juan pérez')`), ['Bajo']);
eq('fase 7: no está', run(`instrumentosEn_(r, 'nadie@x')`), null);

console.log(`banda: ${ok} ok, ${bad} fallas`);
process.exit(bad ? 1 : 0);
