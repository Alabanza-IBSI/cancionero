// Borradores (v243) con el código real del motor (Api.js, Cargas.js, Borrar.js) y datos falsos. Cada pedido pasa por
// doPost y vuelve a leer lo guardado (caché vacía, como otra ejecución). Lo de afuera (Google, Drive, planilla) es falso.
// Correr: node pruebas/borradores.test.cjs
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const M = require('path').join(__dirname, '..', 'motor') + '/';
const ctx = { console, Utilities: { getUuid: () => crypto.randomUUID() } };
vm.createContext(ctx);
vm.runInContext(`
  var F = {}, CACHE = {}, PLANILLA = [], FALLA_WORD = false, IG_PEDIDO_ = null;
  const ck_ = (ig, w) => ig.rootId + ':' + w;
  function cacheGet_(k) { return CACHE[k] ? JSON.parse(CACHE[k]) : null; } function cachePut_(k, v) { CACHE[k] = JSON.stringify(v); } function cacheDel_(k) { delete CACHE[k]; }
  function datos_(ig) { return ig.rootId; }
  function leerJson_(d, n, def) { return F[d + '/' + n] ? JSON.parse(F[d + '/' + n]) : def; }
  function escribirJson_(d, n, v) { F[d + '/' + n] = JSON.stringify(v); }
  var ContentService = { MimeType: { JSON: 1 }, createTextOutput: s => ({ s, setMimeType() { return this; } }) };
  const IG = { rootId: 'A', duenio: 'duenio@x', admins: ['admin@x'], prueba: true };
  function iglesia_() { return IG; }
  // "g:<email>" es una cuenta verificada (Google falso).
  function cuentaSinPerfil_(t) { if (!/^g:/.test(t || '')) throw apiError_('Esta acción necesita ingresar con Google.', 'cuenta'); return { email: t.slice(2), nombre: t.slice(2) }; }
  function verificarCuenta_(t) { return cuentaSinPerfil_(t); }
  function rolDe_(ig, e) { return e === ig.duenio ? 'duenio' : ig.admins.includes(e) ? 'admin' : 'usuario'; }
  function verificarAdmin_(ig, t) { const e = cuentaSinPerfil_(t).email, r = rolDe_(ig, e); if (r !== 'duenio' && r !== 'admin') throw apiError_('No es admin.', 'admin'); return e; }
  function conLock_(fn) { return fn(); } function todoONada_(ig, fn) { return fn(); } function conReuniones_(ig, r) { return r; } function trasGuardar_(fn) { fn(); } function precargar_() {} function juntar_(d, fn) { return fn(); } function cuentaAnotada_() { return true; } function perfiles_() { return {}; }
  function conNombres_(ig, L) { return L; }
  function pedidos_(ig) { return leerJson_(datos_(ig), 'pedidos.json', []); }
  function sugerenciasPendientes_() { return []; } function planillaParaRevisar_() { return []; }
  function cancionero_(ig) { return leerJson_(datos_(ig), 'cancionero.json', []).concat(cancionesCargadas_(ig)); }
  function cancioneroConDatos_(ig) { return cancionero_(ig); }
  function anotarCuenta_() {} function perfilDe_() { return {}; } function perfilVista_() { return {}; } const INSTRUMENTOS_ = []; function esLlave_() { return false; } function cuentaId_() { return ''; } function cuentaNueva_(ig, c) { return c; } function misLinks_() { return []; }
  function sesionesLista_() { return []; } function misNotas_() { return []; }
  function avisosPara_(ig) { return leerJson_(datos_(ig), 'avisos.json', []); }
  function agregarAviso_(ig, a) { const L = leerJson_(datos_(ig), 'avisos.json', []); L.unshift(a); escribirJson_(datos_(ig), 'avisos.json', L); }
  function anotarNovedad_(ig, id, tipo) { const L = leerJson_(datos_(ig), 'novedades.json', []); L.unshift({ id, tipo }); escribirJson_(datos_(ig), 'novedades.json', L); }
  function wordDeCarga_(ig, c) { if (FALLA_WORD) throw apiError_('No se pudo crear el Word.', 'drive');
    c.word = { nombre: c.song.titulo + '.docx' };
    escribirJson_(datos_(ig), 'cancionero.json', leerJson_(datos_(ig), 'cancionero.json', []).concat([Object.assign({}, c.song)])); return c.song; }
  function agregarFilaPlanilla_(ig, s) { PLANILLA.push(s.titulo); }
  // Conversor mínimo: cada renglón no vacío después del título es letra.
  function convertirParrafos_(P) { const L = P.map(p => p.runs[0].text); const t = (/\\[([^\\]]+)\\]\\s*$/.exec(L[0]) || [])[1];
    return { tono: t, lineas: L.slice(1).filter(x => x.trim()).map(v => ({ t: /^[A-G]/.test(v) && v.trim().split(/\\s+/).every(w => /^[A-G][#b]?m?7?$/.test(w)) ? 'ch' : 'ly', v })) }; }
  function analizarTonos_() {}
  function avisarRevision_() {} function quienAviso_() { return ''; }   // v260: avisos al celular (se prueban en revaviso.test.cjs)
`, ctx);
for (const f of ['Api', 'Cargas', 'Borrar']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(M + 'Invitaciones.js', 'utf8') + '\nfunction exigirPerfil_() {}', ctx, { filename: 'Invitaciones' });   // v281: el perfil obligatorio se prueba en perfil-obligatorio.test.cjs
const run = s => vm.runInContext(s, ctx); run('function anotarMedida_() {} var SpreadsheetApp = { flush() {} };');   // v335: se prueba en todo-o-nada.test.cjs
let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
// Un pedido nuevo: caché vacía y todo leído de lo guardado.
const pedido = (quien, a, b = {}) => { run('CACHE = {}'); ctx.__b = JSON.stringify(Object.assign({ a, idToken: 'g:' + quien }, b));
  const r = JSON.parse(run('doPost({ postData: { contents: __b } }).s')); return r.ok ? r.data : { error: r.error, code: r.code }; };
