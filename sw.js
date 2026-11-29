const CACHE_NAME = 'dada-noor-v1';
self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).catch(() => caches.match('/index.html'))));
});
