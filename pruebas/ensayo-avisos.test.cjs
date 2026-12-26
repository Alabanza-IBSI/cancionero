// v307: avisos del ensayo, con reloj simulado. El código real del motor (doPost, planilla, cola y FCM falsos): se guarda un ensayo
// con editarReunion y el activador avisosEnsayo corre cada 5 minutos. Cada aviso marcado sale a su hora y una sola vez, a la banda
// de ese momento y al director; lo que ya pasó no sale; cambiar o borrar reprograma o cancela; sin celular no se guarda para después.
// Las cuentas, la planilla y el Drive falsos son los de motor-velocidad.test.cjs (hasta su paso 1). Datos inventados.
// Correr: node pruebas/ensayo-avisos.test.cjs
const fs = require('fs'), P = require('path').join(__dirname, 'motor-velocidad.test.cjs');
const B = fs.readFileSync(P, 'utf8').split('// 1. Abrir con todo vacío'); if (B.length !== 2) throw new Error('motor-velocidad cambió: no encuentro el armado');
const K = new Function('require', '__dirname', 'process', B[0] + `; return { esperar: f => { AL_ESPERAR = f; }, post, get, D, H, ctx, run, disparar, id, crear, DUE, EVA, BEA, ARCH, vivos, cuenta: () => [ok, bad], eq, disp: () => DISP, ERR, hora: t => { if (t) AHORA = t; return AHORA; } };`)(require, __dirname, process);
const { post, get, D, H, eq, DUE, EVA, BEA, id } = K, J = JSON.stringify, MIN = 60000;
const ar = s => Date.parse(s.replace(' ', 'T') + ':00-03:00'), deAr = t => new Date(t - 180 * MIN).toISOString().slice(5, 16).replace('T', ' ');
const celulares = o => { K.ARCH[K.vivos('push.json')[0]].s = J(o); K.run(`cacheDel_(jsonK_(datos_(IG), 'push.json'))`); };
let TTL = [];
const f0 = K.ctx.UrlFetchApp.fetchAll; K.ctx.UrlFetchApp.fetchAll = L => { L.forEach(x => { if (x.url.includes('fcm')) TTL.push(+JSON.parse(x.payload).message.webpush.headers.TTL); }); return f0(L); };
// Corre el activador cada 5 minutos hasta esa hora (con 7 minutos de corrimiento: el real no cae justo) → [hora, a quién, texto] de cada envío.
const NOM = { [DUE]: 'Dora', [EVA]: 'Eva', [BEA]: 'Bea' };
const hasta = (fin, cada = 5) => { const S = []; let n = D('pushlog.json').length;
  for (let t = K.hora() + 7 * MIN; t <= ar(fin); t += cada * MIN) { K.hora(t); K.disparar('avisosEnsayo'); K.disp().includes('avisosEnsayo') || K.disp().push('avisosEnsayo');
    const L = D('pushlog.json'); L.slice(0, L.length - n).forEach(x => { if (x.tipo === 'ensayo') S.push([deAr(t), NOM[x.a], x.txt, x.res]); }); n = L.length; }
  K.hora(ar(fin)); return S; };
const guardar = c => post(DUE, 'editarReunion', { id: 'r1', cambios: c });
const TRES = [{ d: 2, h: '10:00' }, { d: 1, h: '10:00' }, { hs: 2 }], E = (f, h, av = TRES) => ({ ensayo: { f, h, av } });
const dias = 'El sábado 26-12 a las 10:30 hay ensayo para Domingo.', hoy = 'Hoy a las 10:30 hay ensayo para Domingo.';
const de = (S, q) => S.filter(x => x[1] === q).map(x => [x[0], x[2]]);

// 0. Celulares: Eva (banda) y Dora (directora, no está en la banda). Bea sin celular. La reunión la dirige Dora.
H.Reuniones.v[1][3] = 'Dora'; celulares({ [EVA]: [{ t: 'tokEva' }], [DUE]: [{ t: 'tokDora' }] });
K.hora(ar('2026-12-20 09:00'));

