// v302: el motor va menos veces al Drive y a la planilla, y nada deja de guardarse. Código real por doPost/doGet con planilla,
// Drive y caché falsos que cuentan los viajes. Abrir (todo), cuenta, cuentas y editarReunion leen los archivos juntos; guardar
// seguido escribe la cola de avisos una vez y el aviso sale igual, 3 minutos después del ÚLTIMO cambio; un id viejo (archivo en
// la papelera, borrado o error del Drive) no pierde la escritura; lo que guardó otro mientras se esperaba el candado no se pisa;
// calentarCache deja la caché igual y completa. Datos inventados. Correr: node pruebas/motor-velocidad.test.cjs
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const M = require('path').join(__dirname, '..', 'motor') + '/', J = JSON.stringify;
let AHORA = Date.parse('2026-12-20T12:00:00Z'), MODP = 1000;
const V = { abrir: 0, juntas: [], porNombre: [], list: 0, hoja: [], lock: 0, disp: 0, push: [], carpeta: 0, cache: 0 }, cero = () => { Object.assign(V, { abrir: 0, juntas: [], porNombre: [], list: 0, hoja: [], lock: 0, disp: 0, push: [], carpeta: 0, cache: 0 }); };
const hoja = (n, v) => { const h = { v, getLastRow: () => v.length, getLastColumn: () => Math.max(...v.map(f => f.length)), setFrozenRows() {}, appendRow: f => v.push(f), getDataRange: () => h.getRange(1, 1, v.length, h.getLastColumn()),
  getRange: (r, c, nr = 1, nc = 1) => { const fila = i => { while (v.length < r + i) v.push([]); return v[r - 1 + i]; }, val = (i, j) => { const x = fila(i)[c - 1 + j]; return x === undefined ? '' : x; };
    const R = { setNumberFormat: () => R, getValue: () => val(0, 0), setValue: x => { fila(0)[c - 1] = x; return R; }, getFormulas: () => R.getValues().map(f => f.map(String)),
      getValues: () => { V.hoja.push(n); return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => val(i, j))); }, setValues: m => { m.forEach((f, i) => f.forEach((x, j) => { fila(i)[c - 1 + j] = x; })); return R; } }; return R; } }; return h; };
const id = e => crypto.createHash('sha256').update('A:' + e).digest('hex').slice(0, 12), DUE = 'due@x.com', EVA = 'eva@x.com', BEA = 'bea@x.com';
const W1 = 'word1'.padEnd(24, 'x'), banda = [{ n: 'Eva', c: id(EVA), e: EVA, i: ['Voz'] }];
const H = { Reuniones: hoja('Reuniones', [['id'], ['r1', 'Domingo', '2027-01-03', 'Eva', 's:h', J([{ pid: 'p1', id: 'a', tono: 'G', quien: 'Eva', arr: [] }, { pid: 'n1', nota: 'mía', priv: true, de: DUE }]), '', '', '', '[]', J(banda), '', '']]),
  Personas: hoja('Personas', [['Nombre', 'borrada', 'cuenta'], ['Eva', '', EVA]]), Registro: hoja('Registro', [['Fecha', 'Canción', 'Tono', 'Quién', 'Origen'], ['2026-11-01', 'Uno', 'G', 'Eva', '']]),
  Cuentas: hoja('Cuentas', [['email', 'nombre', 'primera vez', 'última vez', 'canciones cargadas'], [DUE, 'Dora', '', '', 0], [EVA, 'Eva', '', '', 0], [BEA, 'Bea', '', '', 0]]),
  Canciones: hoja('Canciones', [['Canción', 'Intérprete', 'Letra y acordes'], ['Uno', 'Grupo Inventado', `=HYPERLINK("https://drive.google.com/file/d/${W1}/view";"Abrir")`]]) };
