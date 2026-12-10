// Service worker de Plantari: permet obrir l'app sense connexió.
// Si canvies algun fitxer, puja el número de VERSION perquè el mòbil el torni a descarregar.
const VERSION = 'plantari-v3';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  // cache: 'reload' salta la memòria cau HTTP del navegador, així no es guarden fitxers antics
  e.waitUntil(
    caches.open(VERSION)
      .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const isPage = e.request.mode === 'navigate';
  e.respondWith(
    // Per a les pàgines s'ignora el ?query, perquè "index.html?x" també funcioni sense connexió
    caches.match(e.request, { ignoreSearch: isPage }).then(hit => {
      const net = fetch(e.request).then(res => {
        if (res && res.ok && new URL(e.request.url).origin === location.origin){
          const copy = res.clone();
          e.waitUntil(caches.open(VERSION).then(c => c.put(e.request, copy)));
        }
        return res;
      }).catch(() => {
        // Sense connexió i sense còpia: per a una pàgina, l'app; per a la resta, un error net
        if (hit) return hit;
        if (isPage) return caches.match('./').then(r => r || Response.error());
        return Response.error();
      });
      return hit || net;
    })
  );
});