const CADA = [], nt0 = K.ctx.ScriptApp.newTrigger; K.ctx.ScriptApp.newTrigger = f => { const T = nt0(f), e = T.everyMinutes; T.everyMinutes = n => { if (f === 'avisosEnsayo') CADA.push(n); return e(n); }; return T; };
K.ctx.PropertiesService.getScriptProperties().setProperty('calentar', K.run('CACHE_V_'));   // calentarCache ya está puesto
const nEns = () => K.disp().filter(x => x === 'avisosEnsayo').length, otros = () => K.disp().filter(x => x !== 'avisosEnsayo');
K.disp().push('avisosEnsayo', 'calentarCache', 'anotarReunionesPasadas'); const OTROS = J(otros());   // el activador viejo, de cada 15 minutos

// 1. Guardar: queda en la planilla, vuelve igual en la respuesta y en la lectura (sin lo interno), y el activador se instala una vez.
let r = guardar(E('2026-12-26', '10:30'));
eq('la respuesta trae el ensayo', r.ensayo, { f: '2026-12-26', h: '10:30', av: TRES });
eq('la lectura también', get().reuniones[0].ensayo, { f: '2026-12-26', h: '10:30', av: TRES });
eq('en la planilla, con su encabezado', [H.Reuniones.v[0][13], JSON.parse(H.Reuniones.v[1][13]).f], ['ensayo (JSON)', '2026-12-26']);
eq('el activador viejo se cambia por uno de 5 minutos y los demás no se tocan', [nEns(), CADA, J(otros())], [1, [5], OTROS]);
guardar(E('2026-12-26', '10:30')); eq('y no se repite', [nEns(), CADA], [1, [5]]);
K.disp().push('avisosEnsayo'); guardar(E('2026-12-26', '10:30')); eq('si hubiera dos, queda uno', [nEns(), CADA, J(otros())], [1, [5, 5], OTROS]);
eq('queda en el historial, una vez', JSON.parse(H.Reuniones.v[1][9]).filter(x => /los datos/.test(x.que)).length, 1);

// 2. Los tres marcados: cada uno a su hora, una sola vez, a la banda y a quien dirige.
let S = hasta('2026-12-27 12:00');
const T3 = [['12-24 10:', dias], ['12-25 10:', dias], ['12-26 08:', hoy]], corto = L => L.map(x => [x[0].slice(0, 9), x[1]]);
eq('Eva: los tres, una vez cada uno', corto(de(S, 'Eva')), T3); eq('quien dirige: igual', corto(de(S, 'Dora')), T3);
S.forEach(x => { const m = +x[0].slice(-2), b = x[0].startsWith('12-26') ? 30 : 0; eq('sale en los 5 minutos siguientes a su hora: ' + x[0], m >= b && m <= b + 5, true); });
eq('no llega después del ensayo (TTL)', [TTL.length, Math.max(...TTL) <= 86400, TTL.slice(-2).every(x => x <= 7200 && x > 6000)], [6, true, true]);
eq('nada más después', S.length, 6);

// 3. Desmarcado no sale; personalizados (días a una hora, horas antes) sí, a su hora.
K.hora(ar('2027-01-04 09:00')); H.Reuniones.v[1][2] = '2027-01-31'; H.Reuniones.v[1][7] = '';
guardar(E('2027-01-16', '10:30', [{ d: 1, h: '10:00' }, { d: 5, h: '20:35' }, { hs: 12 }]));
S = de(hasta('2027-01-17 12:00'), 'Eva');
eq('desmarcado no, personalizado sí', S.map(x => x[0].slice(0, 9)), ['01-11 20:', '01-15 10:', '01-15 22:']);
eq('12 horas antes es el día anterior: con la fecha', S[2][1], 'El sábado 16-01 a las 10:30 hay ensayo para Domingo.');

