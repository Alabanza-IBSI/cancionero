// v335: aprobar, renombrar y corregir una canción escriben sus archivos en un solo viaje, todo o nada: si uno falla, los demás (y el Word)
// vuelven a como estaban. Los avisos salen con el candado suelto. Cada pedido deja su medida. Código real del motor por doPost, con el
// Drive, la planilla y FCM falsos del armado de motor-velocidad. Canciones inventadas. Correr: node pruebas/todo-o-nada.test.cjs
const fs = require('fs'), vm = require('vm'), M = require('path').join(__dirname, '..', 'motor') + '/', P = require('path').join(__dirname, 'motor-velocidad.test.cjs');
const B = fs.readFileSync(P, 'utf8').split('// 1. Abrir con todo vacío'); if (B.length !== 2) throw new Error('motor-velocidad cambió: no encuentro el armado');
const K = new Function('require', '__dirname', 'process', B[0] + '; return { post, D, H, C, ctx, run, crear, vivos, disparar, DUE, EVA, ARCH, V, MED, ERR, eq, tiene: () => tiene, pasan, cuenta: () => [ok, bad] };')(require, __dirname, process);
const { post, D, H, C, ctx, run, crear, vivos, DUE, EVA, ARCH, V, MED, ERR, eq } = K, J = JSON.stringify, ADM = 'adm@x.com';

// El Drive: se le puede pedir que falle al escribir un archivo (FALLA: nombre → cuántas veces), por el viaje junto y por el de a uno.
let FALLA = {}, sinCandado = []; const falla = n => FALLA[n] > 0 && FALLA[n]-- > 0, resp = (c, s) => ({ getResponseCode: () => c, getContentText: () => s });
const red0 = ctx.UrlFetchApp.fetchAll;
ctx.UrlFetchApp.fetchAll = L => {
  if (L.some(x => x.url.includes('fcm'))) sinCandado.push(!K.tiene());
  const nom = x => (ARCH[(/files\/(f\d+)/.exec(x.url) || [])[1]] || {}).n;
  if (!L.some(x => x.method === 'post' && x.url.includes('multipart')) && !L.some(x => x.method === 'patch' && FALLA[nom(x)])) return red0(L);
  V.juntas.push(L.map(x => x.method + ' ' + (nom(x) || 'nuevo')));
  return L.map(x => { if (x.method === 'post') { const [, a, b] = x.payload.split('--cancionero-json').map(p => p.split('\r\n\r\n')[1]), n = JSON.parse(a).name; return falla(n) ? resp(500, '') : resp(200, J({ id: crear(n, b.trim()) })); }
    const n = nom(x); if (falla(n)) return resp(500, ''); ARCH[/files\/(f\d+)/.exec(x.url)[1]].s = x.payload; return resp(200, '{"trashed":false}'); });
};
const archivo = i => ({ getId: () => i, getName: () => ARCH[i].n, isTrashed: () => ARCH[i].papelera, setTrashed: x => { ARCH[i].papelera = x; }, getLastUpdated: () => new Date(), getBlob: () => ({ getDataAsString: () => ARCH[i].s }),
  setContent: s => { if (falla(ARCH[i].n)) throw new Error('Error del servicio: Drive'); ARCH[i].s = s; } });
const carpeta = id => ({ getId: () => id, getFilesByName: n => { const L = vivos(n); return { hasNext: () => L.length > 0, next: () => archivo(L.shift()) }; },
  createFile: (n, s) => { if (typeof n === 'object') { s = n.s; n = n.n; } if (falla(n)) throw new Error('Error del servicio: Drive'); return archivo(crear(n, s)); } });
