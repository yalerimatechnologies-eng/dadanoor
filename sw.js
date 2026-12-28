const CACHE = 'dn-v1798447986';
const CORE = ["./", "./index.html", "./super-administrator.html", "./manifest.json", "./manifest-admin.json", "./admin-flag.js", "./src/admin.js", "./src/app.js", "./src/appbanner.js", "./src/azkar.js", "./src/build.js", "./src/cloud.js", "./src/cloudUi.js", "./src/compass.js", "./src/dashboardViews.js", "./src/db.js", "./src/features.js", "./src/ftcatalog.js", "./src/fxkinds.js", "./src/i18n.js", "./src/icons.js", "./src/icons2.js", "./src/install.js", "./src/mfa.js", "./src/mushaf.js", "./src/notifCard.js", "./src/notify.js", "./src/pages.js", "./src/prayerEngine.js", "./src/quran2.js", "./src/report.js", "./src/schema.js", "./src/schema2.js", "./src/schema3.js", "./src/schema4.js", "./src/schema5.js", "./src/soundAndSync.js", "./src/theme.js", "./src/ui.js", "./public/dadanoor.png", "./public/favicon-round.png", "./public/favicon.png", "./public/icon-192.png", "./public/icon-512.png", "./public/icon-apple-180.png", "./public/icon-maskable-512.png", "./public/icon-round-192.png", "./public/icon-round-512.png", "./public/manifest.json", "./public/owner.jpg", "./public/owner.webp", "./public/audio/alaqsa.mp3", "./public/audio/fajr.mp3", "./public/audio/madina.mp3", "./public/audio/madina2.mp3", "./public/audio/makkah.mp3", "./public/audio/rajhi.mp3", "./public/audio/turkey.mp3", "./public/quran/mushaf.json", "./public/quran/quran.json", "./public/fonts/014e5e373bef.woff2", "./public/fonts/0bf419550c9f.woff2", "./public/fonts/107440cc5a61.woff2", "./public/fonts/202e96cd7287.woff2", "./public/fonts/24549491c43d.woff2", "./public/fonts/32745629cdb4.woff2", "./public/fonts/3d1202ebe613.woff2", "./public/fonts/5ed9bd83f2a7.woff2", "./public/fonts/64a948bf1bc3.woff2", "./public/fonts/7351dca7e2f2.woff2", "./public/fonts/843aa1a2636a.woff2", "./public/fonts/967a6925cf99.woff2", "./public/fonts/a41f80735481.woff2", "./public/fonts/a61a6b65c4fd.woff2", "./public/fonts/a6dca29ccd6c.woff2", "./public/fonts/b1be611c7b53.woff2", "./public/fonts/b2ed8126498d.woff2", "./public/fonts/b4bcd850fe32.woff2", "./public/fonts/c86e17b43231.woff2", "./public/fonts/quran-fonts.css", "./public/fonts/quran-fonts2.css", "./public/daily/hadith.json", "./public/azkar/hisn.json"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE && !['dn-flags', 'dn-quran', 'dn-fonts', 'dn-qaudio'].includes(x)).map(x => caches.delete(x)))).then(() => self.clients.claim()));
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
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open('dn-fonts').then(c => c.match(req).then(h => h || fetch(req).then(r => { c.put(req, r.clone()); return r; }).catch(() => h))));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/downloads/') === 0 || url.pathname.indexOf('download.html') >= 0) return;
  if (url.pathname.indexOf('/maintenance') === 0) return;
  if (url.pathname.endsWith('/version.json')) return;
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
  if (n.tag !== 'dn-status') return;
  e.waitUntil(dnPersistent().then(on => on ? self.registration.showNotification(n.title, {
    body: n.body, icon: n.icon || './public/dadanoor.png', badge: './public/dadanoor.png', image: n.image || undefined,
    tag: 'dn-status', silent: true, requireInteraction: true, renotify: false, data: n.data, timestamp: n.timestamp
  }) : null));
});

self.addEventListener('periodicsync', e => {
  if (e.tag !== 'dn-keepalive') return;
  e.waitUntil(self.registration.getNotifications({ tag: 'dn-status' }).then(list => {
    if (list.length) return null;
    return dnPersistent().then(on => on ? self.registration.showNotification('DADA NOOR', {
      body: 'Prayer times are active. Open the app to refresh your upcoming tasks.',
      icon: './public/dadanoor.png', badge: './public/dadanoor.png', tag: 'dn-status', silent: true, requireInteraction: true
    }) : null);
  }));
});

self.addEventListener('message', e => {
  if (e.data === 'refresh') e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))));
});
