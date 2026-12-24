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
conPerfil('carla@x', 'Carla', ['Voz']); conPerfil('lau@x', 'Lautaro', ['Piano']); conPerfil('mag@x', 'Magali', ['Voz']);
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
fin('banda-juntar');
