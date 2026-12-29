/* Ward Rounds — lets the app open with no internet.
   Online: always loads the newest version (and keeps a copy). Offline or very slow: uses the saved copy.
   Patient data is never here — it lives in the app's own storage on the phone. */
const CACHE = 'ward-rounds-app';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'index.html', 'icon.png']).catch(() => {})));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; });
    const timeout = new Promise(r => setTimeout(r, 4000, null));   // weak hospital Wi-Fi: don't wait forever
    try {
      const res = await Promise.race([net, timeout]);
      if (res) return res;
    } catch (_) {}
    const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await cache.match('./'));
    return hit || net;
  })());
});
