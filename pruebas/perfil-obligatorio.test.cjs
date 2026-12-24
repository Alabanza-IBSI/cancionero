// Mi perfil obligatorio (v281) por doPost: cuenta nueva sin perfil no puede escribir con la cuenta (publicar, crear
// invitación, borrador, editar reunión con sesión…) y sí guardar el perfil, pedirSoy, miRol, push; guardar sin instrumento
// no deja ("Elegí al menos un instrumento (si cantás, elegí Voz)."); cuenta vieja sin instrumentos también queda frenada;
// con la clave sola no se mira; entrar y miRol dicen perfilOk; "nueva" solo la primera vez.
// Correr: node pruebas/perfil-obligatorio.test.cjs
const armar = require('./inv-comun.cjs');
const { run, pedido, eq, fin } = armar();
run(`REUS.push({ id: 'r1', nombre: 'Domingo', fecha: '2026-12-27', director: 'Ana', canciones: [], banda: [] })`);

const e = pedido('nuevo@x', 'entrar');
eq('entrar: perfilOk false', e.perfilOk, false);
eq('marcada nueva', run(`perfiles_(IG)['nuevo@x'].nueva`), 1);
eq('miRol: perfilOk false', pedido('nuevo@x', 'miRol').perfilOk, false);
for (const a of ['publicar', 'crearInvitacion', 'guardarBorrador', 'publicarBorrador', 'editarCancion', 'pedirBorrar', 'pedirCambioLink', 'borrarCancion'])
  eq('frenada: ' + a, pedido('nuevo@x', a).code, 'perfil');
eq('frenada: editar reunión con sesión', pedido('nuevo@x', 'editarReunion', { id: 'r1', cambios: {} }).code, 'perfil');
eq('mensaje', pedido('nuevo@x', 'publicar').error, 'Primero completá tu perfil.');
for (const a of ['perfil', 'miRol', 'cuenta']) eq('permitida: ' + a, pedido('nuevo@x', a).code, undefined);
eq('con la clave sola no se mira', pedido('', 'editarReunion', { id: 'r1', clave: '0000', cambios: {} }).code !== 'perfil', true);

const sin = pedido('nuevo@x', 'guardarPerfil', { nombre: 'Nuevo', instrumentos: [] });
eq('sin instrumento no deja', [sin.code, sin.error], ['formato', 'Elegí al menos un instrumento (si cantás, elegí Voz).']);
eq('sigue sin perfil', pedido('nuevo@x', 'miRol').perfilOk, false);
const con = pedido('nuevo@x', 'guardarPerfil', { nombre: 'Nuevo', instrumentos: ['Voz'] });
eq('con un instrumento: ok', con.ok, true);
eq('ya no es nueva', run(`!!perfiles_(IG)['nuevo@x'].nueva`), false);
eq('ya no frena (crear invitación)', !!pedido('nuevo@x', 'crearInvitacion').token, true);
eq('entrar de nuevo: perfilOk y no nueva', [pedido('nuevo@x', 'entrar').perfilOk, run(`!!perfiles_(IG)['nuevo@x'].nueva`)], [true, false]);

// Cuenta vieja: estaba en Cuentas, perfil con nombre y sin instrumentos
run(`CUENTAS.push('vieja@x'); F['A/perfiles.json'] = JSON.stringify(Object.assign(JSON.parse(F['A/perfiles.json']), { 'vieja@x': { nombre: 'Vieja', instrumentos: [] } }))`);
eq('vieja: entrar no la marca nueva', [pedido('vieja@x', 'entrar').perfilOk, run(`!!perfiles_(IG)['vieja@x'].nueva`)], [false, false]);
eq('vieja sin instrumentos: frenada', pedido('vieja@x', 'crearInvitacion').code, 'perfil');
eq('vieja completa: sin union (no es nueva)', pedido('vieja@x', 'guardarPerfil', { nombre: 'Vieja', instrumentos: ['Bajo'] }).union, undefined);
eq('vieja completa: ya no frena', !!pedido('vieja@x', 'crearInvitacion').token, true);
fin('perfil-obligatorio');
