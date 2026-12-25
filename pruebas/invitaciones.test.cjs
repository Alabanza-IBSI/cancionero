// Invitaciones (v281, motor/Invitaciones.js) por doPost: crear con y sin reunión, ver sin cuenta, entrar por el link
// (cuenta nueva → pendiente y sumada a la banda al completar el perfil; cuenta vieja → "ya"), vencida, 20 usos, topes de
// 10 vivas y 20 por día, token falso, reunión pasada o borrada, anular (quien la creó o el Dueño), lista solo Dueño y
// el email siempre de la cuenta (no del pedido). Al final, borrar del registro (v289). Correr: node pruebas/invitaciones.test.cjs
const armar = require('./inv-comun.cjs');
const { ctx, run, pedido, eq, fin, conPerfil } = armar();
run(`REUS.push({ id: 'r1', nombre: 'Domingo', fecha: '2026-12-27', director: 'Ana', canciones: [], banda: [] },
  { id: 'r0', nombre: 'Pasada', fecha: '2026-12-20', director: 'Ana', canciones: [] }, { id: 'rb', nombre: 'Borrada', fecha: '2026-12-30', borrada: true, canciones: [] })`);
conPerfil('duenio@x', 'Leandro'); conPerfil('ana@x', 'Ana', ['Piano']);

// Crear
const i1 = pedido('ana@x', 'crearInvitacion', { reunion: 'r1' });
eq('token de 24', /^[0-9a-f]{24}$/.test(i1.token), true);
eq('vence en 7 días', Math.round((Date.parse(i1.vence) - Date.now()) / 864e5), 7);
eq('con reunión', i1.reunion, { id: 'r1', nombre: 'Domingo' });
eq('sin reunión', pedido('ana@x', 'crearInvitacion').reunion, null);
eq('reunión pasada: no', pedido('ana@x', 'crearInvitacion', { reunion: 'r0' }).code, 'formato');
eq('reunión borrada: no', pedido('ana@x', 'crearInvitacion', { reunion: 'rb' }).code, 'no-existe');
eq('sin cuenta: no', pedido('', 'crearInvitacion').code, 'cuenta');
eq('el token no se guarda, solo su hash', JSON.stringify([ctx.F, ctx.PROPS]).includes(i1.token), false);

// Ver sin cuenta
eq('ver: quién invita y la reunión', pedido('', 'verInvitacion', { token: i1.token }), { de: 'Ana', reunion: { id: 'r1', nombre: 'Domingo', fecha: '2026-12-27' } });
eq('token falso', pedido('', 'verInvitacion', { token: 'f'.repeat(24) }).code, 'invitacion');
eq('token con otra forma', pedido('', 'verInvitacion', { token: '<x>' }).code, 'invitacion');

// Cuenta nueva entra por el link: pendiente, sin banda hasta completar el perfil
const e1 = pedido('nico@x', 'entrar', { inv: i1.token });
eq('nueva: pendiente y sin perfil', [e1.inv, e1.perfilOk], ['pendiente', false]);
eq('todavía no está en la banda', run(`REUS[0].banda.length`), 0);
eq('usar otra vez con sesión: sigue pendiente', pedido('nico@x', 'usarInvitacion', { token: i1.token }).inv, 'pendiente');
const g1 = pedido('nico@x', 'guardarPerfil', { nombre: 'Nico', instrumentos: ['Bajo'] });   // un instrumento: entra directo (varios: invitar-instrumento.test.cjs)
eq('al completar: union con la reunión', g1.union, { reunion: { id: 'r1', nombre: 'Domingo' } });
eq('perfil ok', g1.ok, true);
eq('sumado a la banda con sus instrumentos', run(`REUS[0].banda.map(b => [b.n, b.e, b.i])`), [['Nico', 'nico@x', ['Bajo']]]);
eq('guardar de nuevo: no se suma otra vez', [pedido('nico@x', 'guardarPerfil', { nombre: 'Nico', instrumentos: ['Bajo'] }).union, run(`REUS[0].banda.length`)], [undefined, 1]);

