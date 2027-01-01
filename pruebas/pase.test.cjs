// El freno de versiones (motor/Config.js: PASE_MIN_V_, revisarPase_ y pase_) y el candado de cada motor, con el código real de los dos
// motores sobre un Drive y planillas falsos. Datos inventados. Correr: node pruebas/pase.test.cjs (la migración, en git: pase/ hasta la v367)
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), path = require('path');
const R = path.join(__dirname, '..') + '/', leerR = f => fs.readFileSync(R + f, 'utf8'), J = JSON.stringify;
let ok = 0, bad = 0; const eq = (n, a, b) => { if (J(a) === J(b)) ok++; else { bad++; console.log('FALLA', n, J(a), '≠', J(b)); } };
const tira = (n, f, re) => { try { f(); } catch (e) { return eq(n, re.test(e.message) || e.message, true); } eq(n, 'no falló', true); };

// ---------- Drive y planillas ----------
let nid = 0, AHORA = Date.parse('2026-12-29T12:00:00Z'), COPIAS = 0; const ARCH = {}, SS = {};
const nuevoId = p => (p + (++nid)).padEnd(28, 'x');
const lista = L => { L = L.slice(); return { hasNext: () => L.length > 0, next: () => L.shift() }; };
function archivo(nombre, s, padre, id = nuevoId('f')) { const a = { nombre, s, padre, upd: ++AHORA, tacho: false,
  getId: () => id, getName: () => a.nombre, getLastUpdated: () => new Date(a.upd), isTrashed: () => a.tacho, setTrashed: v => { a.tacho = v; }, getBlob: () => ({ getDataAsString: () => a.s }), setContent: t => { a.s = t; a.upd = ++AHORA; return a; },
  makeCopy: (n, d) => { COPIAS++; const c = archivo(n, a.s, d.getId()); if (SS[id]) SS[c.getId()] = SS[id].clonar(); return c; } }; return ARCH[id] = a; }
function carpeta(nombre, padre, id = nuevoId('d')) { const c = { nombre, padre, tacho: false, carpeta: true, getId: () => id, getName: () => c.nombre, setTrashed: v => { c.tacho = v; }, isTrashed: () => c.tacho };
  const hijos = f => Object.values(ARCH).filter(x => x.padre === id && !x.tacho && f(x));
  c.getFiles = () => lista(hijos(x => !x.carpeta)); c.getFilesByName = n => lista(hijos(x => !x.carpeta && x.nombre === n)); c.getFoldersByName = n => lista(hijos(x => x.carpeta && x.nombre === n));
  c.createFolder = n => carpeta(n, id); c.createFile = (n, s) => archivo(n, s, id); return ARCH[id] = c; }
