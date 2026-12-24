// v289: Administración → Invitaciones en el motor (pedidos separados por doPost): lista con vigentes primero (más nuevas
// arriba) y después anuladas y vencidas; la anulada trae su fecha. Borrar del registro (solo el Dueño, solo anuladas o
// vencidas): una (id) o todas ('*'); una vigente no; un Admin no. Las vencidas hace más de 30 días se borran solas.
// Correr: node pruebas/invitaciones-borrar.test.cjs
const armar = require('./inv-comun.cjs');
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