// Cuenta que ya existía: no se suma
const e2 = pedido('ana@x', 'entrar', { inv: i1.token });
eq('ya tenía cuenta: ya + reunión', [e2.inv, e2.reunion], ['ya', 'r1']);
eq('con sesión: ya', pedido('duenio@x', 'usarInvitacion', { token: i1.token }), { inv: 'ya', reunion: 'r1' });
eq('ninguno de los dos entra a la banda', run(`REUS[0].banda.length`), 1);
eq('entrar con link inválido no falla el ingreso', pedido('ana@x', 'entrar', { inv: 'f'.repeat(24) }).inv, 'invalida');

// Email siempre de la cuenta: mandar otro email en el pedido no cambia nada
pedido('pepe@x', 'entrar', { inv: i1.token, email: 'otro@x' });
eq('pendiente a nombre de la cuenta', [!!run(`perfiles_(IG)['pepe@x'].inv`), !!run(`(perfiles_(IG)['otro@x'] || {}).inv`)], [true, false]);

// Reunión que pasa antes de completar: cuenta creada, sin banda
const i2 = pedido('ana@x', 'crearInvitacion', { reunion: 'r1' });
pedido('lu@x', 'entrar', { inv: i2.token });
ctx.HOY = '2026-12-28';
eq('reunión pasada: union sin reunión', pedido('lu@x', 'guardarPerfil', { nombre: 'Lu', instrumentos: ['Voz'] }).union, { paso: 1 });
eq('no se sumó', run(`REUS[0].banda.length`), 1);
ctx.HOY = '2026-12-23';
const i3 = pedido('ana@x', 'crearInvitacion', { reunion: 'r1' });
pedido('mia@x', 'entrar', { inv: i3.token }); run(`REUS[0].borrada = true`);
eq('reunión borrada: union sin reunión', pedido('mia@x', 'guardarPerfil', { nombre: 'Mia', instrumentos: ['Voz'] }).union, { paso: 1 });
run(`REUS[0].borrada = false`);

// Vencida
const i4 = pedido('ana@x', 'crearInvitacion');
run(`(() => { const L = invitaciones_(IG); L[L.length - 1].vence = new Date(Date.now() - 1000).toISOString(); guardarInvitaciones_(IG, L); })()`);
eq('vencida: no sirve', pedido('', 'verInvitacion', { token: i4.token }).code, 'invitacion');
eq('vencida al entrar: invalida', pedido('vale@x', 'entrar', { inv: i4.token }).inv, 'invalida');

// 20 usos
const i5 = pedido('ana@x', 'crearInvitacion');
for (let k = 0; k < 20; k++) pedido('u' + k + '@x', 'entrar', { inv: i5.token });
eq('uso 21: no sirve', pedido('u20@x', 'entrar', { inv: i5.token }).inv, 'invalida');

// Anular
const i6 = pedido('ana@x', 'crearInvitacion'), id6 = run(`invitaciones_(IG).slice(-1)[0].id`);
eq('otro usuario no puede anular', pedido('nico@x', 'anularInvitacion', { id: id6 }).code, 'permiso');
eq('quien la creó anula', pedido('ana@x', 'anularInvitacion', { id: id6 }), true);
eq('anulada: no sirve', pedido('', 'verInvitacion', { token: i6.token }).code, 'invitacion');
const i7 = pedido('nico@x', 'crearInvitacion'), id7 = run(`invitaciones_(IG).slice(-1)[0].id`);
eq('el Dueño anula cualquiera (devuelve la lista)', Array.isArray(pedido('duenio@x', 'anularInvitacion', { id: id7 })), true);
eq('anulada por el Dueño: no sirve', pedido('', 'verInvitacion', { token: i7.token }).code, 'invitacion');