// Hoja: valores y fórmulas por celda. copyTo a otra planilla rompe las fórmulas que nombran otra pestaña, como puede pasar.
function hoja(nombre, filas, ss) {
  const h = { nombre, V: filas.map(f => f.slice()), F: {}, ss }, k = (r, c) => r + ':' + c, ancho = () => Math.max(0, ...h.V.map(f => f.length));
  const pon = (r, c, v) => { while (h.V.length < r) h.V.push([]); while (h.V[r - 1].length < c) h.V[r - 1].push(''); delete h.F[k(r, c)]; if (typeof v === 'string' && v[0] === '=') { h.F[k(r, c)] = v; v = 'f'; } h.V[r - 1][c - 1] = v; };
  Object.assign(h, { getName: () => h.nombre, setName: n => { h.nombre = n; }, getLastRow: () => h.V.length, getLastColumn: ancho, getMaxRows: () => Math.max(h.V.length, 1), getMaxColumns: () => Math.max(ancho(), 1), insertRowsAfter() {}, insertColumnsAfter() {}, setFrozenRows() {}, appendRow: f => h.V.push(f),
    clear() { h.V = []; h.F = {}; }, deleteRow: r => { h.V.splice(r - 1, 1); }, getDataRange: () => h.getRange(1, 1, Math.max(1, h.V.length), Math.max(1, ancho())),
    copyTo: d => { const n = hoja('Copia de ' + h.nombre, h.V, d); Object.keys(h.F).forEach(x => { n.F[x] = /!/.test(h.F[x]) ? '=#REF!' : h.F[x]; }); d.hojas.push(n); return n; },
    getRange: (r, c, nr = 1, nc = 1) => { const G = { r, c, h, setNumberFormat: () => G, getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (h.V[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v; })), getValue: () => G.getValues()[0][0],
      setValues: m => { if (m.length !== nr || m.some(f => f.length !== nc)) throw new Error('setValues: medidas'); m.forEach((f, i) => f.forEach((v, j) => pon(r + i, c + j, v))); return G; }, setValue: v => { pon(r, c, v); return G; }, getFormula: () => G.getFormulas()[0][0], setFormula: v => { pon(r, c, v); return G; }, setFormulas: m => G.setValues(m),
      getFormulas: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => h.F[k(r + i, c + j)] || '')),
      copyTo: d => { if (d.h.ss !== h.ss) throw new Error('un rango no se copia a otra planilla'); const v = G.getValues(), f = G.getFormulas(); v.forEach((x, i) => x.forEach((y, j) => { d.h.getRange(d.r + i, d.c + j).setValue(f[i][j] || y); })); } }; return G; } });
  filas.forEach((f, i) => f.forEach((v, j) => pon(i + 1, j + 1, v))); return h;
}
function planilla(def) { const s = { hojas: [] }; s.getSheetByName = n => s.hojas.find(h => h.nombre === n) || null; s.insertSheet = n => { const h = hoja(n, [], s); s.hojas.push(h); return h; }; s.deleteSheet = h => { s.hojas = s.hojas.filter(x => x !== h); };
  s.clonar = () => { const c = planilla({}); s.hojas.forEach(h => { const n = hoja(h.nombre, h.V, c); n.F = { ...h.F }; c.hojas.push(n); }); return c; }; Object.keys(def).forEach(n => s.hojas.push(hoja(n, def[n], s))); return s; }

