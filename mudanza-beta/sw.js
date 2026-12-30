// Dirección vieja de la beta (SPEC §0, 30-12-2026). Reemplaza al sw.js de la app: entra al abrirla después de cerrarla del todo,
// borra las cachés de la beta y corta sus notificaciones (la beta nueva activa las suyas). Lo de la alpha, del mismo dominio, no se toca.
const VERSION = 'v353-mudanza';
self.addEventListener('message', e => { if (e.data === 'version') e.ports[0]?.postMessage(VERSION); if (e.data === 'grande') e.ports[0]?.postMessage(0); if (e.data === 'activar') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(Promise.all([
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('beta-')).map(k => caches.delete(k)))),
  self.registration.pushManager?.getSubscription().then(s => s && s.unsubscribe()).catch(() => {}),
])));