ctx.DriveApp = { getFolderById: carpeta, getFileById: i => ARCH[i] ? archivo(i) : { getLastUpdated: () => new Date(0) } };
// El Word: cada guardado es una versión.
const VER = {}, ver = i => VER[i] || (VER[i] = [{ id: 'v1', s: ARCH[i].s }]);
ctx.Drive.Files.update = (m, i, b) => { ver(i).push({ id: 'v' + (VER[i].length + 1), s: b.s }); ARCH[i].s = b.s; if (m.name) ARCH[i].n = m.name; return { id: i, modifiedTime: new Date().toISOString(), headRevisionId: VER[i][VER[i].length - 1].id }; };
ctx.Drive.Revisions = { list: i => ({ revisions: ver(i).map(x => ({ id: x.id })) }) };
ctx.UrlFetchApp.fetch = u => { const [, i, r] = /files\/(f\d+)\/revisions\/(\w+)/.exec(u); return { getBlob: () => ({ s: ver(i).find(x => x.id === r).s, setContentType() { return this; } }) }; };
ctx.SpreadsheetApp.flush = () => {};
for (const f of ['Convertir', 'Importar', 'Word', 'Links', 'Planilla']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
run(`IG.letrasId = 'Letras'; IG.prueba = true; IG.admins = ['${ADM}']; function subcarpeta_(d, n) { return DriveApp.getFolderById(n); } function docxDe_(t, n) { return { n, s: t }; }
  var FILAS = [], FILA_MAL = false; function agregarFilaPlanilla_(ig, s, w) { if (FILA_MAL) throw new Error('planilla rota'); FILAS.push(w.nombre); }`);
{ const S = D('sesiones.json'); S.push(Object.assign({}, S[0], { h: require('crypto').createHash('sha256').update('s1.' + ADM).digest('hex'), email: ADM, nombre: 'Ada' })); ARCH[vivos('sesiones.json')[0]].s = J(S);
  const p = D('perfiles.json'); p[ADM] = p[DUE]; ARCH[vivos('perfiles.json')[0]].s = J(p); ARCH[vivos('push.json')[0]].s = J({ [DUE]: [{ t: 'tokDue' }] }); crear('ediciones.json', '[]'); }
const TODOS = ['import-estado.json', 'cancionero.json', 'datos-canciones.json', 'cargas.json', 'novedades.json', 'avisos.json', 'ediciones.json'];
const foto = () => J([TODOS.map(n => vivos(n).map(i => ARCH[i].s)), Object.keys(ARCH).filter(i => !ARCH[i].papelera && /\.docx$|^n-/.test(ARCH[i].n)).map(i => [ARCH[i].n, ARCH[i].s]), run('FILAS')]);
const limpio = () => { V.juntas.length = 0; V.porNombre.length = 0; V.push.length = 0; sinCandado = []; FALLA = {}; }, escrituras = () => V.juntas.filter(L => L.some(x => /^(patch|post)/.test(x)));
const canciones = () => { run('GEN_LEIDA_ = {}'); return JSON.parse(ctx.doGet({ parameter: { a: 'todo' } }).s).data.canciones; };
const texto = 'Prueba [G]\n[Estrofa 1]\nG       C\nletra inventada de prueba\n[Coro]\nD       G\notro renglón inventado';
const cargar = t => post(EVA, 'publicar', { datos: { titulo: t, tono: 'G', interprete: 'Grupo Inventado', bpm: 80 }, texto, original: texto }).id;

// 1. Aprobar: un solo viaje, todo guardado.
const a = cargar('Prueba Uno'); limpio(); const r1 = post(DUE, 'aprobarCarga', { id: a });
eq('aprobar: responde con el Word', [r1.cancion && r1.cancion.titulo, r1.word], ['Prueba Uno', 'Prueba Uno [G].docx']);
eq('aprobar: una sola escritura, con los 6 archivos; la segunda es del aviso a quien la cargó, ya guardada (v336)', [escrituras().map(L => L.length), escrituras()[1].every(x => / push/.test(x) || / nuevo$/.test(x))], [[6, 2], true]);
eq('aprobar: quedó todo', [D('cargas.json')[0].estado, D('cancionero.json').some(s => s.id === a), !!D('import-estado.json').canciones[a], D(a + '.json').id, D('datos-canciones.json')[a].bpm, D('novedades.json')[0], run('FILAS')].map(x => x && x.id ? x.id : x), ['aprobada', true, true, a, 80, a, ['Prueba Uno [G].docx']]);
eq('aprobar: la app la ve', canciones().find(s => s.id === a).titulo, 'Prueba Uno');

// 2. Aprobar con una falla en cada archivo que importa: nada cambia y se puede volver a intentar.
const b = cargar('Prueba Dos');
for (const n of ['import-estado.json', 'cancionero.json', 'datos-canciones.json', 'cargas.json', b + '.json']) {
  limpio(); const antes = foto(), v = J(canciones()); FALLA[n] = 2; const r = post(DUE, 'aprobarCarga', { id: b });
  eq('aprobar, falla ' + n + ': avisa', r.code, 'drive'); eq('aprobar, falla ' + n + ': todo como estaba', foto(), antes); eq('aprobar, falla ' + n + ': la app ve lo mismo', J(canciones()), v);
}
limpio(); { const antes = foto(); FALLA['cancionero.json'] = 3; FALLA['cargas.json'] = 3; post(DUE, 'aprobarCarga', { id: b }); eq('fallan dos y también la primera vuelta atrás: insiste', foto(), antes); }
limpio(); { const antes = foto(); run('var _c = cancionDe_; cancionDe_ = function () { throw new Error("roto"); }'); eq('falla antes de escribir', post(DUE, 'aprobarCarga', { id: b }).code, 'word'); run('cancionDe_ = _c'); eq('falla antes de escribir: nada escrito', [foto(), escrituras()], [antes, []]); }
limpio(); FALLA['cancionero.json'] = 1; eq('falla una vez el viaje junto: va de a uno y se aprueba', [post(DUE, 'aprobarCarga', { id: b }).id, D('cancionero.json').some(s => s.id === b)], [b, true]);
{ const c = cargar('Prueba Tres'); limpio(); run('FILA_MAL = true'); post(DUE, 'aprobarCarga', { id: c }); run('FILA_MAL = false');
  eq('sin la fila de la planilla: aprobada igual y avisa (como siempre)', [D('cargas.json')[0].estado, D('avisos.json')[0].que], ['aprobada', 'planilla']); }
{ const c = cargar('Prueba Cuatro'); limpio(); FALLA['novedades.json'] = 2; eq('una novedad que no se anota no frena', [post(DUE, 'aprobarCarga', { id: c }).id, D('cancionero.json').some(s => s.id === c)], [c, true]); }

// 2b. Borrar (v365): un solo viaje, todo o nada; si falla, el Word sale de la papelera. Y aprobar no relee las reuniones si ninguna usa la canción.
{ run('filasAlBorrar_ = () => ({ filas: [9], hereda: "" }); var BORRADAS = []; aplicarFilasAlBorrar_ = (ig, x) => BORRADAS.push(x.filas[0]);');
  const c = cargar('Prueba Borrar'); let n = 0; const f0 = ctx.reuniones_; ctx.reuniones_ = ig => { n++; return f0(ig); }; eq('aprobar: reuniones, una sola vez y ninguna la usa', [post(DUE, 'aprobarCarga', { id: c }).reuniones, n], [[], 1]); ctx.reuniones_ = f0;
  const w = vivos('Prueba Borrar [G].docx')[0]; ARCH[vivos('pedidos.json')[0] || crear('pedidos.json', '[]')].s = J([{ id: 'p1', cancion: c, quien: EVA, titulo: 'x' }]); ctx.CacheService.getScriptCache().removeAll(['json:Datos:pedidos.json']);
  for (const f of ['import-estado.json', 'cancionero.json', 'cargas.json']) { limpio(); const antes = foto(), v = J(canciones()); FALLA[f] = 2; const r = post(ADM, 'borrarCancion', { id: c });
    eq('borrar, falla ' + f, [r.code, foto() === antes, J(canciones()) === v, ARCH[w].papelera, run('BORRADAS').length, V.push.length], ['drive', true, true, false, 0, 0]); }
  limpio(); eq('borrar', [post(ADM, 'borrarCancion', { id: c }).id, D('cargas.json').find(x => x.id === c).estado, D('cancionero.json').some(s => s.id === c), ARCH[w].papelera, J(run('BORRADAS')), D('avisos.json')[0].que, canciones().some(s => s.id === c)], [c, 'borrada', false, true, '[9]', 'borro', false]);
  eq('borrar: los archivos de la canción en un viaje', escrituras()[0].filter(x => /cargas|estado|cancionero|avisos/.test(x)).length, 4); }

// 3. Renombrar y corregir (un Administrador: además avisa y queda en Avisos).
limpio(); const rn = post(ADM, 'renombrarCancion', { cancion: a, nombre: 'Prueba Otra' });
eq('renombrar', [rn.cancion.titulo, vivos('Prueba Otra [G].docx').length, D('cancionero.json').find(s => s.id === a).titulo, D('avisos.json')[0].que], ['Prueba Otra', 1, 'Prueba Otra', 'nombre']);
eq('renombrar: lo de la canción en un viaje', escrituras()[0].sort(), [a + '.json', 'avisos.json', 'cancionero.json', 'import-estado.json', 'novedades.json'].map(n => 'patch ' + n).sort());
eq('el aviso sale con el candado suelto', [V.push.length, sinCandado], [1, [true]]);
const lineas = [{ t: 'sec', v: 'Coro' }, { t: 'ly', v: 'letra corregida inventada' }];
limpio(); const ed = post(ADM, 'editarCancion', { cancion: a, lineas });
eq('corregir', [ed.guardada, J(ed.cancion.lineas).includes('corregida'), D('ediciones.json')[0].resultado, D('avisos.json')[0].que, V.push.length, sinCandado], [true, true, 'word', 'letra', 1, [true]]);
eq('corregir: un viaje para la canción y otro para el registro del aviso', escrituras().length, 2);
for (const [que, f] of [['renombrar', () => post(ADM, 'renombrarCancion', { cancion: a, nombre: 'Prueba Rota' })], ['corregir', () => post(ADM, 'editarCancion', { cancion: a, lineas: [{ t: 'ly', v: 'esto no tiene que quedar' }] })]])
  for (const n of ['import-estado.json', 'cancionero.json', a + '.json']) {
    limpio(); const sinReg = () => { const s = JSON.parse(foto()); s[0][6] = 0; return J(s); }, antes = sinReg(); FALLA[n] = 2; const r = f();
    eq(que + ', falla ' + n, [r.code, V.push.length], ['drive', 0]); eq(que + ', falla ' + n + ': archivos y Word como estaban', sinReg(), antes);
  }
eq('corregir con falla: queda en el registro de ediciones', D('ediciones.json')[0].resultado, 'error');
{ limpio(); const w = vivos('Prueba Otra [G].docx')[0], antes = ARCH[w].s, g = ctx.LockService.getScriptLock;
  ctx.LockService.getScriptLock = () => Object.assign(g(), { tryLock: () => false }); const r = post(DUE, 'editarCancion', { cancion: a, lineas }); ctx.LockService.getScriptLock = g;
  eq('corregir con el motor ocupado: el Word vuelve', [r.code, ARCH[w].s], ['ocupado', antes]); }

// 3a. v359: con la canción van las reuniones que la usan (suelta o en un medley); si leerlas falla, el guardado queda igual.
{ const r0 = ctx.reuniones_, c = { cancion: { id: 'x' } }; ctx.reuniones_ = () => [{ id: 'r1', canciones: [{ id: 'x' }] }, { id: 'r2', canciones: [{ nota: 'n' }, { canciones: [{ id: 'x' }] }] }, { id: 'r3', canciones: [{ id: 'y' }] }];
  eq('las reuniones de la canción', J(ctx.conReuniones_('A', c).reuniones.map(r => r.id)), J(['r1', 'r2'])); eq('sin canción, nada', ctx.conReuniones_('A', { guardada: false }).reuniones, undefined);
  ctx.reuniones_ = () => { throw new Error('Drive'); }; eq('si falla, el guardado queda', ctx.conReuniones_('A', c), c); ctx.reuniones_ = r0; eq('editarCancion la manda', Array.isArray(ed.reuniones), true); }

// 3b. La caché, en pocos viajes y sin copias viejas (v335).
{ const c = ctx.CacheService.getScriptCache(), viajes = f => { let n = 0; const O = {}; Object.keys(c).forEach(k => { O[k] = c[k]; c[k] = (...x) => { n++; return O[k](...x); }; }); try { f(); } finally { Object.assign(c, O); } return n; };
  const vista = i => canciones().find(s => s.id === i), corr = (i, v) => post(DUE, 'editarCancion', { cancion: i, lineas: [{ t: 'ly', v }] }), PF = 'v7:A:planilla-filas', pone = () => c.put(PF, J({ m: '', d: { t: {}, f: [], marca: 1 } }), 900), marca = () => /marca/.test(c.get(PF) || '');
  const x = cargar('Prueba Viajes'); pone(); const N = [viajes(() => run(`IG.zz = 1; guardarCancion_(IG, () => aprobarCarga_(IG, '${x}', '${DUE}', {}))`))]; eq('aprobar: la planilla se vuelve a leer (hay Word nuevo)', marca(), false);
  pone(); N.push(viajes(() => run(`guardarCancion_(IG, () => renombrarCancion_(IG, '${DUE}', 'duenio', '${x}', 'Prueba Viajes B'))`))); eq('renombrar: no se vuelve a leer', marca(), true);
  N.push(viajes(() => run(`editarCancion_(IG, { email: '${DUE}' }, 'duenio', '${x}', [{ t: 'ly', v: 'viajes inventados' }], '', null)`))); eq('corregir: no se vuelve a leer', marca(), true); c.remove(PF);
  console.log('viajes a la caché: aprobar, renombrar, corregir = ' + N); eq('pocos viajes a la caché', N.every(n => n <= 45), true);
  eq('y la app ve lo nuevo', [vista(x).titulo, J(vista(x).lineas).includes('viajes inventados')], ['Prueba Viajes B', true]);
  // Otro pedido lee lo viejo y lo pone en la caché justo mientras se escribe: después se ve lo nuevo.
  const f0 = ctx.UrlFetchApp.fetchAll, viejo = D('cancionero.json'); ctx.UrlFetchApp.fetchAll = L => { if (L.some(q => q.method === 'patch')) c.put('v7:A:cancionero', J(viejo), 900); return f0(L); };
  corr(x, 'mientras otro leía'); ctx.UrlFetchApp.fetchAll = f0; eq('una lectura en el medio no deja la copia vieja', J(vista(x).lineas).includes('mientras otro leía'), true);
  // La caché no acepta todo junto: va de a uno y nunca queda el texto viejo.
  const p0 = c.putAll, g0 = c.put; c.putAll = (m, t) => { if (Object.keys(m).some(k => /^json:/.test(k))) throw new Error('muy grande'); return p0(m, t); };
  corr(x, 'sin lugar en la caché'); c.putAll = p0; eq('la caché rechaza los textos: se ve lo nuevo igual', J(vista(x).lineas).includes('sin lugar'), true);
}

// 4. La medida de cada pedido, y los lentos aparte.
const med = () => Object.keys(MED).map(k => [k.split(':')[0], JSON.parse(MED[k])]);
eq('una medida por pedido, con el código de error', [med().some(([, m]) => m.a === 'aprobarCarga' && !m.x), med().some(([, m]) => m.a === 'aprobarCarga' && m.x === 'drive'), med().some(([, m]) => m.a === 'todo')], [true, true, true]);
eq('sin nombres, emails ni canciones', /@|Prueba|Ada|n-/.test(J(Object.values(MED))), false);
Object.keys(MED).forEach(k => delete MED[k]);
run(`T_ = { 'candado-espera': 4000, candado: 9000, planilla: 2000, drive: 5000, avisos: 700, cache: 1500, 'planilla-leer': 1100 }; APP_V_ = 'v335'; anotarMedida_('editarReunion', 23000, ''); for (let i = 0; i < 320; i++) anotarMedida_('todo', 5, '');`);
const LM = post(DUE, 'mediciones'); eq('quedan 300, y el lento no se pierde', [LM.filter(m => m.a === 'todo').length, LM.filter(m => m.ms > 10000).map(({ f, ...m }) => m)], [300, [{ a: 'editarReunion', ms: 23000, e: 4000, c: 9000, p: 2000, d: 5000, n: 700, k: 1500, l: 1100, v: 'v335' }]]);
eq('con su hora', Math.abs(LM[0].f - run('Date.now()')) < 1000, true);
eq('las lee solo el Dueño', post(ADM, 'mediciones').code, 'duenio');
const esperados = /guardarTodo_|QUEDÓ A MEDIAS|roto|conReuniones_: Drive/; eq('sin errores inesperados en el motor', ERR.filter(x => !esperados.test(x)), []);
const [ok, bad] = K.cuenta(); console.log(`todo-o-nada: ${ok} ok, ${bad} fallas`); process.exit(bad ? 1 : 0);
