// v295: Usuarios en el motor (código real por doPost, planilla, Drive y caché falsos). La lista trae instrumentos y resumen;
// el detalle, lo asociado; Admin ve y no puede cambiar nada; el Dueño quita un instrumento (las bandas no cambian) y elimina
// la cuenta: respaldo antes, en las bandas queda la persona sin cuenta, cargas e historial con el nombre como texto, sin
// perfil, token, avisos, invitaciones activas ni sesiones; si vuelve a entrar, empieza de cero. Nunca la propia ni la del
// Dueño. v300: los archivos del Drive se leen y se escriben juntos (contados), y si eso falla, uno por uno (se corre también
// así, con "uno"); la lista trae el detalle de cada cuenta. Datos inventados. Correr: node pruebas/cuentas-eliminar.test.cjs
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const M = require('path').join(__dirname, '..', 'motor') + '/';
class Hoja {
  constructor(filas) { this.v = filas.map(f => f.slice()); }
  ancho() { return Math.max(0, ...this.v.map(f => f.length)); }
  getLastRow() { return this.v.length; } getLastColumn() { return this.ancho(); }
  getDataRange() { return this.getRange(1, 1, this.v.length, this.ancho()); }
  deleteRow(r) { this.v.splice(r - 1, 1); } appendRow(f) { this.v.push(f.slice()); } setFrozenRows() {}
  getRange(r, c, nr = 1, nc = 1) {
    const h = this, fila = i => { while (h.v.length < r + i) h.v.push([]); return h.v[r - 1 + i]; }, val = (i, j) => { const x = fila(i)[c - 1 + j]; return x === undefined ? '' : x; };
    const R = { setNumberFormat: () => R, getValue: () => val(0, 0), setValue: x => { fila(0)[c - 1] = x; return R; },
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => val(i, j))),
      setValues: m => { m.forEach((f, i) => f.forEach((x, j) => { fila(i)[c - 1 + j] = x; })); return R; } };
    return R;
  }
}
const idDe = e => crypto.createHash('sha256').update('A:' + e).digest('hex').slice(0, 12);
const DUE = 'due@x.com', ADM = 'adm@x.com', PAB = 'pablo@x.com', EVA = 'eva@x.com'; let C = idDe(PAB);   // en la planilla, los códigos de antes (v366)
const J = JSON.stringify, enBanda = (n, e, i) => ({ n, c: idDe(e), e, i });
const reu = (id, nombre, fecha, director, o = {}) => [id, nombre, fecha, director, 's:h', J(o.canciones || []), o.borrada ? 'x' : '', o.foto ? 'sí' : '', 'ANTES', J(o.historial || []), o.banda ? J(o.banda) : '', '', o.foto ? J(o.foto) : ''];
const H = {
  Personas: new Hoja([['Nombre', 'borrada', 'cuenta'], ['Pablo Prueba', '', PAB], ['Eva', '', '']]),
  Registro: new Hoja([['Fecha', 'Canción', 'Tono', 'Quién', 'Origen'], ['2026-11-01', 'a', 'G', 'Pablo Prueba', ''], ['2026-11-08', 'b', 'D', 'Eva', '']]),
  Canciones: new Hoja([['Canción']]),
  Reuniones: new Hoja([['id'],
    reu('r1', 'Pasada', '2026-12-06', 'Pablo Prueba', { banda: [enBanda('Pablo', PAB, ['Voz']), enBanda('Eva', EVA, ['Bajo'])], foto: [{ n: 'Pablito', c: C, i: ['Voz'] }], historial: [{ fecha: 'f', quien: PAB, que: 'editó las canciones' }] }),
    reu('r2', 'Futura', '2027-01-03', 'Eva', { banda: [enBanda('Pablo', PAB, ['Piano', 'Voz']), { n: 'Suelto', c: '', i: [] }], canciones: [{ pid: 'i0', id: 'a', tono: 'G', quien: 'Eva' }, { pid: 'n1', nota: 'mía', priv: true, de: PAB }] }),
    reu('r3', 'Ajena', '2027-01-10', 'Eva', { banda: [enBanda('Eva', EVA, ['Voz'])] })]),
  Cuentas: new Hoja([['email', 'nombre', 'primera vez', 'última vez', 'canciones cargadas'],
    [DUE, 'Dueño Prueba', '', '', 0], [ADM, 'Ada Prueba', '', '', 0], [PAB, 'Pablo G', '', '', 0], [EVA, 'Eva', '', '', 0]]),
};
const ahora = Date.now(), en = d => new Date(ahora + d * 864e5).toISOString(), hist = JSON.parse(H.Reuniones.v[1][9]);
const F = { Datos: {
  'perfiles.json': J({ [PAB]: { nombre: 'Pablo Prueba', instrumentos: ['Voz', 'Piano'] }, [EVA]: { instrumentos: ['Voz'] }, [ADM]: { instrumentos: ['Voz'] }, [DUE]: { instrumentos: ['Voz'] } }),
  'push.json': J({ [PAB]: [{ t: 'tok' }], [EVA]: [{ t: 'tok2' }] }), 'pushpend.json': J({ [PAB]: [{ body: 'x', f: en(0) }], [ADM]: [{ body: 'y', f: en(0) }] }),
  'pushcola.json': J({ r2: { t: ahora, nombre: 'Futura', p: { [PAB]: ['tonos'], [EVA]: ['tonos'] } } }),
  'invitaciones.json': J([{ id: 'i1', h: 'h', de: PAB, reunion: 'r2', rnombre: 'Futura', creada: en(-1), vence: en(6), usos: [] }, { id: 'i2', h: 'h', de: PAB, reunion: null, rnombre: '', creada: en(-9), vence: en(-2), usos: [{ email: EVA, cuando: en(-8) }] },
    { id: 'i3', h: 'h', de: EVA, reunion: null, rnombre: '', creada: en(-1), vence: en(6), usos: [{ email: PAB, cuando: en(-1) }] }]),
  'sesiones.json': J([{ h: 'a'.repeat(64), email: PAB, creada: en(-1), uso: en(0) }, { h: 'b'.repeat(64), email: EVA, creada: en(-1), uso: en(0) }]),
  'cargas.json': J([{ id: 'n-1', estado: 'aprobada', email: PAB, nombre: 'Pablo', fecha: en(-3), datos: { titulo: 'Canción nueva' }, revision: { quien: ADM } }, { id: 'n-2', estado: 'borrador', email: PAB, nombre: 'Pablo', fecha: en(-2), datos: { titulo: 'A medias' }, texto: 'SECRETO' }, { id: 'n-3', estado: 'aprobada', email: EVA, nombre: 'Eva', fecha: en(-2), datos: { titulo: 'De Eva' } }]),
  'pedidos.json': J([{ id: 'p1', cancion: 'a', quien: PAB, nombre: 'Pablo' }, { id: 'v1', tipo: 'soy', n: 'Pabli', quien: PAB }]),
  'avisos.json': J([{ id: 'a1', quien: PAB, que: 'dato', titulo: 'Uno', leidos: [] }]), 'datos-canciones.json': J({ a: { duenos: { link: { e: PAB, n: 'Pablo' } } } }),
}, Respaldos: {} };
const carpeta = n => ({ getId: () => n, getFoldersByName: x => { let u = false; return { hasNext: () => !u && x in F, next: () => { u = true; return carpeta(x); } }; },
  getFilesByName: f => { N.porNombre.push(f); let u = false; return { hasNext: () => !u && f in F[n], next: () => { u = true; return { getBlob: () => ({ getDataAsString: () => F[n][f] }), setContent: s => { F[n][f] = s; } }; } }; },
  createFile: (f, s) => { F[n][f] = s; } });