// Drive: archivos por id; en Datos/ puede haber uno en la papelera con el mismo nombre.
let nid = 0; const ARCH = {}; const crear = (n, s) => { ARCH['f' + (++nid)] = { n, s, papelera: false }; return 'f' + nid; };
const per = i => ({ instrumentos: [i], avisosPreg: 'x' });
const ses = [[DUE, 'Dora'], [EVA, 'Eva']].map(([e, n]) => ({ h: crypto.createHash('sha256').update('s1.' + e).digest('hex'), email: e, nombre: n, creada: new Date(AHORA).toISOString(), uso: new Date(AHORA).toISOString() }));
const INI = { 'cancionero.json': [{ id: 'a', titulo: 'Uno', tono: 'G', fuente: 'Uno.docx', lineas: [{ t: 'ly', v: 'letra inventada' }] }], 'cargas.json': [], 'datos-canciones.json': {}, 'novedades.json': [], 'perfiles.json': { [DUE]: per('Voz'), [EVA]: per('Voz'), [BEA]: per('Bajo') },
  'import-estado.json': { archivos: { [W1]: { id: 'a' } }, canciones: {} }, 'sesiones.json': ses, 'push.json': { [EVA]: [{ t: 'tokEva' }] }, 'pushcola.json': {}, 'pushpend.json': {}, 'pushlog.json': [], 'pedidos.json': [], 'avisos.json': [], 'invitaciones.json': [] };   // sugerencias.json no existe
Object.keys(INI).forEach(n => crear(n, J(INI[n])));
const vivos = n => Object.keys(ARCH).filter(i => ARCH[i].n === n && !ARCH[i].papelera), D = n => JSON.parse(ARCH[vivos(n)[0]].s);
const archivo = i => ({ getId: () => i, getBlob: () => ({ getDataAsString: () => ARCH[i].s }), setContent: s => { ARCH[i].s = s; } });
const DATOS = { getId: () => 'Datos', getFilesByName: n => { V.porNombre.push(n); const L = vivos(n); return { hasNext: () => L.length > 0, next: () => archivo(L.shift()) }; }, createFile: (n, s) => archivo(crear(n, s)) };
const C = new Map(), viva = k => { const x = C.get(k); return x && x.v > AHORA ? x.s : null; }, poner = (k, s, t) => C.set(k, { s: String(s), v: AHORA + t * 1000 });
const cache = { get: k => { V.cache++; return viva(k); }, put: poner, putAll: (m, t) => Object.keys(m).forEach(k => poner(k, m[k], t)), getAll: L => { V.cache++; if (AL_JUNTAR) { const f = AL_JUNTAR; AL_JUNTAR = null; DESPUES = f; } const o = Object.fromEntries(L.filter(k => viva(k) != null).map(k => [k, viva(k)])); if (DESPUES) { const f = DESPUES; DESPUES = null; f(); } return o; }, remove: k => C.delete(k), removeAll: L => L.forEach(k => C.delete(k)) };
let AL_JUNTAR = null, DESPUES = null, DISP = [], AL_ESPERAR = null, tiene = false, FALLA_PATCH = 0; const PROP = { 'fotosBanda:A': '1' }, resp = (c, s) => ({ getResponseCode: () => c, getContentText: () => s });
const red = L => { V.juntas.push(L.map(x => x.url.includes('fcm') ? 'fcm' : (x.method || 'get') + ' ' + (ARCH[(/files\/(f\d+)/.exec(x.url) || [])[1]] || { n: 'planilla' }).n));
  return L.map(x => { if (x.url.includes('fcm')) { V.push.push(JSON.parse(x.payload).message.data.body); return resp(200, '{}'); } const i = (/files\/(f\d+)/.exec(x.url) || [])[1], a = ARCH[i];
    if (!i) return resp(200, J({ modifiedTime: new Date(MODP).toISOString() })); if (!a) return resp(404, ''); if (x.method !== 'patch') return resp(200, a.s);
    if (FALLA_PATCH) return resp(FALLA_PATCH, ''); a.s = x.payload; return resp(200, J({ trashed: a.papelera })); }); };
