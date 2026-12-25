// v292, en la app (Android con toques reales, 360 / 375 / 412 px, claro y oscuro; Firebase falso):
// 1) Banda → Elegir su cuenta y Agregar persona: sin el perfil completo no se ofrece; dos con el mismo nombre van con su email.
//    Directores → Vincular: también con el email.
// 2) Dueño / Admin sin ningún celular registrado: en Inicio, un renglón con el botón Activar; al activarlas se va. No aparece
//    a un usuario, ni con un celular registrado, ni si el motor todavía no dice cuántos hay.
// CAPTURAS=<carpeta>. Correr: node pruebas/cuentas-avisos-app.test.mjs
import { arrancar } from './app-comun.mjs';

let ROL = 'duenio', CEL = 0, PUSH_FALLA = false, REUS;
const reiniciar = () => { REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2027-12-26', director: 'Ana', canciones: [], banda: [{ n: 'Mari', c: '', i: ['Voz'] }] }]; };
const OPC = [{ c: 'maria0000000', nombre: 'Mariela Pérez', instrumentos: ['Voz'], email: 'marielaperezdelosangeles@example.com' }, { c: 'marib0000000', nombre: 'mariela perez', instrumentos: ['Piano'], email: 'marielap@example.com' },
  { c: 'lu0000000000', nombre: 'Lu', instrumentos: ['Bajo'] }, { c: 'inc000000000', nombre: 'Incompleta', instrumentos: [] }];
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: REUS, personas: ['Ana'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: ROL, sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, ...(CEL == null || ROL === 'usuario' ? {} : { celulares: CEL }), revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'bandaOpciones') return OPC;
  if (a === 'editarReunion') { Object.assign(REUS[0], { banda: b.cambios.banda }); return REUS[0]; }
  if (a === 'push') { if (PUSH_FALLA) return { __err: { code: 'red', error: 'Sin conexión.' } }; CEL = b.quitar ? 0 : 1; return { activo: !b.quitar }; }
  if (a === 'directores') return [{ n: 'Ana', reuniones: 1, registro: 0 }];
  if (a === 'cuentasVincular') return OPC.slice(0, 3).map(({ c, nombre, email }) => ({ c, nombre, email, de: '' }));
  if (/^(sesiones|misNotas|misBorradores|avisos|pedidos|misPedidosLink)$/.test(a)) return [];
  return null;
};
reiniciar();
const A = await arrancar(motor, 'ctaavisos'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS, URL0 } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const tocar = async sel => {
  const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  if (!r) throw new Error('no está: ' + sel);
  await pausa(150); await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }, S);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(250);
};
const entrar = async (rol, cel) => { ROL = rol; CEL = cel; await limpio(); await sesion(rol, { perfilOk: true }); await ev(`localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm' } })); true`); };
const inicio = async () => { await abrir('#/inicio'); await hasta(`!!document.querySelector('#npush')`, 15000); await pausa(2600); };
const entra = () => ev(`document.documentElement.scrollWidth <= innerWidth`);
const vis = () => ev(`!!document.querySelector('.npush')`);
try {
  await cdp('Browser.grantPermissions', { permissions: ['notifications'], origin: URL0.replace(/\/$/, '') });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[360, false], [375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; reiniciar(); PUSH_FALLA = false; await pantalla(w, osc);
    // ---- 1. Cuentas ----
    await entrar('duenio', 1); await abrir('?r=r1&b=1'); await hasta(`!!document.querySelector('[data-bv]')`, 15000);
    ok(await ev('innerWidth') === w, `${n}: ancho`); await pausa(500);
    const ESPERO = ['Mariela Pérez Voz marielaperezdelosangeles@example.com', 'mariela perez Piano marielap@example.com', 'Lu Bajo'];
    await tocar('[data-bv]'); await hasta(`!!document.querySelector('#bps [data-pc]')`); await pausa(400);
    ok(JSON.stringify(await txt('#bps [data-pc]')) === JSON.stringify(ESPERO), `${n}: Elegir su cuenta ${JSON.stringify(await txt('#bps [data-pc]'))}`);
    ok(PEDIDOS.filter(p => p.a === 'bandaOpciones').at(-1).b.yo === 's1.x', `${n}: bandaOpciones sin quién pide`);
    ok(await entra(), `${n}: la hoja ensancha`); await foto(`cuentas-${n}`);
    await tocar('[data-pc="maria0000000"]'); await hasta(`!document.querySelector('.bpkh')`); await pausa(500);
    await tocar('#edsi'); await hasta(`!!document.querySelector('[data-re="banda"]')`); await pausa(400); await tocar('#edsi'); await hasta(`location.hash === '#/reunion/r1' && !!document.querySelector('#ed')`); await pausa(400);
    ok(REUS[0].banda.length === 1 && REUS[0].banda[0].c === 'maria0000000', `${n}: vinculó ${JSON.stringify(REUS[0].banda)}`);
    ok(!JSON.stringify(REUS[0].banda).includes('@'), `${n}: el email viajó en la banda`);
    await tocar('#ed'); await hasta(`!!document.querySelector('[data-re="banda"]')`); await pausa(400); await tocar('[data-re="banda"]'); await hasta(`!!document.querySelector('#bad')`); await pausa(400);
    await tocar('#bad'); await hasta(`!!document.querySelector('#bps [data-pc]')`); await pausa(400);
    ok(!/Incompleta/.test((await txt('#bps')).join()), `${n}: Agregar persona ofrece una incompleta`);
    await abrir('#/ajustes/directores'); await hasta(`!!document.querySelector('[data-mas]')`, 15000); await pausa(500);
    await tocar('[data-mas]'); await ev(`[...document.querySelectorAll('[role=menuitem], .menu button')].find(b => /Vincular/.test(b.textContent)).click(); true`);
    await hasta(`document.querySelectorAll('#dvc option').length === 4`);
    ok((await ev(`[...document.querySelectorAll('#dvc option')].map(o => o.textContent).join('|')`)) === 'Elegí una cuenta|Mariela Pérez (marielaperezdelosangeles@example.com)|mariela perez (marielap@example.com)|Lu', `${n}: Vincular ${await txt('#dvc option')}`);
    ok(await entra(), `${n}: Vincular ensancha`); await foto(`vincular-${n}`);
    // ---- 2. Sin ningún celular ----
    await entrar(osc ? 'admin' : 'duenio', 0); await inicio();
    ok(await vis(), `${n}: sin celular y no avisa`);
    ok((await txt('.npush')).join() === 'No te llegan notificaciones. Activar', `${n}: texto ${await txt('.npush')}`);
    ok(await ev(`(() => { const s = document.querySelector('.npush span'), r = document.createRange(); r.selectNodeContents(s); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size === 1; })()`), `${n}: el aviso ocupa más de un renglón`);
    ok(await ev(`(() => { const b = document.querySelector('.npush button').getBoundingClientRect(), s = document.querySelector('.npush span').getBoundingClientRect(); return b.height >= 44 && b.right <= innerWidth && s.right <= b.left && s.top >= b.top && s.bottom <= b.bottom; })()`), `${n}: botón chico, afuera o en otro renglón`);
    ok(await entra(), `${n}: Inicio se ensancha`); await foto(`aviso-${n}`);
    PUSH_FALLA = true; await tocar('.npush button'); await hasta(`!document.querySelector('#toast').hidden`);
    ok(await vis() && !(await ev(`document.querySelector('.npush button').disabled`)), `${n}: si falla, el aviso tiene que seguir`);
    PUSH_FALLA = false; await tocar('.npush button'); await hasta(`!document.querySelector('.npush')`);
    ok(CEL === 1, `${n}: Activar no registró el celular`);
    await inicio(); ok(!(await vis()), `${n}: con el celular registrado sigue avisando`);
    await entrar('duenio', 2); await inicio(); ok(!(await vis()), `${n}: tiene otro celular y avisa`);
    await entrar('usuario', 0); await inicio(); ok(!(await vis()), `${n}: le avisa a un usuario`);
    await entrar('duenio', null); await inicio(); ok(!(await vis()), `${n}: avisa sin saber (motor viejo)`);
  }
} catch (e) { fallas.push('error: ' + e.message + ' ' + JSON.stringify(PEDIDOS.slice(-5).map(p => p.a))); }
await A.fin();
if (fallas.length) { console.log('FALLAS:\n' + fallas.join('\n')); process.exit(1); }
console.log('cuentas-avisos-app: todo bien (360/375/412, claro/oscuro, toques reales)');
