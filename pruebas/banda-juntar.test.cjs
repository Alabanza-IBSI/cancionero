// v290: dos personas editan la banda casi juntas (cada celular manda la lista entera y la base que tenía). Antes el
// último guardado pisaba al otro (así se perdió Marisa en "Domingo 27-12-2026"); ahora el motor junta los cambios, y cada
// edición queda en el historial de la reunión con quién la hizo. Pedidos separados por doPost.
// Correr: node pruebas/banda-juntar.test.cjs
const fs = require('fs'), M = require('path').join(__dirname, '..', 'motor') + '/';
const armar = require('./inv-comun.cjs');
const { run, pedido, eq, fin, conPerfil } = armar();
// Clave del director "1234" (sin sesión de admin); anotarAdmin_ es el de verdad.
run(fs.readFileSync(M + 'Seguridad.js', 'utf8').match(/function anotarAdmin_[\s\S]*?\r?\n}\r?\n/)[0]);
run(`function autorizar_(ig, r, b, que) { if (b.idToken) { const e = verificarAdmin_(ig, b.idToken); if (que) anotarAdmin_(r, e, que); return e; }
  if (b.clave !== '1234') throw apiError_('Clave incorrecta.', 'clave'); return null; }
  function cuentaSinPerfil_(t) { if (!/^g:/.test(t || '')) throw apiError_('x', 'cuenta'); return { email: t.slice(2), nombre: t.slice(2) }; }
  if (typeof agregarPersonas_ === 'undefined') var agregarPersonas_ = () => {};
  if (typeof itemsPlanos_ === 'undefined') var itemsPlanos_ = () => [];
  if (typeof conPrivadas_ === 'undefined') var conPrivadas_ = c => c;
  if (typeof publica_ === 'undefined') var publica_ = r => ({ id: r.id, banda: bandaPublica_(r.banda) });
  REUS.push({ id: 'r27', nombre: 'Domingo 27-12-2026', fecha: '2026-12-27', director: 'Celia', canciones: [], banda: [] });`);
conPerfil('celia@x', 'Celia', ['Voz']); conPerfil('lau@x', 'Leandro Arana', ['Piano']); conPerfil('mag@x', 'Marisa Medina', ['Voz']); conPerfil('nat@x', 'Noelia Cabral', ['Voz']);
const cta = e => run(`cuentaId_(IG, '${e}')`);
const L = { n: 'Leandro Arana', c: cta('lau@x'), i: ['Piano'] }, MG = { n: 'Marisa Medina', c: cta('mag@x'), i: ['Voz'] }, D = { n: 'Darío Medina', c: '', i: ['Saxo'] };
const editar = (yo, banda, base) => pedido('', 'editarReunion', { id: 'r27', clave: '1234', yo: 'g:' + yo, cambios: { banda, bandaBase: base } });
const guardada = () => run(`REUS.find(r => r.id === 'r27').banda.map(x => x.n)`);

// Los dos celulares abrieron la reunión con la banda vacía.
let a = editar('celia@x', [L], []);
eq('Celia suma a Leandro', a.banda.map(x => x.n), ['Leandro Arana']);
// Casi junto: el otro celular (base vieja, vacía) suma a Darío; antes esto borraba a Leandro.
let b = editar('lau@x', [D], []);
eq('la otra edición no pisa: quedan los dos', guardada(), ['Leandro Arana', 'Darío Medina']);
// Celia (base: solo Leandro) suma a Marisa mientras el otro saca a Darío con su base.
editar('celia@x', [L, MG], [L]);
editar('lau@x', [], [D]);
eq('Marisa queda; Darío sale; Leandro sigue', guardada(), ['Leandro Arana', 'Marisa Medina']);
// Cambio de instrumentos con base vieja: se aplica sobre la guardada sin sacar a nadie.
editar('lau@x', [Object.assign({}, L, { i: ['Piano', 'Teclado'] })], [L]);
eq('cambiar instrumentos con base vieja no saca a Marisa', run(`REUS.find(r => r.id === 'r27').banda.map(x => [x.n, x.i])`), [['Leandro Arana', ['Piano', 'Teclado']], ['Marisa Medina', ['Voz']]]);
// Sin base (app vieja): como antes, la lista entera.
editar('celia@x', [L]);
eq('sin base: lista entera (como antes)', guardada(), ['Leandro Arana']);

