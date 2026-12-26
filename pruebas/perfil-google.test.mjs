// v305: Ajustes → Mi perfil sin sesión abre directo el ingreso de Google, sin pantalla intermedia. Google es falso: su botón
// anota cada toque (y si el navegador lo cuenta como gesto de la persona) y después "acepta" o "cancela" (no contesta nada).
// Android e iPhone, 375 y 412 px, toques reales. Correr: node pruebas/perfil-google.test.mjs   CAPTURAS=<carpeta>
import { arrancar } from './app-comun.mjs';
const UA = { android: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' };
let NUEVA = false, FALLA = false, LENTO = 0;
const perfil = () => NUEVA ? { nombre: '', instrumentos: [], opciones: ['Voz', 'Piano'], google: 'Mia', ok: false } : { nombre: 'Mia', instrumentos: ['Voz'], opciones: ['Voz', 'Piano'], google: 'Mia', ok: true };
const motor = async a => {
  if (a === 'todo') { if (LENTO) await new Promise(ok => setTimeout(ok, LENTO)); return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [], personas: [] }; }
  if (a === 'entrar') return FALLA ? { __err: { code: 'x', error: 'No se pudo entrar ahora.' } } : { llave: 's1.nueva', sid: 'b', email: 'mia@x.com', nombre: 'Mia', rol: 'usuario', perfilOk: !NUEVA };
  if (a === 'cuenta') return { email: 'mia@x.com', rol: 'usuario', sid: 'b', perfil: perfil(), avisos: [], sesiones: [], borradores: [] };
  if (a === 'perfil') return perfil();
  return [];
};
const A = await arrancar(motor, 'pergoogle'), { limpio, cdp, S, ev, hasta, pausa, abrir, foto, pantalla, txt, cred, PEDIDOS } = A;
const fallas = [], ok = (c, m) => { if (!c) fallas.push(m); };
// Como el botón de verdad: 40 px de alto y como mucho 400 de ancho.
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__g = []; window.google.accounts.id.renderButton = (e, o) => { const b = document.createElement('div'); b.id = 'gfalso'; b.style.cssText = 'height:40px;width:' + o.width + 'px'; b.textContent = 'Acceder con Google';
  b.onclick = () => window.__g.push(navigator.userActivation.isActive); e.replaceChildren(b); };` }, S);
await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, S);
const toque = async (fx, fy) => { const p = await ev(`(() => { const r = document.querySelector('#ajgl').getBoundingClientRect(); return { x: r.left + r.width * ${fx}, y: r.top + r.height * ${fy} }; })()`);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] }, S); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); };
const ajustes = async () => { await limpio(); await abrir('#/ajustes'); await hasta(`!!document.querySelector('#ajgl #gfalso')`, 15000); };
const acepta = () => ev(`window.__gcb({ credential: ${JSON.stringify(cred('mia@x.com'))} }); true`);
try {
  for (const [ua, w] of [['android', 375], ['android', 412], ['iphone', 375], ['iphone', 412]]) { const n = ua + ' ' + w;
    await cdp('Emulation.setUserAgentOverride', { userAgent: UA[ua] }, S); await pantalla(w, false); NUEVA = FALLA = false; await ajustes(); ok(await ev('innerWidth') === w, `${n}: ancho`);
    ok(JSON.stringify(await txt('#ajgl .ajrow')) === '["Mi perfil Sin iniciar sesión"]' && !(await ev(`!!document.querySelector('#glog, [href="#/ajustes/perfil"]')`)), `${n}: fila ${await txt('#ajgl .ajrow')}`);
    ok(await ev(`+getComputedStyle(document.querySelector('#gbtn')).opacity < .01`), `${n}: se ve el botón de Google`); await foto('perfil-google-' + ua + w);
    // Toda la fila abre Google con el primer toque, y cuenta como gesto. Cancelar: sigue en Ajustes, sin aviso ni cambios.
    const antes = await ev(`document.querySelector('#app').innerText`); let k = 0;
    for (const p of [[.03, .1], [.5, .5], [.97, .9], [.97, .1], [.03, .9]]) { await toque(...p); await hasta(`window.__g.length === ${++k}`, 3000); }
    ok((await ev('window.__g')).every(Boolean), `${n}: el toque no cuenta como gesto`); await pausa(300);
    ok(await ev('location.hash') === '#/ajustes' && await ev(`document.querySelector('#app').innerText`) === antes && !(await txt('#toast .tm'))[0] && !PEDIDOS.some(x => x.a === 'entrar'), `${n}: después de cancelar cambió algo`);
    // Datos nuevos con Google abierto: no se rearma la fila (cortaría el ingreso).
    await ev(`document.querySelector('#gfalso').dataset.mismo = 1; document.dispatchEvent(new Event('visibilitychange')); true`); await pausa(600); ok(await ev(`!!document.querySelector('#gfalso[data-mismo]')`), `${n}: se redibujó con Google abierto`);
    // El motor no acepta: avisa y la fila queda lista para volver a tocar.
    FALLA = true; await acepta(); await hasta(`/No se pudo entrar ahora/.test(document.querySelector('#toast .tm')?.textContent || '')`); ok(await ev('location.hash') === '#/ajustes' && (await txt('#ajgl small'))[0] === 'Sin iniciar sesión', `${n}: después de fallar`); FALLA = false;
    // Acepta: Mi perfil, y la flecha vuelve a Ajustes.
    await acepta(); await hasta(`location.hash === '#/ajustes/perfil' && !!document.querySelector('#pfn')`); ok(await ev(`document.querySelector('#pfn').value`) === 'Mia', `${n}: Mi perfil`);
    // Cerrar sesión: a Ajustes. Mi perfil por la dirección, sin sesión: también a Ajustes.
    await ev(`document.querySelector('#out').click(); true`); await hasta(`!!document.querySelector('#cssi')`); await ev(`document.querySelector('#cssi').click(); true`); await hasta(`location.hash === '#/ajustes' && !!document.querySelector('#ajgl')`); ok(!(await ev(`!!document.querySelector('#ajmis')`)), `${n}: sin sesión sigue Mis invitaciones`);
    await ev(`location.hash = '#/ajustes/perfil'; true`); await pausa(200); await hasta(`location.hash === '#/ajustes' && !!document.querySelector('#ajgl')`);
    // Cuenta nueva: Completá tu perfil.
    NUEVA = true; await ajustes(); await toque(.5, .5); await hasta('window.__g.length === 1'); await acepta(); await hasta(`location.hash === '#/completar' && !!document.querySelector('#pfg')`);
    // Sin conexión: avisa y se queda.
    NUEVA = false; await limpio(); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `if (localStorage.getItem('test.off')) Object.defineProperty(navigator, 'onLine', { get: () => false });` }, S); await ev(`localStorage.setItem('test.off', '1'); true`);
    await abrir('#/ajustes'); await hasta(`!!document.querySelector('#ajgl')`); await toque(.5, .5); await hasta(`document.querySelector('#toast .tm')?.textContent === 'Hace falta conexión.'`); ok(await ev('location.hash') === '#/ajustes', `${n}: sin conexión`); PEDIDOS.length = 0; }
} catch (e) { fallas.push(String(e.stack || e)); try { fallas.push(await ev('location.href + " " + document.body.innerText.slice(0, 200)')); } catch {} }
await A.fin();
if (fallas.length) { console.log('perfil-google: FALLA', fallas); process.exit(1); }
console.log('perfil-google: ok (toda la fila abre Google; acepta, cancela, falla, cuenta nueva, sin conexión; Android e iPhone, 375/412)');
process.exit(0);
