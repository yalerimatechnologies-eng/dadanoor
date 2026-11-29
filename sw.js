const CACHE = 'dn-v2';
const CORE = ['./','./index.html','./manifest.json','./src/app.js','./src/db.js','./src/i18n.js','./src/prayerEngine.js','./src/soundAndSync.js','./src/dashboardViews.js','./src/notify.js','./src/styles.css','./public/dadanoor.png','./public/audio/makkah.mp3','./public/audio/madina.mp3','./public/audio/fajr.mp3','./public/audio/alaqsa.mp3'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function audioResponse(req) {
  const c = await caches.open(CACHE);
  let res = await c.match(req.url);
  if (!res) {
    res = await fetch(req.url);
    if (res.ok) c.put(req.url, res.clone());
  }
  const range = req.headers.get('range');
  if (!range || !res.ok) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d+)-(\d*)/.exec(range);
  if (!m) return res;
  const start = +m[1];
  const end = m[2] ? +m[2] : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + buf.byteLength,
      'Content-Length': String(end - start + 1)
    }
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/public/audio/')) {
    e.respondWith(audioResponse(req).catch(() => caches.match(req.url)));
    return;
  }
  e.respondWith(
    fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});

self.addEventListener('notificationclick', e => {
  if (e.notification.tag !== 'dn-status') e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow('./')));
});
