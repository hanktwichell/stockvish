/*
 * Static web build only: lets the installed app work offline. Same-origin files are served from
 * the network when it answers and from the cache when it doesn't, except content-hashed chunks, the picture reader and
 * images, which never change and come from the cache first. Each build gets its own cache.
 */
const CACHE = 'stockvish-__BUILD_ID__';
/** The app shell, the engine and the default regulation's usage stats, cached on install. */
const PRECACHE = __PRECACHE__;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(PRECACHE).catch(() => { /* fill in as files are used instead */ });
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('stockvish-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const immutable = /\/chunks\/|\/img\/|\/ocr\//.test(url.pathname);
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (immutable) {
      const hit = await cache.match(req);
      if (hit) return hit;
    }
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
