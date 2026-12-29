// El pase a estable (pase/*.js y el freno de motor/Config.js), con el código real de los dos motores sobre un Drive y planillas
// falsos que comparten, como en la realidad. Datos inventados. Correr: node pruebas/pase.test.cjs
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
function motor(scriptId, extra) {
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
  vm.runInContext(leerR('pase/' + extra), ctx, { filename: extra });
  ctx.run = s => vm.runInContext('GEN_LEIDA_ = {}; DATOS_ = {}; MEM_ = {}; PLAN_ = {}; JSON_PRE_ = {}; JSON_ID_ = {}; ACCION_ = ""; APP_V_ = "";' + s, ctx);
  ctx.pedir = b => { ctx.__b = J({ iglesia: A, ...b }); return JSON.parse(ctx.run('doPost({ postData: { contents: __b } }).s')); };
  return ctx;
}
const P = motor('PRUEBA', 'Prueba.js'), S = motor('ESTABLE', 'Migrar.js');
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
SS[PLB] = planilla({
  Canciones: [['Ver tonos de:', ''], [], ['Canción', 'Intérprete', 'Tono original', 'BPM', 'Última vez', 'Letra y acordes', 'Tono de Virgi', 'Confianza del dato'], ['Uno', 'Grupo A', 'F', '', ult(4), '', '=B1&A4', 'alta'], ['Vieja', 'Nadie', 'E', 70, ult(5), abrirF({ getId: () => 'wordviejo'.padEnd(28, 'x') }), '=B1&A5', 'sin cifrado']],
  Registro: [['Fecha', 'Canción', 'Tono', 'Quién'], ['2026-11-01', 'Uno', 'G', 'Eva'], ['2026-12-20', 'Uno', 'G', 'Dora'], ['2026-12-06', 'Vieja', 'E', 'Eva'], ['2026-12-20', 'Dos', 'A', 'Eva']], Personas: [['Nombre'], ['eva'], ['Otra']] });
const ses = [DUE, EVA].map(e => ({ h: crypto.createHash('sha256').update('s1.' + e).digest('hex'), email: e, creada: new Date().toISOString(), uso: new Date().toISOString(), v: 'v339' }));
const DAT = { 'cancionero.json': [{ id: 'uno', titulo: 'Uno', fuente: 'Uno [G].docx', lineas: [] }, { id: 'dos', titulo: 'Dos', fuente: 'Dos [A].docx', lineas: [] }], 'import-estado.json': { archivos: Object.fromEntries(W.map((w, i) => [w.getId(), { id: ['uno', 'dos', 'tres'][i], upd: w.upd, v: 1 }])), canciones: {}, jsonIds: idsJson },
  'import-parrafos.json': { lector: 1, archivos: Object.fromEntries(W.map(w => [w.getId(), { upd: w.upd, ps: [] }])) }, 'cargas.json': [{ id: 'n-1', email: EVA, estado: 'aprobada', word: { id: W[1].getId(), nombre: 'Dos [A].docx' }, datos: {} }], 'sesiones.json': ses, 'perfiles.json': { [DUE]: { instrumentos: ['Voz'] }, [EVA]: { instrumentos: ['Voz'] } },
  'push.json': { [EVA]: [{ t: 'tokEva' }], [DUE]: [{ t: 'tokDue' }] }, 'pushcola.json': { r2: { t: 1, nombre: 'Domingo', p: {} } }, 'pushpend.json': {}, 'tonos.json': { [cod(A, EVA)]: { 'r2|uno': [2, 5, 1] } }, 'invitaciones.json': [{ id: 'i1', de: DUE, h: 'aa' }] };
Object.keys(DAT).forEach(n => da.createFile(n, J(DAT[n]))); const D = (d, n) => JSON.parse(d.getFilesByName(n).next().s);
P.PROP.IGLESIAS = J({ [A]: { nombre: 'PRUEBA', planillaId: PLA, letrasId: letras.getId(), datosId: da.getId(), duenio: DUE, admins: [DUE, ADM], prueba: true, respaldada: true, importado: 'x' } }); P.PROP.invSecreto = 'secreto'; P.PROP['fotosBanda:' + A] = '1';
P.PROP['invNuevas:' + A] = J([{ id: 'i2', de: EVA, h: 'bb' }]);
const fotoP = () => J([Object.values(ARCH).filter(a => a.padre === da.getId() && !a.carpeta && !/^pase/.test(a.nombre)).map(a => [a.nombre, a.s]), SS[PLA].hojas.map(h => [h.nombre, h.V, h.F])]);