const ids = L => L.map(x => x.id);
const LETRA = 'Mi canción [G]\nG D\nHola hola\nEm C\nchau chau';
const carga = (titulo, extra) => Object.assign({ datos: { titulo, interprete: 'Yo', tono: 'G' }, texto: LETRA.replace('Mi canción', titulo), original: '', app: { forma: 'pegar', pegado: 'x' } }, extra);

ctx.F['A/cancionero.json'] = JSON.stringify([{ id: 'c1', titulo: 'Base', lineas: [] }]);
ctx.F['A/cargas.json'] = JSON.stringify([{ id: 'n-pub', estado: 'publicada', email: 'b@x', fecha: '2026-12-01', datos: { titulo: 'Pública' }, song: { id: 'n-pub', titulo: 'Pública', lineas: [] } }]);
ctx.F['A/avisos.json'] = JSON.stringify([]); ctx.F['A/novedades.json'] = JSON.stringify([]);

// 1. Usuario A guarda un borrador.
const g = pedido('a@x', 'guardarBorrador', carga('Secreta'));
eq('guardar: devuelve id y título', [/^n-/.test(g.id), g.titulo], [true, 'Secreta']);
const B = g.id;
const avisosAntes = ctx.F['A/avisos.json'], novAntes = ctx.F['A/novedades.json'];

