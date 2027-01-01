// v326: tono personal en la cuenta (motor/TonosCuenta.js, código real por doPost; datos falsos). Cambios: gana el último por la hora del
// cambio, llegue cuando llegue. Lo que sube un aparato por primera vez: el móvil gana sobre la PC; iguales, el más nuevo. Cada cuenta ve
// solo los suyos y nunca viajan en lo público. Correr: node pruebas/tonos-cuenta.test.cjs
const fs = require('fs'), vm = require('vm'), path = require('path');
const { ctx, run, pedido, eq, fin } = require('./inv-comun.cjs')();
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'motor', 'TonosCuenta.js'), 'utf8'), ctx);
const A = 'ana@x', B = 'beto@x', K = 'r1|c1', H = Date.now() - 6e5;   // H: hace 10 minutos
const manda = (quien, b) => pedido(quien, 'misTonos', { movil: false, ahora: Date.now(), ...b }), de = (quien, k = K) => (manda(quien, {})[k] || [])[0];
const cero = () => run("delete F['A/tonos.json']");
eq('sin nada', manda(A, {}), {});
manda(A, { movil: true, cambios: { [K]: [-1, H] } });
eq('se lee en otro pedido', manda(A, {}), { [K]: [-1, H, 1] });
eq('y con la cuenta', pedido(A, 'cuenta', { que: ['tonos'] }).tonos, { [K]: [-1, H, 1] });
eq('sin pedirlo no viene', pedido(A, 'cuenta', { que: [] }).tonos, undefined);
eq('otra cuenta no los ve', [manda(B, {}), pedido(B, 'cuenta', { que: ['tonos'] }).tonos, manda('duenio@x', {}), manda('admin@x', {})], [{}, {}, {}, {}]);
eq('sin cuenta no se puede', pedido(null, 'misTonos', {}).code, 'cuenta');
eq('el archivo no lleva el email', run("F['A/tonos.json']").includes('ana'), false);
manda(A, { cambios: { [K]: [3, H + 2000] } }); manda(A, { movil: true, cambios: { [K]: [2, H + 1000] } });
eq('llega tarde uno más viejo: queda el último', de(A), 3);
manda(A, { cambios: { [K]: [0, H + 3000] } }); manda(A, { movil: true, cambios: { [K]: [5, H + 2500] } });
eq('volver al de la reunión también es un cambio', de(A), 0);
{ cero(); const hora = 36e5; manda(A, { cambios: { [K]: [1, H] } });   // el reloj del celular adelanta una hora
  manda(A, { movil: true, ahora: Date.now() + hora, cambios: { [K]: [2, H - 1000 + hora] } }); eq('reloj mal puesto', de(A), 1);
  manda(A, { cambios: { [K]: [4, Date.now() + 5000] } }); manda(A, { cambios: { [K]: [6, Date.now()] } }); eq('una hora que todavía no llegó no traba los que siguen', de(A), 6); }
for (const orden of ['pm', 'mp']) { cero(); for (const x of orden) manda(A, { movil: x === 'm', subir: { [K]: [x === 'm' ? -2 : 4, 0], ['r1|' + x]: [1, 0] } });
  eq('al subir, el móvil gana (' + orden + ')', [de(A), de(A, 'r1|p'), de(A, 'r1|m')], [-2, 1, 1]); }
manda(A, { cambios: { [K]: [5, H] } }); eq('después rige la hora, también desde la PC', de(A), 5);
cero(); manda(A, { movil: true, subir: { [K]: [1, H + 10] } }); manda(A, { movil: true, subir: { [K]: [2, H] } }); eq('dos móviles: el más nuevo', de(A), 1);
manda(A, { movil: true, subir: { [K]: [3, 0] } }); eq('sin hora no gana a uno con hora', de(A), 1);
cero(); manda(A, { cambios: { malo: [1, H], [K]: [9, H], 'r1|c2': ['1', H], 'r1|c3': [1.5, H], 'r1|c4': null, 'r1|c5': [2, H] } }); eq('lo que no es un tono se saltea', Object.keys(manda(A, {})), ['r1|c5']);
// v366: los guardados con el código de antes se siguen viendo, y al escribir pasan al nuevo sin perder ninguno.
{ cero(); const V = run(`cuentaVieja_(IG, '${A}')`), N = run(`cuentaId_(IG, '${A}')`); ctx.__t = JSON.stringify({ [V]: { [K]: [7, H, 1] } }); run("F['A/tonos.json'] = __t"); eq('guardados con el código de antes', de(A), 7);
  manda(A, { cambios: { 'r1|c9': [1, H] } }); eq('al escribir pasan al nuevo', JSON.parse(run("F['A/tonos.json']")), { [N]: { [K]: [7, H, 1], 'r1|c9': [1, H, 0] } }); }
fin('tonos-cuenta');
