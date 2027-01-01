// Avisos del motor (motor/Avisos.js + verificarAdmin_ de Seguridad.js) sobre datos falsos, v236: los ven Dueño y
// Administrador, el Usuario no; leído por persona, guardado entre un pedido y otro; el leído viejo (global) es del
// Dueño; nunca se borra un aviso. Correr: node pruebas/avisos.test.cjs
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
vm.runInContext(`function avisarRevision_() {} function quienAviso_() { return ''; }   // v260 (revaviso.test.cjs)

  function apiError_(m, c) { const e = new Error(m); e.code = c; return e; }
  var F = {}; const ck_ = (ig, w) => ig.rootId + ':' + w;
  function cacheGet_() { return null; } function cachePut_() {} function cacheDel_() {} function cacheDel_() {}
  function datos_(ig) { return ig.rootId; }
  function leerJson_(d, n, def) { return F[d + '/' + n] ? JSON.parse(F[d + '/' + n]) : def; }
  function escribirJson_(d, n, v) { F[d + '/' + n] = JSON.stringify(v); }
  const GOOGLE_CLIENT_ID_ = 'cid'; const medir_ = (n, f) => f(), revisarPase_ = () => {}; var MEM_ = {};
  const LockService = { getScriptLock: () => ({ hasLock: () => false, tryLock: () => true, releaseLock() {} }) };
`, ctx);
for (const f of ['Seguridad', 'Sesiones', 'Perfiles', 'Avisos']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
const run = s => vm.runInContext(s, ctx);
ctx.A = { rootId: 'A', duenio: 'duenio@x', admins: ['admin@x'] };
run(`IG_PEDIDO_ = A`);
let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
// v364: cada pedido va con la llave de la cuenta (el token de Google solo sirve para entrar).
const llave = t => t && run(`crearSesion_(A, cuentaGoogle_(${JSON.stringify(t)}, 'cuenta'), '')`);
// Cada pedido arma todo de nuevo desde lo guardado (como el motor: Datos/avisos.json).
const pedidoAvisos = tok => run(`avisosPara_(A, verificarAdmin_(A, ${JSON.stringify(llave(tok))})).map(a => a.id + ':' + a.leido).join(',')`);
const pedidoLeidos = tok => run(`avisosLeidos_(A, verificarAdmin_(A, ${JSON.stringify(llave(tok))})).map(a => a.leido).join(',')`);
const rechaza = tok => { try { run(`verificarAdmin_(A, ${JSON.stringify(llave(tok))})`); return 'pasó'; } catch (e) { return e.code; } };

// Un aviso viejo, marcado leído con la regla de antes (global, del Dueño), y dos nuevos.
ctx.F['A/avisos.json'] = JSON.stringify([{ id: 'v', fecha: '2026-12-01T00:00:00Z', quien: 'admin@x', que: 'campo', leido: true }]);
run(`agregarAviso_(A, { quien: 'admin@x', que: 'letra', cancion: 'c1' }); agregarAviso_(A, { quien: 'admin@x', que: 'nombre', cancion: 'c2' })`);
const ids = JSON.parse(ctx.F['A/avisos.json']).map(a => a.id);
const como = v => ids.map((id, i) => id + ':' + v[i]).join(',');
eq('Dueño: el leído viejo es suyo', pedidoAvisos('g:duenio@x'), como([false, false, true]));
eq('Admin: el leído viejo no es suyo', pedidoAvisos('g:admin@x'), como([false, false, false]));
eq('Usuario rechazado', rechaza('g:usuario@x'), 'admin');
eq('Sin cuenta rechazado', rechaza(''), 'admin');
// Pedido 1: el Dueño marca leídos. Pedido 2 y 3: se lee otra vez.
eq('Dueño marca leídos', pedidoLeidos('g:DUENIO@x'), 'true,true,true');
eq('Dueño (otro pedido) sigue leído', pedidoAvisos('g:duenio@x'), como([true, true, true]));
eq('Admin no cambió', pedidoAvisos('g:admin@x'), como([false, false, false]));
eq('Admin marca leídos', pedidoLeidos('g:admin@x'), 'true,true,true');
eq('Admin (otro pedido) leído', pedidoAvisos('g:admin@x'), como([true, true, true]));
run(`agregarAviso_(A, { quien: 'admin@x', que: 'borro', cancion: 'c3' })`);
eq('Aviso nuevo: no leído para los dos', [pedidoAvisos('g:duenio@x').split(',')[0].split(':')[1], pedidoAvisos('g:admin@x').split(',')[0].split(':')[1]], ['false', 'false']);
eq('No se borró ninguno', JSON.parse(ctx.F['A/avisos.json']).length, 4);
eq('Los emails de quién leyó no salen al pedido', /leidos/.test(run(`JSON.stringify(avisosPara_(A, 'admin@x'))`)), false);
console.log(`avisos: ${ok} ok, ${bad} fallas`); if (bad) process.exit(1);
