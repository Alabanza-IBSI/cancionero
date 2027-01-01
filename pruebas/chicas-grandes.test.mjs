// v349: versiones chicas y grandes. Una chica se baja sola y se aplica al abrir la app después de cerrarla, sin cartel ni nota y sin
// recargar a quien la usa. Una grande muestra "Hay una nueva versión disponible"; en la alpha, ya actualizada, sale una sola vez su nota.
// Service workers de verdad, motor simulado, datos inventados. CAPTURAS=<carpeta>. Correr: node pruebas/chicas-grandes.test.mjs
import { arrancar, SITIO } from './app-comun.mjs';
let LENTO = 0, V = 900, G = 0, VIS = {}, NOTAS = {};
SITIO.cambia = async (p, b) => LENTO && !/sw\.js$/.test(p) && await new Promise(k => setTimeout(k, LENTO)) || /sw\.js$/.test(p) ? String(b).replace(/VERSION = 'v\d+-/g, `VERSION = 'v${V}-`).replace(/GRANDES = \{[^}]*\}/, `GRANDES = { beta: ${G}, alpha: ${G} }`)
  : /config\.js$/.test(p) ? String(b).replace(/(visibles: ESTABLE \? )\{[^}]*\}/, (_, a) => a + JSON.stringify(VIS)).replace(/^  notas: \{[^}]*\}/m, () => '  notas: ' + JSON.stringify(NOTAS)) : b;
const { limpio, cdp, S, ev, hasta, pausa, foto, pantalla, txt, URL0, fin } = await arrancar(a => a === 'todo' ? { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: [{ id: 'r1', nombre: 'Domingo', fecha: '2031-01-05', director: 'Eva', canciones: [] }], personas: ['Eva'] } : [], 'chicas');
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); }, igual = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n + ': ' + JSON.stringify(a));
const CARTEL = `!document.querySelector('#toast').hidden && document.querySelector('#toast').innerText.includes('Hay una nueva versión disponible')`, NOTA = `!!document.querySelector('#bv-t')`;
const LISTA = `document.readyState === 'complete' && document.body.innerText.includes('Domingo')`;
const cerrar = async () => { await cdp('Page.navigate', { url: 'about:blank' }, S); await pausa(700); };
const abrir = async app => { await cerrar(); await cdp('Page.navigate', { url: URL0 + app }, S); await hasta(LISTA, 20000); await hasta(`!!navigator.serviceWorker.controller`, 20000); await ev(`window.__marca = 1; dispatchEvent(new Event('pointerdown')); true`); await pausa(900); };   // tocada: en uso
const pregunta = w => `new Promise(ok => { const m = new MessageChannel(); m.port1.onmessage = e => ok(e.data.split('-')[0]); ${w}.postMessage('version', [m.port2]); })`, activa = () => ev(pregunta('navigator.serviceWorker.controller'));
// Publica y hace lo que hace la app al volver a ella: buscar la versión nueva. Termina cuando la nueva quedó esperando y ya se decidió el cartel.
const publicar = async (v, g = G, extra = () => {}) => { V = v; G = g; extra(); await ev(`document.dispatchEvent(new Event('visibilitychange')); true`);
  await hasta(`navigator.serviceWorker.getRegistration().then(r => r.waiting ? ${pregunta('r.waiting')} : '').then(x => x === 'v${v}')`, 20000); await pausa(1200); };
const actualizar = async () => { await ev(`document.querySelector('#toast .tac').click(); true`); await hasta(`!window.__marca && ${LISTA}`, 20000); await ev('window.__marca = 1; true'); await pausa(900); };
const nada = async (n, v) => igual([await activa(), await ev(CARTEL), await ev(NOTA), await ev('window.__marca')], [v, false, false, 1], n);
// Aparato nuevo. También saca el service worker de la raíz, que deja el armado de la prueba (el sitio de verdad no tiene) y contestaba por la app.
const deNuevo = async () => { await limpio(); await ev(`navigator.serviceWorker.getRegistrations().then(L => Promise.all(L.map(x => x.unregister()))).then(() => caches.keys()).then(L => Promise.all(L.map(x => caches.delete(x)))).then(() => localStorage.setItem('cancionero.bienvenida', '1')).then(() => true)`); await cerrar(); };
try {
  await ev(`navigator.serviceWorker.ready.then(() => true)`); await deNuevo();
  // La parte 5 tarda tanto como las otras cuatro: corre aparte, en chicas-al-abrir.test.mjs (este mismo archivo con PARTE=5).
  const AL_ABRIR = process.env.PARTE === '5', B = 'cancionero-beta/', A = 'cancionero/';
  if (!AL_ABRIR) {
  // 1. Beta.
  await abrir(B); await nada('beta: recién instalada', 'v900');
  await publicar(901); await nada('chica: con la app abierta no pasa nada', 'v900');
  await abrir(B); await nada('chica: al volver a abrir ya está', 'v901');
  await publicar(902, 902); igual([await activa(), await ev(CARTEL), await ev('window.__marca')], ['v901', true, 1], 'grande: cartel, sin recargar');
  for (const [w, osc] of [[360, false], [375, false], [375, true], [412, false], [412, true]]) { await pantalla(w, osc); await pausa(300);
    ok(await ev(`(() => { const t = document.querySelector('#toast').getBoundingClientRect(), b = document.querySelector('#toast .tac').getBoundingClientRect(); return innerWidth === ${w} && t.left >= 0 && t.right <= innerWidth && b.right <= t.right && document.documentElement.scrollWidth <= innerWidth; })()`), w + ': el cartel entra'); await foto('cartel-' + w + (osc ? '-oscuro' : '-claro')); }
  await pantalla(375, false); await publicar(903); igual(await ev(CARTEL), true, 'chica encima de una grande sin instalar: sigue el cartel');
  await actualizar(); await nada('beta: Actualizar instala, sin nota', 'v903');
  await publicar(904); await ev(`location.hash = '#/ajustes'; true`); await hasta(`!!document.querySelector('#refresh')`); await ev(`document.querySelector('#refresh').click(); true`);
  await hasta(`!window.__marca && document.readyState === 'complete' && !!navigator.serviceWorker.controller`, 15000); igual(await activa(), 'v904', 'Actualizar de Ajustes instala una chica que espera');
  // 2. Alpha: chica callada; grande con cartel y nota, una sola vez.
  const A = 'cancionero/', P = ['Primer párrafo inventado de la nota.', 'Segundo párrafo <b>inventado</b>.'];
  V = 910; G = 0; VIS = { v910: 'v1.0.0' }; await deNuevo(); await abrir(A); await nada('alpha: instalada', 'v910');
  await publicar(911, 0, () => { VIS.v911 = 'v1.0.1'; }); await nada('alpha chica: nada', 'v910'); await abrir(A); await nada('alpha chica: aplicada, sin nota', 'v911');
  await publicar(912, 912, () => { VIS.v912 = 'v1.1.0'; NOTAS = { v912: P }; }); igual([await ev(CARTEL), await ev(NOTA)], [true, false], 'alpha grande: cartel, la nota todavía no');
  await actualizar(); await hasta(NOTA); igual([await activa(), await txt('.tsheet'), await ev(CARTEL)], ['v912', ['Cancionero v1.1.0 ' + P.join(' ') + ' Entendido'], false], 'alpha grande: nota');
  await foto('nota'); await ev('history.back(); true'); await pausa(400); ok(await ev(NOTA), 'nota: se cierra solo con Entendido');
  await ev(`document.querySelector('#bvok').click(); true`); await hasta(`!(${NOTA})`); await abrir(A); await nada('nota: una sola vez', 'v912');
  await publicar(913, 912, () => { VIS.v913 = 'v1.1.1'; }); await nada('alpha chica después de una grande: nada', 'v912'); await abrir(A); await nada('alpha chica después de una grande: sin nota', 'v913');
  // 3. Aparato nuevo: sin nota. El que cierra la app sin tocar Actualizar: ve la nota al volver a abrir, aunque ya haya salido otra chica.
  await deNuevo(); await abrir(A); await nada('aparato nuevo: sin nota', 'v913'); await abrir(A); await nada('aparato nuevo: tampoco después', 'v913');
  const N0 = NOTAS; NOTAS = {}; V = 911; G = 0; await deNuevo(); await abrir(A); await publicar(914, 912, () => { NOTAS = N0; VIS.v914 = 'v1.1.2'; }); ok(await ev(CARTEL), 'se salteó la grande: cartel');
  await abrir(A); await hasta(NOTA); igual([await activa(), (await txt('#bv-t'))[0]], ['v914', 'Cancionero v1.1.0'], 'cerró sin tocar Actualizar: nota al abrir');
  } else {
  // 5. v357 y v359: publicada con la app CERRADA (V cambia ya cerrada y sin búsquedas pendientes de esa apertura). Al abrir baja; si es chica se aplica sola una vez, también tocada, en la misma pantalla. Escribiendo, con una ventana abierta o con el dedo apoyado espera a que termine; si pasan 20 s, en la próxima apertura.
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const m = localStorage.getItem('test.modo') || localStorage.getItem('beta:test.modo'); if (m === 'tocada') document.addEventListener('DOMContentLoaded', () => ['pointerdown', 'keydown', 'wheel', 'pointerup'].forEach(x => dispatchEvent(new Event(x)))); if (m === 'tarde') { const n = performance.now.bind(performance); performance.now = () => n() + 20000; }
    if (m === 'canciones') document.addEventListener('DOMContentLoaded', () => { const i = setInterval(() => { if (/Domingo/.test(document.body.innerText)) { clearInterval(i); if (sessionStorage.getItem('test.fue')) return; sessionStorage.setItem('test.fue', 1); document.querySelector('a[href="#/canciones"]').click(); } }, 30); });
    if (m === 'escribiendo' || m === 'ventana' || m === 'dedo') document.addEventListener('DOMContentLoaded', () => { if (m === 'dedo') return dispatchEvent(new Event('pointerdown')); const d = document.createElement('div'); d.id = 'prueba'; d.innerHTML = m === 'ventana' ? '<div role="dialog">Ventana</div>' : '<input>'; document.documentElement.append(d); d.querySelector('input')?.focus(); }); if (m === 'bajando') { const c = ServiceWorkerContainer.prototype, f = c.register; c.register = async function (...a) { const r = await f.apply(this, a); await r.update(); await new Promise(k => setTimeout(k, 200)); sessionStorage.setItem('test.bajando', !!r.installing); return r; }; } })();` }, S);
  const TIPO = `performance.getEntriesByType('navigation')[0].type`, abrirSin = async (app, modo, v = V) => { await ev(`localStorage.removeItem('beta:test.modo'); localStorage.setItem('test.modo', '${modo}'); navigator.serviceWorker.getRegistration().then(r => r.update()).then(() => true)`); await cerrar(); V = v; await cdp('Page.navigate', { url: URL0 + app }, S); };
  const espera = v => hasta(`navigator.serviceWorker.getRegistration().then(r => r.waiting ? ${pregunta('r.waiting')} : '').then(x => x === 'v${v}')`, 20000);
  // Sin tocar, la app queda en v. Se mira por la caché (al activarse borra la de la anterior): preguntarle al sw.js lo despierta y traba el cambio.
  const yaEs = v => `!!navigator.serviceWorker.controller && caches.keys().then(k => k.filter(x => x.startsWith(/beta/.test(location.pathname) ? 'beta-shell-' : 'shell-'))).then(k => k.length === 1 && k[0].includes('shell-v${v}-'))`, en = v => hasta(`${LISTA} && ${yaEs(v)}`, 20000);
  const sola = (v, n) => en(v).then(async () => { await pausa(900); igual([await activa(), await ev(TIPO), await ev(CARTEL), await ev(NOTA)], ['v' + v, 'reload', false, false], n); });
  V = 920; G = 0; VIS = { v920: 'v1.0.0', v921: 'v1.0.1' }; NOTAS = {};
  for (const app of [B, A]) { V = 920; G = 0; await deNuevo(); await abrir(app);
    await abrirSin(app, '', 921); await sola(921, app + ' cerrada, sin tocar: se aplica al abrir');
    V = 922; await ev(`document.dispatchEvent(new Event('visibilitychange')); true`); await espera(922); await pausa(1200); igual([await activa(), await ev(CARTEL)], ['v921', false], app + ' una sola vez: la que sigue espera');
    await abrirSin(app, ''); await en(922);   // y entra en la próxima apertura
    await abrirSin(app, 'tocada', 923); await sola(923, app + ' cerrada, tocada: se aplica igual');
    await abrirSin(app, 'canciones', 927); await hasta(`document.readyState === 'complete' && ${yaEs(927)}`, 20000); await pausa(900); igual([await activa(), await ev(TIPO), await ev('location.hash')], ['v927', 'reload', '#/canciones'], app + ' en otra pantalla: se aplica y vuelve a la misma');
    let w = 927; for (const modo of ['escribiendo', 'ventana', 'dedo']) { w++; await abrirSin(app, modo, w); await hasta(LISTA, 20000); await espera(w); await pausa(1200); igual([await activa(), await ev(TIPO)], ['v' + (w - 1), 'navigate'], `${app} ${modo}: no se recarga`);
      await ev(`localStorage.setItem('test.modo', ''); localStorage.setItem('beta:test.modo', ''); document.querySelector('#prueba')?.remove(); dispatchEvent(new Event('pointerup')); true`).catch(() => {}); await sola(w, `${app} ${modo}: al terminar, sí`); }
    for (const [modo, v] of [['tarde', 931]]) { await abrirSin(app, modo, v); await hasta(LISTA, 20000); await espera(v); await pausa(1200); igual([await activa(), await ev(TIPO), await ev(CARTEL)], ['v' + (v - 1), 'navigate', false], `${app} cerrada, ${modo}: no se recarga`);
      await abrirSin(app, ''); await en(v); }
    LENTO = 300; await abrirSin(app, 'bajando', 932); await hasta(`Object.entries(sessionStorage).some(([k, x]) => /test\\.bajando$/.test(k) && x === 'true')`); await sola(932, app + ' ya estaba bajando cuando la app empezó a escuchar: también'); LENTO = 0;
    G = 933; await abrirSin(app, '', 933); await hasta(CARTEL, 20000); await pausa(1200); igual([await activa(), await ev(TIPO), await ev(CARTEL)], ['v932', 'navigate', true], app + ' cerrada, grande: cartel, sin recargar'); }
  }
} catch (e) { fallas.push(String(e.stack || e)); fallas.push('estado: ' + await ev(`Promise.all([${pregunta('navigator.serviceWorker.controller')}, import('./js/config.js')]).then(([v, m]) => JSON.stringify([location.href, v, m.CONFIG.notas, Object.entries(localStorage).map(([k, x]) => k + '=' + x.slice(0, 20)), document.body.innerText.slice(0, 200)]))`).catch(x => x)); }
await fin(); console.log(`chicas-grandes: ${bien} bien, ${fallas.length} mal`); fallas.forEach(f => console.log('FALLA ' + f)); if (fallas.length) process.exit(1);
