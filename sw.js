// Service worker: la app abre con los archivos guardados en el teléfono, sin esperar a la red (29-11-2026); los .json,
// red primero y caché si no hay conexión. Una versión nueva llega con un sw.js nuevo (VERSION): se instala con los
// archivos frescos del servidor y espera: toma el control en la próxima apertura o al tocar "Actualizar" en el aviso (js/app.js).
// Beta v351: la alpha y la beta son dos apps, cada una con su contador; se sube solo el de la que se publica (CLAUDE.md, "Versiones").
// La de la beta va primero y las dos con esta forma: así las lee la app cuando no hay service worker, también las anteriores a esta.
let VERSION = 'v362-2027-01-01';   // beta (y cualquier copia de prueba)
if (self.registration.scope.includes('/cancionero/')) VERSION = 'v353-2027-01-01';   // alpha
// v349: número de la última versión GRANDE de cada app (0: ninguna todavía). Quien usa una anterior ve "Hay una nueva versión disponible";
// las demás son chicas: sin cartel, se aplican solas al abrir (en los primeros 20 s, si no hay nada a medio hacer) o en la apertura siguiente. Reglas: CLAUDE.md, "Versiones".
// La de la alpha la decide el Dueño.
const GRANDES = { beta: 0, alpha: 0 };
// La copia de prueba (alabanza-ibsi.github.io/cancionero-prueba/) comparte el dominio con la app real: sus cachés llevan
// otro nombre, así ninguna de las dos borra ni lee las de la otra.
// Pase a estable: la beta (…/cancionero-beta/), igual.
const BETA = self.registration.scope.includes('/cancionero-beta/'), PFX = BETA ? 'beta-' : self.registration.scope.includes('/cancionero-prueba/') ? 'prueba-' : '';
const SHELL = `${PFX}shell-${VERSION}`, DATA = PFX + 'data-v1', FONTS = PFX + 'fonts-v1';
const FILES = ['./', 'index.html', 'privacidad.html', 'css/app.css', 'css/temas.css', 'js/app.js', 'js/music.js', 'js/songs.js', 'js/texto.js', 'js/grupos.js', 'js/datasource.js', 'js/demo.js', 'js/apidatasource.js', 'js/config.js', 'js/vista-tema.js', 'js/pegar.js', 'js/limpiar.js', 'js/prefijo.js', 'js/acordes.js', 'js/medidor.js', 'js/acordes-guitarra.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'data/songs.json'].concat(BETA ? ['manifest-beta.webmanifest', 'icons/beta.svg', 'icons/beta-192.png', 'icons/beta-512.png', 'icons/beta-apple.png'] : []);
const ICONO = BETA ? 'icons/beta-192.png' : 'icons/icon-192.png';

// Ajustes pregunta qué versión está cargada (se muestra chica al final).
self.addEventListener('message', e => { if (e.data === 'version') e.ports[0]?.postMessage(VERSION); if (e.data === 'grande') e.ports[0]?.postMessage(BETA ? GRANDES.beta : GRANDES.alpha); if (e.data === 'activar') self.skipWaiting(); });

self.addEventListener('install', e => {
  // cache: 'reload': los archivos de la versión nueva vienen del servidor, no de la caché HTTP del navegador.
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(destrabarViejo));
});
// v247: una instalación anterior a la v224 no sabe pedir "activar" (su Actualizar solo busca la versión nueva): la nueva
// quedaba esperando mientras la app siguiera abierta. Se le pregunta la versión al sw que está activo (todas desde la
// v200 contestan; sin respuesta, es más vieja); si es anterior a la v224, la nueva se activa sin esperar y la página vieja
// se recarga sola con su propio "controllerchange", después de terminar sus guardados (colaGuardar). Desde la v224, igual
// que siempre: espera al aviso y "Actualizar".
const numVersion = v => +((/^v(\d+)/.exec(v || '') || [])[1] || 0);
const versionActiva = () => new Promise(ok => {
  const a = self.registration.active; if (!a) return ok(null);
  const ch = new MessageChannel(), t = setTimeout(() => ok(''), 2000);
  ch.port1.onmessage = e => { clearTimeout(t); ok(String(e.data || '')); };
  a.postMessage('version', [ch.port2]);
});
const destrabarViejo = async () => { const v = await versionActiva(); if (v !== null && numVersion(v) < 224) self.skipWaiting(); };
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PFX + 'shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const networkFirst = async (req, cacheName) => {
  const c = await caches.open(cacheName);
  // no-cache: revalida siempre con el servidor (evita los 10 min de caché de GitHub Pages)
  try { const r = await fetch(req, { cache: 'no-cache' }); if (r.ok) c.put(req, r.clone()); return r; }
  catch (e) { return (await c.match(req)) || (await caches.match(req)) || Response.error(); }
};
// La app: lo guardado de esta versión; si falta (un archivo nuevo), red. Al abrir la app (navegación) vale cualquier
// "?…" de la dirección (por ejemplo ?c=<iglesia>): la página es la misma.
const cacheFirst = async req => {
  const c = await caches.open(SHELL), hit = await c.match(req, { ignoreSearch: req.mode === 'navigate' });
  return hit || networkFirst(req, SHELL);
};
const staleWhileRevalidate = async (req, cacheName) => {
  const c = await caches.open(cacheName), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
  return hit || net;
};

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return e.respondWith(staleWhileRevalidate(e.request, FONTS));
  if (url.origin !== location.origin) return;
  if (url.pathname.endsWith('.json')) return e.respondWith(networkFirst(e.request, DATA));
  e.respondWith(cacheFirst(e.request));
});

