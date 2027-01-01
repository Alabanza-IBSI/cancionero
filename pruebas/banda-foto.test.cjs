// v286: foto de la banda al registrar (motor/Store.js fotoBanda_, columna "banda registrada (JSON)"), por doPost y cada
// pedido por separado. Registrar (anotarPasadas_) → la foto queda con nombre visible e instrumentos; renombrar después a un
// integrante (perfil) o cambiar la banda → la foto no cambia. Reuniones ya registradas sin foto: una sola vez la toman
// de la banda de hoy, con respaldo antes. Mi registro: "dirigio" y "toco" (por cuenta aunque haya cambiado de nombre, o
// por nombre sin cuenta); un Usuario no puede pedir el de otro, el Dueño sí. Correr: node pruebas/banda-foto.test.cjs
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

const reu = (id, fecha, nombre, director, canciones, banda, reg) => [id, nombre, fecha, director, 's:h', JSON.stringify(canciones), '', reg ? 'sí' : '', '', '[]', banda ? JSON.stringify(banda) : '', '', ''];
const H = {
  Personas: new Hoja([['Nombre', 'borrada', 'cuenta'], ['Feli', '', 'flo@x.com'], ['Benito', '', 'cam@x.com'], ['Magui'], ['Igor', '', 'adm@x.com']]),
  // Registro: canciones cargadas (a, b, "Way Maker" por título), una de antes de la app (Cordero), versión distinta por paréntesis,
  // modulación, tono vacío, "quién" con otra escritura (FELI) y filas de otros.
  Registro: new Hoja([['Fecha', 'Canción', 'Tono', 'Quién', 'Origen']]),
  Reuniones: new Hoja([['id', 'nombre', 'fecha', 'director', 'clave', 'canciones', 'borrada', 'registrada', 'actualizada', 'historial', 'banda', 'playlist', 'banda registrada'],
    // r1: pasada sin registrar (se registra sola). Feli dirige y toca; Benito con cuenta; Magui sin cuenta.
    reu('r1', '2026-12-20', 'Navidad', 'Feli', [{ id: 'a', tono: 'G', quien: 'Feli' }], [{ n: 'Feli', c: '__flo', e: 'flo@x.com', i: ['Voz'] }, { n: 'Beni', c: '__cam', e: 'cam@x.com', i: ['Piano', 'Voz'] }, { n: 'Magui', c: '', i: ['Bajo'] }]),
    // r2: ya registrada antes de v286, sin foto: la toma una vez de la banda de hoy.
    reu('r2', '2026-11-01', 'Vieja', 'Benito', [{ id: 'a', tono: 'A', quien: 'Benito' }], [{ n: 'Feli', c: '__flo', e: 'flo@x.com', i: ['Guitarra acústica'] }], true),
    // r3: ya registrada sin banda.
    reu('r3', '2026-10-01', 'Sin banda', 'Benito', [{ id: 'a', tono: 'A', quien: 'Benito' }], null, true),
    // r4: futura (no se registra, no cuenta como tocada).
    reu('r4', '2027-01-10', 'Futura', 'Benito', [{ id: 'a', tono: 'A', quien: 'Benito' }], [{ n: 'Feli', c: '__flo', e: 'flo@x.com', i: ['Voz'] }])]),
  Cuentas: new Hoja([['email', 'nombre', 'primera vez', 'última vez', 'canciones cargadas'],
    ['due@x.com', 'Dueño', '', '', 0], ['adm@x.com', 'Igor', '', '', 0], ['flo@x.com', 'Feli', '', '', 0], ['cam@x.com', 'Benito', '', '', 0],
    ['mag@x.com', 'Magdalena', '', '', 0], ['nad@x.com', 'Zoe', '', '', 0]]),
};
const JS = {}, respaldos = [], avisos = [], COPIAS = [], PROPS = {};
const carpeta = { getId: () => 'D', getFilesByName: n => { let u = false; return { hasNext: () => !u && n in JS, next: () => { u = true; return { getBlob: () => ({ getDataAsString: () => JS[n] }), setContent: s => { JS[n] = s; } }; } }; },
  createFile: (n, s) => { JS[n] = s; } };