// Lista: solo el Dueño
eq('lista: Admin no', pedido('admin@x', 'invitaciones').code, 'duenio');
eq('lista: Usuario no', pedido('ana@x', 'invitaciones').code, 'duenio');
const L = pedido('duenio@x', 'invitaciones'), x1 = L.find(x => x.reunion === 'Domingo' && x.usos.some(u => u.nombre === 'Nico'));
eq('lista: quién, reunión, estado y quién entró', [x1.de, x1.estado, x1.usos.map(u => u.nombre)], ['Ana', 'activa', ['Nico', 'Pepe']]);
eq('lista: sin hashes ni emails', /"h"|@x|[0-9a-f]{64}/.test(JSON.stringify(L)), false);
// v304: volver a compartir. Las vigentes traen su mismo token; las demás, no; las de antes de v304 (sin k) tampoco.
eq('lista: el mismo token y la reunión', [x1.token, x1.rid], [i1.token, 'r1']);
eq('lista: anuladas y vencidas sin token', L.filter(x => x.estado !== 'activa').some(x => x.token), false);
eq('el token no va en el detalle de Usuarios (lo ven los Admins)', run(`invitacionesLista_(IG).some(x => x.token)`), false);
run(`(() => { const L = invitaciones_(IG); L.push({ id: 'ivieja', h: hashInv_('c'.repeat(24)), de: 'ana@x', reunion: null, rnombre: '', creada: new Date(Date.now() - 2 * 864e5).toISOString(), vence: new Date(Date.now() + 864e5).toISOString(), usos: [] }); guardarInvitaciones_(IG, L); })()`);
eq('una de antes: sirve y no trae token', [pedido('', 'verInvitacion', { token: 'c'.repeat(24) }).de, pedido('duenio@x', 'invitaciones').find(x => x.id === 'ivieja').token], ['Ana', undefined]);
// v304: las recién creadas esperan en las Propiedades (hasta 15) y nadie las pierde al pasar a invitaciones.json.
{ const cuantas = () => run(`invitaciones_(IG).length`), enProp = () => JSON.parse(ctx.PROPS['invNuevas:A'] || '[]').length, arch = () => JSON.parse(ctx.F['A/invitaciones.json']).length;
  conPerfil('p1@x', 'Pe'); conPerfil('p2@x', 'Pi'); const antes = cuantas(), enArch = arch(), T = [];
  for (let k = 0; k < 15; k++) T.push(pedido(k < 9 ? 'p1@x' : 'p2@x', 'crearInvitacion').token);
  eq('15 en las Propiedades, el archivo igual', [enProp(), arch(), cuantas()], [15, enArch, antes + 15]);
  T.push(pedido('p2@x', 'crearInvitacion').token); eq('la 16: pasan todas al archivo', [enProp(), arch()], [0, antes + 16]);
  eq('las 16 sirven', T.every(t => pedido('', 'verInvitacion', { token: t }).de), true);
  const t17 = pedido('p2@x', 'crearInvitacion').token; pedido('zoe@x', 'entrar', { inv: t17 }); eq('usar una recién creada la pasa al archivo con su uso', [enProp(), JSON.parse(ctx.F['A/invitaciones.json']).slice(-1)[0].usos.map(u => u.email)], [0, ['zoe@x']]);
  ctx.PROPS['invNuevas:A'] = JSON.stringify(JSON.parse(ctx.F['A/invitaciones.json']).slice(-1)); eq('si se cortó antes de vaciar las Propiedades: no se duplica', cuantas(), antes + 17); delete ctx.PROPS['invNuevas:A']; }