class Fecha extends Date { constructor(...a) { a.length ? super(...a) : super(AHORA); } static now() { return AHORA; } }
const ctx = { console: { ...console, error: (...a) => { ERR.push(a.join(' ')); } }, Date: Fecha, ScriptApp: { getOAuthToken: () => 't', getProjectTriggers: () => DISP.map(f => ({ getHandlerFunction: () => f })), deleteTrigger: t => { DISP = DISP.filter(f => f !== t.getHandlerFunction()); },
    newTrigger: f => { const T = { timeBased: () => T, after: () => T, everyHours: () => T, everyMinutes: () => T, create: () => { V.disp++; DISP.push(f); } }; return T; } },
  Drive: { Files: { list: ({ q }) => { V.list++; return { files: Object.keys(ARCH).filter(i => !ARCH[i].papelera && q.includes(`'${ARCH[i].n}'`)).map(i => ({ id: i, name: ARCH[i].n })) }; } } }, UrlFetchApp: { fetchAll: red, fetch: u => red([{ url: u }])[0] },
  SpreadsheetApp: { flush() {}, openById: () => { V.abrir++; return { getSheetByName: n => H[n] || null }; } }, DriveApp: { getFileById: () => ({ getLastUpdated: () => new Date(MODP) }), getFolderById: () => { V.carpeta++; return DATOS; } },
  CacheService: { getScriptCache: () => cache }, PropertiesService: { getUserProperties: () => ({ getProperties: () => ({ ...MED }), setProperty: (k, v) => { MED[k] = v; }, deleteProperty: k => { delete MED[k]; } }), getScriptProperties: () => ({ getProperty: k => PROP[k] || null, setProperty: (k, v) => { PROP[k] = v; }, deleteProperty: k => { delete PROP[k]; } }) },
  LockService: { getScriptLock: () => ({ hasLock: () => tiene, tryLock: () => { V.lock++; if (AL_ESPERAR) { const f = AL_ESPERAR; AL_ESPERAR = null; f(); } return tiene = true; }, releaseLock: () => { tiene = false; } }) },
  Session: { getScriptTimeZone: () => 'UTC' }, ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 1 } },
  Utilities: { computeHmacSha256Signature: (v, k) => [...crypto.createHmac('sha256', k).update(v).digest()].map(x => x > 127 ? x - 256 : x), formatDate: d => new Date(d).toISOString().slice(0, 10), DigestAlgorithm: {}, Charset: {}, getUuid: () => crypto.randomUUID(), computeDigest: (a, s) => [...crypto.createHash('sha256').update(String(s)).digest()].map(x => x > 127 ? x - 256 : x) } };
const ERR = [], MED = {}; vm.createContext(ctx);
for (const f of ['Store', 'Vista', 'Tonos', 'Directores', 'Perfiles', 'Banda', 'Links', 'Cuentas', 'Cargas', 'Borrar', 'Avisos', 'Seguridad', 'Push', 'Sesiones', 'Vinculos', 'Invitaciones', 'Editar', 'Planilla', 'PdfReunion', 'Api']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(M + 'Config.js', 'utf8').match(/const PASE_MIN_V_[\s\S]*?\n}\r?\n/)[0], ctx);   // el freno del pase, el de verdad (pase.test.cjs)
vm.runInContext(`const IG = { rootId: 'A', planillaId: 'P', datosId: 'Datos', duenio: 'due@x.com', admins: [] }; function respaldar_() {} function iglesias_() { return { A: IG }; } function iglesia_() { return IG; } function tokenFcm_() { return 'tk'; }`, ctx);
// Cada pedido es otra ejecución: GEN_LEIDA_ arranca vacío; lo demás lo limpia responder_.
const salida = r => { const x = JSON.parse(r.s); return x.ok ? x.data : { code: x.code, error: x.error }; }, run = s => vm.runInContext(s, ctx);
const post = (e, a, b = {}) => { run('GEN_LEIDA_ = {}; DATOS_ = {};'); return salida(ctx.doPost({ postData: { contents: J({ a, idToken: 's1.' + e, ...b }) } })); }, get = (o = {}) => { run('GEN_LEIDA_ = {}; DATOS_ = {};'); return salida(ctx.doGet({ parameter: { a: 'todo', ...o } })); };
let ok = 0, bad = 0; const eq = (n, a, b) => { if (J(a) === J(b)) ok++; else { bad++; console.log('FALLA', n, J(a), '≠', J(b)); } };
const QUE = ['revisiones', 'avisos', 'sesiones', 'notas', 'borradores'], fila = () => H.Reuniones.v[1], pasan = min => { AHORA += min * 60000; };
const disparar = f => { DISP = DISP.filter(x => x !== f || f === 'calentarCache'); run(`GEN_LEIDA_ = {}; JSON_PRE_ = {}; MEM_ = {}; PLAN_ = {}; MOD_ = {}; JSON_DIF_ = null; ${f}()`); };

