// Mi registro (v278, motor/Vinculos.js miRegistro_) sobre una planilla falsa, por doPost y cada pedido por separado:
// cada cuenta recibe solo lo suyo (la persona sale de la cuenta, no del pedido), `persona` solo para el Dueño (Admin y
// Usuario: permiso), sin vincular con parecidos, una canción por renglón con la última vez y cada tono distinto, no
// cargadas sin id, versiones por paréntesis aparte, modulación tal cual, tono vacío, renombrada por su id, reuniones
// solo como director principal y sin borradas. Correr: node pruebas/miregistro.test.cjs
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

const reu = (id, fecha, nombre, director, canciones, borrada) => [id, nombre, fecha, director, 's:h', JSON.stringify(canciones), borrada ? 'sí' : '', 'sí', '', '[]', '', ''];
const H = {
  Personas: new Hoja([['Nombre', 'borrada', 'cuenta'], ['Feli', '', 'flo@x.com'], ['Benito', '', 'cam@x.com'], ['Magui'], ['Igor', '', 'adm@x.com']]),
  // Registro: canciones cargadas (a, b, "Way Maker" por título), una de antes de la app (Cordero), versión distinta por paréntesis,
  // modulación, tono vacío, "quién" con otra escritura (FELI) y filas de otros.
  Registro: new Hoja([['Fecha', 'Canción', 'Tono', 'Quién', 'Origen'],
    ['2025-03-02', 'Rey de reyes', 'B', 'Feli', ''], ['2025-06-01', 'Rey de reyes', 'B', 'feli ', ''], ['2026-01-04', 'Rey de reyes', 'C', 'FELI', ''],
    ['2025-05-01', 'Cordero de Dios', 'D', 'Feli', ''], ['2025-07-01', 'Cordero de Dios (en vivo)', 'E', 'Feli', ''],
    ['2026-02-01', 'b', 'G→Ab→A', 'Feli', 'reunión r1#1'], ['2026-03-01', 'Hay poder', '', 'Feli', ''],
    ['2026-03-08', 'Rey de reyes', 'A', 'Benito', ''], ['2026-03-15', 'Cordero de Dios', 'F', 'Magui', '']]),
  Reuniones: new Hoja([['id'],
    reu('r1', '2026-02-01', 'Domingo', 'Feli', [{ id: 'b', quien: 'Feli' }]),
    reu('r2', '2026-12-13', 'Santa Cena', 'Benito', [{ id: 'a', quien: 'Feli' }]),
    reu('r3', '2026-12-20', 'Navidad', 'feli', [{ id: 'a', quien: 'Benito' }]),
    reu('r4', '2026-12-27', 'Borrada', 'Feli', [], true)]),
  Cuentas: new Hoja([['email', 'nombre', 'primera vez', 'última vez', 'canciones cargadas'],
    ['due@x.com', 'Dueño', '', '', 0], ['adm@x.com', 'Igor', '', '', 0], ['flo@x.com', 'Feli', '', '', 0], ['cam@x.com', 'Benito', '', '', 0],
    ['mag@x.com', 'Magdalena', '', '', 0], ['nad@x.com', 'Zoe', '', '', 0]]),
};
const JS = {}, respaldos = [], avisos = [];
const carpeta = { getId: () => 'D', getFilesByName: n => { let u = false; return { hasNext: () => !u && n in JS, next: () => { u = true; return { getBlob: () => ({ getDataAsString: () => JS[n] }), setContent: s => { JS[n] = s; } }; } }; },
  createFile: (n, s) => { JS[n] = s; } };
const TOK = { due: 'due@x.com', adm: 'adm@x.com', flo: 'flo@x.com', cam: 'cam@x.com', mag: 'mag@x.com', nad: 'nad@x.com' };
const NOMBRE_G = { 'due@x.com': 'Dueño', 'adm@x.com': 'Igor', 'flo@x.com': 'Feli', 'cam@x.com': 'Benito', 'mag@x.com': 'Magdalena', 'nad@x.com': 'Zoe' };
const ctx = { console, PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'secreto de prueba' }) }, Date, JSON, Math,
  SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: n => H[n] || null }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {}, putAll() {}, getAll: () => ({}), remove() {} }) },
  ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
  Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10), DigestAlgorithm: {}, Charset: {},
    computeDigest: (a, s) => Array.from(require('crypto').createHash('sha256').update(s).digest()).map(x => x > 127 ? x - 256 : x) } };
vm.createContext(ctx);
for (const f of ['Store', 'Directores', 'Perfiles', 'Banda', 'Links', 'Cuentas', 'Borrar', 'Seguridad', 'Push', 'Vinculos', 'Api'])
  vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(M + 'Invitaciones.js', 'utf8') + '\nfunction exigirPerfil_() {}', ctx, { filename: 'Invitaciones' });   // v281: el perfil obligatorio se prueba en perfil-obligatorio.test.cjs
