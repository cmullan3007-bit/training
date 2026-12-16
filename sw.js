// Offline-Cache: App-Dateien werden beim ersten Laden gespeichert.
// Bei jeder neuen App-Version VERSION erhöhen.
// cache: 'reload' beim Installieren, sonst landen evtl. alte Dateien aus dem Browser-Cache im neuen Speicher.
const VERSION = 'training-v4';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Erst Cache (sofort, auch offline), im Hintergrund aktualisieren, wenn Netz da ist.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.open(VERSION).then(async cache => {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      // no-cache: am Browser-Cache vorbei beim Server nachfragen, damit Updates sofort ankommen.
      const net = fetch(e.request, { cache: 'no-cache' })
        .then(res => { if (res && res.ok) cache.put(e.request, res.clone()); return res; })
        .catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      const res = await net;
      return res || (await cache.match('./index.html')) || new Response('Offline', { status: 503 });
    })
  );
});