// 2. Otras cuentas, en otros pedidos: no lo ven en ningún lado ni lo pueden tocar.
for (const quien of ['b@x', 'admin@x', 'duenio@x']) {
  eq(`${quien}: misBorradores`, pedido(quien, 'misBorradores'), []);
  eq(`${quien}: misBorradores con el id → no existe`, pedido(quien, 'misBorradores', { id: B }).code, 'no-existe');
  eq(`${quien}: cuenta → borradores`, pedido(quien, 'cuenta', { que: ['borradores', 'revisiones', 'avisos'] }).borradores, []);
  eq(`${quien}: editar → no existe`, pedido(quien, 'guardarBorrador', carga('Pisada', { id: B })).code, 'no-existe');
  eq(`${quien}: publicar → no existe`, pedido(quien, 'publicarBorrador', { id: B }).code, 'no-existe');
  eq(`${quien}: borrar → no existe`, pedido(quien, 'borrarBorrador', { id: B }).code, 'no-existe');
  eq(`${quien}: misCargas (detalle)`, ids(pedido(quien, 'misCargas', { detalle: true })).includes(B), false);
}
// Lugares que leen cargas.json: ninguno trae el borrador.
const enCancionero = () => run('cancionero_(IG)').some(s => s.id === B);
eq('cancionero (y el buscador de la app, que busca en él)', enCancionero(), false);
eq('Revisiones (motor)', ids(pedido('admin@x', 'revisiones').cargas).includes(B), false);
eq('Revisiones dentro de a=cuenta', ids(pedido('duenio@x', 'cuenta', { que: ['revisiones'] }).revisiones.cargas).includes(B), false);
eq('misCargas de A (ids publicadas sin revisar)', pedido('a@x', 'misCargas').includes(B), false);
eq('misCargas detalle de A (Mis canciones cargadas)', ids(pedido('a@x', 'misCargas', { detalle: true })).includes(B), false);
eq('esCargaPropia_ (borrar la propia sin revisar)', run(`esCargaPropia_(IG, ${JSON.stringify(B)}, 'a@x')`), false);
eq('borrarCancion (Dueño) → no existe', pedido('duenio@x', 'borrarCancion', { id: B }).code, 'no-existe');
eq('borrarCancion (A, la suya) → no la puede', pedido('a@x', 'borrarCancion', { id: B }).code, 'admin');
eq('Cuentas: canciones cargadas no cuenta borradores', run(`(() => { const n = {}; cargas_(IG).forEach(c => { n[c.email] = (n[c.email] || 0) + 1; }); return n['a@x'] || 0; })()`), 0);
eq('rechazar (Admin) → no está pendiente', pedido('admin@x', 'rechazarCarga', { id: B }).code, 'no-existe');
eq('aprobar (Admin) → no está pendiente', pedido('admin@x', 'aprobarCarga', { id: B }).code, 'no-existe');
eq('Avisos: no cambiaron', ctx.F['A/avisos.json'], avisosAntes);
eq('Novedades: no cambiaron', ctx.F['A/novedades.json'], novAntes);
eq('a=avisos (Dueño) sin el borrador', JSON.stringify(pedido('duenio@x', 'avisos')).includes(B), false);
eq('Reunión con el borrador → error', (() => { try { run(`sinBorradores_(IG, [{ pid: 'x', id: ${JSON.stringify(B)} }])`); return 'pasó'; } catch (e) { return e.code; } })(), 'borrador');
eq('Reunión con el borrador dentro de un medley → error', (() => { try { run(`sinBorradores_(IG, [{ pid: 'x', tipo: 'medley', canciones: [{ id: 'c1' }, { id: ${JSON.stringify(B)} }] }])`); return 'pasó'; } catch (e) { return e.code; } })(), 'borrador');
eq('Reunión sin borradores → pasa', run(`sinBorradores_(IG, [{ pid: 'x', id: 'c1' }, { pid: 'y', nota: 'hola' }]) || 'ok'`), 'ok');
eq('editarReunion llama a sinBorradores_', /limpiarItem_\(x, prev, pids\)\), actor, !!c\.privOk\); sinBorradores_\(ig, r\.canciones\)/.test(fs.readFileSync(M + 'Api.js', 'utf8')), true);

// 3. A lo lee en otro pedido (otro dispositivo), entero.
const L1 = pedido('a@x', 'misBorradores');
eq('A: lo ve en la lista', [ids(L1), L1[0].titulo], [[B], 'Secreta']);
const uno = pedido('a@x', 'misBorradores', { id: B });
eq('A: lo abre entero, con el estado del editor', [uno.texto.startsWith('Secreta'), uno.app], [true, { forma: 'pegar', pegado: 'x' }]);
eq('A: a=cuenta trae sus borradores', ids(pedido('a@x', 'cuenta', { que: ['borradores'] }).borradores), [B]);

// 4. Editar y borrar.
pedido('a@x', 'guardarBorrador', carga('Secreta 2', { id: B }));
eq('editar: cambia, sin duplicarse', pedido('a@x', 'misBorradores').map(x => x.titulo), ['Secreta 2']);
const B2 = pedido('a@x', 'guardarBorrador', carga('Otra')).id;
eq('borrar: devuelve el id', pedido('a@x', 'borrarBorrador', { id: B2 }).id, B2);
eq('borrar: deja de aparecer', ids(pedido('a@x', 'misBorradores')), [B]);
eq('borrar: no queda en cargas.json', JSON.parse(ctx.F['A/cargas.json']).some(x => x.id === B2), false);

// 5. Límite: 20 por persona; el 21 se rechaza con un mensaje claro. No cuentan para los límites de publicar.
for (let i = 0; i < 19; i++) pedido('lim@x', 'guardarBorrador', carga('L' + i));
eq('19 → todavía puede', /^n-/.test(pedido('lim@x', 'guardarBorrador', carga('L19')).id), true);
const r21 = pedido('lim@x', 'guardarBorrador', carga('L20'));
eq('el 21 → límite', [r21.code, r21.error], ['limite', 'Ya tenés 20 borradores. Publicá o borrá alguno para guardar otro.']);
eq('otra cuenta no se ve afectada', /^n-/.test(pedido('otro@x', 'guardarBorrador', carga('X')).id), true);
eq('con 20 borradores, publicar normal anda (no cuentan por hora)', pedido('lim@x', 'publicar', carga('Normal')).estado, 'publicada');

