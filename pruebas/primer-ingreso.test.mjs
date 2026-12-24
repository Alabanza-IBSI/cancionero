// v281: primer ingreso (motor simulado). Cuenta nueva entra con Google → "Completá tu perfil" de una, sin ‹ volver;
// Listo sin instrumento no deja ("Elegí al menos un instrumento (si cantás, elegí Voz).") y no pide nada al motor; con
// Voz guarda, dice "Listo, ya sos parte." y después aparece "¿Sos Flor?". En Mi perfil también exige un instrumento.
// Sesión vieja sin perfil completo: abre normal (Inicio) y la frena al crear una reunión o cuando el motor responde
// 'perfil'. 375 y 412 px reales, claro y oscuro (capturas con CAPTURAS=<carpeta>). Correr: node pruebas/primer-ingreso.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';

const base = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8')));
const SONGS = base.slice(0, 10).map((s, i) => ({ ...s, id: 'c' + i }));
const REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2026-12-27', director: 'Ana', canciones: [] }];
let PERFIL = { nombre: 'Nuevo', instrumentos: [], opciones: ['Voz', 'Piano', 'Bajo'], google: 'Nuevo', disponible: true, ok: false };
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: REUS, personas: ['Flor', 'Ana'] };
  if (a === 'entrar') return { llave: 's1.nueva', sid: 'b', email: 'nuevo@x.com', nombre: 'Nuevo', rol: 'usuario', perfilOk: false };
  if (a === 'cuenta') return { email: 'nuevo@x.com', rol: 'usuario', sid: 'b', perfil: PERFIL, avisos: [], sesiones: [], borradores: [] };
  if (a === 'guardarPerfil') { PERFIL = { ...PERFIL, nombre: b.nombre || 'Nuevo', instrumentos: b.instrumentos, ok: b.instrumentos.length > 0 };
    return { ...PERFIL, union: {}, parecidos: [{ n: 'Flor', aparece: [{ fecha: '2026-12-06', nombre: 'Domingo', dirigio: true, canciones: [] }] }] }; }
  if (a === 'crearInvitacion') return { __err: { code: 'perfil', error: 'Primero completá tu perfil.' } };
  if (/^(sesiones|misNotas|misBorradores)$/.test(a)) return [];
  return null;
};
const A = await arrancar(motor, 'pring'), { limpio, ev, hasta, pausa, abrir, foto, pantalla, sesion, sinSesion, txt, cred, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const pidio = a => PEDIDOS.filter(p => p.a === a);
try {
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`;
    await pantalla(w, osc); await limpio(); PEDIDOS.length = 0;
    PERFIL = { nombre: 'Nuevo', instrumentos: [], opciones: ['Voz', 'Piano', 'Bajo'], google: 'Nuevo', disponible: true, ok: false };
    await abrir('#/ajustes/perfil'); await hasta(`location.hash === '#/inicio' || location.hash === '#/ajustes/perfil'`);
    ok(await ev('innerWidth') === w, `${n}: ancho ${await ev('innerWidth')}`);
    // Entrar con Google desde Ajustes → Mi perfil (el ingreso falso de Google).
    await ev(`location.hash = '#/ajustes/perfil'; true`); await hasta(`typeof window.__gcb === 'function'`, 10000);
    await ev(`window.__gcb({ credential: ${JSON.stringify(cred('nuevo@x.com'))} }); true`);
    await hasta(`location.hash === '#/completar' && !!document.querySelector('#pfg')`, 8000).catch(async () => fallas.push(`${n}: no fue a Completá tu perfil (${await ev('location.hash')})`));
    ok((await txt('#app .title'))[0] === 'Completá tu perfil', `${n}: título ${await txt('#app .title')}`);
    ok(!(await ev(`!!document.querySelector('#app .back')`)), `${n}: tiene ‹ volver`);
    ok(await ev(`!document.querySelector('#pfg').hidden && document.querySelector('#pfg').textContent === 'Listo'`), `${n}: sin el botón Listo`);
    ok(await ev(`document.querySelectorAll('#app select, #app input[type=date]').length === 0 || [...document.querySelectorAll('#app select')].every(s => s.hidden)`), `${n}: controles nativos a la vista`);
    await foto('completar-' + n);
    // Listo sin instrumento: no deja y no pide nada.
    const antes = pidio('guardarPerfil').length;
    await ev(`document.querySelector('#pfg').click(); true`); await pausa(300);
    ok(await ev(`document.querySelector('#pfe').textContent`) === 'Elegí al menos un instrumento (si cantás, elegí Voz).', `${n}: sin el aviso del instrumento (${await ev(`document.querySelector('#pfe').textContent`)})`);
    ok(pidio('guardarPerfil').length === antes, `${n}: guardó sin instrumento`);
    ok(await ev(`location.hash`) === '#/completar', `${n}: siguió sin instrumento`);
    await foto('sininstrumento-' + n);
    // Elige Voz y Listo.
    await ev(`document.querySelector('#iadd').click(); true`); await hasta(`!!document.querySelector('[data-a="Voz"]')`);
    await ev(`document.querySelector('[data-a="Voz"]').click(); true`);
    ok(await ev(`document.querySelector('#pfe').textContent`) === '', `${n}: el aviso quedó después de elegir`);
    await ev(`document.querySelector('#pfg').click(); true`);
    await hasta(`/Listo, ya sos parte\\./.test(document.querySelector('#cpfin')?.textContent)`).catch(() => fallas.push(`${n}: sin "Listo, ya sos parte."`));
    const g = pidio('guardarPerfil').slice(-1)[0];
    ok(g && JSON.stringify(g.b.instrumentos) === '["Voz"]', `${n}: guardó ${JSON.stringify(g && g.b)}`);
    await hasta(`/¿Sos Flor\\?/.test(document.querySelector('#pfsoy')?.textContent)`).catch(() => fallas.push(`${n}: sin "¿Sos Flor?" después de guardar`));
    ok(await ev(`JSON.parse(localStorage.getItem('cancionero.admin')).perfilOk`) === true, `${n}: perfilOk no quedó guardado`);
    await foto('completo-' + n);
    await ev(`document.querySelector('#cpseg').click(); true`); await hasta(`location.hash === '#/inicio'`).catch(() => fallas.push(`${n}: Seguir no fue a Inicio`));
  }
  // Mi perfil (no la primera vez): sacar el único instrumento y Guardar no deja.
  await pantalla(375, false); await limpio(); await sesion('usuario', { perfilOk: true });
  PERFIL = { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz', 'Piano'], google: 'Yo', disponible: true, ok: true };
  await abrir('#/ajustes/perfil'); await ev(`location.hash = '#/ajustes/perfil'; true`); await hasta(`!!document.querySelector('[data-q="Voz"]')`, 10000);
  const antes = pidio('guardarPerfil').length;
  await ev(`document.querySelector('[data-q="Voz"]').click(); document.querySelector('#pfg').click(); true`); await pausa(300);
  ok(await ev(`document.querySelector('#pfe').textContent`) === 'Elegí al menos un instrumento (si cantás, elegí Voz).' && pidio('guardarPerfil').length === antes, 'Mi perfil: guardó sin instrumento');
  // Sesión vieja sin perfil completo: abre en Inicio, la frena al crear una reunión.
  await limpio(); await sesion('usuario');
  PERFIL = { nombre: 'Yo', instrumentos: [], opciones: ['Voz'], google: 'Yo', disponible: true, ok: false };
  await abrir('#/inicio'); await pausa(2500);
  ok(await ev('location.hash') === '#/inicio', `vieja: no abrió en Inicio (${await ev('location.hash')})`);
  ok(await ev(`JSON.parse(localStorage.getItem('cancionero.admin')).perfilOk`) === false, 'vieja: no supo que falta el perfil');
  await ev(`location.hash = '#/reuniones/nueva'; true`); await hasta(`location.hash === '#/completar'`).catch(async () => fallas.push(`vieja: Nueva reunión no frenó (${await ev('location.hash')})`));
  // El motor responde 'perfil' (Invitar a la app desde Ajustes): va a Completá tu perfil.
  await sesion('usuario', { perfilOk: true }); await abrir('#/inicio'); await ev(`location.hash = '#/ajustes'; true`); await hasta(`!!document.querySelector('#ajinv')`);
  PERFIL = { ...PERFIL, ok: true };   // la app cree que está completo; el motor dice que no
  await ev(`document.querySelector('#ajinv').click(); true`);
  await hasta(`location.hash === '#/completar'`).catch(async () => fallas.push(`motor 'perfil': no fue a Completá tu perfil (${await ev('location.hash')})`));
  ok(/Primero completá tu perfil/.test(await ev(`document.querySelector('#toast .tm')?.textContent`)), 'motor perfil: sin aviso');
} catch (e) { fallas.push(String(e.stack || e)); }
finally { await A.fin(); }
if (fallas.length) { console.log('primer-ingreso: FALLA', fallas); process.exit(1); }
console.log('primer-ingreso: ok (Completá tu perfil de una, sin volver; sin instrumento no deja; ¿Sos Flor? después; sesión vieja frenada al actuar; 375/412 claro/oscuro)');
process.exit(0);
