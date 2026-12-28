// Sesiones del motor (motor/Sesiones.js + tokenInfo_ de Seguridad.js) sobre datos falsos: crear, usar, renovar,
// vencer (60 días sin usar y tope de 1 año), cerrar sesión, el Dueño cerrando la de otro, y que el token de Google
// siga sirviendo (transición). Correr: node pruebas/sesiones.test.cjs
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const M = require('path').join(__dirname, '..', 'motor') + '/';
let AHORA = Date.parse('2026-12-09T12:00:00Z');
const RealDate = Date;
class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [AHORA])); } static now() { return AHORA; } }
let lock = false, google = 0;
const ctx = {
  console, Date: FakeDate,
  CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {}, getAll: () => ({}), putAll() {} }) },
  LockService: { getScriptLock: () => ({ hasLock: () => lock, tryLock: () => (lock = true), releaseLock: () => { lock = false; } }) },
  Utilities: { computeDigest: (a, s) => [...crypto.createHash('sha256').update(String(s)).digest()].map(x => x > 127 ? x - 256 : x),
    DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, getUuid: () => crypto.randomUUID(),
    base64EncodeWebSafe: b => Buffer.from(b.map(x => (x + 256) % 256)).toString('base64url') },
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'cid' }) },
  // tokeninfo de Google, falso: "g:<email>" es un ID token válido de esa cuenta.
  UrlFetchApp: { fetch: u => { google++; const t = decodeURIComponent(u.split('id_token=')[1]);
    return t.startsWith('g:') ? { getResponseCode: () => 200, getContentText: () => JSON.stringify({ aud: 'cid', email_verified: 'true', email: t.slice(2), name: 'N', exp: AHORA / 1000 + 3600 }) }
      : { getResponseCode: () => 400 }; } },
};
vm.createContext(ctx);
vm.runInContext(`
  function apiError_(m, c) { const e = new Error(m); e.code = c; return e; }
  var F = {}; const ck_ = (ig, w) => ig.rootId + ':' + w;
  function cacheGet_() { return null; } function cachePut_() {} function cacheDel_() {} function cacheDel_() {}
  function datos_(ig) { return ig.rootId; }
  function leerJson_(d, n, def) { return F[d + '/' + n] ? JSON.parse(F[d + '/' + n]) : def; }
  function escribirJson_(d, n, v) { F[d + '/' + n] = JSON.stringify(v); }
  const GOOGLE_CLIENT_ID_ = 'cid'; function medir_(k, fn) { return fn(); }
  function personasFilas_() { return []; }   // v269: sin directores vinculados (Vinculos.js)
`, ctx);
for (const f of ['Seguridad', 'Sesiones', 'Perfiles', 'Invitaciones']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext("function revisarPase_() {} function pase_() { return ''; }", ctx);   // v340: el freno del pase se prueba en pase.test.cjs
const run = s => vm.runInContext(s, ctx);
const A = { rootId: 'A', duenio: 'duenio@x', admins: ['admin@x'] }, B = { rootId: 'B', duenio: 'otro@x' };
ctx.A = A; ctx.B = B;
let ok = 0, bad = 0;
const t = (n, fn, esperaError) => { try { const r = fn(); if (esperaError) { bad++; console.log('FALLA (no tiró)', n); } else ok++; return r; }
  catch (e) { if (esperaError && e.code === esperaError) ok++; else { bad++; console.log('FALLA', n, e.code, e.message); } } };
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, a, '≠', b); } };
const DIA = 864e5;
const pedido = ig => run(`IG_PEDIDO_ = ${ig.rootId}`);

// Crear
pedido(A);
const k1 = t('crear', () => run(`crearSesion_(A, { email: 'admin@x', nombre: 'Ana' }, 'Android · Chrome')`));
eq('formato de llave', /^s1\.[0-9a-f]{64}$/.test(k1), true);
eq('no guarda la llave', JSON.stringify(ctx.F).includes(k1), false);
ctx.k1 = k1;
eq('la llave da la cuenta', t('usar', () => run(`tokenInfo_(k1, 'cuenta')`)), { email: 'admin@x', nombre: 'Ana' });
eq('rol sale del registro (admin)', run(`rolDe_(A, verificarAdmin_(A, k1))`), 'admin');
t('no sirve en otra iglesia', () => { pedido(B); return run(`tokenInfo_(k1, 'cuenta')`); }, 'sesion');
pedido(A);
t('llave inventada', () => run(`tokenInfo_('s1.' + 'f'.repeat(64), 'cuenta')`), 'sesion');
t('llave falsa como admin da error de sesión', () => run(`verificarAdmin_(A, 's1.xx')`), 'sesion');

