// v282: con qué entra a la banda quien se une por una invitación de reunión (motor, pedidos separados por doPost).
// Un instrumento en el perfil → entra con ese; varios → el perfil trae elegir ("¿Qué vas a tocar en R?") y recién con
// a=elegirBanda entra con lo tildado (al menos uno, de su perfil); sin contestar no entra y la pregunta sigue en cada
// pedido de perfil mientras la invitación siga vigente y la reunión no haya pasado. El perfil no cambia. Dos personas con el
// mismo link entran cada una con lo suyo. El director cambia el instrumento desde la banda y queda el suyo. El aviso a quien
// invitó lleva los instrumentos y abre la reunión (rid). Correr: node pruebas/invitar-instrumento.test.cjs
const armar = require('./inv-comun.cjs');
const { ctx, run, pedido, eq, fin, conPerfil, envios, limpiarEnvios } = armar();
run(`REUS.push({ id: 'r1', nombre: 'Domingo', fecha: '2026-12-27', director: 'Ana', clave: 'ok', canciones: [], banda: [] })`);
// Editar la banda con la clave del director ("1234"); el resto de editarReunion es el real.
run(`function autorizar_(ig, r, b) { if (b.clave !== '1234') throw apiError_('Clave incorrecta.', 'clave'); return null; }
  function limpiarPlaylist_(x) { return x; } function textoDePlaylist_() { return ''; } function itemsPlanos_() { return []; }
  function agregarPersonas_() {} function avisarReunion_() {} function publica_(r) { return r; } function notasPrivadas_(a, c) { return c; } function conPrivadas_(c) { return c; } function partesPorPid_() { return {}; }`);
conPerfil('duenio@x', 'Leandro'); conPerfil('ana@x', 'Ana', ['Piano']); limpiarEnvios();
const banda = () => run(`JSON.parse(JSON.stringify(REUS[0].banda.map(b => [b.n, b.i])))`);
const tok = pedido('ana@x', 'crearInvitacion', { reunion: 'r1' }).token;

// 1. Un instrumento: directo.
pedido('uno@x', 'entrar', { inv: tok });
const g1 = pedido('uno@x', 'guardarPerfil', { nombre: 'Uno', instrumentos: ['Bajo'] });
eq('uno: entra directo', [g1.union, g1.elegir], [{ reunion: { id: 'r1', nombre: 'Domingo' } }, undefined]);
eq('uno: en la banda con Bajo', banda(), [['Uno', ['Bajo']]]);
eq('uno: una sola, con el instrumento', envios().filter(m => m.email === 'ana@x').map(m => [m.body, m.rid, m.tipo]), [['Uno se unió y quedó en la banda de Domingo con Bajo', 'r1', 'union']]);

// 2. Varios: pregunta; sin contestar no entra y vuelve a preguntar.
limpiarEnvios(); pedido('dos@x', 'entrar', { inv: tok });
const g2 = pedido('dos@x', 'guardarPerfil', { nombre: 'Dos', instrumentos: ['Voz', 'Guitarra acústica', 'Piano'] });
eq('dos: pregunta', [g2.union.elegir.reunion.nombre, g2.union.elegir.opciones, g2.elegir && g2.elegir.opciones], ['Domingo', ['Voz', 'Piano', 'Guitarra acústica'], ['Voz', 'Piano', 'Guitarra acústica']]);
eq('dos: todavía no entra', banda().length, 1);
const tagDos = 'inv-' + run(`cuentaId_(IG, 'dos@x')`) + '-r1';
eq('dos: a quien invitó, en el momento, que falta elegir (abre la banda)', envios().filter(m => m.email === 'ana@x').map(m => [m.body, m.rid, m.tag]), [['Dos se unió. Falta que elija qué va a tocar en Domingo.', 'r1', tagDos]]);
eq('dos: Dueño y Admin "se unió"', envios().filter(m => m.email === 'duenio@x').map(m => m.body), ['Dos se unió']);
eq('dos: cerrar sin elegir → vuelve a preguntar (otro pedido)', pedido('dos@x', 'perfil').elegir.reunion.id, 'r1');
eq('dos: también al abrir la app (cuenta)', pedido('dos@x', 'cuenta').perfil.elegir.reunion.id, 'r1');
eq('dos: elegir ninguno no deja', pedido('dos@x', 'elegirBanda', { instrumentos: [] }).code, 'formato');
eq('dos: uno que no está en su perfil no cuenta', pedido('dos@x', 'elegirBanda', { instrumentos: ['Saxo'] }).code, 'formato');
limpiarEnvios();
eq('dos: elige Voz y Piano', pedido('dos@x', 'elegirBanda', { instrumentos: ['Piano', 'Voz', 'Saxo'] }), { reunion: { id: 'r1', nombre: 'Domingo' } });
eq('dos: en la banda con lo elegido', banda()[1], ['Dos', ['Voz', 'Piano']]);
eq('dos: el perfil no cambia', pedido('dos@x', 'perfil').instrumentos, ['Voz', 'Piano', 'Guitarra acústica']);
eq('dos: ya no pregunta', pedido('dos@x', 'perfil').elegir, undefined);
eq('dos: al elegir, solo a quien invitó, mismo tag (reemplaza)', envios().map(m => [m.email, m.body, m.rid, m.tag]), [['ana@x', 'Dos quedó en la banda de Domingo con Voz y Piano.', 'r1', tagDos]]);
eq('dos: contestar otra vez no sirve', pedido('dos@x', 'elegirBanda', { instrumentos: ['Voz'] }).code, 'invitacion');

