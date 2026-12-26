/*
 * Static web build only: lets the installed app work offline. Same-origin files are served from
 * the network when it answers and from the cache when it doesn't, except content-hashed chunks, the picture reader and
 * images, which never change and come from the cache first. Each build gets its own cache.
 */
const CACHE = 'stockvish-4f68a1053a2d';
/** The app shell, the engine and the default regulation's usage stats, cached on install. */
const PRECACHE = ["./","LICENSES.txt","api-worker.js","app.js","battle-image.js","brand.css","chunks/chunk-4ANK3OSP.js","chunks/chunk-7GDV6WPC.js","chunks/chunk-DZD2INJP.js","chunks/chunk-EI7DC47E.js","chunks/chunk-FJJU3UZP.js","chunks/chunk-IA5IBKKD.js","chunks/chunk-L4W3TENU.js","chunks/chunk-NZWJMM7J.js","chunks/chunk-PPN4P56W.js","chunks/chunk-STQJJ7XR.js","chunks/grades-WADT5D3G.js","chunks/match-points-5UF67T5U.js","chunks/sets-CX3H2YS4.js","chunks/team-image-R6JNXFH7.js","chunks/watch-NN2VZR6C.js","coach.js","data/curated/gen9championsvgc2026regmd.json","data/usage/gen9championsvgc2026regmd.json","fair.js","fonts/OFL-besley.txt","fonts/OFL-source-sans-3.txt","fonts/besley.woff2","fonts/source-sans-3.woff2","games.wasm","img/dracovish-pixel.png","img/dracovish.png","img/icon-1024.png","img/icon-16.png","img/icon-180.png","img/icon-192.png","img/icon-32.png","img/icon-512.png","manifest.webmanifest","match.js","meta.js","meta.json","picture.js","points.js","sim-worker.js","style.css","team-image.js","watch-coach.js","watch-fix.js","watch.js","web-api.js"];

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