// 6. Usuario publica su borrador: "Nueva · sin revisar", en Revisiones, sin Word.
const ub = pedido('a@x', 'publicarBorrador', { id: B });
eq('Usuario publica: publicada, sin Word', [ub.estado, ub.word, ub.cancion && ub.cancion.estado], ['publicada', '', 'nueva']);
eq('Usuario publica: aparece en Revisiones', ids(pedido('admin@x', 'revisiones').cargas).includes(B), true);
eq('Usuario publica: en el cancionero', enCancionero(), true);
eq('Usuario publica: ya no es borrador', pedido('a@x', 'misBorradores'), []);
eq('Usuario publica: sin fila en la planilla ni novedad', [ctx.PLANILLA.length, ctx.F['A/novedades.json']], [0, novAntes]);

// 7. Admin publica su borrador: se publica y se aprueba (Word, fila, Novedad). Con el Word fallando, no cambia nada.
const AB = pedido('admin@x', 'guardarBorrador', carga('De admin')).id;
const antes = ctx.F['A/cargas.json'];
run('FALLA_WORD = true');
const f = pedido('admin@x', 'publicarBorrador', Object.assign(carga('De admin cambiada'), { id: AB }));
run('FALLA_WORD = false');
eq('Word falla: error', f.code, 'drive');
eq('Word falla: cargas.json igual', ctx.F['A/cargas.json'], antes);
eq('Word falla: el borrador sigue como estaba', pedido('admin@x', 'misBorradores').map(x => x.titulo), ['De admin']);
eq('Word falla: sin fila ni novedad', [ctx.PLANILLA.length, ctx.F['A/novedades.json']], [0, novAntes]);
const ap = pedido('admin@x', 'publicarBorrador', { id: AB });
eq('Admin publica: aprobada con Word', [ap.estado, ap.word], ['aprobada', 'De admin.docx']);
eq('Admin publica: fila en la planilla', ctx.PLANILLA, ['De admin']);
eq('Admin publica: novedad', JSON.parse(ctx.F['A/novedades.json'])[0], { id: AB, tipo: 'nueva' });
eq('Admin publica: no va a Revisiones', ids(pedido('admin@x', 'revisiones').cargas).includes(AB), false);
eq('Admin publica: en el cancionero', run('cancionero_(IG)').some(s => s.id === AB), true);
eq('Admin publica: sin el estado del editor guardado', 'app' in JSON.parse(ctx.F['A/cargas.json']).find(x => x.id === AB), false);
// Dueño también.
const DB = pedido('duenio@x', 'guardarBorrador', carga('Del dueño')).id;
eq('Dueño publica: aprobada', pedido('duenio@x', 'publicarBorrador', { id: DB }).estado, 'aprobada');

// 7b (v343). Publicar sin borrador: Dueño y Admin, aprobada directo; si falla el Word o no se lee la letra, no cambia nada.
{ const foto = () => [ctx.F['A/cargas.json'], ctx.F['A/novedades.json'], ctx.F['A/avisos.json'], ctx.PLANILLA.length], an = foto();
  run('FALLA_WORD = true'); eq('directo, Word falla: error', pedido('admin@x', 'publicar', carga('Directa')).code, 'drive'); run('FALLA_WORD = false'); eq('directo, Word falla: todo igual', foto(), an);
  eq('directo, sin letra: error y todo igual', [pedido('duenio@x', 'publicar', { datos: { titulo: 'Vacía' }, texto: 'Vacía [G]', original: 'x' }).code, foto()], ['formato', an]);
  const d = pedido('admin@x', 'publicar', carga('Directa'));
  eq('directo, Admin: aprobada con Word y su canción', [d.estado, d.word, d.cancion.id === d.id, d.cancion.estado], ['aprobada', 'Directa.docx', true, undefined]);
  eq('directo: fila, novedad y aviso', [ctx.PLANILLA.slice(-1)[0], JSON.parse(ctx.F['A/novedades.json'])[0], JSON.parse(ctx.F['A/avisos.json'])[0]], ['Directa', { id: d.id, tipo: 'nueva' }, { quien: 'admin@x', que: 'cargo', cancion: d.id, titulo: 'Directa' }]);
  eq('directo: no va a Revisiones', ids(pedido('duenio@x', 'revisiones').cargas).includes(d.id), false);
  const av = ctx.F['A/avisos.json']; eq('directo, Dueño: aprobada, sin aviso', [pedido('duenio@x', 'publicar', carga('Directa dos')).estado, ctx.F['A/avisos.json'] === av], ['aprobada', true]);
  const us = pedido('b@x', 'publicar', carga('De usuario')); eq('Usuario: sigue a Revisiones, sin Word', [us.estado, us.word, ids(pedido('duenio@x', 'revisiones').cargas).includes(us.id)], ['publicada', '', true]); }

