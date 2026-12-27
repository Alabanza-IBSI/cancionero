// v332: el Dueño corrige el nombre y los instrumentos de otra cuenta (a=editarPerfil), con el código real del motor. Solo él; la
// cuenta queda completa y aparece para la banda; el nombre se ve en la banda y en Usuarios; a la persona no le llega nada; con una
// cuenta nueva pasa lo mismo que si lo completara ella ("se unió" y la banda de la invitación). Si el perfil cambió mientras se
// editaba, gana el último y vuelve piso. "Disponible" no toca lo demás. Datos inventados. Correr: node pruebas/editar-perfil.test.cjs
const { ctx, run, pedido, eq, fin, conPerfil, envios, limpiarEnvios } = require('./inv-comun.cjs')();
const fs = require('fs'), M = require('path').join(__dirname, '..', 'motor') + '/';
const vm = require('vm');
const f = 'Cuentas'; vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8').replace(/function (filasCuentas_|anotarCuenta_)\(/g, 'function real_$1(').replace(/const cuentaAnotada_ =/, 'const real_cuentaAnotada_ ='), ctx, { filename: f });
run(`function autorizar_() {} function clavePer_(n) { return sinAcentos_(n); } function cancionesRegistro_() { return []; } function cargas_() { return []; } function cargasTodas_() { return []; } function personasVista_() { return PERS; } function titulosPorId_() { return {}; } var PERS = [], REN = [];
  function personasFilas_() { return PERS; } function renombrarDirector_(ig, a, b) { REN.push([a, b]); PERS.forEach(p => { if (p.n === a) p.n = b; }); }
  function filasCuentas_() { return CUENTAS.map(email => ({ email, nombre: GOOGLE[email] || email.split('@')[0] })); } var GOOGLE = {};`);
const id = e => run(`cuentaId_(IG, '${e}')`), perfil = e => JSON.parse(ctx.F['A/perfiles.json'])[e], DUE = 'duenio@x', ADM = 'admin@x';
const editar = (quien, e, nombre, instrumentos, base) => pedido(quien, 'editarPerfil', { c: id(e), nombre, instrumentos, base });
conPerfil(DUE, 'Dora'); conPerfil(ADM, 'Ada'); conPerfil('ana@x', 'Ana', ['Voz', 'Piano']);
pedido('rober@x', 'entrar'); limpiarEnvios();
const opciones = () => pedido(DUE, 'bandaOpciones', { id: 'r0' }).map(x => x.nombre);
run(`REUS = [{ id: 'r0', nombre: 'Domingo', fecha: '2026-12-27', banda: [{ n: 'Ana', c: '${id('ana@x')}', e: 'ana@x', i: ['Voz'] }], canciones: [], historial: [] }]`);

// Solo el Dueño.
const antes = ctx.F['A/perfiles.json'];
for (const q of [ADM, 'ana@x', 'rober@x']) eq('no puede ' + q, editar(q, 'rober@x', 'Otro', ['Voz']).code, 'duenio');
eq('sin sesión', pedido('', 'editarPerfil', { c: id('rober@x'), nombre: 'Otro', instrumentos: ['Voz'] }).code, 'cuenta');
eq('el propio, no: va en Mi perfil', editar(DUE, DUE, 'Otra', ['Voz']).code, 'propia');
eq('sin nombre', editar(DUE, 'rober@x', '  ', ['Voz']).code, 'formato'); eq('sin instrumentos', editar(DUE, 'rober@x', 'Roberto', []).code, 'formato');
eq('instrumento inventado', editar(DUE, 'rober@x', 'Roberto', ['Arpa']).code, 'formato'); eq('nombre largo', editar(DUE, 'rober@x', 'x'.repeat(41), ['Voz']).code, 'formato');
eq('cuenta que no existe', pedido(DUE, 'editarPerfil', { c: 'nada', nombre: 'X', instrumentos: ['Voz'] }).code, 'no-existe');
eq('nada cambió', ctx.F['A/perfiles.json'], antes);

// El caso real: cuenta nueva, sin instrumento y con el nombre mal.
eq('antes no se ofrece', opciones().includes('rober'), false);
const r = editar(DUE, 'rober@x', ' Roberto   Prueba ', ['Bajo'], { nombre: 'rober', instrumentos: [] });
eq('responde el detalle nuevo', [r.nombre, r.instrumentos, r.email, r.piso], ['Roberto Prueba', ['Bajo'], 'rober@x', undefined]);
eq('aparece para la banda, con su instrumento', pedido(DUE, 'bandaOpciones', { id: 'r0' }).filter(x => x.nombre === 'Roberto Prueba').map(x => x.instrumentos), [['Bajo']]);
eq('Usuarios', pedido(ADM, 'cuentas').find(x => x.email === 'rober@x').nombre, 'Roberto Prueba');
eq('la persona lo ve en su perfil, completo', (p => [p.nombre, p.instrumentos, p.ok])(pedido('rober@x', 'perfil')), ['Roberto Prueba', ['Bajo'], true]);
eq('"se unió": a Dueño y Admin, nunca a la persona', envios().map(m => [m.email, m.body]), [[DUE, 'Roberto se unió'], [ADM, 'Roberto se unió']]);
limpiarEnvios(); editar(DUE, 'rober@x', 'Roberto P', ['Bajo', 'Voz']); eq('después, sin avisos', envios().length, 0);

// Cuenta nueva con la invitación de una reunión: un instrumento, entra a la banda; varios, la app le pregunta a la persona.
const inv = pedido(DUE, 'crearInvitacion', { reunion: 'r0' }).token;
pedido('uno@x', 'entrar', { inv }); pedido('dos@x', 'entrar', { inv }); limpiarEnvios();
editar(DUE, 'uno@x', 'Uno', ['Batería']); eq('un instrumento: queda en la banda', run(`REUS[0].banda.map(b => [b.n, b.i])`), [['Ana', ['Voz']], ['Uno', ['Batería']]]);
editar(DUE, 'dos@x', 'Dos', ['Voz', 'Saxo']); eq('varios: todavía no', run('REUS[0].banda.length'), 2); eq('varios: elige la persona', pedido('dos@x', 'perfil').elegir.opciones, ['Voz', 'Saxo']);
eq('a ninguna de las dos le llega nada', envios().some(m => ['uno@x', 'dos@x'].includes(m.email)), false);

// El nombre nuevo en la banda guardada y en el director vinculado; las bandas no cambian de instrumentos. Conserva lo demás del perfil.
run(`PERS = [{ n: 'Ana', cuenta: 'ana@x', borrada: '' }]`); pedido(DUE, 'ocultarCuenta', { email: 'ana@x', oculto: true });
editar(DUE, 'ana@x', 'Anita', ['Piano'], { nombre: 'Ana', instrumentos: ['Voz', 'Piano'] });
eq('director', run('REN'), [['Ana', 'Anita']]); eq('la banda guardada conserva el instrumento', run('REUS[0].banda[0].i'), ['Voz']);
eq('conserva oculto', perfil('ana@x').oculto, true);
// El nombre de la pestaña Cuentas puede ser uno viejo del perfil: si el Dueño vuelve a ese, queda escrito, no "el de Google".
run(`GOOGLE['ana@x'] = 'Ana'`); editar(DUE, 'ana@x', 'Ana', ['Piano']); eq('nombre escrito', perfil('ana@x').nombre, 'Ana');
// Solo mayúsculas: la banda se vuelve a armar igual.
ctx.CACHE['A:reuniones'] = '1'; run(`guardarPerfil_(IG, 'ana@x', 'Ana G', { nombre: 'ANA', instrumentos: ['Piano'] })`); eq('mayúsculas: sin copia vieja de las reuniones', ctx.CACHE['A:reuniones'], undefined);

// Los dos a la vez: gana el último y se le avisa a ese; al primero, no.
const base = { nombre: 'ANA', instrumentos: ['Piano'] };
eq('la persona primero', pedido('ana@x', 'guardarPerfil', { nombre: 'Ana', instrumentos: ['Saxo'], base }).piso, undefined);
eq('el Dueño después: gana y se le avisa', (x => [x.nombre, x.instrumentos, x.piso])(editar(DUE, 'ana@x', 'Ana', ['Bajo'], base)), ['Ana', ['Bajo'], true]);
eq('la persona después: gana y se le avisa', (x => [x.instrumentos, x.piso])(pedido('ana@x', 'guardarPerfil', { nombre: 'Ana', instrumentos: ['Voz'], base: { nombre: 'Ana', instrumentos: ['Saxo'] } })), [['Voz'], true]);
eq('con lo último a la vista: sin aviso', editar(DUE, 'ana@x', 'Ana', ['Voz', 'Bajo'], { nombre: 'Ana', instrumentos: ['Voz'] }).piso, undefined);
eq('repetir el mismo guardado (se cortó la respuesta): sin aviso', editar(DUE, 'ana@x', 'Ana', ['Voz', 'Bajo'], { nombre: 'Ana', instrumentos: ['Voz'] }).piso, undefined);
eq('una app de antes no manda base: sin aviso', pedido('ana@x', 'guardarPerfil', { nombre: 'Ana', instrumentos: ['Voz'] }).piso, undefined);

// "Disponible": solo eso.
const d = pedido('ana@x', 'guardarPerfil', { disponible: false }); eq('disponible: lo demás queda', [d.nombre, d.instrumentos, d.disponible], ['Ana', ['Voz'], false]);
eq('y vuelve', pedido('ana@x', 'guardarPerfil', { disponible: true }).disponible, true);
fin('editar-perfil');