// Historial: cada edición queda con quién la hizo (también con la clave) y qué cambió.
const H = run(`REUS.find(r => r.id === 'r27').historial`);
eq('historial: quién y qué (lo más nuevo arriba)', H.slice(0, 5).map(h => [h.quien, h.que]), [
  ['celia@x', 'banda: Leandro Arana: Piano; sacó Marisa Medina'],
  ['lau@x', 'banda: Leandro Arana: Piano, Teclado'],
  ['lau@x', 'banda: sacó Darío Medina'],
  ['celia@x', 'banda: sumó Marisa Medina (Voz)'],
  ['lau@x', 'banda: sumó Darío Medina (Saxo)']]);
eq('con fecha', /^\d{4}-\d\d-\d\dT/.test(H[0].fecha), true);
const sinSesion = pedido('', 'editarReunion', { id: 'r27', clave: '1234', cambios: { banda: [L, D], bandaBase: [L] } });
eq('con la clave y sin sesión también queda', run(`REUS.find(r => r.id === 'r27').historial[0].quien`), 'clave sin sesión');
eq('y se guardó', sinSesion.banda.map(x => x.n), ['Leandro Arana', 'Darío Medina']);

// v291: vincular a alguien sin cuenta. NY = "Noe Cabral" sin cuenta; NT = la cuenta de Noelia.
const NY = { n: 'Noe Cabral', c: '', i: ['Voz', 'Saxo'] }, NT = { n: 'noelia cabral', c: cta('nat@x'), i: ['Voz'] };
const poner = L => run(`REUS.find(r => r.id === 'r27').banda = ${JSON.stringify(L)}.map(x => x.c ? Object.assign(x, { e: 'nat@x' }) : x)`);
const todo = () => run(`REUS.find(r => r.id === 'r27').banda.map(x => [x.n, x.c, x.i])`);
const una = [['Noelia Cabral', NT.c, ['Voz', 'Saxo']]];
poner([NY]); editar('celia@x', [Object.assign({}, NT, { i: NY.i })], [NY]);
eq('vincular, la cuenta no estaba: la fila pasa a ser la cuenta, con el nombre del perfil', todo(), una);
poner([NY, NT]); editar('celia@x', [Object.assign({}, NT, { i: ['Voz', 'Saxo'] })], [NY, NT]);
eq('vincular, la cuenta ya estaba: una sola persona', todo(), una);
poner([NY, NT]); editar('celia@x', [Object.assign({}, NT, { i: NY.i })], [NY]);
eq('vincular, la cuenta entró después de abrir el editor: una sola, sin repetir', todo(), una);
poner([NY, NT]); editar('celia@x', [Object.assign({}, NT, { i: NY.i }), NT]);
eq('app vieja que manda la cuenta dos veces: una sola', todo(), una);

// v291: casi juntas, una borra y otra suma; y el mismo borrado mandado dos veces.
poner([NY, NT]); editar('celia@x', [NT], [NY, NT]); editar('lau@x', [NY, NT, D], [NY, NT]);
eq('una borra y otra suma: quedan los dos cambios', guardada(), ['Noelia Cabral', 'Darío Medina']);
const nH = run(`REUS.find(r => r.id === 'r27').historial.length`); editar('celia@x', [NT], [NY, NT]);
eq('el mismo borrado repetido no cambia nada', [guardada(), run(`REUS.find(r => r.id === 'r27').historial.length`)], [['Noelia Cabral', 'Darío Medina'], nH]);