// 1. Abrir con todo vacío: los archivos en un viaje, la planilla abierta una vez y cada pestaña leída una vez.
cero(); const T1 = get();
eq('todo frío: datos', [T1.canciones.map(s => [s.id, s.interprete]), T1.historial.map(x => x.id), T1.reuniones.map(r => [r.id, r.canciones.length, r.banda[0].n]), T1.personas], [[['a', 'Grupo Inventado']], ['a'], [['r1', 1, 'Eva']], ['Eva']]);
eq('todo frío: un viaje para los archivos', [V.list, V.juntas.length, V.juntas[0].length, V.porNombre], [1, 1, 8, []]); eq('todo frío: la planilla se abre una vez', V.abrir, 1);
eq('todo frío: cada pestaña, una vez', ['Reuniones', 'Registro', 'Personas', 'Cuentas'].map(n => V.hoja.filter(x => x === n).length), [1, 1, 1, 1]);
eq('se instala el activador que mantiene la caché, uno solo', DISP, ['calentarCache']);
cero(); eq('todo caliente: igual', get(), T1); eq('todo caliente: sin Drive ni planilla', [V.list, V.juntas.length, V.abrir, V.porNombre.length], [0, 0, 0, 0]);
// v303: es el caso más común; antes abría la carpeta para nada y pedía cada clave por separado.
eq('todo caliente: sin abrir la carpeta', V.carpeta, 0); eq('todo caliente: pocos viajes a la caché (' + V.cache + ')', V.cache <= 4, true);
// A los 10 minutos: solo pregunta si la planilla cambió. Si cambió a mano, la relee.
pasan(11); cero(); eq('a los 11 min: igual', get(), T1); eq('a los 11 min: una pregunta, sin leer la pestaña', [V.juntas, V.abrir], [[['get planilla']], 0]);
H.Canciones.v[1][1] = 'Otro Grupo'; MODP += 5000; pasan(11); eq('cambio a mano en Canciones: entra solo', get().canciones[0].interprete, 'Otro Grupo');
H.Personas.v.push(['Nueva', '', '']); MODP += 5000; eq('cambio a mano en Personas: con Actualizar', get({ fresco: '1' }).personas, ['Eva', 'Nueva']);

// 2. La cuenta: los archivos juntos (también el que no existe) y el candado solo cuando hay algo para anotar.
cero(); const q1 = post(DUE, 'cuenta', { que: QUE }); eq('cuenta', [q1.rol, q1.perfil.ok, q1.revisiones.sugerencias, q1.notas.r1.map(n => n.nota)], ['duenio', true, [], ['mía']]);
eq('cuenta: un viaje, nada por nombre', [V.list, V.juntas.length, V.porNombre, V.lock], [1, 1, [], 1]); eq('anota la última vez', H.Cuentas.v[1][3] instanceof Date, true);
cero(); eq('cuenta de nuevo: igual', post(DUE, 'cuenta', { que: QUE }), q1); eq('cuenta de nuevo: sin candado ni planilla', [V.lock, V.abrir], [0, 0]);
eq('otra cuenta no ve la nota privada', post(EVA, 'cuenta', { que: QUE }).notas, {});
// 3. Usuarios.
cero(); const U = post(DUE, 'cuentas'); eq('cuentas', U.map(x => [x.email, x.director, x.reuniones.length]), [[DUE, '', 0], [BEA, '', 0], [EVA, 'Eva', 1]]); eq('cuentas: nada por nombre', [V.porNombre, V.abrir <= 1], [[], true]);
cero(); eq('cuentas de nuevo: igual y sin planilla', [post(DUE, 'cuentas'), V.abrir], [U, 0]);

