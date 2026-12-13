// Human Tech service worker: lets the app install on phones and open instantly.
// ERP data (/api, /ws) is never cached — it always comes live from the server.
// App files (HTML, JS, CSS, JSON) are always requested from the server first, so a delivered change
// shows on the next reload; the cache is only the offline fallback.
// Bump CACHE on every release so old caches are removed when the new worker activates.
const CACHE = 'Human Tech-v46';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/vendor/xlsx.full.min.js',
  '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isAppFile = p => p === '/' || /\.(html|js|css|json)$/.test(p);

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/ws')) return;

  // Pages and app code: network first, bypassing the browser's HTTP cache. Cache only when offline.
  if (req.mode === 'navigate' || isAppFile(url.pathname)) {
    e.respondWith(fetch(req, req.mode === 'navigate' ? undefined : { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(hit => hit || caches.match('/index.html'))));
    return;
  }

  // Icons, Excel library, manifest: serve from cache, refresh in the background.
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
