// Service worker: guarda los archivos de la app para que funcione sin internet.
// IMPORTANTE para colaboradores: cuando cambies archivos, sube el número de VERSION
// para que los teléfonos descarguen la versión nueva.
const VERSION = 'uniagenda-v0.2.0';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './img/room.jpg',
  './js/app.js',
  './js/router.js',
  './js/store.js',
  './js/utils.js',
  './js/ui.js',
  './js/theme.js',
  './js/grades.js',
  './js/rewards.js',
  './js/queries.js',
  './js/notify.js',
  './js/celebrate.js',
  './js/timer.js',
  './js/pet/species.js',
  './js/pet/items.js',
  './js/pet/logic.js',
  './js/views/hoy.js',
  './js/views/pendientes.js',
  './js/views/horario.js',
  './js/views/notas.js',
  './js/views/examenes.js',
  './js/views/estudiar.js',
  './js/views/mascota.js',
  './js/views/ajustes.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero la copia guardada (rápido y sin internet); en segundo plano se actualiza.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req)
        .then((res) => { if (res.ok) cache.put(req, res.clone()); return res; })
        .catch(() => null);
      if (cached) { e.waitUntil(network); return cached; }
      const res = await network;
      if (res) return res;
      if (req.mode === 'navigate') return cache.match('./index.html');
      return new Response('Sin conexión', { status: 503 });
    })
  );
});

// Al tocar una notificación, abrir la app.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) if ('focus' in c) return c.focus();
      return self.clients.openWindow('./');
    })
  );
});
