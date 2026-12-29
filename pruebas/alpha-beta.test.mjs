// Pase a estable: la alpha (…/cancionero/) y la beta (…/cancionero-beta/), en el mismo dominio y con el mismo código. Cada una habla con su iglesia,
// guarda lo suyo sin tocar lo de la otra, se llama distinto y muestra su versión; la alpha se queda con la copia sin conexión de PRUEBA.
// Motor simulado, datos inventados. Correr: node pruebas/alpha-beta.test.mjs   (CAPTURAS=carpeta guarda capturas)
import { readFile } from 'node:fs/promises';
import { arrancar, SITIO } from './app-comun.mjs';
const NUM = /VERSION = '(v\d+)-/.exec(await readFile(new URL('../sw.js', import.meta.url), 'utf8'))[1];   // la de la beta en sw.js, sea cual sea
const NUMA = 'v777', PIDEN = {};   // la alpha lleva su propio contador: acá, un número que la beta no tiene · PIDEN: con qué versión pide cada app
SITIO.cambia = (p, b) => /sw\.js$/.test(p) ? String(b).replace(/(\) VERSION = ')v\d+/, '$1' + NUMA) : /config\.js$/.test(p) ? String(b).replace(/(visibles: ESTABLE \? )\{[^}]*\}/, `$1{ ${NUMA}: 'v1.0.0' }`) : b;   // la alpha de esta prueba es la v1.0.0, aunque el código ya vaya por otra
const PRUEBA = '1BjV_7ZrAKoO0IW6F92YGLj8bGyMfjDnc', IBSI = '1-UJSGbhH7vfbSYpiOoygZ-R4e7MECFcD';
let RED = true; const IGL = [];
const REU = [{ id: 'r1', nombre: 'Domingo especial', fecha: '2027-01-03', director: 'Eva', canciones: [] }];
const { limpio, cdp, S, ev, hasta, pausa, foto, pantalla, txt, URL0, fin } = await arrancar((a, b) => {
  if (b.iglesia) IGL.push(b.iglesia); if (b.iglesia && b.v) (PIDEN[b.iglesia] ||= new Set()).add(b.v); if (!RED) return { __corta: 1 };
  if (a === 'todo') return { info: { nombre: 'Iglesia' }, canciones: [], historial: [], reuniones: REU, personas: ['Eva'] };
  if (a === 'cuenta') return { email: 'due@x.com', rol: 'duenio', sid: 'a', celulares: 1, perfil: { nombre: 'Yo', ok: true, opciones: ['Voz'], instrumentos: ['Voz'], google: 'Yo', disponible: true }, revisiones: { cargas: [], pedidos: [], sugerencias: [] }, avisos: [], sesiones: SES, borradores: [] };
  return a === 'sesiones' ? SES : [];
}, 'alphabeta');
const SES = [{ sid: 'a', email: 'due@x.com', nombre: 'Yo', creada: '2026-12-01T10:00:00Z', uso: '2026-12-28T10:00:00Z', disp: 'Este', v: NUMA }, { sid: 'b', email: 'due@x.com', nombre: 'Yo', creada: '2026-12-01T10:00:00Z', uso: '2026-12-20T10:00:00Z', disp: 'Otro', v: 'v339' }];
let bien = 0; const fallas = [], ok = (c, n) => { if (c) bien++; else fallas.push(n); }, igual = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n + ': ' + JSON.stringify(a));
const ir = async r => { await cdp('Page.navigate', { url: 'about:blank' }, S); await pausa(200); await cdp('Page.navigate', { url: URL0 + r }, S); await hasta(`document.readyState === 'complete' && !!document.querySelector('#app') && !document.querySelector('.esq')`, 20000); };
const claves = p => ev(`Object.keys(localStorage).filter(k => k.startsWith(${JSON.stringify(p)})).length`), arriba = async () => (await txt('.church'))[0];
const ses = JSON.stringify({ token: 's1.x', llave: true, sid: 'a', email: 'due@x.com', nombre: 'Yo', rol: 'duenio', exp: 9999999999 });
// Lo guardado sin prefijo, leído desde una página que no lo cambia; y la app cerrada, para que no guarde nada más.
const deAlpha = async () => { await cdp('Page.navigate', { url: URL0 + 'privacidad.html' }, S); await pausa(400); await hasta(`location.pathname === '/privacidad.html' && document.readyState === 'complete'`);
  return ev(`JSON.stringify(Object.keys(localStorage).filter(k => !k.startsWith('beta:')).sort().map(k => [k, localStorage.getItem(k)]))`); };