const TOK = { due: 'due@x.com', adm: 'adm@x.com', flo: 'flo@x.com', cam: 'cam@x.com', mag: 'mag@x.com', nad: 'nad@x.com' };
const NOMBRE_G = { 'due@x.com': 'Dueño', 'adm@x.com': 'Igor', 'flo@x.com': 'Feli', 'cam@x.com': 'Benito', 'mag@x.com': 'Magdalena', 'nad@x.com': 'Zoe' };
const ctx = { console, Date, JSON, Math,
  PropertiesService: { getUserProperties: () => ({ setProperty() {} }), getScriptProperties: () => ({ getProperty: k => PROPS[k] || null, setProperty: (k, v) => { PROPS[k] = v; }, deleteProperty: k => { delete PROPS[k]; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {}, hasLock: () => false }) },
  Session: { getScriptTimeZone: () => 'UTC' },
  DriveApp: { getFileById: () => ({ getName: () => 'Planilla', makeCopy: n => { COPIAS.push(n); } }) },
  SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: n => H[n] || null }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {}, putAll() {}, getAll: () => ({}), remove() {} }) },
  ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
  Utilities: { getUuid: () => 'uuid-de-prueba', formatDate: d => new Date(d).toISOString().slice(0, 10), DigestAlgorithm: {}, Charset: {},
    computeDigest: (a, s) => Array.from(require('crypto').createHash('sha256').update(s).digest()).map(x => x > 127 ? x - 256 : x) } };
vm.createContext(ctx);
for (const f of ['Store', 'Convertir', 'Tonos', 'Vista', 'Directores', 'Perfiles', 'Banda', 'Links', 'Cuentas', 'Borrar', 'Seguridad', 'Push', 'Vinculos', 'Api'])
  vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(M + 'Invitaciones.js', 'utf8'), ctx, { filename: 'Invitaciones' });   // v281: el perfil obligatorio se prueba en perfil-obligatorio.test.cjs
vm.runInContext("function revisarPase_() {} function pase_() { return ''; }", ctx);   // el freno del pase se prueba en pase.test.cjs
// Después de cargar: lo que en Apps Script sale de Drive, caché, tokens de Google y el registro maestro.
vm.runInContext(`
  function cacheGet_() { return null; } function cachePut_() {} function cacheDel_() {}
  function datos_() { return __carpeta; } function respaldar_() {} function respaldoAhora_(ig, m) { __respaldos.push(m); }
  function playlistDeTexto_() { return null; } function cancionero_() { return [{ id: 'a', titulo: 'Rey de reyes' }, { id: 'b', titulo: 'Way Maker' }, { id: 'hay-poder', titulo: 'Hay poder en Jesús' }]; }
  function iglesia_() { return IG; } function conLock_(f) { return f(); } function cargas_() { return []; }
  function tokenInfo_(t) { const e = __TOK[t]; if (!e) throw apiError_('Token inválido.', 'cuenta'); return { email: e, nombre: __NG[e] }; }
  function anotarCuenta_() {} function encolarPdf_() {} function itemAlDia_(x) { return x; } function subcarpeta_() { return {}; } function exigirPerfil_() {} function avisarRevision_(ig, e, linea) { __avisos.push(linea); } function esLlave_() { return false; }
`, ctx);
Object.assign(ctx, { __carpeta: carpeta, __respaldos: respaldos, __avisos: avisos, __TOK: TOK, __NG: NOMBRE_G,
  IG: { rootId: 'A', planillaId: 'P', duenio: 'due@x.com', admins: ['due@x.com', 'adm@x.com'] } });