// 4. Cargado tarde: solo los que faltan. (Se guarda el día anterior a las 15: ya pasaron los dos de "días antes".)
K.hora(ar('2027-01-22 15:00')); guardar(E('2027-01-23', '10:30'));
S = de(hasta('2027-01-24 00:00'), 'Eva'); eq('ensayo cargado tarde: solo el de 2 horas antes', S.map(x => x[0].slice(0, 9)), ['01-23 08:']);
// Agregar un aviso que ya pasó, con el ensayo ya guardado: tampoco sale. Y volver a guardar lo mismo no repite lo que salió.
K.hora(ar('2027-01-27 09:00')); H.Reuniones.v[1][2] = '2027-03-01'; guardar(E('2027-01-30', '10:30', [{ d: 2, h: '10:00' }]));
eq('sale el de 2 días', de(hasta('2027-01-28 12:00'), 'Eva').length, 1);
guardar(E('2027-01-30', '10:30', [{ d: 2, h: '10:00' }, { d: 2, h: '11:00' }, { d: 1, h: '09:00' }]));
eq('el que ya salió no se repite, el que ya había pasado no sale y el nuevo sí', de(hasta('2027-01-31 00:00'), 'Eva').map(x => x[0].slice(0, 9)), ['01-29 09:']);
// Uno que justo cumplió su hora y todavía no salió no se pierde porque alguien guarde otra cosa del ensayo.
K.hora(ar('2027-02-01 09:00')); guardar(E('2027-02-03', '10:30', [{ d: 1, h: '10:00' }])); K.hora(ar('2027-02-02 10:03')); guardar(E('2027-02-03', '10:30', [{ d: 1, h: '10:00' }, { hs: 1 }]));
eq('el que estaba por salir sale igual', de(hasta('2027-02-04 00:00'), 'Eva').map(x => x[0].slice(0, 9)), ['02-02 10:', '02-03 09:']);

// 5. Cambiar el día u hora reprograma; borrar el ensayo o la reunión cancela.
K.hora(ar('2027-02-08 09:00')); guardar(E('2027-02-13', '10:30')); eq('antes del cambio: 2 días antes', de(hasta('2027-02-11 12:00'), 'Eva').length, 1);
guardar(E('2027-02-20', '19:05')); S = de(hasta('2027-02-21 12:00'), 'Eva');
eq('otro día y hora: salen los del nuevo, ninguno del viejo', [S.map(x => x[0].slice(0, 9)), S[0][1]], [['02-18 10:', '02-19 10:', '02-20 17:'], 'El sábado 20-02 a las 19:05 hay ensayo para Domingo.']);
K.hora(ar('2027-02-22 09:00')); guardar(E('2027-02-27', '10:30')); r = guardar({ ensayo: null });
eq('borrado: no está más', [r.ensayo, get().reuniones[0].ensayo, H.Reuniones.v[1][13]], [undefined, undefined, '']); eq('borrado: no sale ninguno', hasta('2027-02-28 12:00'), []);