// ---------- Los dos motores ----------
const A = '1BjV_7ZrAKoO0IW6F92YGLj8bGyMfjDnc', B = '1-UJSGbhH7vfbSYpiOoygZ-R4e7MECFcD', PLB = '1ocmmf1kmCtG7QJgUsnsxgl97w0ZECOJirydW1BuiwCU';
function motor(scriptId) {
  const PROP = {}, C = {}, LOG = [], DISP = []; let lock = false;
  const ctx = { PROP, LOG, DISP, console: { log() {}, error: (...a) => LOG.push('ERROR ' + a.join(' ')) }, Logger: { log: s => LOG.push(String(s)) }, MimeType: { GOOGLE_SHEETS: 'x' },
    ScriptApp: { getScriptId: () => scriptId, getOAuthToken: () => 't', getProjectTriggers: () => DISP.map(f => ({ f, getHandlerFunction: () => f })), deleteTrigger: t => { DISP.splice(DISP.indexOf(t.f), 1); }, newTrigger: f => { const T = new Proxy({}, { get: (_, k) => k === 'create' ? () => DISP.push(f) : () => T }); return T; } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => PROP[k] == null ? null : PROP[k], setProperty: (k, v) => { PROP[k] = String(v); }, deleteProperty: k => { delete PROP[k]; } }), getUserProperties: () => ({ setProperty() {}, getProperties: () => ({}), deleteProperty() {} }) },
    CacheService: { getScriptCache: () => ({ get: k => C[k] == null ? null : C[k], put: (k, v) => { C[k] = String(v); }, remove: k => { delete C[k]; }, removeAll: L => L.forEach(k => delete C[k]), getAll: L => Object.fromEntries(L.filter(k => C[k] != null).map(k => [k, C[k]])), putAll: m => Object.assign(C, m) }) },
    LockService: { getScriptLock: () => ({ hasLock: () => lock, tryLock: () => { if (ctx.AL_ESPERAR) { const f = ctx.AL_ESPERAR; ctx.AL_ESPERAR = null; f(); } return lock = true; }, releaseLock: () => { lock = false; } }) },
    DriveApp: { getFolderById: i => { if (!ARCH[i]) throw new Error('no existe'); return ARCH[i]; }, getFileById: i => { if (!ARCH[i]) throw new Error('no existe'); return ARCH[i]; }, getRootFolder: () => ARCH.raiz },
    Drive: { Files: { list: ({ q }) => { const p = /'([^']+)' in parents/.exec(q)[1], N = [...q.matchAll(/name = '([^']+)'/g)].map(x => x[1]); return { files: Object.values(ARCH).filter(x => x.padre === p && !x.tacho && !x.carpeta && (!N.length || N.includes(x.nombre))).map(x => ({ id: x.getId(), name: x.nombre, md5Checksum: crypto.createHash('md5').update(x.s).digest('hex') })) }; } } },
    UrlFetchApp: { fetchAll: () => { throw new Error('sin red'); } }, SpreadsheetApp: { flush() {}, openById: i => SS[i] }, Session: { getScriptTimeZone: () => 'UTC', getEffectiveUser: () => ({ getEmail: () => 'motor@x.com' }) },
    ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 1 } },
    Utilities: { formatDate: (d, z, f) => /HH/.test(f) ? 'hoy' : new Date(d).toISOString().slice(0, 10), DigestAlgorithm: {}, Charset: {}, getUuid: () => crypto.randomUUID(), sleep() {}, computeDigest: (a, s) => [...crypto.createHash('sha256').update(String(s)).digest()].map(x => x > 127 ? x - 256 : x), computeHmacSha256Signature: (v, k) => [...crypto.createHmac('sha256', k).update(v).digest()].map(x => x > 127 ? x - 256 : x) } };
  vm.createContext(ctx);
  for (const f of fs.readdirSync(R + 'motor').filter(f => /\.js$/.test(f))) { let s = fs.readFileSync(R + 'motor/' + f, 'utf8'); if (f === 'Config.js') { if (!/const HASH_ESTABLE_ = '[0-9a-f]{64}'/.test(s)) throw new Error('Config cambió'); s = s.replace(/const HASH_ESTABLE_ = '[^']*'/, `const HASH_ESTABLE_ = '${crypto.createHash('sha256').update('ESTABLE').digest('hex')}'`); } vm.runInContext(s, ctx, { filename: f }); }
  ctx.run = s => vm.runInContext('GEN_LEIDA_ = {}; DATOS_ = {}; MEM_ = {}; PLAN_ = {}; JSON_PRE_ = {}; JSON_ID_ = {}; ACCION_ = ""; APP_V_ = "";' + s, ctx);
  ctx.pedir = b => { ctx.__b = J({ iglesia: A, ...b }); return JSON.parse(ctx.run('doPost({ postData: { contents: __b } }).s')); };
  return ctx;
}
const P = motor('PRUEBA'), S = motor('ESTABLE');
const cod = (r, e) => crypto.createHash('sha256').update(r + ':' + e).digest('hex').slice(0, 12);
const DUE = 'due@x.com', EVA = 'eva@x.com', ADM = 'adm@x.com';

// ---------- PRUEBA y la real ----------
carpeta('Mi unidad', null, 'raiz'); carpeta('Cancionero PRUEBA', 'raiz', A); carpeta('Música', 'raiz', B);
const letras = carpeta('Letra y Acordes', B), W = ['Uno [G].docx', 'Dos [A].docx', 'Tres [C].docx'].map(n => archivo(n, 'word ' + n, letras.getId()));
const da = carpeta('Datos', A), can = carpeta('canciones', da.getId()), PLA = archivo('Planilla de prueba', '', A).getId(); archivo('Planilla real', '', B, PLB);
['uno', 'dos', 'tres'].forEach((x, i) => can.createFile(x + '.json', J({ id: x, titulo: x })));
const idsJson = Object.fromEntries(['uno', 'dos', 'tres'].map(x => [x, Object.values(ARCH).find(a => a.nombre === x + '.json').getId()]));
const abrirF = w => `=HYPERLINK("https://drive.google.com/file/d/${w.getId()}/view","Abrir")`, ult = n => `=MAXIFS(Registro!A:A,Registro!B:B,A${n})`;
const ENS = J({ f: '2027-01-02', h: '10:00', av: [{ d: 1, h: '10:00', s: 1 }] }), HR = ['id', 'nombre', 'fecha', 'director', 'clave (sal:hash)', 'canciones (JSON)', 'borrada', 'registrada', 'actualizada', 'historial admin (JSON)', 'banda (JSON)', 'playlist', 'banda registrada (JSON)', 'ensayo (JSON)'];
SS[PLA] = planilla({
  Canciones: [['Ver tonos de:', ''], [], ['Canción', 'Intérprete', 'Tono original', 'BPM', 'Última vez', 'Letra y acordes', 'Link', 'Tono de Camilo'], ['Dos', 'Grupo B', 'A', 90, ult(4), abrirF(W[1]), '', '=B1&A4'], ['Tres', 'Grupo C', 'C', '-', ult(5), abrirF(W[2]), '', '=B1&A5'], ['Uno', 'Grupo A', 'G', 120, ult(6), abrirF(W[0]), 'https://youtu.be/x', '=B1&A6']],
  Registro: [['Fecha', 'Canción', 'Tono', 'Quién', 'Origen'], ['2026-11-01', 'Uno', 'G', 'Eva', ''], ['2026-12-20', 'Dos', 'A', 'Eva', 'reunión r1#p1#dos'], ['2026-12-20', 'Uno', 'A', 'Dora', 'reunión r1#p2#uno'], ['2026-12-13', 'Tres', 'C', 'Eva', '']],
  Personas: [['Nombre', 'borrada', 'cuenta'], ['Eva', '', EVA], ['Dora', '', DUE], ['Nuevo', '', '']],
  Reuniones: [HR, ['r1', 'Domingo', '2026-12-20', 'Eva', 's:h', '[]', '', 'sí', '', '[]', J([{ n: 'Eva', c: cod(A, EVA), e: EVA, i: ['Voz'] }]), '', J([{ n: 'Eva', c: cod(A, EVA), i: ['Voz'] }]), ''], ['rb', 'De prueba', '2026-12-25', 'Eva', 's:h', '[]', '2026-12-26', '', '', '[]', '', '', '', ''], ['r2', 'Domingo', '2027-01-03', 'Eva', 's:h', J([{ pid: 'n', nota: 'mía', priv: true, de: DUE }]), '', '', '', '[]', '', '', '', ENS]],
  Cuentas: [['email', 'nombre', 'primera vez', 'última vez', 'canciones cargadas'], [DUE, 'Dora', '', '', 1], [EVA, 'Eva', '', '', 0]] });
const ses = [DUE, EVA].map(e => ({ h: crypto.createHash('sha256').update('s1.' + e).digest('hex'), email: e, creada: new Date().toISOString(), uso: new Date().toISOString(), v: 'v339' }));
const DAT = { 'cancionero.json': [{ id: 'uno', titulo: 'Uno', fuente: 'Uno [G].docx', lineas: [] }, { id: 'dos', titulo: 'Dos', fuente: 'Dos [A].docx', lineas: [] }], 'import-estado.json': { archivos: Object.fromEntries(W.map((w, i) => [w.getId(), { id: ['uno', 'dos', 'tres'][i], upd: w.upd, v: 1 }])), canciones: {}, jsonIds: idsJson },
  'import-parrafos.json': { lector: 1, archivos: Object.fromEntries(W.map(w => [w.getId(), { upd: w.upd, ps: [] }])) }, 'cargas.json': [{ id: 'n-1', email: EVA, estado: 'aprobada', word: { id: W[1].getId(), nombre: 'Dos [A].docx' }, datos: {} }], 'sesiones.json': ses, 'perfiles.json': { [DUE]: { instrumentos: ['Voz'] }, [EVA]: { instrumentos: ['Voz'] } },
  'push.json': { [EVA]: [{ t: 'tokEva' }], [DUE]: [{ t: 'tokDue' }] }, 'pushcola.json': { r2: { t: 1, nombre: 'Domingo', p: {} } }, 'pushpend.json': {}, 'tonos.json': { [cod(A, EVA)]: { 'r2|uno': [2, 5, 1] } }, 'invitaciones.json': [{ id: 'i1', de: DUE, h: 'aa' }] };
Object.keys(DAT).forEach(n => da.createFile(n, J(DAT[n]))); const D = (d, n) => JSON.parse(d.getFilesByName(n).next().s);
P.PROP.IGLESIAS = J({ [A]: { nombre: 'PRUEBA', planillaId: PLA, letrasId: letras.getId(), datosId: da.getId(), duenio: DUE, admins: [DUE, ADM], prueba: true, respaldada: true, importado: 'x' } }); P.PROP.invSecreto = 'secreto'; P.PROP['fotosBanda:' + A] = '1';
P.PROP['invNuevas:' + A] = J([{ id: 'i2', de: EVA, h: 'bb' }]);
const fotoP = () => J([Object.values(ARCH).filter(a => a.padre === da.getId() && !a.carpeta && !/^pase/.test(a.nombre)).map(a => [a.nombre, a.s]), SS[PLA].hojas.map(h => [h.nombre, h.V, h.F])]);

// 0. El número del pase, el mismo en el motor y en la app: si no, la app de la banda podría guardar en la beta.
const sw = /visibles: ESTABLE \? \{ v(\d+): 'v1\.0\.0'/.exec(leerR('js/config.js'))[1], NUEVA = 'v' + sw, VIEJA = 'v' + (sw - 1);
eq('número del pase', [P.run('PASE_MIN_V_'), +/VERSION = 'v(\d+)-/.exec(leerR('sw.js'))[1] >= +sw], [+sw, true]);   // después del pase, la versión sigue subiendo

// 1. Cada motor atiende solo lo suyo.
tira('PRUEBA no atiende IBSI', () => P.run(`iglesia_('${B}')`), /no registrada|solo de prueba/); P.run(`registrarIglesia_('${B}', { prueba: true })`); tira('ni registrada como prueba', () => P.run(`iglesia_('${B}')`), /solo de prueba/); P.run(`{ const m = iglesias_(); delete m['${B}']; guardarIglesias_(m); }`);
S.run(`registrarIglesia_('${A}', { prueba: true })`); tira('ESTABLE no atiende la de prueba', () => S.run(`iglesia_('${A}')`), /no atiende iglesias de prueba/); S.run(`{ const m = iglesias_(); delete m['${A}']; guardarIglesias_(m); }`);

// 2. Freno: nadie guarda, tampoco el que ya esperaba el candado; leer anda.
const tono = v => P.pedir({ a: 'misTonos', idToken: 's1.' + EVA, v, cambios: { 'r2|uno': [3, Date.now()] } }), crearR = v => P.pedir({ a: 'crearReunion', nombre: 'Nueva', fecha: '2027-02-07', director: 'Eva', clave: '1234', v });
{ const n = SS[PLA].getSheetByName('Reuniones').V.length; P.AL_ESPERAR = () => { P.PROP.pase = 'freno'; }; eq('esperaba el candado: tampoco guarda', [crearR('v339').code, SS[PLA].getSheetByName('Reuniones').V.length], ['pase', n]); delete P.PROP.pase; }
P.PROP.pase = 'freno';
const antes = fotoP(); eq('crear reunión', crearR(NUEVA).code, 'pase'); eq('tono', tono(NUEVA).code, 'pase'); { const m = b => P.pedir({ v: 'v339', ...b }).error, T = 'Estamos trabajando en el cancionero: por un rato no se pueden guardar cambios.';
  eq('mensaje: con y sin borrador', [m({ a: 'crearReunion', nombre: 'N', fecha: '2027-02-07', director: 'Eva', clave: '1234' }), m({ a: 'misTonos', idToken: 's1.' + EVA, cambios: { 'r2|uno': [3, Date.now()] } })], [T + ' Lo que estabas editando queda guardado en tu celular.', T]); } eq('entrar no guarda sesión', P.pedir({ a: 'salir', idToken: 's1.' + EVA }).code, 'pase');
{ const t = JSON.parse(P.run(`doGet({ parameter: { iglesia: '${A}', a: 'todo' } }).s`)); eq('leer anda', [t.ok, t.data.reuniones.length], [true, 2]); } P.run('avisosEnsayo(); calentarCache(); avisosPendientes()'); eq('nada cambió en PRUEBA', fotoP(), antes);

// 3. Beta abierta: las apps de antes del pase no guardan; un activador sí.
P.PROP.pase = 'beta'; eq('la anterior no guarda, sin versión tampoco, la beta sí', [crearR(VIEJA).code, crearR(undefined).code, crearR(NUEVA).ok], ['pase', 'pase', true]); eq('un activador sí', P.run('conLock_(() => 1)'), 1);
delete P.PROP.pase; eq('sin freno, todas guardan', [crearR(VIEJA).ok, crearR(undefined).ok], [true, true]);
console.log(`pase: ${ok} bien, ${bad} mal`); if (bad) process.exit(1);