// 4. Guardar una reunión: queda en la planilla, la lee otro pedido, y la cola de avisos se escribe una vez.
const editar = cambios => post(DUE, 'editarReunion', { id: 'r1', yo: 's1.' + DUE, cambios }), can = tono => ({ canciones: [{ pid: 'p1', id: 'a', tono, quien: 'Eva', arr: [] }], privOk: false });
cero(); const e1 = editar(can('A')); eq('guarda y responde lo guardado', [e1.canciones[0].tono, JSON.parse(fila()[5])[0].tono, get().reuniones[0].canciones[0].tono], ['A', 'A', 'A']);
eq('la nota privada sigue', post(DUE, 'cuenta', { que: QUE }).notas.r1.map(n => n.nota), ['mía']);
eq('la cola quedó en el Drive', D('pushcola.json').r1.p, { [EVA]: ['tonos'] }); eq('un disparador', DISP.filter(f => f === 'avisosPendientes').length, 1);
pasan(2); cero(); editar(can('B'));
eq('segundo cambio: guardado', JSON.parse(fila()[5])[0].tono, 'B'); eq('segundo cambio: sin escribir en el Drive ni tocar el disparador', [V.juntas.flat().filter(x => /^patch/.test(x)), V.porNombre, V.disp], [[], [], 0]);
pasan(1.5); cero(); disparar('avisosPendientes'); eq('a los 3 min del primero pero 1,5 del último: todavía no, y se reprograma', [V.push, Object.keys(D('pushcola.json')).length, V.disp], [[], 1, 1]);
pasan(2); disparar('avisosPendientes'); eq('3 min después del último: un aviso con todo', [V.push, D('pushcola.json'), DISP], [['Cambiaron los tonos.'], {}, ['calentarCache']]);
editar(can('C')); eq('otro cambio vuelve a programar', [DISP.filter(f => f === 'avisosPendientes').length, Object.keys(D('pushcola.json'))], [1, ['r1']]);
// Suma a alguien sin celular: la cola va con el guardado; el pendiente y el registro, juntos después de avisar (v335: sin el candado).
cero(); const B = [{ n: 'Eva', c: id(EVA), i: ['Voz'] }]; editar({ banda: B.concat({ n: 'Bea', c: id(BEA), i: ['Bajo'] }), bandaBase: B });
eq('suma: en la planilla', JSON.parse(fila()[10]).map(x => [x.n, x.e]), [['Eva', EVA], ['Bea', BEA]]); eq('suma: pendiente y registro', [D('pushpend.json')[BEA].map(x => x.body), D('pushlog.json').filter(x => x.a === BEA).map(x => x.res)], [['Te agregaron a la banda.'], ['sin-token']]);
eq('suma: dos escrituras juntas', V.juntas.filter(L => L.some(x => /^patch/.test(x))).map(L => L.length), [1, 2]);
// Un director nuevo entra en Personas; uno conocido no abre la pestaña de más ni se repite.
editar({ director: 'Zoe Inventada' }); editar({ director: 'Eva' }); editar({ director: 'Zoe Inventada' }); eq('Personas: el nuevo, una vez', H.Personas.v.slice(1).map(f => f[0]), ['Eva', 'Nueva', 'Zoe Inventada']);

// 5. Escribir por id no pierde nada: archivo en la papelera, borrado o el Drive con error.
const escribir = v => { run(`JSON_ID_ = {}; escribirJson_(datos_(IG), 'avisos.json', ${J(v)})`); C.forEach((x, k) => { if (/^json:/.test(k)) C.delete(k); }); return D('avisos.json'); };
eq('primera vez', escribir([1]), [1]); ARCH[vivos('avisos.json')[0]].papelera = true; eq('en la papelera: archivo nuevo', escribir([2]), [2]);
delete ARCH[vivos('avisos.json')[0]]; eq('borrado: archivo nuevo', escribir([3]), [3]); FALLA_PATCH = 500; eq('error del Drive: por el camino de siempre', escribir([4]), [4]); FALLA_PATCH = 0; eq('sigue habiendo uno', vivos('avisos.json').length, 1);
eq('si fn falla, lo que ya había escrito se guarda', run(`(() => { try { juntar_(datos_(IG), () => { escribirJson_(datos_(IG), 'avisos.json', [5]); throw 1; }); } catch (e) {} return leerJson_(datos_(IG), 'avisos.json', 0); })()`), [5]); eq('y está en el Drive', D('avisos.json'), [5]);

