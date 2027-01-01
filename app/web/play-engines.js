'use strict';
// The engines a bot of Play may think with (web/engines, made by scripts/build-versions.ts): every version of ours, each in a Web Worker of its
// own, fetched when it's first wanted. Only one is kept: another version's networks would only take up memory.
const PlayEngines = (() => {
  /** {id, worker, ready: Promise, asked: {resolve, reject, timer} | null, seen: [loaded, total], tell} */
  let on = null, list = null;

  const url = path => new URL('engines/' + path, document.baseURI).href;
  const offline = what => new Error(navigator.onLine === false ? `You’re offline, and ${what} hasn’t been loaded yet.` : `${what} couldn’t be loaded. Check your connection and try again.`);

  /** What is built, as in index.json (types.ts). */
  function index() {
    return list ||= fetch(url('index.json')).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(() => { list = null; throw offline('the list of engines'); });
  }
  /** Ends the engine and whatever it was asked. */
  function drop(e, why) {
    if (on === e) on = null;
    e.worker?.terminate();
    e.fail(why);
    clearTimeout(e.asked?.timer);
    e.asked?.reject(why);
    e.asked = null;
  }
  const stop = () => { if (on) drop(on, new Error('Stopped')); };

  function start(id) {
    const e = on = { id, worker: null, asked: null, seen: [0, 0], tell: null, fail: null, ready: null };
    e.ready = new Promise((resolve, reject) => {
      e.fail = reject;
      index().then(all => {
        if (on !== e) return;
        const about = all.find(x => x.id === id);
        if (!about) throw new Error(`There is no engine called ${id}.`);
        e.seen = [0, about.bytes];
        const w = e.worker = new Worker(url('worker.js'));
        w.onmessage = ({ data: d }) => {
          if (on !== e) return;
          if (d.op === 'progress') { e.seen = [d.loaded, d.total]; e.tell?.(...e.seen); }
          else if (d.op === 'loaded') { if (d.error) { console.warn(`${about.name}: ${d.error}`); drop(e, offline(about.name)); } else resolve(about); }
          else if (e.asked) { const { resolve: answer, timer } = e.asked; clearTimeout(timer); e.asked = null; answer(d); }
        };
        w.onerror = x => { x.preventDefault?.(); drop(e, x.message ? new Error(`${about.name} stopped: ${x.message}`) : offline(about.name)); };
        w.postMessage({ op: 'load', dir: about.dir });
      }).catch(x => drop(e, x));
    });
    e.ready.catch(() => {});   // told to whoever waits
    return e;
  }

  /** Gets an engine ready: onProgress(bytes so far, bytes in all) while it comes. Ends the one before, if it was another. */
  async function load(id, onProgress) {
    if (on && on.id !== id) stop();
    const e = on || start(id);
    if (onProgress) { e.tell = onProgress; if (e.seen[1]) onProgress(...e.seen); }
    try { return await e.ready; } finally { if (e.tell === onProgress) e.tell = null; }
  }

  /**
   * One question in the words of the Engine's worker (op 'best'); its reply, with `error` if it has no answer. A new question ends one that is
   * still being thought about ('Cancelled'), and stop() ends it too ('Stopped').
   */
  async function ask(id, msg) {
    if (on?.asked) drop(on, new Error('Cancelled'));
    await load(id);
    const e = on;
    if (e?.id !== id) throw new Error('Stopped');
    if (e.asked) drop(e, new Error('Cancelled'));
    if (on !== e) return ask(id, msg);
    return new Promise((resolve, reject) => {
      e.asked = { resolve, reject, timer: setTimeout(() => drop(e, new Error('It took too long.')), 60000 + 10 * (msg.ms || 1000)) };
      e.worker.postMessage({ id: Date.now(), ...msg, op: 'best' });
    });
  }
  return { ask, load, stop, index };
})();