// Después de cargar: lo que en Apps Script sale de Drive, caché, tokens de Google y el registro maestro.
vm.runInContext(`
  function cacheGet_() { return null; } function cachePut_() {} function cacheDel_() {}
  function datos_() { return __carpeta; } function respaldar_() {} function respaldoAhora_(ig, m) { __respaldos.push(m); }
  function playlistDeTexto_() { return null; } function cancionero_() { return [{ id: 'a', titulo: 'Rey de reyes' }, { id: 'b', titulo: 'Way Maker' }, { id: 'hay-poder', titulo: 'Hay poder en Jesús' }]; }
  function iglesia_() { return IG; } function conLock_(f) { return f(); } function cargas_() { return []; }
  function tokenInfo_(t) { const e = __TOK[t]; if (!e) throw apiError_('Token inválido.', 'cuenta'); return { email: e, nombre: __NG[e] }; }
  function anotarCuenta_() {} function avisarRevision_(ig, e, linea) { __avisos.push(linea); } function esLlave_() { return false; }
`, ctx);
Object.assign(ctx, { __carpeta: carpeta, __respaldos: respaldos, __avisos: avisos, __TOK: TOK, __NG: NOMBRE_G,
  IG: { rootId: 'A', planillaId: 'P', duenio: 'due@x.com', admins: ['due@x.com', 'adm@x.com'] } });


let ok = 0, bad = 0;
const post = (a, b) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ a, iglesia: 'A' }, b)) } }).s);
const okp = (a, b) => { const r = post(a, b); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
const rechaza = (n, a, b, code) => { const r = post(a, b); if (!r.ok && r.code === code) ok++; else { bad++; console.log('FALLA (no rechazó)', n, JSON.stringify(r).slice(0, 200)); } };
const fila = (m, t) => m.canciones.find(c => c.titulo === t);

// 1. Feli: lo suyo.
const f = okp('miRegistro', { idToken: 'flo' });
eq('persona sale de la cuenta', f.persona, 'Feli');
eq('una canción por renglón, la más reciente primero', f.canciones.map(c => [c.titulo, c.id, c.f, c.t]), [
  ['Hay poder en Jesús', 'hay-poder', '2026-03-01', ''], ['Way Maker', 'b', '2026-02-01', 'G→Ab→A'], ['Rey de reyes', 'a', '2026-01-04', 'C'],
  ['Cordero de Dios (en vivo)', null, '2025-07-01', 'E'], ['Cordero de Dios', null, '2025-05-01', 'D']]);
eq('Más info: un tono distinto por línea (B dos veces = una)', fila(f, 'Rey de reyes').tonos, [{ t: 'C', f: '2026-01-04', veces: 1 }, { t: 'B', f: '2025-06-01', veces: 2 }]);
eq('nada de otros (Benito en Rey de reyes, Magui en Cordero)', f.canciones.some(c => c.tonos.some(t => t.t === 'A' || t.t === 'F')), false);
eq('reuniones: solo director principal, sin borradas', f.reuniones, [{ id: 'r3', nombre: 'Navidad', fecha: '2026-12-20', dirigio: true }, { id: 'r1', nombre: 'Domingo', fecha: '2026-02-01', dirigio: true }]);

// 2. Pedir lo de otro.
rechaza('Usuario pide lo de otro', 'miRegistro', { idToken: 'flo', persona: 'Benito' }, 'permiso');
rechaza('Admin pide lo de otro', 'miRegistro', { idToken: 'adm', persona: 'Feli' }, 'permiso');
eq('Admin: lo suyo (Igor, sin nada)', okp('miRegistro', { idToken: 'adm' }), { persona: 'Igor', canciones: [], reuniones: [] });
const d = okp('miRegistro', { idToken: 'due', persona: 'Benito' });
eq('Dueño elige a Benito', [d.persona, d.canciones.map(c => [c.titulo, c.t]), d.reuniones.map(r => r.id)], ['Benito', [['Rey de reyes', 'A']], ['r2']]);
eq('Dueño: Magui sin cuenta también', okp('miRegistro', { idToken: 'due', persona: 'Magui' }).canciones.map(c => [c.titulo, c.id]), [['Cordero de Dios', null]]);

// 3. Sin vincular.
eq('Magdalena: sin vincular, parecido Magui', okp('miRegistro', { idToken: 'mag' }), { sinVincular: true, parecidos: [{ n: 'Magui', aparece: [] }] });
eq('Zoe: sin vincular, sin parecidos', okp('miRegistro', { idToken: 'nad' }), { sinVincular: true, parecidos: [] });
eq('Dueño sin vincular: sinVincular (y puede elegir a otro)', okp('miRegistro', { idToken: 'due' }).sinVincular, true);
rechaza('sin cuenta', 'miRegistro', { idToken: 'nadie' }, 'cuenta');

console.log(`miregistro: ${bad ? 'FALLA' : 'ok'} (${ok} bien, ${bad} mal)`);
process.exit(bad ? 1 : 0);