// 6. Lo que otro guardó mientras se esperaba el candado no se pisa (ni lo leído antes, ni lo recordado en el pedido).
C.clear(); AL_ESPERAR = () => { const P = D('perfiles.json'); P[EVA].nombre = 'Eva Cambió'; ARCH[vivos('perfiles.json')[0]].s = J(P); poner('json:Datos:perfiles.json', J(P), 900); C.delete('v8:A:perfiles'); poner('v8:A:perfiles:gen', 'otro', 900); };
post(DUE, 'guardarPerfil', { nombre: 'Dora', instrumentos: ['Piano'] }); eq('dos perfiles a la vez: quedan los dos', [D('perfiles.json')[EVA].nombre, D('perfiles.json')[DUE].instrumentos], ['Eva Cambió', ['Piano']]);

// 7. calentarCache: a las 5 h renueva todo sin cambiar nada; a las 10 h abrir sigue sin leer el Drive.
get(); post(DUE, 'cuenta', { que: QUE }); post(DUE, 'cuentas'); const T7 = get(), DR = J(ARCH), PL = J(Object.values(H).map(h => h.v));
pasan(290); disparar('calentarCache'); eq('no escribe ningún dato', [J(ARCH) === DR, J(Object.values(H).map(h => h.v)) === PL], [true, true]);
pasan(300); cero(); eq('10 h después: igual', get(), T7); eq('10 h después: sin leer archivos ni pestañas', [V.list, V.juntas, V.abrir], [0, [['get planilla']], 0]);
// v303: si alguien guarda justo mientras calentarCache lee, no queda la copia vieja por 6 h.
AL_JUNTAR = () => { H.Reuniones.v[1][1] = 'Guardada recién'; run(`cacheDel_(ck_(IG, 'reuniones'))`); }; disparar('calentarCache'); eq('guardado en medio de calentarCache: se ve', get().reuniones[0].nombre, 'Guardada recién');
// v304: crear una invitación no escribe en el Drive ni abre la planilla, y queda guardada (la ve otro pedido).
C.delete('json:Datos:invitaciones.json'); cero(); const I1 = post(EVA, 'crearInvitacion', { reunion: 'r1' });
eq('invitación: creada', [/^[0-9a-f]{24}$/.test(I1.token), I1.reunion.id], [true, 'r1']); eq('invitación: un viaje de lectura, nada escrito en el Drive, sin planilla', [V.juntas, V.porNombre, V.abrir], [[['get invitaciones.json']], [], 0]);
C.clear(); eq('invitación: guardada aunque se borre la caché', post(DUE, 'verInvitacion', { token: I1.token }).reunion.id, 'r1');
// v305: si no hay otra escritura después, la pasa al archivo el activador; el link sirve antes, durante y después, aunque el Drive falle.
{ const enArch = () => D('invitaciones.json').filter(x => x.reunion === 'r1').length, sirve = () => post(DUE, 'verInvitacion', { token: I1.token }).reunion.id, prop = () => JSON.parse(PROP['invNuevas:A'] || '[]').length;
  eq('pendiente: no está en el archivo y el link sirve', [enArch(), prop(), sirve()], [0, 1, 'r1']);
  pasan(3 * 24 * 60); C.clear(); eq('3 días después, sin ninguna escritura: sigue y sirve', [prop(), sirve()], [1, 'r1']);
  const err = ERR.length, get0 = DATOS.getFilesByName; FALLA_PATCH = 500; DATOS.getFilesByName = () => { throw new Error('Drive caído'); }; disparar('calentarCache'); FALLA_PATCH = 0; DATOS.getFilesByName = get0;
  eq('el Drive falla al pasarla: no se pierde', [enArch(), prop()], [0, 1]); ERR.length = err; C.clear(); eq('y el link sigue', sirve(), 'r1');
  disparar('calentarCache'); eq('el activador la pasa sola', [enArch(), prop(), sirve()], [1, 0, 'r1']); C.clear(); eq('y sirve leyendo el archivo', sirve(), 'r1'); disparar('calentarCache'); eq('otra vuelta no la repite', enArch(), 1);
  // Justo entre que un pedido mira un lado y el otro, el activador la pasa: se ve igual.
  const I2 = post(EVA, 'crearInvitacion', {}); C.clear(); run(`var __l = leerJson_; leerJson_ = (d, n, x) => { if (n === 'invitaciones.json') { leerJson_ = __l; pasarInvitaciones_(IG); } return __l(d, n, x); };`); eq('pasando de un lado al otro: el link sirve', post(DUE, 'verInvitacion', { token: I2.token }).de, 'Eva Cambió'); }
