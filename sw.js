const CACHE = 'dn-v8';
const CORE = ['./','./index.html','./manifest.json','./src/app.js','./src/db.js','./src/i18n.js','./src/prayerEngine.js','./src/soundAndSync.js','./src/dashboardViews.js','./src/notify.js','./src/pages.js','./src/icons2.js','./src/cloud.js','./src/cloudUi.js','./src/icons.js','./src/install.js','./src/styles.css','./public/dadanoor.png','./public/audio/makkah.mp3','./public/audio/madina.mp3','./public/audio/fajr.mp3','./public/audio/alaqsa.mp3'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE && x !== 'dn-flags').map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

async function audioFast(req) {
  const c = await caches.open(CACHE);
  let res = await c.match(req.url, { ignoreSearch: true });
  if (!res) {
    res = await fetch(req.url);
    if (res.ok) c.put(req.url, res.clone());
  }
  const range = req.headers.get('range');
  if (!range || !res.ok) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d+)-(\d*)/.exec(range);
  if (!m) return new Response(buf, { status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(buf.byteLength), 'Accept-Ranges': 'bytes' } });
  const start = +m[1];
  const end = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + buf.byteLength,
      'Content-Length': String(end - start + 1)
    }
  });
}

async function staleWhileRevalidate(req, evt) {
  const c = await caches.open(CACHE);
  const cached = await c.match(req, { ignoreSearch: true });
  const net = fetch(req).then(res => {
    if (res && res.ok) c.put(req, res.clone());
    return res;
  }).catch(() => null);
  if (cached) { evt.waitUntil(net); return cached; }
  const res = await net;
  if (res) return res;
  const fb = await c.match('./index.html');
  return fb || new Response('Offline', { status: 503 });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/public/audio/')) {
    e.respondWith(audioFast(req).catch(() => caches.match(req.url, { ignoreSearch: true })));
    return;
  }
  e.respondWith(staleWhileRevalidate(req, e));
});

self.addEventListener('notificationclick', e => {
  const n = e.notification, action = e.action;
  if (n.tag !== 'dn-status') n.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    if (action === 'stop') { list.forEach(c => c.postMessage({ type: 'stop-adhan' })); return; }
    return list.length ? list[0].focus() : self.clients.openWindow('./');
  }));
});

async function dnPersistent() {
  try {
    const c = await caches.open('dn-flags');
    const r = await c.match(self.location.origin + '/dn-flag-persistent');
    return r ? (await r.text()) !== '0' : true;
  } catch (err) { return true; }
}

self.addEventListener('notificationclose', e => {
  const n = e.notification;
  if (n.tag === 'dn-status') {
    e.waitUntil(dnPersistent().then(on => on ? self.registration.showNotification(n.title, {
      body: n.body, icon: './public/dadanoor.png', badge: './public/dadanoor.png',
      tag: 'dn-status', silent: true, requireInteraction: true
    }) : null));
  }
});