// v305: Mis invitaciones: solo las propias (también las hechas desde una banda), con su estado y el token de las vigentes; el Dueño, además, ve todas.
{ conPerfil('mia@x', 'Mia'); conPerfil('otro@x', 'Otto'); const a = pedido('mia@x', 'crearInvitacion', { reunion: 'r1' }), b = pedido('mia@x', 'crearInvitacion'), c = pedido('mia@x', 'crearInvitacion'); pedido('otro@x', 'crearInvitacion'); pedido('nueva1@x', 'entrar', { inv: a.token });
  const M0 = pedido('mia@x', 'misInvitaciones'), de = t => M0.find(x => x.token === t);
  eq('mías: las tres, y ninguna ajena', [M0.length, M0.every(x => x.de === 'Mia')], [3, true]); eq('mías: reunión, usos, estado y token', [de(a.token).rid, de(a.token).usos.length, de(a.token).estado, de(b.token).reunion], ['r1', 1, 'activa', '']);
  run(`(() => { const L = invitaciones_(IG); L.find(x => x.id === '${de(c.token).id}').vence = new Date(Date.now() - 1000).toISOString(); guardarInvitaciones_(IG, L); })()`);
  eq('mías: anular devuelve solo las propias', pedido('mia@x', 'anularInvitacion', { id: de(b.token).id, mias: 1 }).map(x => [x.estado, !!x.token]).sort(), [['activa', true], ['anulada', false], ['vencida', false]]);
  eq('anular una ajena: no', pedido('otro@x', 'anularInvitacion', { id: de(a.token).id, mias: 1 }).code, 'permiso'); eq('sin sesión: no', pedido('', 'misInvitaciones').code, 'cuenta');
  const T = pedido('duenio@x', 'invitaciones').map(x => x.de); eq('el Dueño ve las de todos, y en las suyas solo las suyas', [T.includes('Mia'), T.includes('Otto'), pedido('duenio@x', 'misInvitaciones').every(x => x.de === run(`nombreInv_(IG, 'duenio@x')`))], [true, true, true]); eq('una cuenta común no ve todas', pedido('mia@x', 'invitaciones').code, 'duenio');
  // v311: Borrar desde Mis invitaciones: sale de esa lista y queda en el registro del Dueño; ni ajenas, ni vigentes, ni todas.
  const muerta = M0.find(x => x.token === b.token).id, viva = M0.find(x => x.token === a.token).id, tot = pedido('duenio@x', 'invitaciones').length, bor = (q, id) => pedido(q, 'borrarInvitacion', { id, mias: 1 });
  eq('mías: borrar una ajena, una vigente, todas o sin sesión: no', [bor('otro@x', muerta).code, bor('mia@x', viva).code, bor('mia@x', '*').code, bor('', muerta).code], ['permiso', 'vigente', 'no-existe', 'cuenta']);
  eq('mías: borrar la saca de su lista', bor('mia@x', muerta).map(x => x.id === muerta), [false, false]); eq('mías: no vuelve', pedido('mia@x', 'misInvitaciones').length, 2);
  eq('el Dueño la sigue viendo', [pedido('duenio@x', 'invitaciones').length, pedido('duenio@x', 'invitaciones').some(x => x.id === muerta)], [tot, true]); }
eq('lista: estados', ['activa', 'vencida', 'anulada'].every(e => L.some(x => x.estado === e)), true);

// Topes: 10 vivas por persona y 20 creadas por día
conPerfil('tope@x', 'Tope');
for (let k = 0; k < 10; k++) pedido('tope@x', 'crearInvitacion');
eq('la 11 viva: límite', pedido('tope@x', 'crearInvitacion').code, 'limite');
run(`(() => { const L = invitaciones_(IG); L.filter(x => x.de === 'tope@x').forEach(x => { x.anulada = 'x'; }); guardarInvitaciones_(IG, L); })()`);
for (let k = 0; k < 10; k++) pedido('tope@x', 'crearInvitacion');
run(`(() => { const L = invitaciones_(IG); L.filter(x => x.de === 'tope@x').forEach(x => { x.anulada = 'x'; }); guardarInvitaciones_(IG, L); })()`);
eq('la 21 del día: límite', pedido('tope@x', 'crearInvitacion').error, 'Llegaste al límite de invitaciones por hoy.');
fin('invitaciones');

