/*
 * Static web build only: answers app.js's api() calls from an in-browser worker instead of the
 * local server. Loaded before app.js.
 *
 * While a new version goes up, a visitor can get some files of it and miss others for a minute, or have an old script
 * from the browser's cache whose parts are gone. The worker then fails to load, so it's fetched afresh and tried again.
 */
(() => {
  /** Seconds before each new try. */
  const WAITS = [2, 4, 8, 15, 15, 15, 15];
  const waiting = new Map();
  let next = 1, tries = 0, worker, up = false, off = false;
  const giveUp = message => {
    for (const w of waiting.values()) w.reject(new Error(message));
    waiting.clear();
  };
  const note = text => {
    let el = document.querySelector('#updating');
    if (!text) return el?.remove();
    if (!el) { el = document.createElement('div'); el.id = 'updating'; el.className = 'card'; el.setAttribute('role', 'status'); document.querySelector('main')?.prepend(el); }
    el.textContent = text;
  };

  function start() {
    worker = new Worker(new URL('api-worker.js', document.baseURI), { type: 'module' });
    worker.onmessage = e => {
      if (!up) { up = true; note(''); }
      const { id, status, body } = e.data;
      const w = waiting.get(id);
      waiting.delete(id);
      if (w) w.resolve({ status, body });
    };
    worker.onerror = e => {
      // A script that didn't load has no message; one that broke has.
      if (up || e.message) return giveUp(e.message || 'The engine failed to load.');
      if (tries < WAITS.length && navigator.onLine) return void again();
      off = true; note('');
      giveUp("Stockvish couldn't finish loading. Check your connection, then reload the page.");
    };
    for (const w of waiting.values()) worker.postMessage(w.message);
  }
  async function again() {
    worker.terminate();
    if (tries) note('Stockvish was just updated. Waiting for the last files…');
    await new Promise(r => setTimeout(r, WAITS[tries++] * 1000));
    await refresh('api-worker.js', new Set()).catch(() => { /* the next try tells */ });
    start();
  }
  /** Replaces what the browser remembers of a script and the ones it imports: the worker itself always, the rest if missing. */
  async function refresh(file, seen) {
    const url = new URL(file, document.baseURI).href;
    if (seen.has(url)) return;
    seen.add(url);
    let res = seen.size > 1 && await fetch(url);
    if (!res?.ok) res = await fetch(url, { cache: 'reload' });
    if (!res.ok) return;
    const parts = [...(await res.text()).matchAll(/(?:from|import)\s*"(\.\/[\w./-]+\.js)"/g)].map(m => new URL(m[1], url).href);
    await Promise.all(parts.map(p => refresh(p, seen)));
  }

  start();
  // Offline use once loaded (web-src/sw.js). Not on the local server, where there's no sw.js.
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* private mode etc.: works online only */ });
  }
  window.stockvishApi = (path, body) => new Promise((resolve, reject) => {
    if (off) return reject(new Error("Stockvish couldn't finish loading. Reload the page."));
    const id = next++, message = { id, method: body === undefined ? 'GET' : 'POST', path, body };
    waiting.set(id, { resolve, reject, message });
    worker.postMessage(message);
  });
})();