// 0. El número del pase, el mismo en los tres lugares (pase/numero.mjs): si no, la app de la banda podría guardar en la beta o la alpha no diría v1.0.0.
const sw = /visibles: ESTABLE \? \{ v(\d+): 'v1\.0\.0'/.exec(leerR('js/config.js'))[1], NUEVA = 'v' + sw, VIEJA = 'v' + (sw - 1);
eq('número del pase', [P.run('PASE_MIN_V_'), +/VERSION = 'v(\d+)-/.exec(leerR('sw.js'))[1] >= +sw], [+sw, true]);   // después del pase, la versión sigue subiendo

// 1. Cada motor atiende solo lo suyo.
tira('PRUEBA no atiende IBSI', () => P.run(`iglesia_('${B}')`), /no registrada|solo de prueba/); P.run(`registrarIglesia_('${B}', { prueba: true })`); tira('ni registrada como prueba', () => P.run(`iglesia_('${B}')`), /solo de prueba/); P.run(`{ const m = iglesias_(); delete m['${B}']; guardarIglesias_(m); }`);
S.run(`registrarIglesia_('${A}', { prueba: true })`); tira('ESTABLE no atiende la de prueba', () => S.run(`iglesia_('${A}')`), /no atiende iglesias de prueba/); S.run(`{ const m = iglesias_(); delete m['${A}']; guardarIglesias_(m); }`);
tira('lo de estable no corre en otro proyecto', () => { const X = motor('OTRO', 'Migrar.js'); X.run('ponerFreno()'); }, /solo en el proyecto ESTABLE/);

// 1b. Limpieza del Registro: solo las filas aprobadas, con respaldo; lo demás, igual. Con otra cantidad, nada.
{
  const h = SS[PLA].getSheetByName('Registro'), base = J(h.V), bau = ['a', 'b', 'c', 'd', 'e'].map(x => ['2026-11-29', 'Tema ' + x, 'E', 'Eva', 'reunión rmwzwrmifyfn#' + x]), no = ['f', 'g', 'h', 'h'].map((x, i) => ['2026-11-20', 'Falsa ' + i, 'G', 'Eva', 'reunión rmwzf22ifqc7#' + x]);
  const agrega = L => L.forEach(f => h.V.push(f.slice())); agrega(no); agrega(bau); h.V.push(['2026-11-29', 'Tema a', 'E', 'Eva', '']); const queda = J(h.V.filter(f => !/rmwzf22ifqc7/.test(f[4])));
  agrega(bau.slice(0, 4)); tira('limpieza: con otra cantidad no sigue', () => P.run('limpiarRegistro()'), /No son las filas aprobadas/); agrega(bau.slice(4));
  const c0 = COPIAS; eq('limpieza: muestra las 9 y no toca nada', [P.run('verLimpieza()').map(f => f.por + f.fila), COPIAS - c0, h.V.length], [[6, 7, 8, 9].map(n => 'borrada' + n).concat([16, 17, 18, 19, 20].map(n => 'repetida' + n)), 0, 20]);
  eq('limpieza: borra 9, con respaldo', [P.run('limpiarRegistro()'), COPIAS - c0, J(h.V) === queda], [9, 1, true]); eq('limpieza: repetirla no hace nada', [P.run('limpiarRegistro()'), COPIAS - c0, J(h.V) === queda], [0, 1, true]);
  h.V = JSON.parse(base);
}

// 1c. Reuniones de prueba ya borradas: solo las 41 aprobadas, sus 3 anotaciones y sus 2 PDF; con respaldo; lo demás, igual.
{
  const r = SS[PLA].getSheetByName('Reuniones'), g = SS[PLA].getSheetByName('Registro'), r0 = J(r.V), g0 = J(g.V), viva = r.V.filter(f => f[0] !== 'rb'), ids = P.run('BORRADAS_'), pdf = Object.entries(P.run('BORRADAS_PDF_')).map(([id, x]) => { const a = archivo('p.pdf', '', B, id); a.getDescription = () => 'reunion:' + x; return a; });
  tira('borradas: con otra de más no sigue', () => P.run('limpiarBorradas()'), /No son las 41 aprobadas: 1. De más: rb/);
  r.V = r.V.filter(f => f[0] !== 'rb'); ids.forEach((id, i) => r.V.splice(1 + i % 3, 0, [id, 'Prueba', '2026-12-25', 'Test', 's:h', '[]', '2026-12-26', '', '', '[]', '', '', '', '']));
  const T = [['2026-11-25', 'Alaba', 'A'], ['2026-11-25', 'Alabadle', 'D'], ['2026-11-26', 'Santo, Santo, Santo', 'C']].map(f => f.concat('Test', 'reunión')); g.V.splice(2, 0, T[0], T[1]); g.V.push(['2026-11-25', 'Alaba', 'A', 'Eva', 'reunión']); const quedaG = J(g.V.filter(f => f[3] !== 'Test'));
  tira('borradas: falta una anotación, no sigue', () => P.run('limpiarBorradas()'), /3 filas aprobadas/); g.V.push(T[2]); const c0 = COPIAS, n = r.V.length; P.run('verBorradas()'); eq('ver no toca nada', [COPIAS - c0, r.V.length], [0, n]);
  P.LOG.length = 0; P.run('limpiarBorradas()'); eq('borradas: antes y después', P.LOG, ['ANTES · Reuniones: 43 filas (2 vigentes, 41 borradas) · Registro: 8 filas (3 de prueba) · PDF de prueba: 2', 'DESPUÉS · Reuniones: 2 filas (2 vigentes, 0 borradas) · Registro: 5 filas (0 de prueba) · PDF de prueba: 0']);
  eq('borradas: lo demás igual, un respaldo, PDF a la papelera', [J(r.V) === J(viva), J(g.V) === quedaG, COPIAS - c0, pdf.every(a => a.tacho)], [true, true, 1, true]); P.run('limpiarBorradas()'); eq('borradas: repetir no hace nada', COPIAS - c0, 1);
  r.V = JSON.parse(r0); g.V = JSON.parse(g0);
}

// 2. Freno: nadie guarda, tampoco el que ya esperaba el candado; leer anda.
const tono = v => P.pedir({ a: 'misTonos', idToken: 's1.' + EVA, v, cambios: { 'r2|uno': [3, Date.now()] } }), crearR = v => P.pedir({ a: 'crearReunion', nombre: 'Nueva', fecha: '2027-02-07', director: 'Eva', clave: '1234', v });
{ const n = SS[PLA].getSheetByName('Reuniones').V.length; P.AL_ESPERAR = () => { P.PROP.pase = 'freno'; }; eq('esperaba el candado: tampoco guarda', [crearR('v339').code, SS[PLA].getSheetByName('Reuniones').V.length], ['pase', n]); delete P.PROP.pase; }
P.run('frenar()'); eq('frenar', [P.PROP.pase, D(da, 'invitaciones.json').map(x => x.id), !!D(da, 'pase.json').frenado], ['freno', ['i1', 'i2'], true]);
const antes = fotoP(); eq('crear reunión', crearR(NUEVA).code, 'pase'); eq('tono', tono(NUEVA).code, 'pase'); { const m = b => P.pedir({ v: 'v339', ...b }).error, T = 'Estamos trabajando en el cancionero: por un rato no se pueden guardar cambios.';
  eq('mensaje: con y sin borrador', [m({ a: 'crearReunion', nombre: 'N', fecha: '2027-02-07', director: 'Eva', clave: '1234' }), m({ a: 'misTonos', idToken: 's1.' + EVA, cambios: { 'r2|uno': [3, Date.now()] } })], [T + ' Lo que estabas editando queda guardado en tu celular.', T]); } eq('entrar no guarda sesión', P.pedir({ a: 'salir', idToken: 's1.' + EVA }).code, 'pase');
{ const t = JSON.parse(P.run(`doGet({ parameter: { iglesia: '${A}', a: 'todo' } }).s`)); eq('leer anda', [t.ok, t.data.reuniones.length], [true, 2]); } P.run('avisosEnsayo(); calentarCache(); avisosPendientes()'); eq('nada cambió en PRUEBA', fotoP(), antes);

// 3. Ensayo completo en una copia: ni la real ni PRUEBA cambian.
const real0 = J(SS[PLB].hojas.map(h => [h.V, h.F])); S.run('registrarIBSI()'); S.run('crearEnsayo()'); const ENSAYO = Object.keys(JSON.parse(S.PROP.IGLESIAS)).find(k => k !== B);
tira('sin decidir no migra', () => S.run('migrar()'), /Falta decidir: la huella/);
S.LOG.length = 0; let I = S.run('informe()'); eq('informe: registro', [I.registro.iguales, I.registro.faltan.map(x => x.k), I.registro.origen.length, I.registro.soloReal, I.registro.choques.map(c => [c.k, c.real.t, c.prueba.t])], [2, ['2026-12-13|tres'], 1, 1, [['2026-12-20|uno', 'G', 'A']]]);
eq('informe: personas', [I.personas.faltan.map(x => x.n), I.personas.cuenta.map(x => x.c), I.personas.choques], [['Dora', 'Nuevo'], [EVA], []]); eq('informe: canciones', [I.canciones.soloReal.map(x => x.k), I.canciones.nuevas, I.canciones.pisa.map(x => [x.n, x.campo, x.real, x.prueba])], [['vieja|nadie'], 2, [['Uno', 'tono', 'F', 'G']]]);
eq('el informe no dice emails', S.LOG.join().includes('@'), false);
// Borrar una canción en la app deja su fila: el informe la nombra, sin cambiar la huella; sin ninguna, lo dice.
{ eq('sin filas de más', [I.sobran, S.LOG.some(l => /ya no están en la app: ninguna/.test(l))], [[], true]); const e = da.getFilesByName('import-estado.json').next(), s0 = e.s, j = JSON.parse(s0); delete j.archivos[W[1].getId()]; e.s = J(j); S.LOG.length = 0;
  const I2 = S.run('informe()'); eq('fila de una canción borrada', [I2.sobran.map(y => [y.i, y.n]), I2.huella === I.huella, S.LOG.some(l => /^OJO: 1 filas/.test(l)), S.LOG.includes('  FILA 4 · Dos · Grupo B')], [[[4, 'Dos']], true, true, true]); e.s = s0; }
S.run(`DECIDIDO_.huella = '${I.huella}'; DECIDIDO_.registro = {}; DECIDIDO_.canciones = []`); tira('falta el choque', () => S.run('migrar()'), /registro 2026-12-20\|uno/); S.run(`DECIDIDO_.registro = 'prueba'; DECIDIDO_.canciones = 'todas'`);
// Si algo no cierra, migrar() lo dice todo junto y no escribe nada: ni en las pestañas ni en Datos, ni deja la marca o un respaldo.
{ const e = ARCH[ENSAYO], pl = SS[JSON.parse(S.PROP.IGLESIAS)[ENSAYO].planillaId], h = n => pl.getSheetByName(n), foto = () => J([pl.hojas.map(x => [x.nombre, x.V, x.F]), Object.values(ARCH).filter(a => !a.tacho).map(a => [a.nombre, a.s]), S.PROP, COPIAS]);
  const nada = (n, re) => { const f = foto(); tira(n, () => S.run('migrar()'), re); eq(n + ': nada escrito', foto() === f, true); };
  const c = h('Canciones'); c.V[2].push('Notas'); c.V[4].push('ojo'); const pe = h('Personas'); pe.nombre = 'Gente'; pl.hojas.push(hoja('Cuentas', [['a']], pl));
  nada('revisa todo antes', /^No se cambió nada\. 3 para resolver: .*Cuentas.*Personas.*Vieja.*notas/); c.V[2].pop(); c.V[4].pop(); pe.nombre = 'Personas'; pl.deleteSheet(h('Cuentas'));
  const f0 = c.F['5:6']; c.F['5:6'] = abrirF(W[0]); nada('una fila que aparecería en la app', /1 para resolver: en la app se vería distinta: Uno/); c.F['5:6'] = f0;
  S.PROP['pase-hecho:' + ENSAYO] = 'empezado'; nada('una cortada no sigue', /quedó cortada/); delete S.PROP['pase-hecho:' + ENSAYO]; }
eq('canciones por tandas', [S.run('adelantarCanciones(2)'), S.run('adelantarCanciones()'), S.run('adelantarCanciones()')], [1, 0, 0]);
S.run('migrar()'); eq('ensayo: llegó todo', S.run('verificar()'), []); eq('la real y PRUEBA, intactas', [J(SS[PLB].hojas.map(h => [h.V, h.F])) === real0, fotoP() === antes], [true, true]);
tira('con el ensayo puesto no se abre', () => S.run('abrir()'), /ensayo/); S.run('borrarEnsayo()'); eq('ensayo borrado', [ARCH[ENSAYO].tacho, Object.keys(JSON.parse(S.PROP.IGLESIAS))], [true, [B]]);

// 4. El pase.
P.run('soltar()'); P.run('entregarEnsayo()'); tira('sin freno en PRUEBA no hay pase', () => S.run('migrar()'), /no está frenada/); P.run('frenar()');
S.run('migrar()'); eq('llegó todo', S.run('verificar()'), []); const db = ARCH[JSON.parse(S.PROP.IGLESIAS)[B].datosId], RB = SS[PLB], hb = n => RB.getSheetByName(n);
eq('cuentas con su código nuevo', [Object.keys(D(db, 'tonos.json')), JSON.parse(hb('Reuniones').V[1][10])[0].c, JSON.parse(hb('Reuniones').V[1][12])[0].c], [[cod(B, EVA)], cod(B, EVA), cod(B, EVA)]);
eq('sin direcciones de PRUEBA', [D(db, 'import-estado.json').jsonIds, Object.keys(D(db, 'import-estado.json').archivos)], [undefined, W.map(w => w.getId())]); eq('Registro', hb('Registro').V.slice(1).map(f => [f[1], f[2], f[4] || '']), [['Uno', 'G', ''], ['Uno', 'A', 'reunión r1#p2#uno'], ['Vieja', 'E', ''], ['Dos', 'A', 'reunión r1#p1#dos'], ['Tres', 'C', '']]);
eq('Personas', hb('Personas').V, [['Nombre', 'borrada', 'cuenta'], ['eva', '', EVA], ['Otra'], ['Dora', '', DUE], ['Nuevo', '', '']].map((f, i) => i === 2 ? hb('Personas').V[2] : f)); eq('Canciones: fórmulas enteras y la fila que se conserva', [hb('Canciones').F['4:5'], hb('Canciones').V[6].slice(0, 4), RB.hojas.length, hb('Canciones').F['7:6'].includes('wordviejo')], [ult(4), ['Vieja', 'Nadie', 'E', 70], 5, true]);
{ const ig = JSON.parse(S.PROP.IGLESIAS)[B]; eq('dueño, administradores y secreto', [ig.duenio, ig.admins, ig.prueba, S.PROP.invSecreto], [DUE, [DUE, ADM], false, 'secreto']); }
const V1 = J(RB.hojas.map(h => [h.nombre, h.V])); S.run('migrar()'); eq('repetir no duplica', [J(RB.hojas.map(h => [h.nombre, h.V]).sort()) === J(JSON.parse(V1).sort()), S.run('verificar()')], [true, []]);
{ const f = db.getFilesByName('tonos.json').next(), s = f.s; f.s = '{}'; hb('Reuniones').V[2][1] = 'Otra'; eq('verificar ve lo que falta', S.run('verificar()'), ['Datos/tonos.json', 'Reuniones fila 3']); tira('y no deja abrir', () => S.run('abrir()'), /diferencias/); f.s = s; hb('Reuniones').V[2][1] = 'Domingo'; }
// Una fila de la real que abre un Word que la app ya usa se vería como una versión más: verificar() lo dice.
{ const h = hb('Canciones'), f0 = h.F['7:6']; h.F['7:6'] = abrirF(W[0]); const E = S.run('verificar()'); eq('fila de la real que aparecería en la app', [E.length, /^En la app se vería distinta: Uno .*Nadie/.test(E[0])], [1, true]); h.F['7:6'] = f0; eq('y sin eso, nada', S.run('verificar()'), []); }
eq('sin Confianza; la fila que se conserva calcula su tono', [hb('Canciones').V[2].includes('Confianza del dato'), J(hb('Canciones').V).includes('sin cifrado'), !!hb('Canciones').F['7:8']], [false, false, true]);
eq('las borradas no pasan', [hb('Reuniones').V.map(f => f[0]), S.LOG.some(x => /TODO LLEGÓ.* 2 reuniones/.test(x))], [['id', 'r1', 'r2'], true]);
{ const h = hb('Reuniones'), f = SS[PLA].getSheetByName('Reuniones').V[2].slice(); h.V.push(f); eq('si pasara una borrada, se ve', S.run('verificar()'), ['Reuniones: 3 filas contra 4']); h.V.pop(); }
eq('PRUEBA, igual que al frenar', fotoP(), antes); const sB = b => { S.__b = J({ iglesia: B, v: NUEVA, ...b }); return JSON.parse(S.run('doPost({ postData: { contents: __b } }).s')); };
eq('estable frenado hasta abrir', sB({ a: 'crearReunion', nombre: 'N', fecha: '2027-02-07', director: 'Eva', clave: '1234' }).code, 'pase'); { const n = () => S.DISP.filter(x => x === 'avisosEnsayo').length, a = n(); S.run('abrir()'); eq('abrir deja puesto el activador de los avisos de ensayo', [a, n()], [0, 1]); }
eq('abierta: guarda', sB({ a: 'crearReunion', nombre: 'N', fecha: '2027-02-07', director: 'Eva', clave: '1234' }).ok, true); eq('la sesión de antes sirve', sB({ a: 'miRol', idToken: 's1.' + DUE }).data?.rol, 'duenio');
eq('la entrega con el secreto, a la papelera', da.getFilesByName('pase.json').hasNext(), false); eq('activadores', S.DISP.sort().filter((x, i, L) => L.indexOf(x) === i).includes('anotarReunionesPasadas') && S.DISP.includes('avisosPendientes'), true);

// 5. La beta: copia de los Word, sin avisos para la banda, y las apps viejas no guardan.
P.PROP['pase-quedan'] = DUE; tira('no abre con los Word reales', () => P.run('abrirBeta()'), /Word reales/); eq('Word por tandas', [P.run('copiarWords(2)'), P.run('copiarWords()')], [1, 0]); const c0 = COPIAS; P.run('copiarWords()'); eq('no se copian dos veces', COPIAS, c0);
W[1].setContent('word corregido'); P.run('usarCopia()'); const cop = ARCH[JSON.parse(P.PROP.IGLESIAS)[A].letrasId], e2 = D(da, 'import-estado.json'), nuevos = Object.keys(e2.archivos);
eq('usa la copia, sin tocar la real', [cop.padre, Object.values(ARCH).filter(a => a.padre === cop.getId() && !a.tacho).map(a => a.s).sort(), Object.values(ARCH).filter(a => a.padre === letras.getId() && !a.tacho).length], [A, ['word Tres [C].docx', 'word Uno [G].docx', 'word corregido'], 3]);
eq('mismas canciones, otros Word', [nuevos.map(k => e2.archivos[k].id), nuevos.some(k => W.some(w => w.getId() === k)), nuevos.map(k => e2.archivos[k].upd === ARCH[k].upd)], [['uno', 'dos', 'tres'], false, [true, false, true]]);   // "dos" cambió después de importarse: se relee
eq('cargas y "Abrir" también', [ARCH[D(da, 'cargas.json')[0].word.id].padre, W.some(w => J(SS[PLA].getSheetByName('Canciones').F).includes(w.getId()))], [cop.getId(), false]);
tira('no abre con tokens', () => P.run('abrirBeta()'), /tokens/); P.run('limpiarPrueba()'); eq('limpia', [D(da, 'sesiones.json').map(s => s.email), D(da, 'push.json'), D(da, 'pushcola.json'), JSON.parse(SS[PLA].getSheetByName('Reuniones').V[3][13]).av], [[DUE], {}, {}, []]);
P.run('abrirBeta()'); eq('la anterior no guarda, sin versión tampoco, la beta sí', [crearR(VIEJA).code, crearR(undefined).code, crearR(NUEVA).ok], ['pase', 'pase', true]); eq('un activador sí', P.run('conLock_(() => 1)'), 1);
console.log(`pase: ${ok} bien, ${bad} mal`); if (bad) process.exit(1);
