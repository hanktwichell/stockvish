/*
 * Static web build only: lets the installed app work offline. Same-origin files are served from
 * the network when it answers and from the cache when it doesn't, except content-hashed chunks, the picture reader and
 * images, which never change and come from the cache first. Each build gets its own cache.
 */
const CACHE = 'stockvish-ba2f3fe2933a';
/** The app shell, the engine and the default regulation's usage stats, cached on install. */
const PRECACHE = ["./","LICENSES.txt","api-worker.js","app.js","battle-image.js","brand.css","chunks/chunk-2ONMTPBJ.js","chunks/chunk-3LJQ6XWU.js","chunks/chunk-F7AE37OA.js","chunks/chunk-ITB2VT7U.js","chunks/chunk-JIIJBTAH.js","chunks/chunk-O5JLSRWA.js","chunks/chunk-OV2HEA7U.js","chunks/chunk-QDBCC3FO.js","chunks/chunk-RACQWTM6.js","chunks/chunk-TF3SRM7X.js","chunks/chunk-XSPFMIHA.js","chunks/chunk-XWTGRBLW.js","chunks/empty-2MLLVYCI.js","chunks/grades-MTNNBOUT.js","chunks/match-points-TIWFL22N.js","chunks/ratings-YAYXTREW.js","chunks/sets-UUTJEAXS.js","chunks/team-image-OUTH3COV.js","chunks/watch-G73M7PTD.js","coach.js","data/curated/gen9championsvgc2026regmd.json","data/usage/gen9championsvgc2026regmd.json","fair.js","fonts/OFL-besley.txt","fonts/OFL-source-sans-3.txt","fonts/besley.woff2","fonts/source-sans-3.woff2","games.wasm","guide.js","img/bots/adaeze.svg","img/bots/amaru.svg","img/bots/bao.svg","img/bots/dario.svg","img/bots/ekow.svg","img/bots/engine-dragonite.svg","img/bots/engine-metagross.svg","img/bots/engine-salamence.svg","img/bots/engine-tyranitar.svg","img/bots/ilse.svg","img/bots/jun.svg","img/bots/marisol.svg","img/bots/minh.svg","img/bots/morwenna.svg","img/bots/nanda.svg","img/bots/nilo.svg","img/bots/pip.svg","img/bots/priya.svg","img/bots/rafa.svg","img/bots/sigrun.svg","img/bots/solveig.svg","img/bots/stig.svg","img/bots/tilda.svg","img/bots/tomasz.svg","img/bots/tunde.svg","img/bots/wen.svg","img/bots/zdenka.svg","img/bots/zuri.svg","img/dracovish-pixel.png","img/dracovish.png","img/icon-1024.png","img/icon-16.png","img/icon-180.png","img/icon-192.png","img/icon-32.png","img/icon-512.png","manifest.webmanifest","match.js","meta.js","meta.json","picture.js","play-engines.js","play.css","play.js","points.js","sim-worker.js","style.css","team-image.js","watch-coach.js","watch-fix.js","watch.js","web-api.js"];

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
