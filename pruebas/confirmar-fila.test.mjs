// v288: toda confirmación aparece junto a lo que se tocó. Administración → Sesiones con varias filas: "Cerrar" en la del
// medio → la confirmación se abre dentro de esa fila (debajo del nombre) y se ve en pantalla sin desplazar; las otras filas
// casi no se mueven; "Cancelar" la cierra sin pedir nada; "Sí, cerrar" cierra esa sesión y no otra. Emulación Android con
// toques reales, 375 y 412 px, claro y oscuro (CAPTURAS=<carpeta>). Correr: node pruebas/confirmar-fila.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';
const SONGS = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8'))).slice(0, 10).map((s, i) => ({ ...s, id: 'c' + i }));

const hoy = Date.now(), hace = h => new Date(hoy - h * 3600e3).toISOString();
let SES;
const reiniciar = () => { SES = [['a', 'yo@x.com', 'Yo', 'Pixel 7'], ['s1', 'ana@x.com', 'Ana', 'Moto G'], ['s2', 'ana@x.com', 'Ana', 'Compu'], ['s3', 'bruno@x.com', 'Bruno', 'iPhone'],
  ['s4', 'celia@x.com', 'Celia', 'Samsung A54'], ['s5', 'diego@x.com', 'Diego', 'Tablet'], ['s6', 'eli@x.com', 'Eli', 'Xiaomi']].map(([sid, email, nombre, disp], i) => ({ sid, email, nombre, disp, uso: hace(i + 1), v: 'v288' })); };
const motor = (a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: [], personas: [] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: SES, borradores: [] };
  if (a === 'cerrarSesion') { SES = SES.filter(x => x.sid !== b.sid); return SES; }
  if (/^(sesiones|misNotas|misBorradores|directores|avisos|pedidos|misPedidosLink|cuentas)$/.test(a)) return [];
  return null;
};
reiniciar();
const A = await arrancar(motor, 'cfila'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const tocar = async sel => {
  const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  if (!r) throw new Error('no está: ' + sel);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }, S);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(350); };
const tops = () => ev(`[...document.querySelectorAll('[data-ses]')].map(b => Math.round(b.closest('li').getBoundingClientRect().top))`);
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; reiniciar(); await pantalla(w, osc);
    await limpio(); await sesion('duenio', { perfilOk: true });
    await abrir('#/ajustes/sesiones'); await hasta(`document.querySelectorAll('[data-ses]').length === 7`, 15000);
    ok(await ev('innerWidth') === w, `${n}: ancho ${await ev('innerWidth')}`);
    // La del medio (Celia), traída a la mitad de la pantalla como si la hubiera buscado con el dedo.
    const sel = '[data-ses="s4"]';
    await ev(`document.querySelector('${sel}').scrollIntoView({ block: 'center' }); true`); await pausa(300);
    const y0 = await ev('scrollY'), antes = await tops();
    await tocar(sel); await hasta(`!!document.querySelector('.rowc .confirm')`).catch(() => fallas.push(`${n}: no abrió la confirmación`));
    ok(await ev(`document.querySelector('.rowc').closest('li') === document.querySelector('${sel}').closest('li')`), `${n}: la confirmación no está en la fila tocada`);
    ok(await ev(`document.querySelectorAll('.rowc').length`) === 1, `${n}: más de una confirmación`);
    ok(await ev(`(() => { const r = document.querySelector('.rowc').getBoundingClientRect(), b = document.querySelector('${sel}').closest('li').querySelector('.ctan').getBoundingClientRect(); return r.top >= b.bottom - 1 && r.top >= 0 && r.bottom <= innerHeight; })()`), `${n}: la confirmación no queda debajo del nombre y a la vista`);
    ok(Math.abs(await ev('scrollY') - y0) < 2, `${n}: desplazó la página ${y0} → ${await ev('scrollY')}`);
    const desp = await tops(); ok(desp.slice(0, 4).every((t, i) => Math.abs(t - antes[i]) < 2), `${n}: se movieron las filas de arriba ${antes} → ${desp}`);
    ok(/¿Cerrar la sesión de Celia en Samsung A54\?/.test(await ev(`document.querySelector('.rowc .cq').textContent`)), `${n}: texto ${await ev(`document.querySelector('.rowc .cq').textContent`)}`);
    ok(await ev(`[...document.querySelectorAll('.rowc .cbtn button')].map(b => b.textContent + ':' + b.className).join('|')`) === 'Cancelar:neutro|Sí, cerrar:danger', `${n}: botones ${await ev(`[...document.querySelectorAll('.rowc .cbtn button')].map(b => b.textContent + ':' + b.className).join('|')`)}`);
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `${n}: se ensancha`);
    await foto('sesion-confirma-' + n);
    // Cancelar: se cierra y no pide nada.
    PEDIDOS.length = 0; await tocar('.rowc #n');
    ok(!(await ev(`!!document.querySelector('.rowc')`)), `${n}: Cancelar no la cerró`);
    ok(!PEDIDOS.some(p => p.a === 'cerrarSesion'), `${n}: Cancelar mandó cerrarSesion`);
    ok(JSON.stringify(await tops()) === JSON.stringify(antes), `${n}: después de Cancelar las filas quedaron corridas`);
    // Otra fila: abrir en una y después en otra deja una sola.
    await tocar('[data-ses="s3"]'); await tocar(sel);
    ok(await ev(`document.querySelectorAll('.rowc').length === 1 && document.querySelector('.rowc').closest('li') === document.querySelector('${sel}').closest('li')`), `${n}: quedaron dos confirmaciones`);
    // Sí, cerrar: cierra esa (s4) y no otra.
    await tocar('.rowc #y'); await hasta(`!document.querySelector('[data-ses="s4"]')`).catch(() => fallas.push(`${n}: no cerró la sesión`));
    const c = PEDIDOS.filter(p => p.a === 'cerrarSesion'); ok(c.length === 1 && c[0].b.sid === 's4', `${n}: cerró ${JSON.stringify(c.map(p => p.b.sid))}`);
    ok(await ev(`document.querySelectorAll('[data-ses]').length`) === 6, `${n}: quedaron ${await ev(`document.querySelectorAll('[data-ses]').length`)}`);
    await foto('sesion-cerrada-' + n);
  }
} catch (e) { fallas.push(String(e.stack || e)); try { fallas.push(await ev('location.href'), (await ev('document.querySelector("#app").innerText')).slice(0, 200)); } catch {} }
await A.fin();
if (fallas.length) { console.log('confirmar-fila: FALLA', fallas); process.exit(1); }
console.log('confirmar-fila: ok (Sesiones: confirmación en la fila del medio, a la vista sin desplazar, Cancelar sin pedir nada, cierra esa y no otra; 375/412 claro/oscuro)');
process.exit(0);