// v305: Editar guarda todo en un pedido. Dos personas a la vez: una cambia nombre y banda, la otra canciones y banda; queda todo.
{ poner([NY]); const n0 = run(`REUS.find(r => r.id === 'r27').historial.length`);
  run(`function limpiarItem_(x) { return x; } function partesPorPid_() { return {}; } function notasPrivadas_(a, b) { return b; } function sinBorradores_() {} function limpiarPlaylist_(p) { return p; } function textoDePlaylist_(p) { return p ? JSON.stringify(p) : ''; } function nuevaClave_(k) { if (!/^\\d{4}$/.test(k)) throw apiError_('x', 'formato'); return 'hash' + k; }`);
  pedido('', 'editarReunion', { id: 'r27', clave: '1234', yo: 'g:celia@x', cambios: { nombre: 'Culto', banda: [NY, L], bandaBase: [NY] } });
  const z = pedido('', 'editarReunion', { id: 'r27', clave: '1234', yo: 'g:lau@x', cambios: { canciones: [{ id: 'c1' }], privOk: true, banda: [NY, D], bandaBase: [NY] } });
  eq('todo junto, dos personas: quedan los cambios de las dos', [run(`REUS.find(r => r.id === 'r27').nombre`), run(`REUS.find(r => r.id === 'r27').canciones.length`), guardada()], ['Culto', 1, ['Noe Cabral', 'Leandro Arana', 'Darío Medina']]);
  eq('historial de cada pedido', run(`REUS.find(r => r.id === 'r27').historial.slice(0, REUS.find(r => r.id === 'r27').historial.length - ${n0}).map(h => h.quien + ' ' + h.que)`), ['lau@x editó las canciones', 'lau@x banda: sumó Darío Medina (Saxo)', 'celia@x editó los datos', 'celia@x banda: sumó Leandro Arana (Piano)']);
  eq('clave nueva sin ser admin: no', pedido('', 'editarReunion', { id: 'r27', clave: '1234', yo: 'g:celia@x', cambios: { clave: '9999' } }).code, 'permiso');
  conPerfil('admin@x', 'Ada'); pedido('admin@x', 'editarReunion', { id: 'r27', cambios: { director: 'Benito', clave: '4321', canciones: [], playlist: null } });
  eq('admin: director y clave en el mismo pedido', run(`(r => [r.director, r.clave, r.historial.slice(0, 3).map(h => h.que)])(REUS.find(r => r.id === 'r27'))`), ['Benito', 'hash4321', ['reasignó la reunión de Celia a Benito', 'cambió la clave', 'editó los datos y las canciones']]); }

// v291: Store.js: lo escrito baja a la planilla antes de vaciar la caché y antes de soltar el lock.
const S = fs.readFileSync(M + 'Store.js', 'utf8').replace(/\r/g, ''), orden = [], vm = require('vm');
const cx = vm.createContext({ LockService: { getScriptLock: () => ({ hasLock: () => false, tryLock: () => true, releaseLock: () => orden.push('soltar') }) }, SpreadsheetApp: { flush: () => orden.push('bajar') },
  respaldar_() {}, revisarPase_() {}, vistaReuniones_: () => orden.push('vista'), planilla_() {}, textoDePlaylist_: () => '', REU_HEAD: [], cacheDel_: () => orden.push('caché'), ck_: () => '', medir_: (k, f) => f(),
  hojaReuniones_: () => ({ getLastColumn: () => 13, getLastRow: () => 1, getRange: () => ({ setNumberFormat() {}, setValues: () => orden.push('escribir') }) }) });
vm.runInContext(S.match(/function conLock_[\s\S]*?\n}\n/)[0] + S.match(/function guardarReunion_[\s\S]*?\n}\n/)[0] + `conLock_(() => guardarReunion_({}, { id: 'x' }))`, cx);
eq('orden del guardado', orden, ['escribir', 'bajar', 'caché', 'vista', 'bajar', 'soltar']);
fin('banda-juntar');
