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
conPerfil('lau@x', 'Leandro'); conPerfil('mag@x', 'Marisa');
const T1 = 'tokLeandro_aaaaaaaaaaaaaaaaaaaa', T2 = 'tokMarisa_bbbbbbbbbbbbbbbbbbbbbb';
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

// ---- v292: lo que no llega queda guardado 7 días y sale UNA vez cuando el celular se registra ----
const T3 = 'tokAdmin_cccccccccccccccccccccc', T4 = 'tokMarisa2_dddddddddddddddddddd', pend = () => run(`leerJson_('A', 'pushpend.json', {})`);
const mandar = L => run(`enviarPush_(IG, ${JSON.stringify(L)})`), nFcm = () => run('FCM.length');
const DIA = 864e5, union = (email, n) => ({ email, tipo: 'union', title: 'Cuenta nueva', body: n + ' se unió' });
run(`F = {}; RESP = {}; FCM = []; CUENTAS = []`);
conPerfil('admin@x', 'Vera'); conPerfil('duenio@x', 'Lau');  run(`delete F['A/pushpend.json']`);   // los avisos de sus propias altas
eq('cuenta: el admin sin celular lo sabe', pedido('admin@x', 'cuenta').celulares, 0);
eq('cuenta: a un usuario no se le dice', (pedido('mag@x', 'entrar'), 'celulares' in pedido('mag@x', 'cuenta')), false);
// El caso real: alguien se une y ni el Dueño ni el Admin tienen token.
mandar([union('admin@x', 'Mariela'), union('duenio@x', 'Mariela')]);
eq('sin token: guardado para los dos', Object.keys(pend()).sort(), ['admin@x', 'duenio@x']);
eq('pushlog sin el campo interno', 'm' in log()[0], false);
pedido('admin@x', 'push', { token: T3 });
eq('al registrarse sale', [nFcm(), run('FCM[0]'), log()[0].txt, log()[0].res, !!log()[0].del], [1, T3, 'Mariela se unió', 'ok', true]);
eq('...y al otro le sigue guardado', Object.keys(pend()), ['duenio@x']);
pedido('admin@x', 'push', { token: T3 }); eq('una sola vez: al volver a abrir no sale de nuevo', nFcm(), 1);
eq('cuenta: ya tiene celular', pedido('admin@x', 'cuenta').celulares, 1);
// Vencido a los 7 días
run(`F['A/pushpend.json'] = JSON.stringify({ 'duenio@x': [Object.assign(${JSON.stringify(union('duenio@x', 'Vieja'))}, { f: new Date(Date.now() - ${7 * DIA + 1000}).toISOString() }), Object.assign(${JSON.stringify(union('duenio@x', 'Nueva'))}, { f: new Date(Date.now() - ${6 * DIA}).toISOString() })] })`);
pedido('duenio@x', 'push', { token: T1 });
eq('de más de 7 días no sale; de 6 sí', [nFcm(), log()[0].txt], [2, 'Nueva se unió']);
// Token vencido (404): se borra y el aviso queda; sale al registrar el nuevo
run(`RESP[${JSON.stringify(T3)}] = [404, '{"error":{"status":"NOT_FOUND"}}']`);
mandar([union('admin@x', 'Pedro')]);
eq('token vencido: guardado', [pend()['admin@x'].length, run(`'admin@x' in leerJson_('A', 'push.json', {})`)], [1, false]);
pedido('admin@x', 'push', { token: T4 }); eq('...y sale con el token nuevo', [log()[0].txt, log()[0].res, pend()], ['Pedro se unió', 'ok', {}]);
// Rechazo (500): queda, conserva la fecha, y sale la próxima vez que abre
run(`RESP[${JSON.stringify(T4)}] = [500, '{"error":{"status":"INTERNAL"}}']`);
mandar([union('admin@x', 'Juan')]); const f0 = pend()['admin@x'][0].f;
pedido('admin@x', 'push', { token: T4 }); eq('rechazado otra vez: sigue, con su fecha', [pend()['admin@x'].length, pend()['admin@x'][0].f === f0], [1, true]);
run(`RESP = {}`); pedido('admin@x', 'push', { token: T4 }); eq('...sale cuando FCM lo acepta', [log()[0].txt, log()[0].res, pend()], ['Juan se unió', 'ok', {}]);
// FCM caído entero (fetchAll o la credencial fallan): tampoco se pierde
run(`var _fa = UrlFetchApp.fetchAll; UrlFetchApp.fetchAll = () => { throw new Error('sin red'); }`);
mandar([union('admin@x', 'Red')]); run(`UrlFetchApp.fetchAll = _fa`); eq('FCM caído: guardado', [pend()['admin@x'].length, log()[0].motivo], [1, 'sin red']);
run(`delete F['A/pushpend.json']`);
// Con un celular que lo recibió, no se guarda; la prueba tampoco
run(`F['A/push.json'] = JSON.stringify({ 'admin@x': [{ t: '${T3}' }, { t: '${T4}' }] }); RESP['${T3}'] = [404, '{}']`);
mandar([union('admin@x', 'Dos')]); eq('llegó a uno de sus celulares: no se guarda', pend(), {});
run(`RESP['${T4}'] = [500, '{}']`); pedido('admin@x', 'pushPrueba', { token: T4 }); eq('la prueba no se guarda', pend(), {});
// Reuniones: no sale si pasó, se borró o ya no está; la misma reunión no se repite
run(`F['A/push.json'] = '{}'; RESP = {}; REUS = [{ id: 'ok', fecha: '2026-12-27', banda: [{ n: 'M', e: 'mag@x' }] }, { id: 'paso', fecha: '2026-12-20', banda: [{ n: 'M', e: 'mag@x' }] }, { id: 'nobanda', fecha: '2026-12-27', banda: [] }, { id: 'borrada', borrada: true, fecha: '2026-12-27', banda: [{ n: 'M', e: 'mag@x' }] }]`);
const reu = (rid, body) => ({ email: 'mag@x', rid, title: rid, body });
mandar(['ok', 'paso', 'nobanda', 'borrada', 'noexiste'].map(x => reu(x, 'Te agregaron a la banda.'))); mandar([reu('ok', 'Cambiaron la banda.')]);
eq('la misma reunión: uno solo', pend()['mag@x'].length, 5);
const n0 = nFcm(); pedido('mag@x', 'push', { token: T2 }); eq('reuniones: sale solo la que sirve', [nFcm() - n0, log()[0].txt, pend()], [1, 'Te agregaron a la banda.', {}]);
// Apagar no entrega
run(`F['A/push.json'] = '{}'`); mandar([union('admin@x', 'Off')]); const n1 = nFcm(); pedido('admin@x', 'push', { token: T4, quitar: true }); eq('apagar no entrega', [nFcm() - n1, pend()['admin@x'].length], [0, 1]);
// v293: "¿Activar notificaciones?" una sola vez por cuenta: el perfil lo pide hasta que se contesta (o se prende / apaga).
run(`F['A/push.json'] = '{}'`); const preg = q => pedido(q, 'cuenta', { que: [] }).perfil.preguntarAvisos || false;
pedido('nue@x', 'entrar'); eq('sin el perfil completo no pregunta', preg('nue@x'), false);
eq('al completar el perfil, pregunta', pedido('nue@x', 'guardarPerfil', { nombre: 'Nue', instrumentos: ['Voz'] }).preguntarAvisos, true);
eq('sigue hasta contestar', preg('nue@x'), true); eq('contestó', pedido('nue@x', 'avisosPreguntado'), { ok: true }); eq('no vuelve', preg('nue@x'), false);
pedido('nue@x', 'guardarPerfil', { nombre: 'Nue', instrumentos: ['Piano'] }); eq('no vuelve al cambiar el perfil', preg('nue@x'), false);
conPerfil('vie@x', 'Vie'); eq('cuenta que ya existía, sin celulares', preg('vie@x'), true);
run(`F['A/push.json'] = JSON.stringify({ 'vie@x': [{ t: 'x' }] })`); eq('con un celular registrado, no', preg('vie@x'), false);
const TV = 'tokViejo_cccccccccccccccccccccc'; run(`F['A/push.json'] = '{}'`); pedido('vie@x', 'push', { token: TV }); pedido('vie@x', 'push', { token: TV, quitar: true }); eq('las apagó: no se le pregunta', preg('vie@x'), false);
fin('push-registro');