// 6. Quien sacan de la banda no lo recibe; quien suman, sí. Sin celular registrado no se guarda para después.
H.Reuniones.v[1][2] = '2027-04-01'; K.hora(ar('2027-03-08 09:00')); guardar(E('2027-03-13', '10:30'));
eq('primer aviso: Eva', de(hasta('2027-03-11 12:00'), 'Eva').length, 1);
guardar({ banda: [{ n: 'Bea', c: id(BEA), i: ['Bajo'] }] }); K.disparar('avisosPendientes');
const pend = () => (D('pushpend.json')[BEA] || []).filter(x => x.tipo === 'ensayo').length;
S = hasta('2027-03-12 12:00'); eq('sacada: no; sumada: se intenta', [de(S, 'Eva').length, S.filter(x => x[1] === 'Bea').map(x => x[3])], [0, ['sin-token']]);
eq('sin celular: no queda guardado', pend(), 0);
celulares({ [EVA]: [{ t: 'tokEva' }], [BEA]: [{ t: 'tokBea' }] });
S = hasta('2027-03-13 12:00'); eq('sumada con celular: recibe el siguiente', de(S, 'Bea').map(x => x[1]), [hoy]);
// Dirige alguien de la banda: una sola vez. Y reunión borrada: nada.
K.hora(ar('2027-03-15 09:00')); guardar(Object.assign(E('2027-03-20', '10:30', [{ d: 1, h: '10:00' }]), { director: 'Bea' }));
eq('dirige y toca: un solo aviso', hasta('2027-03-19 12:00').map(x => x[1]), ['Bea']);
K.hora(ar('2027-03-22 09:00')); guardar(E('2027-03-27', '10:30')); H.Reuniones.v[1][6] = '2027-03-22'; eq('reunión borrada: nada', hasta('2027-03-28 12:00'), []); H.Reuniones.v[1][6] = '';
// 7. Activador parado (12 horas) y avisos que caen juntos.
K.hora(ar('2027-04-05 09:00')); H.Reuniones.v[1][2] = '2027-05-01'; guardar(E('2027-04-10', '10:00', [{ d: 1, h: '10:00' }, { hs: 24 }, { d: 2, h: '10:00' }]));
K.hora(ar('2027-04-08 22:00')); eq('muy atrasado: no sale', hasta('2027-04-09 09:00'), []); eq('dos en el mismo momento: uno', hasta('2027-04-10 12:00').length, 1);
// 8. Cualquier minuto vale (v309); lo que no se acepta.
eq('minutos de 1 en 1', guardar(E('2027-04-10', '10:32', [{ d: 1, h: '09:07' }])).ensayo, { f: '2027-04-10', h: '10:32', av: [{ d: 1, h: '09:07' }] });
const err = x => guardar({ ensayo: x }).code;
eq('no válidos', [err({ f: '2027-02-30', h: '10:30', av: [] }), err({ f: '2027-04-10', h: '10:60', av: [] }), err({ f: '2027-04-10', h: '24:00', av: [] }), err({ f: '2027-04-10', h: '10:30', av: [{ d: 0, h: '10:00' }] }), err({ f: '2027-04-10', h: '10:30', av: [{ hs: 1.5 }] }),
  err({ f: '2027-04-10', h: '10:30', av: [1, 2, 3, 4, 5, 6].map(hs => ({ hs })) }), err({ f: '2027-04-10', h: '10:30' })], Array(7).fill('formato'));
// 9. Dos corridas a la vez, y una que lee la planilla vieja: sale una vez. Lo que cambió mientras esperaba el candado no se pisa.
const enviados = () => D('pushlog.json').filter(x => x.tipo === 'ensayo' && x.a === BEA).length;
K.hora(ar('2027-04-12 09:00')); guardar(E('2027-04-17', '10:30', [{ d: 1, h: '10:00' }])); K.hora(ar('2027-04-16 10:01'));
const celda = H.Reuniones.v[1][13], e0 = enviados(); let doble = 0;
K.esperar(() => { doble++; K.run('avisosEnsayo()'); H.Reuniones.v[1][1] = 'Domingo cambiado'; }); K.disparar('avisosEnsayo');
eq('dos corridas a la vez: sale una vez', [doble, enviados() - e0, H.Reuniones.v[1][1]], [1, 1, 'Domingo cambiado']);
H.Reuniones.v[1][13] = celda; K.hora(ar('2027-04-16 10:06')); K.disparar('avisosEnsayo'); eq('con la planilla vieja: tampoco se repite', enviados() - e0, 1);
eq('sin errores en el motor', K.ERR, []);
const [ok, bad] = K.cuenta(); console.log(`ensayo-avisos: ${ok} ok, ${bad} fallas`); process.exit(bad ? 1 : 0);
