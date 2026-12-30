// Pase a estable: la bienvenida a la alpha v1.0.0. Una vez por aparato, solo en la alpha y solo con esa versión. "Entendido" ofrece las
// notificaciones a quien entró y no las tiene acá, aunque antes haya dicho "Ahora no". Motor, Firebase y permiso falsos; datos inventados.
// CAPTURAS=<carpeta>. Correr: node pruebas/bienvenida.test.mjs
import { arrancar, SITIO } from './app-comun.mjs';
import { readFile } from 'node:fs/promises';
// La alpha de esta prueba es la v1.0.0, aunque el código ya vaya por otra versión. NUM: el número de la alpha en sw.js.
const NUM = /\) VERSION = '(v\d+)-/.exec(await readFile(new URL('../sw.js', import.meta.url), 'utf8'))[1], alfa = (p, b, v = 'v1.0.0') => /config\.js$/.test(p) ? String(b).replace(/(visibles: ESTABLE \? )\{[^}]*\}/, `$1{ ${NUM}: '${v}' }`) : b;
SITIO.cambia = alfa;
const IBSI = '1-UJSGbhH7vfbSYpiOoygZ-R4e7MECFcD', REU = { id: 'r1', nombre: 'Domingo', fecha: '2027-01-03', director: 'Eva', canciones: [] };
let TOKEN = '', PERFIL = {};
const { limpio, cdp, S, ev, hasta, pausa, foto, pantalla, sesion, txt, PEDIDOS, URL0, fin } = await arrancar((a, b) => {
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [REU], personas: ['Eva'] };
  if (a === 'cuenta') return { email: 'yo@x.com', rol: 'usuario', sid: 'a', celulares: 0, perfil: { nombre: 'Yo', ok: true, opciones: ['Voz'], instrumentos: ['Voz'], google: 'Yo', ...PERFIL }, avisos: [], sesiones: [], borradores: [] };
  if (a === 'push') { TOKEN = b.quitar ? '' : b.token; return { activo: !b.quitar }; }
  return a === 'avisosPreguntado' ? { ok: true } : [];
}, 'bienvenida');
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); }, igual = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n + ': ' + JSON.stringify(a));
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(Notification, 'permission', { get: () => localStorage.getItem('test.perm') || 'default', configurable: true });
  Notification.requestPermission = async () => { localStorage.setItem('test.perm', 'granted'); return 'granted'; };` }, S);
const BV = `!!document.querySelector('#bv-t')`, AV = `!!document.querySelector('#av-t')`, HOJAS = `document.querySelectorAll('.tsheetw:not(.cierra)').length`;
// Abre y espera a que la app haya pedido la versión y la cuenta: así "no aparece" quiere decir que ya podría haber aparecido.
const ir = async (r = 'cancionero/', con = true) => { const n = PEDIDOS.filter(p => p.a === 'cuenta').length; await cdp('Page.navigate', { url: URL0 + r }, S); await hasta(`location.pathname === '/${r}' && document.readyState === 'complete' && document.body.innerText.includes('Domingo')`, 20000);
  if (con) for (const t = Date.now(); PEDIDOS.filter(p => p.a === 'cuenta').length === n && Date.now() - t < 8000;) await pausa(100); await pausa(1800); };
const nuevo = async (con, guarda = {}) => { await limpio(); TOKEN = ''; if (con) await sesion('usuario', { perfilOk: true }); await ev(`Object.entries(${JSON.stringify(guarda)}).forEach(([k, v]) => localStorage.setItem(k, v)); true`); };
const click = s => ev(`document.querySelector(${JSON.stringify(s)}).click(); true`), entendido = async () => { await click('#bvok'); await hasta(`!${BV}`); await pausa(900); };
const sinSW = async () => { await cdp('Page.navigate', { url: URL0 + 'privacidad.html' }, S); await pausa(400); await ev(`navigator.serviceWorker.getRegistrations().then(L => Promise.all(L.map(x => x.unregister()))).then(() => caches.keys()).then(L => Promise.all(L.map(x => caches.delete(x)))).then(() => true)`); };
const DIJO_NO = { ['cancionero.avisosPreg:' + IBSI + ':yo@x.com']: '1' };
try {
  await ev(`navigator.serviceWorker.ready.then(() => true)`);
  await sinSW();   // el de la raíz (solo existe en las pruebas) también controla /cancionero/ y contestaría con el número de la beta
  for (const [w, osc] of [[375, false], [412, false], [375, true], [412, true]]) {
    const n = w + (osc ? '-oscuro' : '-claro'); await pantalla(w, osc); await nuevo(true, DIJO_NO); await ir(); await hasta(BV);
    igual(await txt('.tsheet'), ['Cancionero v1.0.0 Les damos la bienvenida a la versión oficial del Cancionero. Gracias a todos los que formaron parte de la beta y ayudaron a llegar hasta acá. Cualquier comentario, error o idea suma. Comunicarse a: lautaro.arias14@outlook.com o por WhatsApp. Entendido'], n + ': texto');
    ok(await ev(`(() => { const s = document.querySelector('.tsheet'), b = document.querySelector('#bvok').getBoundingClientRect(); return innerWidth === ${w} && s.scrollWidth <= s.clientWidth && s.scrollHeight <= s.clientHeight && b.height >= 44 && b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; })()`), n + ': entra entera'); await foto('bienvenida-' + n);
    await click('.veil'); await pausa(400); ok(await ev(BV), n + ': se cierra solo con Entendido');
    const h0 = await ev('location.hash'); for (let i = 0; i < 3; i++) { await ev('history.back(); true'); await pausa(400); } igual([await ev(BV), await ev(HOJAS), await ev('location.hash')], [true, 1, h0], n + ': el atrás no la cierra ni mueve lo de abajo');
    await click('#bvok'); await hasta(AV); await pausa(500); igual(await ev(HOJAS), 1, n + ': de a una hoja'); await foto('notificaciones-' + n);
    await click('#avno'); await pausa(700); igual([await ev(HOJAS), TOKEN], [0, ''], n + ': Ahora no'); await ir(); igual(await ev(HOJAS), 0, n + ': no vuelve');
  }
  await pantalla(375, false);
  await nuevo(true); PERFIL = { preguntarAvisos: true }; await ir(); await hasta(BV); igual(await ev(HOJAS), 1, 'cuenta sin preguntar: primero la bienvenida'); await click('#bvok'); await hasta(AV); await click('#avsi'); await hasta(`Notification.permission === 'granted' && !!localStorage.getItem('cancionero.push:${IBSI}:yo@x.com')`); ok(!!TOKEN, 'Activar'); PERFIL = {};
  // v353: con el celular lento la tarjeta todavía se está yendo cuando le toca salir a la pregunta: sale igual.
  await nuevo(true, DIJO_NO); await ir(); await hasta(BV); await ev(`(() => { const a = Element.prototype.animate; Element.prototype.animate = function (k, o) { return a.call(this, k, { ...o, duration: 1500 }); }; return true; })()`); await click('#bvok'); await hasta(AV, 5000);
  await nuevo(true, { ['cancionero.push:' + IBSI + ':yo@x.com']: 'tok_ya_activado_aaaaaaaaaa', 'test.perm': 'granted' }); await ir(); await hasta(BV); await entendido(); igual(await ev(HOJAS), 0, 'con notificaciones: no pregunta');
  await nuevo(true, { 'test.perm': 'denied' }); await ir(); await hasta(BV); await entendido(); igual(await ev(HOJAS), 0, 'bloqueadas: no pregunta');
  await nuevo(false); await ir('cancionero/', false); await hasta(BV); await entendido(); igual(await ev(HOJAS), 0, 'sin sesión: solo la tarjeta');
  // Lo que ya preguntaba (qué vas a tocar) no se encima ni se pierde.
  await nuevo(true, { 'test.perm': 'denied' }); PERFIL = { elegir: { reunion: REU, opciones: ['Voz', 'Piano'] } }; await ir(); igual(await ev(HOJAS), 1, 'con "¿Qué vas a tocar?": de a una');
  if (await ev(BV)) { await click('#bvok'); await hasta(`!!document.querySelector('#tc-t')`); } else { await click('#tcc'); await hasta(BV); } ok(true, ''); PERFIL = {};
  await nuevo(true, DIJO_NO); await ir('cancionero-beta/', false); igual(await ev(HOJAS), 0, 'beta: nada');
  // Con la versión siguiente ya no sale, y el pedido de siempre sigue andando.
  await sinSW(); SITIO.cambia = (p, b) => alfa(p, b, 'v1.0.1'); await nuevo(true); PERFIL = { preguntarAvisos: true }; await ir(); await hasta(AV); igual([await ev(BV), await ev(HOJAS)], [false, 1], 'v1.0.1: sin bienvenida, con el pedido de siempre');
} catch (e) { fallas.push(String(e.stack || e)); }
await fin(); console.log(`bienvenida: ${bien} bien, ${fallas.length} mal`); fallas.forEach(f => console.log('FALLA ' + f)); if (fallas.length) process.exit(1);
