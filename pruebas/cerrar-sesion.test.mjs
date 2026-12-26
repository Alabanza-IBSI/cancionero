// v313: Mi perfil → "Cerrar sesión" pregunta antes con el diálogo de la app. 375 y 412 px (zoom 100 %), claro y oscuro, con toques:
// Cancelar, el velo, Escape y el atrás no cierran nada y dejan la pantalla en el mismo píxel; con el diálogo abierto el fondo
// no se mueve; "Cerrar sesión" (en rojo) la cierra y va a Ajustes. Correr: node pruebas/cerrar-sesion.test.mjs   CAPTURAS=<carpeta>
import { arrancar } from './app-comun.mjs';
const motor = a => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [], personas: [] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'usuario', sid: 'a', perfil: { nombre: 'Yo', instrumentos: ['Voz'], opciones: ['Voz', 'Piano'], google: 'Yo', ok: true }, avisos: [], sesiones: [], borradores: [] };
  return [];
};
const A = await arrancar(motor, 'cerrarses'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, sesion, txt, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
const H = '.tsheetw:not(.cierra)', y = () => ev('scrollY');
const T = (type, p) => cdp('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] }, S);
const quieto = () => hasta(`!document.getAnimations().some(a => a.playState === 'running')`);
const tocar = async sel => { await quieto(); const r = await ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`); await T('touchStart', r); await T('touchEnd'); };
const dedo = async (x, y1, dy) => { await T('touchStart', { x, y: y1 }); for (let k = 1; k <= 8; k++) { await T('touchMove', { x, y: y1 + dy * k / 8 }); await pausa(16); } await T('touchEnd');
  await ev(`new Promise(ok => { let a = -1, t = performance.now(); (function f() { if (scrollY !== a) { a = scrollY; t = performance.now(); } performance.now() - t > 250 ? ok(true) : requestAnimationFrame(f); })(); })`); };
const conSesion = () => ev(`!!localStorage.getItem('cancionero.admin')`), salidas = () => PEDIDOS.filter(p => p.a === 'salir').length;
let paso = '';
try {
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
  for (const [w, osc] of [[375, false], [375, true], [412, false], [412, true]]) {
    const n = `${w}-${osc ? 'oscuro' : 'claro'}`; paso = n + ' abrir'; await pantalla(w, osc); await limpio(); await sesion('usuario', { perfilOk: true });
    await abrir('#/ajustes/perfil'); await hasta(`!!document.querySelector('#out') && !!document.querySelector('#pfn')`, 15000); PEDIDOS.length = 0;
    ok(await ev('innerWidth === ' + w + ' && visualViewport.scale === 1'), `${n}: ancho o zoom`);
    // El fondo, más largo que la pantalla y bajado: así se nota si se mueve.
    await ev(`document.head.insertAdjacentHTML('beforeend', '<style>#app { padding: 500px 0 1200px !important; }</style>'); document.querySelector('#out').scrollIntoView({ block: 'center' }); true`); await pausa(150);
    const y0 = await y(); ok(y0 > 50, `${n}: el fondo no estaba bajado`);
    const preguntar = async () => { await tocar('#out'); await hasta(`!!document.querySelector('${H} #cs-t')`); await quieto(); };
    const sigue = async q => { await hasta(`!document.querySelector('.tsheetw')`); await pausa(150);
      ok(await ev('location.hash') === '#/ajustes/perfil' && await conSesion() && !salidas() && await ev(`!!document.querySelector('#out')`), `${n} ${q}: cerró algo`); ok(await y() === y0, `${n} ${q}: quedó en ${await y()}, estaba en ${y0}`); };
    paso = n + ' diálogo'; await preguntar();
    ok(JSON.stringify([await txt(H + ' h3'), await txt(H + ' .cbtn button')]) === '[["¿Cerrar sesión?"],["Cancelar","Cerrar sesión"]]', `${n}: textos ${await txt(H + ' .tsheet')}`);
    const m = await ev(`(() => { const r = s => document.querySelector(s).getBoundingClientRect(), a = r('#csno'), b = r('#cssi'), h = r('${H} .tsheet'), d = document.createElement('i'); d.style.color = 'var(--danger)'; document.body.append(d); const rojo = getComputedStyle(d).color; d.remove();
      return { fila: a.top === b.top && a.height === b.height && a.height >= 44 && a.height < 60 && a.right <= b.left, entra: h.left >= 0 && h.right <= innerWidth && h.bottom <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth, rojo: getComputedStyle(document.querySelector('#cssi')).backgroundColor === rojo }; })()`);
    ok(m.fila && m.entra && m.rojo, `${n}: ${JSON.stringify(m)}`); await foto('cerrar-sesion-' + n);
    paso = n + ' fondo'; await dedo(w / 2, 300, -200); ok(await y() === y0, `${n}: el velo movió el fondo`); await dedo(w / 2, 740, -200); ok(await y() === y0, `${n}: la hoja movió el fondo`);
    ok(await ev(`!!document.querySelector('${H} #cs-t')`), `${n}: deslizar cerró el diálogo`);
    paso = n + ' Cancelar'; await tocar('#csno'); await sigue('Cancelar');
    paso = n + ' atrás'; await preguntar(); await ev('history.back(); true'); await sigue('atrás');
    paso = n + ' velo'; await preguntar(); await T('touchStart', { x: w / 2, y: 100 }); await T('touchEnd'); await sigue('velo');
    paso = n + ' Escape'; await preguntar(); await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }, S); await sigue('Escape');
    paso = n + ' Cerrar sesión'; await preguntar(); await tocar('#cssi'); await hasta(`location.hash === '#/ajustes' && !!document.querySelector('#ajgl') && !document.querySelector('.tsheetw')`);
    ok(!(await conSesion()), `${n}: sigue la sesión en el teléfono`); ok(salidas() === 1, `${n}: pedidos de salir ${salidas()}`);
  }
} catch (e) { fallas.push(paso + ': ' + String(e.stack || e)); try { fallas.push(await ev('location.href + " " + document.body.innerText.slice(0, 200)')); } catch {} }
await A.fin();
if (fallas.length) { console.log('cerrar-sesion: FALLA', fallas); process.exit(1); }
console.log('cerrar-sesion: ok (Cancelar, atrás, velo y Escape no cierran; Cerrar sesión sí; fondo quieto; 375/412, claro y oscuro)');
process.exit(0);