let ok = 0, bad = 0;
const post = (a, b) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ a, iglesia: 'A' }, b)) } }).s);
const okp = (a, b) => { const r = post(a, b); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
const rechaza = (n, a, b, code) => { const r = post(a, b); if (!r.ok && r.code === code) ok++; else { bad++; console.log('FALLA (no rechazó)', n, JSON.stringify(r).slice(0, 200)); } };
const fila = (m, t) => m.canciones.find(c => c.titulo === t);

const leer = () => { const r = JSON.parse(ctx.doGet({ parameter: { a: 'reuniones', iglesia: 'A' } }).s); if (!r.ok) throw new Error(r.error); return r.data; };
const col = id => { const f = H.Reuniones.v.find(x => x[0] === id); return f[12] ? JSON.parse(f[12]) : null; };
// cuentaId_ real para las cuentas de la banda
for (const f of H.Reuniones.v.slice(1)) if (f[10]) f[10] = f[10].replace(/"__(\w+)"/g, (_, u) => JSON.stringify(ctx.cuentaId_(ctx.IG, u + (u === 'flo' ? '@x.com' : '@x.com').replace(/^/, '')).replace(/^/, '')));
// nombres visibles: Feli y Benito tienen perfil (Benito se llama "Benito" en su perfil aunque en la banda figure "Beni")
okp('guardarPerfil', { idToken: 'flo', nombre: 'Feli', instrumentos: ['Voz'] }); okp('guardarPerfil', { idToken: 'cam', nombre: 'Benito', instrumentos: ['Piano', 'Voz'] });

// 1. Registrar: la foto queda.
leer();
eq('r1 registrada', H.Reuniones.v.find(x => x[0] === 'r1')[7], 'sí');
eq('foto: nombre visible, cuenta e instrumentos de ese momento', col('r1').map(x => [x.n, !!x.c, x.i]), [['Feli', true, ['Voz']], ['Benito', true, ['Piano', 'Voz']], ['Magui', false, ['Bajo']]]);
eq('la foto no lleva emails', JSON.stringify(col('r1')).includes('@'), false);
eq('la foto sale en la reunión pública', leer().find(r => r.id === 'r1').bandaFoto.map(x => x.n), ['Feli', 'Benito', 'Magui']);
eq('futura: sin foto', col('r4'), null);

// 2. Viejas: una sola vez, con respaldo antes.
eq('vieja con banda: foto de la banda de hoy', col('r2').map(x => [x.n, x.i]), [['Feli', ['Guitarra acústica']]]);
eq('vieja sin banda: foto vacía (marcada)', col('r3'), []);
eq('respaldo antes', COPIAS.length === 1 && /antes de fotos de banda/.test(COPIAS[0]), true);
eq('anotado', JSON.parse(PROPS['fotosBanda:A']).n, 2);
leer(); eq('no se repite', COPIAS.length, 1);

// 3. Renombrar después y cambiar la banda: la foto no cambia.
const antes = JSON.stringify(col('r1'));
okp('guardarPerfil', { idToken: 'cam', nombre: 'Benito Pérez', instrumentos: ['Piano'] });
const f1 = H.Reuniones.v.find(x => x[0] === 'r1'); f1[10] = JSON.stringify([{ n: 'Otro', c: '', i: ['Batería'] }]);   // alguien toca la banda después
leer();
eq('renombrar / cambiar la banda: la foto igual', JSON.stringify(col('r1')), antes);

// 4. Mi registro: Dirigiste / Tocaste.
const fl = okp('miRegistro', { idToken: 'flo' }).reuniones;
eq('Feli: dirigió y tocó r1; tocó r2; nada de la futura', fl.map(r => [r.id, r.dirigio, r.toco || null]), [['r1', true, ['Voz']], ['r2', false, ['Guitarra acústica']]]);
const ca = okp('miRegistro', { idToken: 'cam' }).reuniones;
eq('Benito (renombrado después en el perfil, la foto dice Benito): por cuenta', ca.map(r => [r.id, r.dirigio, r.toco || null]), [['r4', true, null], ['r1', false, ['Piano', 'Voz']], ['r2', true, null], ['r3', true, null]]);
rechaza('Usuario pide lo de otro', 'miRegistro', { idToken: 'flo', persona: 'Benito' }, 'permiso');
rechaza('Admin pide lo de otro', 'miRegistro', { idToken: 'adm', persona: 'Feli' }, 'permiso');
eq('Dueño: Magui sin cuenta, por nombre', okp('miRegistro', { idToken: 'due', persona: 'Magui' }).reuniones.map(r => [r.id, r.dirigio, r.toco]), [['r1', false, ['Bajo']]]);

console.log(`banda-foto: ${bad ? 'FALLA' : 'ok'} (${ok} bien, ${bad} mal)`);
process.exit(bad ? 1 : 0);
