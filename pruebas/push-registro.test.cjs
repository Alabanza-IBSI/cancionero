// v290: notificaciones en el motor, pedidos separados por doPost. El token se vuelve a mandar al abrir (no reescribe si ya
// está), el interruptor se apoya en lo que contesta el motor (activo), "Enviar prueba" va solo a este celular y todo queda en
// Datos/pushlog.json (también los tokens que FCM da por vencidos, con el motivo). Correr: node pruebas/push-registro.test.cjs
const fs = require('fs'), M = require('path').join(__dirname, '..', 'motor') + '/';
const armar = require('./inv-comun.cjs');
const { run, pedido, eq, fin, conPerfil } = armar();
// El enviarPush_ de verdad (inv-comun lo cambia por uno falso), con FCM falso: RESP[token] = [código, texto].
run(fs.readFileSync(M + 'Push.js', 'utf8').replace(/^const [^\n]*/gm, ''));
run(`var RESP = {}, FCM = [], ESCRITURAS = 0;
  function tokenFcm_() { return 'tk'; }
  var UrlFetchApp = { fetchAll: R => R.map(q => { const t = JSON.parse(q.payload).message.token; FCM.push(t); const [c, x] = RESP[t] || [200, '{}'];
    return { getResponseCode: () => c, getContentText: () => x }; }) };
  const _e = escribirJson_; escribirJson_ = function (d, n, v) { if (n === 'push.json') ESCRITURAS++; return _e(d, n, v); };`);
conPerfil('lau@x', 'Lautaro'); conPerfil('mag@x', 'Magali');
const T1 = 'tokLautaro_aaaaaaaaaaaaaaaaaaaa', T2 = 'tokMagali_bbbbbbbbbbbbbbbbbbbbbb';
const log = () => run(`leerJson_('A', 'pushlog.json', [])`);

eq('activar: el motor contesta activo', pedido('lau@x', 'push', { token: T1 }), { activo: true });
const w = run('ESCRITURAS');
eq('al abrir se re-manda el mismo token: activo, sin reescribir', pedido('lau@x', 'push', { token: T1 }), { activo: true });
eq('...y no reescribió push.json', run('ESCRITURAS'), w);
run(`F['A/push.json'] = '{}'`);   // el motor lo perdió (lo que pasó en PRUEBA)
eq('si el motor lo había perdido, al abrir vuelve a quedar', pedido('lau@x', 'push', { token: T1 }), { activo: true });
eq('...y está en push.json', run(`leerJson_('A', 'push.json', {})['lau@x'].map(x => x.t)`), [T1]);

// Prueba a SU celular
let r = pedido('lau@x', 'pushPrueba', { token: T1 });
eq('prueba: llegó y FCM respondió 200', [r.registrado, r.res, r.cod], [true, 'ok', 200]);
eq('prueba: solo a ese celular', run('FCM'), [T1]);
eq('prueba: queda en pushlog', [log()[0].a, log()[0].tipo, log()[0].res, log()[0].cod], ['lau@x', 'prueba', 'ok', 200]);
eq('prueba de un celular que no está anotado', pedido('mag@x', 'pushPrueba', { token: T2 }), { registrado: false });
eq('...también queda en el registro', [log()[0].a, log()[0].res], ['mag@x', 'sin-token']);

// Aviso de reunión a quien no tiene token: queda "sin-token" (antes no quedaba rastro)
run(`enviarPush_(IG, [{ email: 'mag@x', rid: 'r1', title: 'Domingo', body: 'Te agregaron a la banda.' }])`);
eq('aviso sin token: en el registro', [log()[0].a, log()[0].res, log()[0].txt], ['mag@x', 'sin-token', 'Te agregaron a la banda.']);

// FCM da el token por vencido: se borra y queda el motivo
run(`RESP[${JSON.stringify(T1)}] = [404, '{"error":{"code":404,"status":"NOT_FOUND"}}']`);
r = pedido('lau@x', 'pushPrueba', { token: T1 });
eq('prueba con token vencido: lo dice', [r.registrado, r.res, r.cod, r.motivo, r.borrado], [true, 'error', 404, 'NOT_FOUND', true]);
eq('...se borró de push.json', run(`leerJson_('A', 'push.json', {})`), {});
eq('...y quedó con el motivo en pushlog', log()[0].borrado, 'FCM lo da por vencido (NOT_FOUND)');
// Otro error (no vencido): no se borra
run(`RESP[${JSON.stringify(T2)}] = [500, '{"error":{"status":"INTERNAL"}}']`);
pedido('mag@x', 'push', { token: T2 });
r = pedido('mag@x', 'pushPrueba', { token: T2 });
eq('error 500: no se borra el token', [r.res, r.motivo, r.borrado, run(`(leerJson_('A', 'push.json', {})['mag@x'] || []).length`)], ['error', 'INTERNAL', false, 1]);
// Tope del registro
run(`anotarPush_('A', Array.from({ length: 250 }, (_, i) => ({ f: '', a: 'x', res: 'ok', n: i })))`);
eq('el registro guarda los últimos 200', log().length, 200);
eq('sin sesión no se puede probar', pedido('', 'pushPrueba', { token: T1 }).code, 'cuenta');
fin('push-registro');