// v247: la versión de la app que hace el pedido queda en la sesión (cuando cambia) y sale en la lista del Dueño.
run(`var APP_V_ = 'v240'`); t('usar con v240', () => run(`tokenInfo_(k1, 'cuenta')`));
eq('versión anotada en la sesión', run(`sesionesLeer_(A)[0].v`), 'v240');
eq('la lista del Dueño trae la versión', run(`sesionesLista_(A)[0].v`), 'v240');
run(`APP_V_ = 'v247'`); t('usar con v247', () => run(`tokenInfo_(k1, 'cuenta')`));
eq('versión nueva anotada', run(`sesionesLeer_(A)[0].v`), 'v247');
run(`APP_V_ = ''`); t('usar sin versión (app vieja)', () => run(`tokenInfo_(k1, 'cuenta')`));
eq('sin versión no borra la anotada', run(`sesionesLeer_(A)[0].v`), 'v247');
run(`APP_V_ = 'v300'`); eq('sesión nueva con su versión', run(`(crearSesion_(A, { email: 'z@x' }, 'PC'), sesionesLeer_(A).find(x => x.email === 'z@x').v)`), 'v300');
run(`APP_V_ = ''; F['A/sesiones.json'] = JSON.stringify(leerJson_('A', 'sesiones.json', []).filter(x => x.email !== 'z@x'))`);

// Renovar: usar a los 50 días corre el vencimiento; a los 50+50 = 100 sigue viva.
AHORA += 50 * DIA; t('día 50', () => run(`tokenInfo_(k1)`));
eq('último uso renovado', run(`sesionesLeer_(A)[0].uso`), new RealDate(AHORA).toISOString());
AHORA += 50 * DIA; t('día 100 sigue', () => run(`tokenInfo_(k1)`));
// Vencer: 61 días sin usar.
AHORA += 61 * DIA; t('61 días sin usar', () => run(`tokenInfo_(k1)`), 'sesion');

// Tope de 1 año aunque se use todos los meses.
const k2 = run(`crearSesion_(A, { email: 'u@x', nombre: 'U' }, '')`); ctx.k2 = k2;
for (let i = 0; i < 12; i++) { AHORA += 30 * DIA; t('uso mensual ' + i, () => run(`tokenInfo_(k2)`)); }
AHORA += 10 * DIA; t('más de 1 año', () => run(`tokenInfo_(k2)`), 'sesion');
eq('las vencidas se limpian al guardar', run(`(crearSesion_(A, { email: 'z@x' }, ''), sesionesLeer_(A).length)`), 1);

// Cerrar sesión
const k3 = run(`crearSesion_(A, { email: 'u@x', nombre: 'U' }, 'iPhone')`); ctx.k3 = k3;
t('k3 anda', () => run(`tokenInfo_(k3)`));
t('salir', () => run(`cerrarSesion_(A, k3)`));
t('después de salir no anda', () => run(`tokenInfo_(k3)`), 'sesion');
t('salir dos veces no falla', () => run(`cerrarSesion_(A, k3)`));

// Dueño cierra la de otro
const kd = run(`crearSesion_(A, { email: 'duenio@x', nombre: 'D' }, '')`), ku = run(`crearSesion_(A, { email: 'u@x', nombre: 'U' }, '')`);
ctx.kd = kd; ctx.ku = ku;
const lista = run(`sesionesLista_(A)`);
eq('lista sin llaves ni hashes completos', JSON.stringify(lista).includes(ku) || lista.some(s => s.h), false);
t('usuario no puede listar', () => run(`verificarDuenio_(A, ku)`), 'duenio');
eq('el dueño sí', run(`verificarDuenio_(A, kd)`), 'duenio@x');
const sidU = lista.find(s => s.email === 'u@x').sid; ctx.sidU = sidU;
t('cerrar la de otro', () => run(`cerrarSesionDe_(A, sidU)`));
t('la del otro ya no anda', () => run(`tokenInfo_(ku)`), 'sesion');
t('la del dueño sigue', () => run(`tokenInfo_(kd)`));
t('sid inválido', () => run(`cerrarSesionDe_(A, 'x')`), 'formato');

// Admin quitado: la llave sigue, pero el rol baja en el próximo pedido.
const ka = run(`crearSesion_(A, { email: 'admin@x' }, '')`); ctx.ka = ka;
A.admins = [];
t('admin quitado ya no es admin', () => run(`verificarAdmin_(A, ka)`), 'admin');

