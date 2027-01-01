// Común a invitaciones.test.cjs, perfil-obligatorio.test.cjs y avisos-union.test.cjs (v281): el código real del motor
// (Api, Invitaciones, Perfiles, Banda, Vinculos, Push) sobre datos falsos. Cada pedido pasa por doPost con la caché vacía
// (otra ejecución). "g:<email>" es una cuenta verificada; Cuentas, reuniones y FCM son falsos.
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const M = require('path').join(__dirname, '..', 'motor') + '/';
module.exports = function armar() {
  const PROPS = {};   // Propiedades del script (v304: las invitaciones recién creadas y el secreto de los tokens)
  const ctx = { console, PROPS, LockService: { getScriptLock: () => ({ hasLock: () => false, tryLock: () => true, releaseLock() {} }) }, PropertiesService: { getUserProperties: () => ({ setProperty() {} }), getScriptProperties: () => ({ getProperty: k => PROPS[k] || null, setProperty: (k, v) => { PROPS[k] = v; }, deleteProperty: k => { delete PROPS[k]; } }) }, Utilities: { computeHmacSha256Signature: (v, k) => [...crypto.createHmac('sha256', k).update(v).digest()].map(x => x > 127 ? x - 256 : x), getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
    computeDigest: (a, s) => [...crypto.createHash('sha256').update(String(s)).digest()].map(x => x > 127 ? x - 256 : x),
    formatDate: () => ctx.HOY } , Session: { getScriptTimeZone: () => 'America/Argentina/Buenos_Aires' }, HOY: '2026-12-23' };
  vm.createContext(ctx);
  vm.runInContext(`
    var F = {}, CACHE = {}, CUENTAS = [], REUS = [], ENVIOS = [], IG_PEDIDO_ = null;
    const ck_ = (ig, w) => ig.rootId + ':' + w;
    function cacheGet_(k) { return CACHE[k] ? JSON.parse(CACHE[k]) : null; } function cachePut_(k, v) { CACHE[k] = JSON.stringify(v); } function cacheDel_(k) { delete CACHE[k]; }
    function datos_(ig) { return ig.rootId; }
    function leerJson_(d, n, def) { return F[d + '/' + n] ? JSON.parse(F[d + '/' + n]) : def; }
    function escribirJson_(d, n, v) { F[d + '/' + n] = JSON.stringify(v); }
    var ContentService = { MimeType: { JSON: 1 }, createTextOutput: s => ({ s, setMimeType() { return this; } }) };
    const IG = { rootId: 'A', duenio: 'duenio@x', admins: ['admin@x'], prueba: true };
    function iglesia_() { return IG; }
    function cuentaSinPerfil_(t) { if (!/^g:/.test(t || '')) throw apiError_('Esta acción necesita ingresar con Google.', 'cuenta'); return { email: t.slice(2), nombre: t.slice(2, 3).toUpperCase() + t.slice(3).split('@')[0] }; }
    function verificarCuenta_(t) { return conPerfil_(IG, cuentaSinPerfil_(t)); }
    function cuentaGoogle_(t) { return cuentaSinPerfil_(t); }
    function datosCanciones_(ig) { return leerJson_(ig.rootId, 'datos-canciones.json', {}); } function duenioDe_(ig) { return ig.duenio; }
    function rolDe_(ig, e) { return e === ig.duenio ? 'duenio' : ig.admins.includes(e) ? 'admin' : 'usuario'; }
    function verificarAdmin_(ig, t) { const e = cuentaSinPerfil_(t).email, r = rolDe_(ig, e); if (r !== 'duenio' && r !== 'admin') throw apiError_('No es admin.', 'admin'); return e; }
    function verificarDuenio_(ig, t) { const e = cuentaSinPerfil_(t).email; if (rolDe_(ig, e) !== 'duenio') throw apiError_('Solo el dueño del cancionero puede hacer esto.', 'duenio'); return e; }
    function conLock_(fn) { return fn(); } function precargar_() {} function juntar_(d, fn) { return fn(); } function cuentaAnotada_(ig, e) { return CUENTAS.includes(e); }
    var CacheService = { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) };
    function esLlave_() { return false; } function crearSesion_() { return 's1.llave'; } function hashLlave_() { return 'abcdef0123456789'; }
    function anotarCuenta_(ig, email) { if (CUENTAS.includes(email)) return false; CUENTAS.push(email); return true; }
    function filasCuentas_() { return CUENTAS.map(email => ({ email, nombre: email.slice(0, 1).toUpperCase() + email.slice(1).split('@')[0] })); }
    function reunionesTodas_() { return JSON.parse(JSON.stringify(REUS)); }
    function reuniones_() { return reunionesTodas_().filter(r => !r.borrada); }
    function guardarReunion_(ig, r) { const i = REUS.findIndex(x => x.id === r.id); REUS[i] = JSON.parse(JSON.stringify(r)); }
    function personasFilas_() { return []; } function renombrarDirector_() {}
    function autorizar_() { throw apiError_('Clave incorrecta.', 'clave'); }
    function enviarPush_(ig, msgs) { msgs.forEach(m => ENVIOS.push(JSON.parse(JSON.stringify(m)))); return msgs.length; }
  `, ctx);
  for (const f of ['Api', 'Invitaciones', 'Perfiles', 'Banda', 'Links', 'Vinculos', 'Push']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
  // v290: editarReunion anota en el historial con anotarAdmin_ (el de verdad).
  vm.runInContext(fs.readFileSync(M + 'Seguridad.js', 'utf8').match(/function anotarAdmin_[\s\S]*?\r?\n}\r?\n/)[0], ctx);
  // Push.js trae su enviarPush_ (FCM): se vuelve al falso.
  vm.runInContext(`function parecidos_() { return []; } function enviarPush_(ig, msgs) { msgs.forEach(m => ENVIOS.push(JSON.parse(JSON.stringify(m)))); return msgs.length; }`, ctx);
  const run = s => vm.runInContext(s, ctx);
  const pedido = (quien, a, b = {}) => { run('CACHE = {}'); ctx.__b = JSON.stringify(Object.assign({ a }, quien ? { idToken: 'g:' + quien } : {}, b));
    const r = JSON.parse(run('doPost({ postData: { contents: __b } }).s')); return r.ok ? r.data : { error: r.error, code: r.code }; };
  let ok = 0, bad = 0;
  const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
  const fin = nombre => { console.log(`${nombre}: ${ok} bien, ${bad} mal`); if (bad) process.exit(1); };
  // Cuenta que ya entró con el perfil completo.
  const conPerfil = (email, nombre, inst = ['Voz']) => { pedido(email, 'entrar'); return pedido(email, 'guardarPerfil', { nombre, instrumentos: inst }); };
  return { ctx, run, pedido, eq, fin, conPerfil, envios: () => run('JSON.parse(JSON.stringify(ENVIOS))'), limpiarEnvios: () => run('ENVIOS = []') };
};
