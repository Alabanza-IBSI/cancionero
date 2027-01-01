// Notificaciones de Revisiones (v260) con el código real del motor (Api.js, Cargas.js, Borrar.js, Avisos.js, Push.js) y el agrupado real de sw.js.
// Basado en borradores.test.cjs. Cada pedido pasa por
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
  function cuentaSinPerfil_(t) { if (!/^g:/.test(t || '')) throw apiError_('Esta acción necesita ingresar con Google.', 'cuenta'); return { email: t.slice(2), nombre: t.slice(2, 3).toUpperCase() + t.slice(3).split('@')[0] + ' Google' }; }
  function verificarCuenta_(t) { return cuentaSinPerfil_(t); }
  function rolDe_(ig, e) { return e === ig.duenio ? 'duenio' : ig.admins.includes(e) ? 'admin' : 'usuario'; }
  function verificarAdmin_(ig, t) { const e = cuentaSinPerfil_(t).email, r = rolDe_(ig, e); if (r !== 'duenio' && r !== 'admin') throw apiError_('No es admin.', 'admin'); return e; }
  function conLock_(fn) { return fn(); } function todoONada_(ig, fn) { return fn(); } function conReuniones_(ig, r) { return r; } function trasGuardar_(fn) { fn(); } var SpreadsheetApp = { flush() {} }; function precargar_() {} function juntar_(d, fn) { return fn(); } function cuentaAnotada_() { return true; }
  function conNombres_(ig, L) { return L; }
  function pedidos_(ig) { return leerJson_(datos_(ig), 'pedidos.json', []); }
  function sugerenciasPendientes_() { return []; } function planillaParaRevisar_() { return []; }
  function cancionero_(ig) { return leerJson_(datos_(ig), 'cancionero.json', []).concat(cancionesCargadas_(ig)); }
  function cancioneroConDatos_(ig) { return cancionero_(ig); }
  function anotarCuenta_() {} function perfilDe_() { return {}; } const INSTRUMENTOS_ = []; function esLlave_() { return false; }
  function sesionesLista_() { return []; } function misNotas_() { return []; }
  function anotarNovedad_(ig, id, tipo) { const L = leerJson_(datos_(ig), 'novedades.json', []); L.unshift({ id, tipo }); escribirJson_(datos_(ig), 'novedades.json', L); }
  function wordDeCarga_(ig, c) { if (FALLA_WORD) throw apiError_('No se pudo crear el Word.', 'drive');
    c.word = { nombre: c.song.titulo + '.docx' };
    escribirJson_(datos_(ig), 'cancionero.json', leerJson_(datos_(ig), 'cancionero.json', []).concat([Object.assign({}, c.song)])); return c.song; }
  function agregarFilaPlanilla_(ig, s) { PLANILLA.push(s.titulo); }
  // Conversor mínimo: cada renglón no vacío después del título es letra.
  function convertirParrafos_(P) { const L = P.map(p => p.runs[0].text); const t = (/\\[([^\\]]+)\\]\\s*$/.exec(L[0]) || [])[1];
    return { tono: t, lineas: L.slice(1).filter(x => x.trim()).map(v => ({ t: /^[A-G]/.test(v) && v.trim().split(/\\s+/).every(w => /^[A-G][#b]?m?7?$/.test(w)) ? 'ch' : 'ly', v })) }; }
  function analizarTonos_() {}
`, ctx);
for (const f of ['Api', 'Cargas', 'Borrar', 'Avisos', 'Push']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(M + 'Invitaciones.js', 'utf8') + '\nfunction exigirPerfil_() {}', ctx, { filename: 'Invitaciones' });   // v281: el perfil obligatorio se prueba en perfil-obligatorio.test.cjs
const run = s => vm.runInContext(s, ctx); run('function anotarMedida_() {}');   // v335: se prueba en todo-o-nada.test.cjs
let ok = 0, bad = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FALLA', n, JSON.stringify(a), '≠', JSON.stringify(b)); } };
// Un pedido nuevo: caché vacía y todo leído de lo guardado.
const pedido = (quien, a, b = {}) => { run('CACHE = {}'); ctx.__b = JSON.stringify(Object.assign({ a, idToken: 'g:' + quien }, b));
  const r = JSON.parse(run('doPost({ postData: { contents: __b } }).s')); return r.ok ? r.data : { error: r.error, code: r.code }; };

// Lo que se manda por FCM: se anota por persona (pedidos separados = envíos separados).
run(`var ENVIOS = []; function enviarPush_(ig, msgs) { msgs.forEach(m => ENVIOS.push(JSON.parse(JSON.stringify(m)))); return msgs.length; }
  var duenioDe_ = ig => ig.duenio; function perfiles_() { return {}; }`);
// Un dato sugerido (Planilla.js datoARevisar_, que llama Store.js al guardar un dato de Usuario): la función real.
vm.runInContext(fs.readFileSync(M + 'Planilla.js', 'utf8').match(/function datoARevisar_[\s\S]*?\n}\r?\n/)[0], ctx);
// El agrupado del celular: la función real de sw.js.
vm.runInContext(fs.readFileSync(require('path').join(__dirname, '..', 'sw.js'), 'utf8').match(/const REV_MAX[^\n]*\nfunction juntarRev[\s\S]*?\n}\r?\n[\s\S]*?function juntarAdm[\s\S]*?\n}\r?\n/)[0], ctx);
ctx.F['A/cancionero.json'] = JSON.stringify([{ id: 'lavado', titulo: 'Lavado', lineas: [] }, { id: 'agnus', titulo: 'Agnus Dei', lineas: [] }]);
ctx.F['A/cargas.json'] = '[]'; ctx.F['A/avisos.json'] = '[]'; ctx.F['A/novedades.json'] = '[]';
const LETRA = 'X [G]\nG D\nHola hola\nEm C\nchau chau';
const carga = t => ({ datos: { titulo: t, interprete: 'Yo', tono: 'G' }, texto: LETRA.replace('X', t), original: '' });

// Un Usuario (juan@x) carga 5 canciones y sugiere 3 cambios, cada cosa en su pedido.
for (const t of ['Amor sin condición', 'Canción 2', 'Canción 3', 'Canción 4', 'Canción 5']) { const r = pedido('juan@x', 'publicar', carga(t)); eq('publicar ' + t, !!r.id, true); }
eq('pedir borrar', pedido('juan@x', 'pedirBorrar', { id: 'agnus', motivo: 'repetida' }).ok, true);
run(`datoARevisar_(IG, { id: 'lavado', titulo: 'Lavado' }, [{ campo: 'bpm', antes: null, valor: 72 }], { email: 'juan@x', nombre: 'Juan Pérez' })`);
run(`datoARevisar_(IG, { id: 'agnus', titulo: 'Agnus Dei' }, [{ campo: 'interprete', antes: '', valor: 'X' }, { campo: 'tonoOriginal', antes: '', valor: 'G' }], { email: 'juan@x', nombre: 'Juan' })`);
const env = run('JSON.parse(JSON.stringify(ENVIOS))');
const de = e => env.filter(m => m.email === e);
eq('el Usuario no recibe nada', de('juan@x').length, 0);
for (const e of ['duenio@x', 'admin@x']) {
  eq(e + ': 8 avisos', de(e).length, 8);
  eq(e + ': todos de Revisiones', de(e).every(m => m.tipo === 'rev'), true);
  // El celular los junta: una sola notificación con 8 líneas, las más nuevas arriba.
  let n = null; for (const m of de(e)) n = run(`juntarRev(${JSON.stringify(n)}, ${JSON.stringify(m.body)})`);
  eq(e + ': título', n.title, 'Para revisar: 8 cambios');
  eq(e + ': 8 líneas, la más nueva arriba', n.body.split('\n'), ['Juan sugirió intérprete y tono original de Agnus Dei', 'Juan sugirió BPM de Lavado', 'Juan pidió borrar Agnus Dei',
    'Juan cargó Canción 5', 'Juan cargó Canción 4', 'Juan cargó Canción 3', 'Juan cargó Canción 2', 'Juan cargó Amor sin condición']);
}
// Un Admin aprueba: a él no le llega nada (tampoco a los demás: aprobar no deja nada pendiente).
run('ENVIOS = []'); const id1 = JSON.parse(ctx.F['A/cargas.json'])[0].id;
const ap = pedido('admin@x', 'aprobarCarga', { id: id1 }); eq('aprobar', ap.error || 'ok', 'ok');
eq('aprobar: no le llega al Admin', run('ENVIOS').filter(m => m.email === 'admin@x').length, 0);
// v336: a quien la cargó, y solo a esa persona, "X fue aprobada…"; si se aprueba la propia o se rechaza, nada.
eq('aprobar: avisa a quien la cargó', run('ENVIOS').map(m => [m.email, m.tipo, m.body]), [['juan@x', 'aprob', 'Canción 5 fue aprobada y ya está en el cancionero']]);
// v343: lo que publica un Admin sin borrador queda aprobado directo: aviso al Dueño (no "para revisar"), nada a quien la cargó.
run('ENVIOS = []'); eq('publicar de un Admin: aprobada', pedido('admin@x', 'publicar', carga('Del admin')).estado, 'aprobada'); eq('y avisa al Dueño', run('ENVIOS').map(m => m.email + ':' + m.tipo), ['duenio@x:adm']);
const id3 = pedido('juan@x', 'publicar', carga('Rechazada')).id; run('ENVIOS = []'); pedido('admin@x', 'rechazarCarga', { id: id3, motivo: 'x' }); eq('rechazar: nada', run('ENVIOS').length, 0);
const id4 = pedido('juan@x', 'publicar', carga('Falla')).id; run('ENVIOS = []; FALLA_WORD = true'); eq('no se pudo aprobar', pedido('admin@x', 'aprobarCarga', { id: id4 }).code, 'drive'); run('FALLA_WORD = false'); eq('y no avisa', run('ENVIOS').length, 0);
// Un Admin hace algo que avisa al Dueño (aviso de Revisiones): al Dueño sí, al Admin no.
run('ENVIOS = []'); run(`agregarAviso_(IG, { quien: 'admin@x', que: 'dato', campo: 'bpm', cancion: 'lavado', titulo: 'Lavado', antes: 70, despues: 72 })`);
eq('aviso de Admin: solo al Dueño', run('ENVIOS').map(m => [m.email, m.body]), [['duenio@x', 'admin cambió BPM de Lavado']]);

// v332: lo que carga, corrige, renombra o borra un Administrador va al Dueño y a los demás Administradores (v333), en su propia
// notificación (tipo adm); nunca a quien lo hizo. Lo del Usuario sigue yendo a todos los que revisan. Con el código real de Editar.js (el Word, falso).
run(`IG.admins.push('beto@x'); ENVIOS = []`);
vm.runInContext(fs.readFileSync(M + 'Editar.js', 'utf8') + '\nfunction guardarEnWord_(ig, id, L, n, p, ademas) { if (ademas) ademas(); return { id }; } function sugerenciasPendientes_() { return []; }', ctx);
const lin = [{ t: 'ly', v: 'Hola' }], quienes = () => run('ENVIOS').map(m => m.email + ':' + m.tipo);
eq('Usuario corrige la letra', pedido('juan@x', 'editarCancion', { cancion: 'lavado', lineas: lin }).guardada, false);
eq('letra de un Usuario: a Dueño y a los dos Admin, a revisar', [quienes(), run('ENVIOS')[0].body], [['duenio@x:rev', 'admin@x:rev', 'beto@x:rev'], 'Juan sugirió un cambio en la letra de Lavado']);
// v344: sugerencia de letra aceptada: avisa a quien la hizo, y solo a esa persona; propia o si no se pudo guardar, nada. v353: rechazada, también.
const sug = () => JSON.parse(ctx.F['A/sugerencias.json'])[0].id, resolver = (q, acepta) => { run('ENVIOS = []'); const x = pedido(q, 'resolverSugerencia', { sid: sug(), acepta }); return [x.code || 'ok', run('ENVIOS').map(m => [m.email, m.tipo, m.body])]; };
run('var guardar0 = guardarEnWord_; guardarEnWord_ = () => { throw apiError_("falla", "drive"); }'); eq('no se pudo guardar: no avisa', resolver('beto@x', true), ['drive', []]); run('guardarEnWord_ = guardar0');
eq('aceptar: solo a quien la hizo', resolver('beto@x', true), ['ok', [['juan@x', 'aprob', 'Tu sugerencia para Lavado fue aceptada y ya está en el cancionero']]]);
pedido('juan@x', 'editarCancion', { cancion: 'lavado', lineas: lin }); eq('v353: rechazar: avisa a quien la hizo', resolver('beto@x', false), ['ok', [['juan@x', 'aprob', 'Tu sugerencia para Lavado no fue aceptada']]]);
pedido('juan@x', 'editarCancion', { cancion: 'lavado', lineas: lin }); { const S = JSON.parse(ctx.F['A/sugerencias.json']); S[0].email = 'Beto@x'; ctx.F['A/sugerencias.json'] = JSON.stringify(S); } eq('v353: la rechaza quien la hizo: nada', resolver('beto@x', false), ['ok', []]);
pedido('juan@x', 'editarCancion', { cancion: 'lavado', lineas: lin }); { const S = JSON.parse(ctx.F['A/sugerencias.json']); S[0].email = ''; ctx.F['A/sugerencias.json'] = JSON.stringify(S); } eq('v353: sin cuenta: nada', resolver('beto@x', false), ['ok', []]);
pedido('juan@x', 'editarCancion', { cancion: 'lavado', lineas: lin }); { const S = JSON.parse(ctx.F['A/sugerencias.json']); S[0].email = 'Beto@x'; ctx.F['A/sugerencias.json'] = JSON.stringify(S); } eq('la acepta quien la hizo: nada', resolver('beto@x', true), ['ok', []]);
run('ENVIOS = []'); pedido('juan@x', 'publicar', carga('De un usuario')); eq('carga de un Usuario: a los tres', quienes(), ['duenio@x:rev', 'admin@x:rev', 'beto@x:rev']);
run('ENVIOS = []');
const deBorrador = (q, t) => { const b = pedido(q, 'guardarBorrador', carga(t)); return pedido(q, 'publicarBorrador', { id: b.id }); };
eq('Admin publica dos borradores: aprobadas', [deBorrador('admin@x', 'Una').estado, deBorrador('admin@x', 'Dos').estado], ['aprobada', 'aprobada']);
eq('al Dueño y al otro Admin, no a quien lo hizo', quienes(), ['duenio@x:adm', 'beto@x:adm', 'duenio@x:adm', 'beto@x:adm']);
eq('y queda en Avisos', pedido('duenio@x', 'avisos').slice(0, 2).map(a => [a.que, a.titulo]), [['cargo', 'Dos'], ['cargo', 'Una']]);
const juntas = (e = 'duenio@x') => { let n = null; for (const m of run('JSON.parse(JSON.stringify(ENVIOS))').filter(m => m.email === e)) n = run(`juntarAdm(${JSON.stringify(n)}, ${JSON.stringify(m)})`); return [n.title, n.body.split('\n')]; };
for (const e of ['duenio@x', 'beto@x']) eq('una notificación ' + e, juntas(e), ['admin cargó 2 canciones', ['admin cargó Dos', 'admin cargó Una']]);
run('ENVIOS = []'); eq('Admin corrige la letra', pedido('admin@x', 'editarCancion', { cancion: 'lavado', lineas: lin }).guardada, true);
run(`agregarAviso_(IG, { quien: 'admin@x', que: 'dato', campo: 'bpm', cancion: 'lavado', titulo: 'Lavado' }); agregarAviso_(IG, { quien: 'admin@x', que: 'nombre', cancion: 'agnus', titulo: 'Agnus → Agnus Dei' })`);
eq('corregir: a los dos; la misma canción cuenta una', [quienes(), juntas()[0], juntas('beto@x')[0]], [Array(3).fill(['duenio@x:adm', 'beto@x:adm']).flat(), 'admin corrigió 2 canciones', 'admin corrigió 2 canciones']);
pedido('admin@x', 'borrarCancion', { id: 'agnus' }); run(`agregarAviso_(IG, { quien: 'admin@x', que: 'borro', cancion: 'x', titulo: 'X' })`);
eq('mezclado', [quienes().every(x => x === 'duenio@x:adm' || x === 'beto@x:adm'), juntas()[0].replace(/\d+/, 'N')], [true, 'admin: N cambios']);
run(`agregarAviso_(IG, { quien: 'beto@x', que: 'borro', cancion: 'y', titulo: 'Y' })`); eq('dos personas', juntas()[0].replace(/\d+/, 'N'), 'Administradores: N cambios');
eq('cada Admin, sin lo suyo', [juntas('admin@x'), juntas('beto@x')[1].some(l => l.startsWith('beto'))], [['beto borró 1 canción', ['beto borró Y']], false]);
run('ENVIOS = []'); deBorrador('duenio@x', 'Propia'); pedido('duenio@x', 'editarCancion', { cancion: 'lavado', lineas: lin }); eq('lo del Dueño no avisa a nadie', quienes(), []);
run(`ENVIOS = []; agregarAviso_(IG, { quien: 'admin@x', que: 'planilla', titulo: 'Z' })`); eq('error de la planilla: como siempre', quienes(), ['duenio@x:rev', 'beto@x:rev']);
run('ENVIOS = []'); pedido('admin@x', 'publicar', carga('Sin borrador')); eq('v343: Admin publica sin borrador: al Dueño y al otro Admin', quienes(), ['duenio@x:adm', 'beto@x:adm']);
run(`IG.admins.pop()`);
// v343: el Dueño publica sin borrador: aprobada directo, no queda nada para revisar y no avisa a nadie.
run('ENVIOS = []'); eq('carga del Dueño: aprobada', pedido('duenio@x', 'publicar', carga('Del dueño')).estado, 'aprobada');
eq('carga del Dueño: a nadie', run('ENVIOS').map(m => m.email), []);
// Más de 30: se ven las 30 más nuevas y "…y N más".
let n = null; for (let i = 1; i <= 33; i++) n = run(`juntarRev(${JSON.stringify(n)}, 'línea ${i}')`);
eq('33: título', n.title, 'Para revisar: 33 cambios'); eq('33: primera y última', [n.body.split('\n')[0], n.body.split('\n').slice(-1)[0]], ['línea 33', '…y 3 más']);
eq('1: singular', run(`juntarRev(null, 'x')`).title, 'Para revisar: 1 cambio');
console.log(`revaviso: ${ok} ok, ${bad} fallas`); process.exit(bad ? 1 : 0);