{   // antes en invitaciones-borrar.test.cjs, con sus propios datos
// v289: Administración → Invitaciones en el motor (pedidos separados por doPost): lista con vigentes primero (más nuevas
// arriba) y después anuladas y vencidas; la anulada trae su fecha. Borrar del registro (solo el Dueño, solo anuladas o
// vencidas): una (id) o todas ('*'); una vigente no; un Admin no. Las vencidas hace más de 30 días se borran solas.
const { run, pedido, eq, fin, conPerfil } = armar();
conPerfil('duenio@x', 'Leandro'); conPerfil('ana@x', 'Ana', ['Piano']);
const crear = () => { pedido('ana@x', 'crearInvitacion'); return run(`invitaciones_(IG).slice(-1)[0].id`); };
const cambiar = (id, js) => run(`(() => { const L = invitaciones_(IG), x = L.find(y => y.id === ${JSON.stringify(id)}); ${js}; guardarInvitaciones_(IG, L); })()`);
const dias = d => new Date(Date.now() + d * 864e5).toISOString();
const va = crear(); cambiar(va, `x.creada = '${dias(-3)}'`);
const vb = crear(); cambiar(vb, `x.creada = '${dias(-1)}'`);
const an = crear(); cambiar(an, `x.creada = '${dias(-2)}'`); pedido('ana@x', 'anularInvitacion', { id: an });
const ve = crear(); cambiar(ve, `x.creada = '${dias(-10)}'; x.vence = '${dias(-3)}'`);
const vieja = crear(); cambiar(vieja, `x.creada = '${dias(-40)}'; x.vence = '${dias(-33)}'`);

// Lista: la vieja (vencida hace 33 días) se borra sola; vigentes primero.
const L = pedido('duenio@x', 'invitaciones');
eq('orden: vigentes (más nuevas arriba), después anuladas y vencidas', L.map(x => x.id), [vb, va, an, ve]);
eq('la vencida hace más de 30 días se borró sola', run(`invitaciones_(IG).some(x => x.id === ${JSON.stringify(vieja)})`), false);
eq('la anulada trae su fecha', /^\d{4}-\d\d-\d\dT/.test(L.find(x => x.id === an).anulada || ''), true);
eq('la vencida no trae fecha de anulada', 'anulada' in L.find(x => x.id === ve), false);

// Borrar una
eq('Admin no puede borrar', pedido('admin@x', 'borrarInvitacion', { id: an }).code, 'duenio');
eq('Usuario no puede borrar', pedido('ana@x', 'borrarInvitacion', { id: an }).code, 'duenio');
eq('una vigente no se borra', pedido('duenio@x', 'borrarInvitacion', { id: va }).code, 'vigente');
const L2 = pedido('duenio@x', 'borrarInvitacion', { id: an });
eq('borrar la anulada: devuelve la lista sin ella', L2.map(x => x.id), [vb, va, ve]);
eq('y sale de Datos/invitaciones.json', run(`invitaciones_(IG).some(x => x.id === ${JSON.stringify(an)})`), false);
eq('borrar una que ya no está', pedido('duenio@x', 'borrarInvitacion', { id: an }).code, 'no-existe');

// Borrar todas las anuladas y vencidas
const an2 = crear(); pedido('ana@x', 'anularInvitacion', { id: an2 });
eq('Admin no puede borrar todas', pedido('admin@x', 'borrarInvitacion', { id: '*' }).code, 'duenio');
const L3 = pedido('duenio@x', 'borrarInvitacion', { id: '*' });
eq('borrar todas: quedan solo las vigentes', L3.map(x => x.estado), ['activa', 'activa']);
eq('las vigentes siguen sirviendo', run(`invitaciones_(IG).map(x => x.id).sort()`), [va, vb].sort());
fin('invitaciones-borrar');
}