// La caché de un Word nuevo: al cambiar el cancionero se olvida también lo armado con él.
run(`cacheDel_(ck_(IG, 'cancionero'))`); eq('cancionero nuevo: planilla-filas y word-ids se rearman', [viva('v8:A:planilla-filas'), viva('v8:A:word-ids')], [null, null]);
// v366: lo que se lee sin cuenta no lleva emails, ni quién cargó o cambió un dato, ni códigos que salgan del email. Lo guardado antes sigue sirviendo.
{ const sha = t => crypto.createHash('sha256').update(t).digest('hex').slice(0, 12), viejo = id(EVA), a = D('datos-canciones.json'), foto = J([{ n: 'Eva', c: viejo, i: ['Voz'] }, { n: 'Se fue', c: sha('A:nadie@x.com'), i: ['Bajo'] }]);
  a.a = { ...a.a, link: 'https://youtu.be/AAAAAAAAAAA', duenos: { link: { e: EVA, n: 'Eva Secreta' } }, cambios: [{ campo: 'bpm', antes: '', despues: 72, fecha: 'f1', admin: DUE, quien: 'Eva Secreta' }, { campo: 'link', antes: '', despues: 'x', fecha: 'f0', admin: null, quien: 'Eva Secreta', cuenta: EVA }] };
  ARCH[vivos('datos-canciones.json')[0]].s = J(a); fila()[10] = J(banda); fila()[12] = foto; fila()[6] = ''; C.clear();
  const todo = get(), L = { todo, fresco: get({ fresco: '1' }) }; for (const x of ['info', 'historial', 'personas', 'reuniones', 'canciones']) L[x] = get({ a: x }); L.cancion = get({ a: 'cancion', id: 'a' }); L.guardar = post(EVA, 'editarDatos', { cancion: 'a', campos: { spotify: 'https://open.spotify.com/track/' + 'a'.repeat(22) } });
  const malo = [/@/, /Secreta/, /linkDe|"quien":"Eva Secreta"|duenos/, new RegExp([DUE, EVA, BEA].flatMap(e => [sha(e), sha('A:' + e)]).join('|'))];
  for (const k in L) eq('sin cuenta, ' + k + ': sin error ni datos personales', [L[k].code, malo.filter(r => r.test(J(L[k]))).map(String)], [undefined, []]);
  const s = todo.canciones.find(x => x.id === 'a'), r = todo.reuniones.find(x => x.id === 'r1'), c = run(`cuentaId_(IG, '${EVA}')`);
  eq('el historial sigue, con "admin"', s.datosCambios, [{ campo: 'bpm', antes: '', despues: 72, fecha: 'f1', admin: true }, { campo: 'link', antes: '', despues: 'x', fecha: 'f0', admin: null }]);
  eq('la banda y la foto de antes, con el código nuevo; el de nadie, sin código', [r.banda[0].c, r.bandaFoto.map(x => x.c)], [c, [c, '']]); eq('el código nuevo no es el de antes', /^k[0-9a-f]{12}$/.test(c), true);
  const q = post(EVA, 'cuenta', { que: [] }); eq('cada cuenta sabe cuáles son los suyos', [q.c, q.links.sort(), post(BEA.replace('bea', 'due'), 'cuenta', { que: [] }).links], [c, ['a|link', 'a|spotify'], []]);
  eq('un código de antes que manda la app', [run(`cuentaNueva_(IG, '${viejo}')`), run(`cuentaNueva_(IG, '${c}')`), run(`cuentaNueva_(IG, 'r1')`)], [c, c, 'r1']); }
eq('sin errores en el motor', ERR, []);
console.log(`motor-velocidad: ${ok} bien, ${bad} mal`); if (bad) process.exit(1);