const CACHE = new Map(), copias = [], UNO = process.argv[2] === 'uno', N = { porNombre: [], juntas: [] };
const resp = (c, s) => ({ getResponseCode: () => c, getContentText: () => s });
// El Drive de a varios. La escritura junta de cargas.json falla a propósito: tiene que ir por el camino de siempre.
const JUNTOS = UNO ? {} : { ScriptApp: { getOAuthToken: () => 't' }, Drive: { Files: { list: ({ q }) => ({ files: Object.keys(F.Datos).filter(f => q.includes(`'${f}'`)).map(f => ({ id: 'id-' + f, name: f })) }) } },
  UrlFetchApp: { fetchAll: L => { N.juntas.push(L.map(x => (x.method || 'get') + ' ' + /id-([\w.-]+)/.exec(x.url)[1])); return L.map(x => { const f = /id-([\w.-]+)/.exec(x.url)[1]; if (x.method !== 'patch') return resp(200, F.Datos[f]); if (f === 'cargas.json') return resp(500, ''); F.Datos[f] = x.payload; return resp(200, '{}'); }); } } };
const PROPS = {};
const ctx = { PROPS, PropertiesService: { getUserProperties: () => ({ setProperty() {} }), getScriptProperties: () => ({ getProperty: k => PROPS[k] || null, setProperty: (k, v) => { PROPS[k] = v; }, deleteProperty: k => { delete PROPS[k]; } }) }, console: { ...console, error() {} }, ...JUNTOS, Date, JSON, Math, __carpeta: carpeta('Datos'), __J: F,
  SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: n => H[n] || null }) },
  DriveApp: { getFileById: () => ({ getName: () => 'Planilla', makeCopy: n => copias.push([n, H.Reuniones.v[2][10], F.Datos['perfiles.json']]) }) },
  CacheService: { getScriptCache: () => ({ get: k => CACHE.has(k) ? CACHE.get(k) : null, put: (k, v) => { CACHE.set(k, String(v)); }, putAll: m => Object.keys(m).forEach(k => CACHE.set(k, m[k])), getAll: L => Object.fromEntries(L.filter(k => CACHE.has(k)).map(k => [k, CACHE.get(k)])), removeAll: L => L.forEach(k => CACHE.delete(k)), remove: k => CACHE.delete(k) }) },
  LockService: { getScriptLock: () => ({ hasLock: () => true, tryLock: () => true, releaseLock() {} }) },
  Session: { getScriptTimeZone: () => 'UTC' }, ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 1 } },
  Utilities: { computeHmacSha256Signature: (v, k) => [...crypto.createHmac('sha256', k).update(v).digest()].map(x => x > 127 ? x - 256 : x), formatDate: d => new Date(d).toISOString().slice(0, 10), DigestAlgorithm: {}, Charset: {}, getUuid: () => crypto.randomUUID(), computeDigest: (a, s) => [...crypto.createHash('sha256').update(String(s)).digest()].map(x => x > 127 ? x - 256 : x) } };
