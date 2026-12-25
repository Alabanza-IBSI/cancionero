// v287: avisos de abajo en toda la app y borrar una reunión. Emulación Android con toques reales, 375 y 412 px, claro y oscuro.
// Aviso: se va solo a los ~4 s; "OK" lo cierra; deslizarlo a un costado o hacia abajo lo cierra; dos seguidos → uno
// (el segundo reemplaza al primero); los de error quedan hasta cerrarlos; nunca tapa la barra de versión de Ajustes, la
// de pestañas ni los botones flotantes. Borrar una reunión: un toque → "Reunión borrada." en Reuniones, nunca "ya no
// existe" (tampoco con dos toques seguidos en "Sí, borrar"); "atrás" después no intenta abrirla.
// CAPTURAS=<carpeta>. Correr: node pruebas/avisos.test.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arrancar, RAIZ } from './app-comun.mjs';

const base = Object.values(JSON.parse(await readFile(join(RAIZ, 'pruebas/canciones-prueba.json'), 'utf8')));
const SONGS = base.slice(0, 10).map((s, i) => ({ ...s, id: 'c' + i }));
let REUS, FALLA_INV = false;
const reiniciar = () => { REUS = [{ id: 'r1', nombre: 'Domingo', fecha: '2027-12-27', director: 'Ana', canciones: [], banda: [] }, { id: 'r2', nombre: 'Jueves', fecha: '2027-12-30', director: 'Ana', canciones: [], banda: [] }]; };
const motor = (a, b) => {
  if (a === 'todo' || a === 'reuniones') { const d = { info: { nombre: 'Iglesia' }, canciones: SONGS, historial: [], reuniones: REUS.filter(r => !r.borrada), personas: ['Ana'] }; return a === 'todo' ? d : d.reuniones; }
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'duenio', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz'], google: 'Yo', ok: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'crearInvitacion') return FALLA_INV ? { __err: { code: 'x', error: 'No se pudo crear la invitación.' } } : { token: 'a'.repeat(24), vence: '2026-12-30T10:00:00Z', reunion: null };
  if (a === 'borrarReunion') { const r = REUS.find(x => x.id === b.id && !x.borrada); if (!r) return { __err: { code: 'no-existe', error: 'La reunión ya no existe.' } }; r.borrada = true; return new Promise(ok => setTimeout(() => ok(true), 400)); }   // como el de verdad, contesta después del segundo toque (si no, ese toque caía en la lista)
  if (/^(sesiones|misNotas|misBorradores|directores|avisos|pedidos|misPedidosLink|cuentas)$/.test(a)) return [];
  return null;
};
reiniciar();
const A = await arrancar(motor, 'avis'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const centro = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
const toque = async (x, y) => { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }, S); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); };
const tocar = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); true`); await pausa(150);
  const r = await centro(sel); if (!r) throw new Error('no está: ' + sel); await toque(r.x, r.y); await pausa(250); };
const deslizar = async (dx, dy) => { const r = await centro('#toast .tm');
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }, S);
  for (let i = 1; i <= 8; i++) { await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: r.x + dx * i / 8, y: r.y + dy * i / 8 }] }, S); await pausa(16); }
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); await pausa(400); };
const visible = () => ev(`!document.querySelector('#toast').hidden`);
const texto = () => ev(`document.querySelector('#toast .tm')?.textContent || ''`);
// El aviso no se superpone con nada de lo que está pegado abajo (lo que se ve).
const choca = () => ev(`(() => { const t = document.querySelector('#toast').getBoundingClientRect();
  return [...document.querySelectorAll('#tabbar, #status, .fab')].filter(e => { const r = e.getBoundingClientRect();
    return r.height && r.top < innerHeight && r.bottom > 0 && getComputedStyle(e).display !== 'none' && !(t.bottom <= r.top || t.top >= r.bottom || t.right <= r.left || t.left >= r.right); }).map(e => e.id || e.className); })()`);
// Junta todos los textos que pasan por el aviso.
const VIGIA = `window.__avisos = []; new MutationObserver(() => { const t = document.querySelector('#toast .tm'); if (t) window.__avisos.push(t.textContent); }).observe(document.querySelector('#toast'), { childList: true, subtree: true, characterData: true }); true`;
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; reiniciar(); FALLA_INV = false; await pantalla(w, osc);
    await limpio(); await sesion('duenio', { perfilOk: true }); await ev(`localStorage.setItem('test.sinShare', '1'); localStorage.setItem('cancionero:prefs', JSON.stringify({ modos: { r1: 'm', r2: 'm' } })); true`);
    // 1. Ajustes: "Link copiado" va arriba de la barra de versión y de la de pestañas; se va solo a los ~4 s.
    await abrir('#/ajustes'); await hasta(`!!document.querySelector('#ajinv') && !!document.querySelector('#status .vapp')`, 15000);
    ok(await ev('innerWidth') === w, `${n}: ancho ${await ev('innerWidth')}`);
    await tocar('#ajinv'); await hasta(`!document.querySelector('#toast').hidden`);
    const t0 = Date.now();
    ok(await texto() === 'Link copiado', `${n}: aviso ${await texto()}`);
    ok(JSON.stringify(await choca()) === '[]', `${n}: en Ajustes tapa ${JSON.stringify(await choca())}`);
    ok(await ev(`document.querySelector('#toast').getBoundingClientRect().bottom <= document.querySelector('#status').getBoundingClientRect().top`), `${n}: no queda arriba de la barra de versión`);
    ok(await ev(`!!document.querySelector('#toast .tok') && document.querySelector('#toast .tok').textContent === 'OK'`), `${n}: sin OK`);
    await foto('aviso-ajustes-' + n);
    await pausa(3000 - (Date.now() - t0)); ok(await visible(), `${n}: se fue antes de los 3 s`);
    await hasta(`document.querySelector('#toast').hidden`, 3000).catch(() => fallas.push(`${n}: no se fue solo a los ~4 s`));
    const dur = Date.now() - t0; ok(dur > 3500 && dur < 5200, `${n}: duró ${dur} ms`);
    // 2. "OK" lo cierra.
    await tocar('#ajinv'); await hasta(`!document.querySelector('#toast').hidden`); await pausa(300);
    await tocar('#toast .tok'); await hasta(`document.querySelector('#toast').hidden`, 1500).catch(() => fallas.push(`${n}: OK no lo cerró`));
    // 3. Deslizar a un costado y hacia abajo lo cierra; un toque sin deslizar no.
    for (const [dx, dy, q] of [[150, 0, 'a la derecha'], [-150, 0, 'a la izquierda'], [0, 70, 'hacia abajo']]) {
      await tocar('#ajinv'); await hasta(`!document.querySelector('#toast').hidden`); await pausa(300);
      await deslizar(dx, dy); ok(!(await visible()), `${n}: deslizarlo ${q} no lo cerró`);
    }
    await tocar('#ajinv'); await hasta(`!document.querySelector('#toast').hidden`); await pausa(300);
    await deslizar(10, 0); ok(await visible(), `${n}: un roce lo cerró`);
    ok(await ev(`!document.querySelector('#toast').style.translate`), `${n}: el roce lo dejó corrido`);
    // 4. Dos seguidos → uno (el error reemplaza al anterior) y el de error queda hasta cerrarlo.
    FALLA_INV = true; await tocar('#ajinv'); await hasta(`document.querySelector('#toast .tm')?.textContent === 'No se pudo crear la invitación.'`).catch(async () => fallas.push(`${n}: el segundo no reemplazó (${await texto()})`));
    ok(await ev(`document.querySelectorAll('.toast:not([hidden])').length`) === 1, `${n}: más de un aviso`);
    await foto('aviso-error-' + n);
    await pausa(6500); ok(await visible(), `${n}: el de error se fue solo`);
    await tocar('#toast .tok'); await hasta(`document.querySelector('#toast').hidden`, 1500).catch(() => fallas.push(`${n}: OK no cerró el de error`));
    FALLA_INV = false;
    // 5. Borrar una reunión (dos toques seguidos en "Sí, borrar"): "Reunión borrada." en Reuniones, nunca "ya no existe".
    await abrir('#/reuniones'); await hasta(`!!document.querySelector('button[data-r="r1"]')`, 15000); await ev(VIGIA);
    await tocar('button[data-r="r1"]'); await hasta(`location.hash === '#/reunion/r1' && !!document.querySelector('#rmas')`, 8000);
    await tocar('#rmas'); await hasta(`!!document.querySelector('#del')`); await tocar('#del');
    await hasta(`!!document.querySelector('#ask #y')`); await pausa(300);
    const y = await centro('#ask #y'); await toque(y.x, y.y); await pausa(40); await toque(y.x, y.y);
    await hasta(`location.hash === '#/reuniones' && document.querySelector('#toast .tm')?.textContent === 'Reunión borrada.'`, 8000).catch(async () => fallas.push(`${n}: después de borrar ${await ev('location.hash')} / ${await texto()}`));
    ok(PEDIDOS.filter(p => p.a === 'borrarReunion').length === 1, `${n}: mandó ${PEDIDOS.filter(p => p.a === 'borrarReunion').length} borrados`);
    ok(!(await ev(`!!document.querySelector('button[data-r="r1"]')`)), `${n}: la borrada sigue en la lista`);
    ok(JSON.stringify(await choca()) === '[]', `${n}: en Reuniones tapa ${JSON.stringify(await choca())}`);
    await foto('borrada-' + n); PEDIDOS.length = 0;
    // "atrás": no vuelve a la reunión borrada ni la pide.
    await ev('history.back(); true'); await pausa(1200);
    ok(!/reunion\/r1/.test(await ev('location.hash')), `${n}: atrás abrió ${await ev('location.hash')}`);
    const vistos = await ev('window.__avisos || []'), todo = await ev('document.body.innerText');
    ok(!vistos.some(v => /ya no existe/.test(v)) && !/ya no existe/.test(todo), `${n}: apareció "ya no existe" (${JSON.stringify(vistos)})`);
    ok(!PEDIDOS.some(p => p.b && p.b.id === 'r1'), `${n}: después de borrar pidió r1 (${PEDIDOS.map(p => p.a)})`);
    ok(await ev(`!sessionStorage.getItem('cancionero:ruta') || !/reunion\\/r1/.test(sessionStorage.getItem('cancionero:ruta'))`), `${n}: la ruta guardada sigue en la borrada`);
  }
} catch (e) { fallas.push(String(e.stack || e)); try { fallas.push(await ev('location.href'), (await ev('document.querySelector("#app").innerText')).slice(0, 200)); } catch {} }
await A.fin();
if (fallas.length) { console.log('avisos: FALLA', fallas); process.exit(1); }
console.log('avisos: ok (se va a los ~4 s, OK y deslizar lo cierran, el nuevo reemplaza, error queda, arriba de las barras; borrar → "Reunión borrada.", sin "ya no existe" ni con dos toques, atrás no la abre; 375/412 claro/oscuro)');
process.exit(0);
