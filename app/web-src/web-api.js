/*
 * Static web build only: answers app.js's api() calls from an in-browser worker instead of the
 * local server. Loaded before app.js.
 */
(() => {
  const worker = new Worker(new URL('api-worker.js', document.baseURI), { type: 'module' });
  const waiting = new Map();
  let next = 1;
  worker.onmessage = e => {
    const { id, status, body } = e.data;
    const w = waiting.get(id);
    waiting.delete(id);
    if (w) w.resolve({ status, body });
  };
  worker.onerror = e => {
    for (const w of waiting.values()) w.reject(new Error(e.message || 'The engine failed to load.'));
    waiting.clear();
  };
  // Offline use once loaded (web-src/sw.js). Not on the local server, where there's no sw.js.
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* private mode etc.: works online only */ });
  }
  window.stockvishApi = (path, body) => new Promise((resolve, reject) => {
    const id = next++;
    waiting.set(id, { resolve, reject });
    worker.postMessage({ id, method: body === undefined ? 'GET' : 'POST', path, body });
  });
})();