vm.createContext(ctx);
for (const f of ['Store', 'Vista', 'Tonos', 'Directores', 'Perfiles', 'Banda', 'Links', 'Cuentas', 'Cargas', 'Borrar', 'Avisos', 'Seguridad', 'Push', 'Sesiones', 'Vinculos', 'Invitaciones', 'Api']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext(`function datos_() { return __carpeta; } function respaldar_() {} function iglesia_() { return IG; } function enviarPush_() {}
  function cancionero_() { return [{ id: 'a', titulo: 'Uno' }, { id: 'b', titulo: 'Dos' }]; } function itemAlDia_(x) { return x; } function anotarPasadas_() {}
  function buscarSubcarpeta_(p, n) { const it = p.getFoldersByName(n); return it.hasNext() ? it.next() : null; }
  function cuentaGoogle_(t) { if (!/^g:/.test(t || '')) throw apiError_('Entrá con Google.', 'cuenta'); return { email: t.slice(2), nombre: 'Pablo G' }; }
  function tokenInfo_(t) { return cuentaGoogle_(t); } const IG = { rootId: 'A', planillaId: 'P', duenio: 'due@x.com', admins: ['adm@x.com'] };`, ctx);
C = vm.runInContext(`cuentaId_(IG, '${PAB}')`, ctx);
const post = (quien, a, b = {}) => { const r = JSON.parse(ctx.doPost({ postData: { contents: J({ a, idToken: 'g:' + quien, ...b }) } }).s); return r.ok ? r.data : { code: r.code, error: r.error }; };
let ok = 0, bad = 0; const eq = (n, a, b) => { if (J(a) === J(b)) ok++; else { bad++; console.log('FALLA', n, J(a), '≠', J(b)); } };
const D = f => JSON.parse(F.Datos[f]), bandas = id => JSON.parse(H.Reuniones.v.find(r => r[0] === id)[10]);

// 1. Ver: Dueño y Admin; un Usuario, no.
eq('usuario no ve la lista', post(EVA, 'cuentas').code, 'admin'); eq('usuario no ve el detalle', post(EVA, 'cuentaDetalle', { c: C }).code, 'admin');
for (const q of [DUE, ADM]) { const x = post(q, 'cuentas').find(y => y.email === PAB);
  eq('lista ' + q, [x.c, x.nombre, x.instrumentos, x.bandas, x.cargadas], [C, 'Pablo Prueba', ['Voz', 'Piano'], 2, 1]); }
const d = post(ADM, 'cuentaDetalle', { c: C });
eq('detalle: reuniones', d.reuniones.map(r => [r.nombre, r.dirigio, r.toca]), [['Futura', false, ['Piano', 'Voz']], ['Pasada', true, ['Voz']]]);
eq('detalle: cargas y borradores, sin el texto', [d.cargas.map(x => [x.titulo, x.estado]), J(d).includes('SECRETO')], [[['Canción nueva', 'aprobada'], ['A medias', 'borrador']], false]);
eq('detalle: canciones que dirigió', d.canciones.map(x => [x.titulo, x.t]), [['Uno', 'G']]);
eq('detalle: invitaciones', d.invitaciones.map(x => [x.reunion, x.estado, x.usos]), [['Futura', 'activa', 0], ['', 'vencida', 1]]);
eq('la lista ya trae el mismo detalle', post(ADM, 'cuentas').find(x => x.c === C), d);
eq('detalle: cuenta que no existe', post(DUE, 'cuentaDetalle', { c: 'nada' }).code, 'no-existe');

// 2. Admin (y Usuario) no cambian nada.
const foto = () => J([F, H]), antes = foto();
for (const q of [ADM, EVA]) { eq('no edita el perfil ' + q, post(q, 'editarPerfil', { c: C, nombre: 'Otro', instrumentos: ['Voz'] }).code, 'duenio'); eq('no elimina ' + q, post(q, 'eliminarCuenta', { c: C }).code, 'duenio'); }
// 3. Ni la propia, ni la del Dueño, ni un Administrador sin destildarlo antes.
eq('no la propia', post(DUE, 'eliminarCuenta', { c: idDe(DUE) }).code, 'propia');
eq('no un administrador', post(DUE, 'eliminarCuenta', { c: idDe(ADM) }).code, 'es-admin');
ctx.__pab = PAB; eq('no la del Dueño (motor)', vm.runInContext(`(() => { try { eliminarCuenta_(IG, 'otro@x.com', cuentaId_(IG, 'due@x.com')); return 'la borró'; } catch (e) { return e.code; } })()`, ctx), 'duenio');
eq('nada cambió', foto() === antes, true); eq('sin respaldos de más', copias.length, 0);

// 4. Quitar un instrumento (v332: desde Editar perfil): el perfil cambia, las bandas no.
eq('quita Voz', post(DUE, 'editarPerfil', { c: C, nombre: 'Pablo Prueba', instrumentos: ['Piano'] }).instrumentos, ['Piano']);
eq('perfil', (({ nombre, instrumentos }) => ({ nombre, instrumentos }))(D('perfiles.json')[PAB]), { nombre: 'Pablo Prueba', instrumentos: ['Piano'] });
eq('bandas iguales', [bandas('r1')[0].i, bandas('r2')[0].i], [['Voz'], ['Piano', 'Voz']]);
eq('no puede quedar sin ninguno', [post(DUE, 'editarPerfil', { c: C, nombre: 'Pablo Prueba', instrumentos: [] }).code, D('perfiles.json')[PAB].instrumentos], ['formato', ['Piano']]);

// 5. Eliminar.
CACHE.set('cta:A:' + PAB, '1');
// v304: una invitación recién creada espera en las Propiedades: tampoco puede quedar ahí con el email.
PROPS['invNuevas:A'] = J([{ id: 'i4', k: 1, h: 'h', de: PAB, reunion: null, rnombre: '', creada: en(0), vence: en(7), usos: [] }, { id: 'i5', k: 1, h: 'h', de: EVA, reunion: null, rnombre: '', creada: en(0), vence: en(7), usos: [] }]);
CACHE.clear(); CACHE.set('cta:A:' + PAB, '1'); N.porNombre = []; N.juntas = [];
const planAntes = JSON.parse(J(H)), perfAntes = F.Datos['perfiles.json'];
const L = post(DUE, 'eliminarCuenta', { c: C });
if (!UNO) { eq('una sola lectura y una sola escritura juntas', N.juntas.map(x => [x[0].split(' ')[0], x.length > 5]), [['get', true], ['patch', true]]);
  eq('por nombre, solo la que falló', N.porNombre, ['cargas.json']); }
eq('responde que la eliminó', L, true); eq('otra vez: ya no está', post(DUE, 'eliminarCuenta', { c: C }).code, 'no-existe');
eq('sale de la lista', post(DUE, 'cuentas').map(x => x.email).sort(), [ADM, DUE, EVA]);
eq('banda: sin cuenta, mismo nombre e instrumentos', [bandas('r1')[0], bandas('r2')[0]], [{ n: 'Pablo Prueba', c: '', i: ['Voz'] }, { n: 'Pablo Prueba', c: '', i: ['Piano', 'Voz'] }]);
eq('banda: los demás igual', [bandas('r1')[1], bandas('r2')[1], bandas('r3')], [{ ...enBanda('Eva', EVA, ['Bajo']), c: vm.runInContext(`cuentaId_(IG, '${EVA}')`, ctx) }, { n: 'Suelto', c: '', i: [] }, [enBanda('Eva', EVA, ['Voz'])]]);
eq('foto de la banda: el nombre de ese día, sin cuenta', JSON.parse(H.Reuniones.v[1][12]), [{ n: 'Pablito', c: '', i: ['Voz'] }]);
eq('la reunión no figura como modificada', H.Reuniones.v[1][8], 'ANTES');
eq('historial con el nombre', JSON.parse(H.Reuniones.v[1][9]), [{ ...hist[0], quien: 'Pablo Prueba' }]);
eq('la app lo ve sin cuenta (sin caché vieja)', JSON.parse(ctx.doGet({ parameter: { a: 'reuniones' } }).s).data.find(r => r.id === 'r2').banda[0], { n: 'Pablo Prueba', c: '', i: ['Piano', 'Voz'] });
eq('director: sigue en la lista, sin cuenta', H.Personas.v[1], ['Pablo Prueba', '', '']);
eq('Registro igual', H.Registro.v[1][3], 'Pablo Prueba');
eq('cargas y borradores quedan', D('cargas.json').map(x => [x.id, x.estado, x.email]), [['n-1', 'aprobada', 'Pablo Prueba'], ['n-2', 'borrador', 'Pablo Prueba'], ['n-3', 'aprobada', EVA]]);
eq('pedidos: quedan; el "soy" se cierra', D('pedidos.json').map(x => [x.quien, x.resuelto || '']), [['Pablo Prueba', ''], ['Pablo Prueba', 'cuenta eliminada']]);
eq('invitaciones: la activa no; la vencida y las de otros sí', D('invitaciones.json').map(x => [x.id, x.de, x.usos.map(u => u.email)]), [['i2', 'Pablo Prueba', [EVA]], ['i3', EVA, ['Pablo Prueba']], ['i5', EVA, []]]);
eq('invitaciones recién creadas: nada con el email en las Propiedades', J(PROPS).includes(PAB), false);
eq('invitaciones: se ven con el nombre', post(DUE, 'invitaciones').map(x => [x.de, x.usos.map(u => u.nombre)]), [['Eva', []], ['Eva', ['Pablo Prueba']], ['Pablo Prueba', ['Eva']]]);
eq('lo de los demás sigue', [Object.keys(D('push.json')), Object.keys(D('pushpend.json')), Object.keys(D('pushcola.json').r2.p), D('sesiones.json').map(x => x.email), Object.keys(D('perfiles.json')).length], [[EVA], [ADM], [EVA], [EVA], 3]);
eq('el email no queda en ningún lado', J([F.Datos, H]).includes(PAB), false);
// Respaldo: antes de tocar nada.
eq('sin copiar la planilla entera', copias.length, 0);
const res = Object.keys(F.Respaldos); const RJ = res.length === 1 ? JSON.parse(F.Respaldos[res[0]]) : {};
eq('respaldo: nombre', /antes de eliminar la cuenta de Pablo Prueba/.test(res[0]), true);
// Con el respaldo se puede volver atrás: cada fila de la planilla que cambió está entera, como era.
for (const h of ['Reuniones', 'Personas', 'Cuentas']) { const a = planAntes[h].v, hoy = H[h].v.map(f => J(f)), cambio = a.map((f, i) => hoy.includes(J(f)) ? 0 : i + 1).filter(Boolean);
  eq('respaldo: filas de ' + h, [RJ.planilla[h].map(x => x.fila), RJ.planilla[h].every(x => J(x.valores.slice(0, a[x.fila - 1].length)) === J(a[x.fila - 1]))], [cambio, true]); }
eq('respaldo: el perfil como era', RJ.perfil, JSON.parse(perfAntes)[PAB]);
eq('respaldo de Datos', [RJ.cuenta.email, RJ.perfil.instrumentos, RJ.pendientes.length, RJ.archivos['cargas.json'].length], [PAB, ['Piano'], 1, 3]);
eq('sin llaves ni tokens en el respaldo', /sesiones|push\.json/.test(F.Respaldos[res[0]]), false);

// 6. Vuelve a entrar: de cero.
const e = post(PAB, 'entrar'); eq('de cero: perfil obligatorio', [e.rol, e.perfilOk], ['usuario', false]);
const n = post(DUE, 'cuentaDetalle', { c: C });
eq('de cero: sin nada asociado', [n.instrumentos, n.bandas, n.reuniones, n.cargas, n.canciones, n.invitaciones], [[], 0, [], [], [], []]);
eq('de cero: sin sus borradores', post(PAB, 'misBorradores'), []);
if (!UNO) try { require('child_process').execFileSync(process.execPath, [__filename, 'uno'], { stdio: 'inherit' }); } catch (e) { bad++; }
console.log(`cuentas-eliminar${UNO ? ' (de a uno)' : ''}: ${ok} bien, ${bad} mal`); process.exit(bad ? 1 : 0);