const nueva = () => ev(`document.body.innerText.includes('Hay una nueva versión disponible')`);
const appId = () => ev(`import('./js/config.js').then(m => m.CONFIG.firebase.appId.slice(-22))`);
try {
  // La raíz del sitio de verdad no tiene service worker; el que dejó el armado de la prueba se saca.
  // Primero se espera a que termine de registrarse y se deja esa página: si no, a veces se registraba después de sacarlo y la beta avisaba.
  await ev(`navigator.serviceWorker.ready.then(() => true)`); await limpio();
  await ev(`navigator.serviceWorker.getRegistrations().then(L => Promise.all(L.map(x => x.unregister()))).then(() => caches.keys()).then(L => Promise.all(L.map(x => caches.delete(x)))).then(() => true)`);
  igual(await ev(`navigator.serviceWorker.getRegistrations().then(L => L.length)`), 0, 'raíz sin service worker');
  // 1. El celular de la banda: sesión y copia de PRUEBA de antes. Abre la alpha SIN red y ve lo guardado.
  await limpio(); await ev(`(() => { const P = 'cancionero:api:${PRUEBA}:', G = { info: { nombre: 'PRUEBA' }, canciones: [], historial: [], personas: [], reuniones: ${JSON.stringify(REU)}, at: 1 }; for (const k in G) localStorage.setItem(P + k, JSON.stringify(G[k])); localStorage.setItem('cancionero.admin', ${JSON.stringify(ses)}); localStorage.setItem('cancionero.push:${PRUEBA}:due@x.com', 'tokDeAntes'); localStorage.setItem('cancionero.avisosPreg:${PRUEBA}:due@x.com', '1'); return true; })()`);
  RED = false; await ir('cancionero/'); await hasta(`document.body.innerText.includes('Domingo especial')`); ok(true, '');
  igual([await claves('cancionero:api:' + PRUEBA), await claves('cancionero:api:' + IBSI) >= 6], [0, true], 'la copia pasó a ser la de la alpha');
  igual(await ev(`['push', 'avisosPreg'].map(k => ['${IBSI}', '${PRUEBA}'].map(i => localStorage.getItem('cancionero.' + k + ':' + i + ':due@x.com')))`), [['tokDeAntes', null], ['1', null]], 'las notificaciones activadas siguen activadas en la alpha');
  igual(await arriba(), '', 'alpha: nada arriba'); igual(await ev('document.title'), 'Cancionero', 'alpha: nombre'); await foto('alpha-inicio');
  RED = true; IGL.length = 0; await ir('cancionero/'); await hasta(`!!localStorage.getItem('cancionero.admin')`); await pausa(600); ok(IGL.length && IGL.every(x => x === IBSI), 'alpha: su iglesia ' + IGL);
  // 2. Su versión, en Ajustes y en Sesiones abiertas. Antes se cierra la bienvenida, que sale una vez (bienvenida.test.mjs).
  await hasta(`!!document.querySelector('#bvok')`); await ev(`document.querySelector('#bvok').click(); true`); await hasta(`!document.querySelector('.tsheetw')`); await pausa(800); await ev(`document.querySelector('#avno')?.click(); true`); await hasta(`!document.querySelector('.tsheetw')`);
  await ev(`location.hash = '#/ajustes'; true`); await hasta(`!!document.querySelector('.vapp')`); igual(await txt('.vapp'), ['v1.0.0'], 'alpha: versión, sin el motor'); await foto('alpha-ajustes');
  await ev(`location.hash = '#/ajustes/sesiones'; true`); await hasta(`document.querySelectorAll('.sesv').length === 2`).catch(() => {}); igual(await txt('.sesv'), ['v1.0.0', 'v339 (vieja)'], 'alpha: sesiones');
  // 3. La beta: otra iglesia, sin la sesión de la alpha, y lo que guarda no toca lo de la alpha.
  ok(!await nueva(), 'alpha recién instalada: no avisa versión nueva'); const antes = await deAlpha(); IGL.length = 0; await ir('cancionero-beta/'); await hasta(`document.body.innerText.includes('Domingo especial')`); await pausa(600);
  ok(IGL.length === 0 || IGL.every(x => x === PRUEBA), 'beta: su iglesia ' + IGL); igual(await ev(`localStorage.getItem('cancionero.admin')`), null, 'beta: no hereda la sesión'); igual(await claves('beta:cancionero.push:'), 0, 'beta: no hereda las notificaciones'); ok(await claves('beta:cancionero:api:' + PRUEBA) >= 5, 'beta: guarda con su prefijo');
  igual([await arriba(), await ev('document.title')], ['Versión beta', 'Cancionero β'], 'beta: se ve que es la beta'); await foto('beta-inicio');
  await ev(`location.hash = '#/ajustes'; true`); await hasta(`!!document.querySelector('.vapp')`); ok((await txt('.vapp'))[0].startsWith(NUM + ' · motor @'), 'beta: versión y motor ' + await txt('.vapp')); await foto('beta-ajustes');
  ok(!await nueva(), 'beta recién instalada: no avisa versión nueva');
  // Cerrar sesión en la beta borra lo de la beta, y nada de la alpha (busca sus claves con Object.keys).
  await ev(`localStorage.setItem('cancionero.admin', ${JSON.stringify(ses)}); localStorage.setItem('cancionero.v:avisos:due@x.com', '[]'); true`); await cdp('Page.reload', {}, S); await pausa(400);
  await ev(`location.hash = '#/ajustes/perfil'; true`); await hasta(`!!document.querySelector('#out')`); await ev(`document.querySelector('#out').click(); true`);
  await hasta(`!!document.querySelector('#cssi')`); await ev(`document.querySelector('#cssi').click(); true`);
  await hasta(`localStorage.getItem('cancionero.admin') === null`); igual(await claves('beta:cancionero.v:'), 0, 'beta: cerrar sesión limpia lo suyo');
  ok(await deAlpha() === antes, 'la beta no tocó nada de la alpha'); await ir('cancionero-beta/');
  // 4. Se instalan como dos apps.
  const man = async () => { const m = (await cdp('Page.getAppManifest', {}, S)).result; return [JSON.parse(m.data).name, new URL(m.url).pathname]; };
  igual(await man(), ['Cancionero β', '/cancionero-beta/manifest-beta.webmanifest'], 'beta: manifest'); igual(await ev(`[document.querySelector('link[rel="apple-touch-icon"]').getAttribute('href'), document.querySelector('meta[name="apple-mobile-web-app-title"]').content]`), ['icons/beta-apple.png', 'Cancionero β'], 'beta: iPhone');
  igual(await ev(`Promise.all(['icons/beta-192.png', 'icons/beta-512.png', 'icons/beta-maskable-512.png', 'icons/beta-apple.png'].map(u => fetch(u).then(r => r.blob()).then(createImageBitmap).then(b => b.width)))`), [192, 512, 512, 180], 'beta: íconos');
  igual(await appId(), 'fcd0bb2daf5fdde061eec5', 'beta: su app de notificaciones');
  // 5. Cachés: cada service worker borra solo las suyas.
  await hasta(`caches.keys().then(k => k.some(x => x.startsWith('beta-shell-')) && k.some(x => x.startsWith('shell-')))`, 20000); ok(true, '');
  await ir('cancionero/'); igual(await man(), ['Cancionero', '/cancionero/manifest.webmanifest'], 'alpha: manifest'); igual(await appId(), 'ef906ff9eaa98d9161eec5', 'alpha: la app de notificaciones de siempre'); ok(await ev(`!!localStorage.getItem('cancionero.admin')`), 'la alpha sigue con su sesión');
  // 6. v347: "X fue aprobada…" sale adentro solo de su app: con la alpha abierta, el de la beta no aparece y el de la alpha sí.
  await ir('cancionero-beta/'); await ir('cancionero/'); await ev(`window.__av = []; navigator.serviceWorker.addEventListener('message', e => { if (e.data?.aviso) __av.push(e.data.aviso); }); navigator.serviceWorker.startMessages(); true`);
  const manda = async app => { const t = (await cdp('Target.getTargets')).result.targetInfos.find(x => x.type === 'service_worker' && new URL(x.url).pathname === `/${app}/sw.js`); if (!t) throw new Error('sin service worker: ' + app);
    const W = (await cdp('Target.attachToTarget', { targetId: t.targetId, flatten: true })).result.sessionId; await cdp('Runtime.evaluate', { expression: `self.dispatchEvent(new PushEvent('push', { data: ${JSON.stringify(JSON.stringify({ data: { tipo: 'aprob', tag: 'x', title: 'Cancionero', body: 'de ' + app } }))} })); true` }, W); };
  await manda('cancionero-beta'); await pausa(800); await manda('cancionero'); await hasta(`__av.includes('de cancionero')`); igual(await ev('__av'), ['de cancionero'], 'el aviso de la beta no aparece en la alpha');
  // 7. Cada una pide siempre con su número, también en la primera carga, cuando todavía no hay service worker y lo lee de sw.js.
  igual([IBSI, PRUEBA].map(i => [...PIDEN[i] || []]), [[NUMA], [NUM]], 'cada app con su contador');
} catch (e) { fallas.push(String(e.stack || e)); }
await fin(); console.log(`alpha-beta: ${bien} bien, ${fallas.length} mal`); fallas.forEach(f => console.log('FALLA ' + f)); if (fallas.length) process.exit(1);