// 3. Dos personas con el mismo link, cada una con lo suyo (ya: Uno con Bajo, Dos con Voz y Piano).
pedido('tres@x', 'entrar', { inv: tok }); pedido('tres@x', 'guardarPerfil', { nombre: 'Tres', instrumentos: ['Batería', 'Voz'] });
pedido('tres@x', 'elegirBanda', { instrumentos: ['Batería'] });
eq('mismo link: cada uno con lo suyo', banda(), [['Uno', ['Bajo']], ['Dos', ['Voz', 'Piano']], ['Tres', ['Batería']]]);

// 4. El director le cambia el instrumento desde la banda: queda el del director.
const pub = pedido('', 'bandaOpciones', { id: 'r1', clave: '1234' });
eq('opciones de banda sin emails', JSON.stringify(pub).includes('@'), false);
const B = run(`REUS[0].banda.map(b => ({ n: b.n, c: b.c, i: b.i }))`); B[2].i = ['Voz'];
const ed = pedido('', 'editarReunion', { id: 'r1', clave: '1234', cambios: { banda: B } });
eq('director: guardó', !ed.code, true);
eq('director: queda el suyo', banda()[2], ['Tres', ['Voz']]);
eq('director: el perfil de Tres no cambia', pedido('tres@x', 'perfil').instrumentos, ['Voz', 'Batería']);

// 5. La pregunta caduca: reunión pasada o invitación vencida → no pregunta y elegir no sirve.
pedido('cuatro@x', 'entrar', { inv: tok }); pedido('cuatro@x', 'guardarPerfil', { nombre: 'Cuatro', instrumentos: ['Voz', 'Bajo'] });
ctx.HOY = '2026-12-28';
eq('pasada: no pregunta', pedido('cuatro@x', 'perfil').elegir, undefined);
eq('pasada: elegir no sirve', pedido('cuatro@x', 'elegirBanda', { instrumentos: ['Voz'] }).code, 'invitacion');
ctx.HOY = '2026-12-23';
eq('después de fallar, la pregunta se limpió', pedido('cuatro@x', 'perfil').elegir, undefined);
pedido('cinco@x', 'entrar', { inv: tok }); pedido('cinco@x', 'guardarPerfil', { nombre: 'Cinco', instrumentos: ['Voz', 'Bajo'] });
run(`(() => { const L = invitaciones_(IG); L[0].vence = new Date(Date.now() - 1000).toISOString(); guardarInvitaciones_(IG, L); })()`);
eq('vencida: no pregunta', pedido('cinco@x', 'perfil').elegir, undefined);
eq('nadie más entró', banda().length, 3);

// 6. El director lo suma a mano antes de que elija: deja de preguntar y no llega la segunda.
const tok6 = pedido('ana@x', 'crearInvitacion', { reunion: 'r1' }).token;   // la primera ya venció
pedido('seis@x', 'entrar', { inv: tok6 }); pedido('seis@x', 'guardarPerfil', { nombre: 'Seis', instrumentos: ['Voz', 'Bajo'] });
eq('seis: pregunta', pedido('seis@x', 'perfil').elegir.reunion.id, 'r1');
const B6 = run(`REUS[0].banda.map(b => ({ n: b.n, c: b.c, i: b.i }))`).concat([{ n: 'Seis', c: run(`cuentaId_(IG, 'seis@x')`), i: ['Bajo'] }]);
eq('seis: el director lo suma', !pedido('', 'editarReunion', { id: 'r1', clave: '1234', cambios: { banda: B6 } }).code, true);
limpiarEnvios();
eq('seis: ya no pregunta (perfil)', pedido('seis@x', 'perfil').elegir, undefined);
eq('seis: ya no pregunta (cuenta)', pedido('seis@x', 'cuenta').perfil.elegir, undefined);
eq('seis: contestar igual: "ya está" y no lo suma otra vez', [pedido('seis@x', 'elegirBanda', { instrumentos: ['Voz'] }), banda().filter(b => b[0] === 'Seis')], [{ reunion: { id: 'r1', nombre: 'Domingo' }, ya: 1 }, [['Seis', ['Bajo']]]]);
eq('seis: después, otra vez: ya no sirve', pedido('seis@x', 'elegirBanda', { instrumentos: ['Voz'] }).code, 'invitacion');
eq('seis: no llega la segunda', envios().length, 0);
fin('invitar-instrumento');
