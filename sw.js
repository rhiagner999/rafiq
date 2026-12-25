/* Rafiq is shut down (Dec 2026). This worker replaces the old app worker:
   it deletes every cache and unregisters itself, so no device keeps serving
   the old platform from disk. */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map(function (k) { return caches.delete(k); }));
    } catch (e) {}
    try { await self.registration.unregister(); } catch (e) {}
    try {
      const clients = await self.clients.matchAll({ type: 'window' });
      clients.forEach(function (c) { c.navigate(c.url).catch(function () {}); });
    } catch (e) {}
  })());
});