// 8. Lo que no es borrador sigue igual: publicar normal y escribir no borra los borradores de otros.
const X = pedido('otro@x', 'misBorradores')[0].id;
pedido('b@x', 'publicar', carga('Otra normal'));
pedido('admin@x', 'rechazarCarga', { id: 'n-pub', motivo: 'no' });
eq('publicar/rechazar de otros no borran borradores', ids(pedido('otro@x', 'misBorradores')), [X]);
eq('sin cuenta → error de cuenta', JSON.parse(run(`doPost({ postData: { contents: '{"a":"misBorradores"}' } }).s`)).code, 'cuenta');

// v248: registro de ediciones (Datos/ediciones.json): cada pedido de editar queda con su resultado, también si falla; sin el texto.
{
  const src = fs.readFileSync(M + 'Editar.js', 'utf8').replace(/\r/g, ''), i = src.indexOf('function registrarEdicion_(');
  vm.runInContext(src.slice(i, src.indexOf('\n}\n', i) + 3), ctx);
  run(`function editarCancion_(ig, t, rol, id, lineas) { if (id === 'mal') throw apiError_('No existe esa canción.', 'no-existe');
    if (rol !== 'usuario') registrarEdicion_(ig, { cancion: id }, t, rol, 'word');
    return rol === 'usuario' ? { guardada: false, sugerencia: 'g-1' } : { guardada: true, cancion: { id }, word: '2026-12-18T22:00:00.000Z' }; }`);
  const r1 = pedido('duenio@x', 'editarCancion', { cancion: 'c1', lineas: [{ t: 'ly', v: 'secreto' }], pegado: 'texto secreto', v: 'v248' });
  eq('editar: el motor confirma con la fecha del Word', [r1.guardada, r1.word], [true, '2026-12-18T22:00:00.000Z']);
  pedido('u@x', 'editarCancion', { cancion: 'c1', lineas: [] });
  const r3 = pedido('duenio@x', 'editarCancion', { cancion: 'mal', lineas: [], v: 'v248' });
  eq('editar: canción que no existe → error', r3.code, 'no-existe');
  eq('editar sin cuenta → error', JSON.parse(run(`doPost({ postData: { contents: '{"a":"editarCancion","cancion":"c1"}' } }).s`)).code, 'cuenta');
  const R = JSON.parse(ctx.F['A/ediciones.json']).map(({ f, ...x }) => x);
  eq('registro: las 4, la última primero, con resultado', R, [
    { cancion: 'c1', email: '', rol: '', v: '', resultado: 'error', error: 'cuenta: Esta acción necesita ingresar con Google.' },
    { cancion: 'mal', email: 'duenio@x', rol: 'duenio', v: 'v248', resultado: 'error', error: 'no-existe: No existe esa canción.' },
    { cancion: 'c1', email: 'u@x', rol: 'usuario', v: '', resultado: 'sugerencia' },
    { cancion: 'c1', email: 'duenio@x', rol: 'duenio', v: 'v248', resultado: 'word' }]);
  eq('registro: sin el texto', /secreto/.test(ctx.F['A/ediciones.json']), false);
  eq('registro: con fecha', JSON.parse(ctx.F['A/ediciones.json']).every(x => !isNaN(Date.parse(x.f))), true);
  ctx.F['A/ediciones.json'] = JSON.stringify(Array.from({ length: 500 }, (_, k) => ({ f: '2026-01-01', cancion: 'x' + k })));
  pedido('duenio@x', 'editarCancion', { cancion: 'c1', lineas: [] });
  const R2 = JSON.parse(ctx.F['A/ediciones.json']);
  eq('registro: tope de 500, se va la más vieja', [R2.length, R2[0].cancion, R2[499].cancion], [500, 'c1', 'x498']);
}

console.log(bad ? `borradores: ${bad} FALLAS, ${ok} ok` : `borradores: ok (${ok} comprobaciones)`);
process.exit(bad ? 1 : 0);