// Notificaciones (fase 5, v185): el motor manda por Firebase { rid, title, body }; acá se muestra y, al tocarla, abre la reunión.
// Revisiones (v260): UNA notificación que se va actualizando ("Para revisar: 8 cambios"); al expandirla, una línea por
// acción, las más nuevas arriba. Suena/vibra con cada una (renotify). Se limpia al tocarla o al abrir Revisiones.
const REV_MAX = 30;
function juntarRev(prev, linea) {
  const total = ((prev && prev.total) || 0) + 1, lineas = [linea].concat((prev && prev.lineas) || []).slice(0, REV_MAX);
  return { total, lineas, title: 'Para revisar: ' + total + (total === 1 ? ' cambio' : ' cambios'),
    body: lineas.join('\n') + (total > lineas.length ? '\n…y ' + (total - lineas.length) + ' más' : '') };
}
// v332: lo que hizo un Administrador (le llega al Dueño y a los demás Administradores, v333), en otra que también se junta: "Ana cargó 2 canciones". Dos cambios en la
// misma canción cuentan una. Si hay de más de un tipo, "Ana: 3 cambios"; de más de una persona, "Administradores: 3 cambios".
function juntarAdm(prev, d) {
  const p = prev || { q: [], v: [], c: [] }, mas = (L, x) => L.includes(x) ? L : L.concat(x), r = juntarRev(prev, d.body || '');
  const q = mas(p.q, d.quien || 'Alguien'), v = mas(p.v, { cargo: 'cargó', borro: 'borró' }[d.que] || 'corrigió'), c = mas(p.c, d.cancion || d.body || '');
  return Object.assign(r, { q, v, c, title: q.length > 1 ? 'Administradores: ' + r.total + ' cambios' : v.length > 1 ? q[0] + ': ' + r.total + ' cambios'
    : q[0] + ' ' + v[0] + ' ' + c.length + (c.length === 1 ? ' canción' : ' canciones') });
}
async function mostrarJunta(tag, junta) {   // tag: 'rev' o 'adm'
  const [n] = await self.registration.getNotifications({ tag });
  const { title, body, ...data } = junta(n && n.data);
  await self.registration.showNotification(title, { body, tag, renotify: true, icon: ICONO, badge: ICONO, data: { ...data, junta: tag } });
}
self.addEventListener('push', e => {
  let j = {}; try { j = e.data ? e.data.json() : {}; } catch (x) {}
  const d = j.data || j;
  if (d.tipo === 'rev') return e.waitUntil(mostrarJunta('rev', p => juntarRev(p, d.body || '')));
  if (d.tipo === 'adm') return e.waitUntil(mostrarJunta('adm', p => juntarAdm(p, d)));
  // v281: "X se unió" (tipo union): una notificación por persona, no se pisan entre sí.
  const entera = t => String(t || '').replace(/(\d)-(?=\d)/g, '$1\u2011');   // v301: guion que no corta, así la fecha no se parte
  const sale = self.registration.showNotification(entera(d.title) || 'Cancionero', { body: entera(d.body), tag: d.tag || (d.tipo === 'union' ? 'u-' + (d.body || '') : 'r-' + (d.rid || '')), renotify: true,
    icon: ICONO, badge: ICONO, data: { rid: d.rid || '', banda: d.tipo === 'union' && !!d.rid } });   // v282: "se unió y quedó en la banda" abre la banda
  // v336: "X fue aprobada…": con la app abierta, también adentro. Solo en las ventanas de esta app: la alpha y la beta comparten dominio (v347).
  const dentro = d.tipo === 'aprob' && clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => L.filter(c => c.url.startsWith(self.registration.scope)).forEach(c => c.postMessage({ aviso: d.body })));
  e.waitUntil(Promise.all([sale, dentro]));
});
// Al tocarla (v187): con la app abierta o en segundo plano, se la trae al frente y se le pide que vaya a la reunión
// (sin recargar); con la app cerrada, se abre con "?r=<reunión>", que el arranque respeta en vez de ir a Inicio.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const junta = e.notification.data?.junta || (e.notification.data?.rev && 'rev');   // rev: una que quedó de antes de v332
  if (junta) return e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async L => {
    const c = L.find(x => x.url.startsWith(self.registration.scope));
    if (!c) return clients.openWindow(self.registration.scope + '?v=' + junta);
    try { await c.focus(); } catch (x) {}
    c.postMessage(junta === 'adm' ? { abrirAvisos: true } : { abrirRevisiones: true });
  }));
  const rid = e.notification.data?.rid || '', bnd = !!e.notification.data?.banda, url = self.registration.scope + (rid ? '?r=' + encodeURIComponent(rid) + (bnd ? '&b=1' : '') : '');
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async L => {
    const c = L.find(x => x.url.startsWith(self.registration.scope));
    if (!c) return clients.openWindow(url);
    try { await c.focus(); } catch (x) {}
    if (rid) c.postMessage({ abrirReunion: rid, banda: bnd });
  }));
});
