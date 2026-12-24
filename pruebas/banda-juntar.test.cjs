// v290: dos personas editan la banda casi juntas (cada celular manda la lista entera y la base que tenía). Antes el
// último guardado pisaba al otro (así se perdió Magali en "Domingo 27-12-2026"); ahora el motor junta los cambios, y cada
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
  REUS.push({ id: 'r27', nombre: 'Domingo 27-12-2026', fecha: '2026-12-27', director: 'Carla', canciones: [], banda: [] });`);
conPerfil('carla@x', 'Carla', ['Voz']); conPerfil('lau@x', 'Lautaro Arias', ['Piano']); conPerfil('mag@x', 'Magali Miranda', ['Voz']); conPerfil('nat@x', 'Natalia Cebey', ['Voz']);
const cta = e => run(`cuentaId_(IG, '${e}')`);
const L = { n: 'Lautaro Arias', c: cta('lau@x'), i: ['Piano'] }, MG = { n: 'Magali Miranda', c: cta('mag@x'), i: ['Voz'] }, D = { n: 'Daniel Miranda', c: '', i: ['Saxo'] };
const editar = (yo, banda, base) => pedido('', 'editarReunion', { id: 'r27', clave: '1234', yo: 'g:' + yo, cambios: { banda, bandaBase: base } });
const guardada = () => run(`REUS.find(r => r.id === 'r27').banda.map(x => x.n)`);

// Los dos celulares abrieron la reunión con la banda vacía.
let a = editar('carla@x', [L], []);
eq('Carla suma a Lautaro', a.banda.map(x => x.n), ['Lautaro Arias']);
// Casi junto: el otro celular (base vieja, vacía) suma a Daniel; antes esto borraba a Lautaro.
let b = editar('lau@x', [D], []);
eq('la otra edición no pisa: quedan los dos', guardada(), ['Lautaro Arias', 'Daniel Miranda']);
// Carla (base: solo Lautaro) suma a Magali mientras el otro saca a Daniel con su base.
editar('carla@x', [L, MG], [L]);
editar('lau@x', [], [D]);
eq('Magali queda; Daniel sale; Lautaro sigue', guardada(), ['Lautaro Arias', 'Magali Miranda']);
// Cambio de instrumentos con base vieja: se aplica sobre la guardada sin sacar a nadie.
editar('lau@x', [Object.assign({}, L, { i: ['Piano', 'Teclado'] })], [L]);
eq('cambiar instrumentos con base vieja no saca a Magali', run(`REUS.find(r => r.id === 'r27').banda.map(x => [x.n, x.i])`), [['Lautaro Arias', ['Piano', 'Teclado']], ['Magali Miranda', ['Voz']]]);
// Sin base (app vieja): como antes, la lista entera.
editar('carla@x', [L]);
eq('sin base: lista entera (como antes)', guardada(), ['Lautaro Arias']);

// Historial: cada edición queda con quién la hizo (también con la clave) y qué cambió.
const H = run(`REUS.find(r => r.id === 'r27').historial`);
eq('historial: quién y qué (lo más nuevo arriba)', H.slice(0, 5).map(h => [h.quien, h.que]), [
  ['carla@x', 'banda: Lautaro Arias: Piano; sacó Magali Miranda'],
  ['lau@x', 'banda: Lautaro Arias: Piano, Teclado'],
  ['lau@x', 'banda: sacó Daniel Miranda'],
  ['carla@x', 'banda: sumó Magali Miranda (Voz)'],
  ['lau@x', 'banda: sumó Daniel Miranda (Saxo)']]);
eq('con fecha', /^\d{4}-\d\d-\d\dT/.test(H[0].fecha), true);
const sinSesion = pedido('', 'editarReunion', { id: 'r27', clave: '1234', cambios: { banda: [L, D], bandaBase: [L] } });
eq('con la clave y sin sesión también queda', run(`REUS.find(r => r.id === 'r27').historial[0].quien`), 'clave sin sesión');
eq('y se guardó', sinSesion.banda.map(x => x.n), ['Lautaro Arias', 'Daniel Miranda']);

// v291: vincular a alguien sin cuenta. NY = "Naty Cebey" sin cuenta; NT = la cuenta de Natalia.
const NY = { n: 'Naty Cebey', c: '', i: ['Voz', 'Saxo'] }, NT = { n: 'natalia cebey', c: cta('nat@x'), i: ['Voz'] };
const poner = L => run(`REUS.find(r => r.id === 'r27').banda = ${JSON.stringify(L)}.map(x => x.c ? Object.assign(x, { e: 'nat@x' }) : x)`);
const todo = () => run(`REUS.find(r => r.id === 'r27').banda.map(x => [x.n, x.c, x.i])`);
const una = [['Natalia Cebey', NT.c, ['Voz', 'Saxo']]];
poner([NY]); editar('carla@x', [Object.assign({}, NT, { i: NY.i })], [NY]);
eq('vincular, la cuenta no estaba: la fila pasa a ser la cuenta, con el nombre del perfil', todo(), una);
poner([NY, NT]); editar('carla@x', [Object.assign({}, NT, { i: ['Voz', 'Saxo'] })], [NY, NT]);
eq('vincular, la cuenta ya estaba: una sola persona', todo(), una);
poner([NY, NT]); editar('carla@x', [Object.assign({}, NT, { i: NY.i })], [NY]);
eq('vincular, la cuenta entró después de abrir el editor: una sola, sin repetir', todo(), una);
poner([NY, NT]); editar('carla@x', [Object.assign({}, NT, { i: NY.i }), NT]);
eq('app vieja que manda la cuenta dos veces: una sola', todo(), una);

// v291: casi juntas, una borra y otra suma; y el mismo borrado mandado dos veces.
poner([NY, NT]); editar('carla@x', [NT], [NY, NT]); editar('lau@x', [NY, NT, D], [NY, NT]);
eq('una borra y otra suma: quedan los dos cambios', guardada(), ['Natalia Cebey', 'Daniel Miranda']);
const nH = run(`REUS.find(r => r.id === 'r27').historial.length`); editar('carla@x', [NT], [NY, NT]);
eq('el mismo borrado repetido no cambia nada', [guardada(), run(`REUS.find(r => r.id === 'r27').historial.length`)], [['Natalia Cebey', 'Daniel Miranda'], nH]);

// v291: Store.js: lo escrito baja a la planilla antes de vaciar la caché y antes de soltar el lock.
const S = fs.readFileSync(M + 'Store.js', 'utf8').replace(/\r/g, ''), orden = [], vm = require('vm');
const cx = vm.createContext({ LockService: { getScriptLock: () => ({ hasLock: () => false, tryLock: () => true, releaseLock: () => orden.push('soltar') }) }, SpreadsheetApp: { flush: () => orden.push('bajar') },
  respaldar_() {}, planilla_() {}, textoDePlaylist_: () => '', REU_HEAD: [], cacheDel_: () => orden.push('caché'), ck_: () => '',
  hojaReuniones_: () => ({ getLastColumn: () => 13, getLastRow: () => 1, getRange: () => ({ setNumberFormat() {}, setValues: () => orden.push('escribir') }) }) });
vm.runInContext(S.match(/function conLock_[\s\S]*?\n}\n/)[0] + S.match(/function guardarReunion_[\s\S]*?\n}\n/)[0] + `conLock_(() => guardarReunion_({}, { id: 'x' }))`, cx);
eq('orden del guardado', orden, ['escribir', 'bajar', 'caché', 'bajar', 'soltar']);
fin('banda-juntar');