// Transición: el token de Google sigue sirviendo (antes del corte del 25-12-2026).
AHORA = Date.parse('2026-12-09T12:00:00Z');
eq('token de Google', run(`tokenInfo_('g:vieja@x', 'cuenta').email`), 'vieja@x');
t('token de Google inválido', () => run(`tokenInfo_('malo', 'cuenta')`), 'cuenta');
const g0 = google; run(`tokenInfo_(kd)`); eq('la llave no llama a Google', google, g0);
// Corte: desde el 25-12-2026 (hora de Argentina) el token de Google directo no sirve; para entrar, sí.
const guardado = AHORA;
AHORA = Date.parse('2026-12-24T23:59:00-03:00'); eq('24-12 a la noche todavía sirve', run(`tokenInfo_('g:tarde@x', 'cuenta').email`), 'tarde@x');
AHORA = Date.parse('2026-12-25T00:00:00-03:00'); t('25-12 ya no sirve', () => run(`tokenInfo_('g:tarde2@x', 'cuenta')`), 'sesion');
eq('para entrar Google sigue sirviendo', run(`cuentaGoogle_('g:nueva@x', 'cuenta').email`), 'nueva@x');
const kn = run(`crearSesion_(A, { email: 'nueva@x' }, '')`); ctx.kn = kn;
eq('y la llave anda después del corte', run(`tokenInfo_(kn).email`), 'nueva@x');
eq('sid de entrar = sid de la lista', run(`sesionesLista_(A).some(s => s.sid === hashLlave_(kn).slice(0, 12))`), true);
AHORA = guardado;

// Perfil (fase 3, Perfiles.js): guardar, leer, validar y que el nombre se use en listas y en lo anotado.
ctx.IG = A;
eq('sin perfil: nombre de Google', run(`perfilDe_(A, 'u@x', 'Juan G')`), { nombre: 'Juan G', instrumentos: [], disponible: true, noSoy: [], pidio: [] });
eq('guardar', run(`guardarPerfil_(A, 'U@x', 'Juan G', { nombre: '  Juanchi  ', instrumentos: ['Bajo', 'Voz', 'Bajo'] })`), { nombre: 'Juanchi', instrumentos: ['Voz', 'Bajo'], disponible: true, noSoy: [], pidio: [] });
eq('leer', run(`perfilDe_(A, 'u@x', 'Juan G')`), { nombre: 'Juanchi', instrumentos: ['Voz', 'Bajo'], disponible: true, noSoy: [], pidio: [] });
eq('otra iglesia no lo ve', run(`perfilDe_(B, 'u@x', 'Juan G').nombre`), 'Juan G');
t('instrumento inválido', () => run(`guardarPerfil_(A, 'u@x', 'J', { instrumentos: ['Ukelele'] })`), 'formato');
t('nombre largo', () => run(`guardarPerfil_(A, 'u@x', 'J', { nombre: 'x'.repeat(41) })`), 'formato');
eq('sigue el de antes', run(`perfilDe_(A, 'u@x', 'Juan G').nombre`), 'Juanchi');
eq('listas con el nombre del perfil', run(`conNombres_(A, [{ email: 'u@x', nombre: 'Juan G' }, { quien: 'u@x' }, { email: 'z@x', nombre: 'Z' }]).map(x => x.nombre)`), ['Juanchi', undefined, 'Z']);
eq('por quien', run(`conNombres_(A, [{ quien: 'u@x' }], 'quien')[0].nombre`), 'Juanchi');
run(`IG_PEDIDO_ = A`); const kp = run(`crearSesion_(A, { email: 'u@x', nombre: 'Juan G' }, '')`); ctx.kp = kp;
eq('lo anotado lleva el nombre del perfil', run(`verificarCuenta_(kp).nombre`), 'Juanchi');
eq('sesiones abiertas con el nombre del perfil', run(`sesionesLista_(A).find(s => s.email === 'u@x').nombre`), 'Juanchi');
eq('nombre vacío vuelve al de Google', run(`guardarPerfil_(A, 'u@x', 'Juan G', { nombre: '', instrumentos: ['Voz'] })`), { nombre: 'Juan G', instrumentos: ['Voz'], disponible: true, noSoy: [], pidio: [] });
eq('y deja de reemplazar', run(`verificarCuenta_(kp).nombre`), 'Juan G');
eq('el rol no cambia', run(`rolDe_(A, 'u@x')`), 'usuario');

console.log(`sesiones: ${ok} ok, ${bad} fallas`);
process.exit(bad ? 1 : 0);
