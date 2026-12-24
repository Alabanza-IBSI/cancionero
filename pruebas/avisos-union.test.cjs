// Avisos de cuenta nueva (v281) por doPost, con la cola de FCM falsa: sin invitación, Dueño y Admins "X se unió"; con
// invitación de un Usuario, además a quien invitó "X se unió y quedó en la banda de R"; reunión pasada: a quien invitó solo
// "X se unió"; quien invitó es Admin: un solo aviso (el suyo); nunca a la propia persona; una sola vez.
// Correr: node pruebas/avisos-union.test.cjs
const armar = require('./inv-comun.cjs');
const { ctx, run, pedido, eq, fin, conPerfil, envios, limpiarEnvios } = armar();
run(`REUS.push({ id: 'r1', nombre: 'Domingo', fecha: '2026-12-27', director: 'Ana', canciones: [], banda: [] })`);
conPerfil('duenio@x', 'Lautaro'); conPerfil('admin@x', 'Admi'); conPerfil('ana@x', 'Ana', ['Piano']); limpiarEnvios();
const de = (L, e) => L.filter(m => m.email === e).map(m => m.body);

// 1. Sin invitación
pedido('sol@x', 'entrar'); eq('al entrar no avisa', envios().length, 0);
pedido('sol@x', 'guardarPerfil', { nombre: 'Sol', instrumentos: [] }); eq('sin instrumento: no avisa', envios().length, 0);
pedido('sol@x', 'guardarPerfil', { nombre: 'Sol', instrumentos: ['Voz'] });
let E = envios();
eq('Dueño', de(E, 'duenio@x'), ['Sol se unió']); eq('Admin', de(E, 'admin@x'), ['Sol se unió']); eq('a Sol nada', de(E, 'sol@x'), []);
eq('tipo union', E.every(m => m.tipo === 'union'), true);
limpiarEnvios(); pedido('sol@x', 'guardarPerfil', { nombre: 'Sol', instrumentos: ['Bajo'] }); eq('una sola vez', envios().length, 0);

// 2. Invitación de un Usuario con reunión
const i1 = pedido('ana@x', 'crearInvitacion', { reunion: 'r1' }); limpiarEnvios();
pedido('teo@x', 'entrar', { inv: i1.token }); pedido('teo@x', 'guardarPerfil', { nombre: 'Teo', instrumentos: ['Batería'] });
E = envios();
eq('quien invitó: con la banda', de(E, 'ana@x'), ['Teo se unió y quedó en la banda de Domingo con Batería']);
eq('quien invitó: abre la reunión', E.find(m => m.email === 'ana@x').rid, 'r1');
eq('Dueño y Admin: solo se unió', [de(E, 'duenio@x'), de(E, 'admin@x')], [['Teo se unió'], ['Teo se unió']]);
eq('a Teo nada', de(E, 'teo@x'), []);

// 3. Reunión que ya pasó: a quien invitó solo "se unió"
const i2 = pedido('ana@x', 'crearInvitacion', { reunion: 'r1' }); limpiarEnvios();
pedido('ema@x', 'entrar', { inv: i2.token }); ctx.HOY = '2026-12-28';
pedido('ema@x', 'guardarPerfil', { nombre: 'Ema', instrumentos: ['Voz'] }); ctx.HOY = '2026-12-23';
eq('reunión pasada: quien invitó', de(envios(), 'ana@x'), ['Ema se unió']);

// 4. Invitación sin reunión, de un Admin: un solo aviso para él
const i3 = pedido('admin@x', 'crearInvitacion'); limpiarEnvios();
pedido('ivo@x', 'entrar', { inv: i3.token }); pedido('ivo@x', 'guardarPerfil', { nombre: 'Ivo', instrumentos: ['Saxo'] });
E = envios();
eq('Admin que invitó: uno solo', E.filter(m => m.email === 'admin@x').map(m => m.title + ': ' + m.body), ['Tu invitación: Ivo se unió']);
eq('Dueño', de(E, 'duenio@x'), ['Ivo se unió']);

// 5. El Dueño entra por primera vez: avisa a los Admins, nunca a sí mismo
run(`CUENTAS.length = 0; F['A/perfiles.json'] = '{}'`); limpiarEnvios();
pedido('duenio@x', 'entrar'); pedido('duenio@x', 'guardarPerfil', { nombre: 'Lautaro', instrumentos: ['Voz'] });
eq('Dueño nuevo: al Admin sí, a él no', [de(envios(), 'admin@x'), de(envios(), 'duenio@x')], [['Lautaro se unió'], []]);
fin('avisos-union');
