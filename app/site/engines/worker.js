'use strict';
// One version of our engines in a Web Worker (web/engines/worker.js), as PlayEngines starts it. A build is its module, its own harness and the files
// it reads, networks above all; what several versions have in common is in shared/, by the hash of its content.
//   {op: 'load', dir}       -> {op: 'progress', loaded, total}... {op: 'loaded'} | {op: 'loaded', error}
//   {op: 'best', id, log, request, ms, sheets, teams, top}   -> {op: 'best', id, choice, values, policy, value} | {op: 'best', id, error}, as the Engine's
// worker. It remembers a game while its log goes on from the last one asked about; from a log alone it starts without that.
{
  const enc = new TextEncoder(), dec = new TextDecoder();
  let B = null, module = null, files = new Map(), E = null, trouble = '', said = [], ms = 0, dice = 1, players = {}, games = new Map();

  /** A file, unpacked, telling how much has come. */
  async function get(url, got) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const parts = [];
    for (const r = res.body.getReader(); ;) { const {done, value} = await r.read(); if (done) break; parts.push(value); got?.(value.length); }
    // some servers unpack a .gz on the way
    const all = new Blob(parts), head = new Uint8Array(await all.slice(0, 2).arrayBuffer());
    return new Uint8Array(await (head[0] === 0x1f && head[1] === 0x8b ? new Response(all.stream().pipeThrough(new DecompressionStream('gzip'))) : all).arrayBuffer());
  }
  async function load(dir) {
    const build = JSON.parse(dec.decode(await get(`${dir}/build.json`)));
    let loaded = 0, told = 0;
    const got = n => { loaded += n; if (loaded - told > 50000 || loaded >= build.bytes) { told = loaded; self.postMessage({op: 'progress', loaded, total: build.bytes}); } };
    // paths in a build are from its own folder
    const [wasm, ...rest] = await Promise.all([build.wasm, ...build.scripts, ...Object.values(build.files)].map(f => get(`${dir}/${f}`, got)));
    files = new Map(Object.keys(build.files).map((name, i) => [name, rest[build.scripts.length + i]]));
    module = await WebAssembly.compile(wasm);
    B = build;
    for (const s of rest.slice(0, build.scripts.length)) (0, eval)(dec.decode(s));
  }
  const file = path => { for (const [name, b] of files) if (path.endsWith(name)) return b; };

  function put(b) { const p = E.web_alloc(b.length); new Uint8Array(E.memory.buffer, p, b.length).set(b); return p; }
  /** The engine's program, started. It keeps what it learned (networks read, positions seen) from one question to the next. */
  function start(env) {
    const read = (p, n) => dec.decode(new Uint8Array(E.memory.buffer, p, n).slice());
    E = new WebAssembly.Instance(module, {env: {now_ms: () => performance.now(), failed: (p, n) => { trouble = read(p, n); }, seed: () => dice}}).exports;
    const text = s => { const b = enc.encode(s); return [put(b), b.length]; };
    for (const [k, v] of Object.entries(env)) E.web_env(...text(k), ...text(String(v)));
    for (const [name, b] of files) if (!B.pageOnly.includes(name)) E.web_file(...text(name), put(b), b.length);
    E.web_start();
  }
  /** Tells the program one line; what it says back. */
  function line(s, env) {
    try {
      if (!E) start({...env, ...B.env, ...B.sheets[mode]?.env});
      // the harness's time is the ladder's: this question has its own
      const b = enc.encode(s.replace(/ movetime \d+/, ` movetime ${ms}`)), p = put(b), at = E.web_line(p, b.length);
      const out = dec.decode(new Uint8Array(E.memory.buffer, at, E.web_out_len()).slice());
      E.web_free(p, b.length);
      const l = out.split('\n').filter(Boolean);
      said.push(...l);
      return l;
    } catch (e) { E = null; players = {}; games.clear(); trouble ||= String(e?.message || e); throw e; }
  }
  self.PlayHost = {file, line};

  let mode = 'open';
  /** The game a question is from: the one before if its log goes on, else a new one, which the harness reads from the start. */
  function gameOf(d, req) {
    const {Teams} = self.PlayHarness, side = req.side.id, foe = side === 'p1' ? 'p2' : 'p1', lines = String(d.log || '').split('\n');
    const texts = d.teams || [], sets = t => t ? Teams.import(t) : null;
    let oppSheet = null;
    if (d.sheets !== 'closed') {
      oppSheet = sets(texts[side === 'p1' ? 1 : 0]);
      const l = !oppSheet?.length && lines.find(x => x.startsWith(`|showteam|${foe}|`));
      if (l) oppSheet = Teams.unpack(l.slice(`|showteam|${foe}|`.length));
    }
    const now = oppSheet?.length ? 'open' : 'closed';
    if (!B.sheets[now]) throw new Error(`${B.name} doesn't play with ${now} team sheets`);
    if (now !== mode) { mode = now; E = null; players = {}; games.clear(); }   // other settings
    const key = JSON.stringify([side, texts, now]), was = games.get(key);
    while (lines.length && !lines.at(-1)) lines.pop();
    if (was && was.lines.length <= lines.length && was.lines.every((l, i) => l === lines[i])) { was.lines.push(...lines.slice(was.lines.length)); return was; }
    let team = sets(texts[side === 'p1' ? 0 : 1]);
    if (!team?.length) team = req.side.pokemon.map(p => ({name: p.ident.slice(p.ident.indexOf(': ') + 2), species: p.details.split(', ')[0], item: p.item || '', ability: p.ability || p.baseAbility || '', moves: p.moves, nature: '', evs: {}}));
    const g = {lines, ctx: {side, sideIndex: side === 'p1' ? 0 : 1, format: 'gen9championsvgc2026regmd', team, oppSheet, memo: {}, error: null, log: () => g.lines}};
    games = new Map([[key, g]]);
    return g;
  }
  async function best(d) {
    const req = typeof d.request === 'string' ? JSON.parse(d.request) : d.request;
    if (!req?.side || req.wait) throw new Error('no request');
    const g = gameOf(d, req);
    ms = Math.max(20, Math.round(d.ms || 1000)); said = []; trouble = ''; dice = (d.seed || 1) >>> 0;
    const player = players[mode] ||= self.PlayHarness.fromSpec(B.sheets[mode].spec), before = player.stats.fallbacks;
    const choice = await player.choose(req, g.ctx).catch(e => { throw new Error(trouble || player.stats.lastError || e.message); });
    // where its engine had no answer the harness's simple player gives one, as on the ladder; the page is told
    const fell = player.stats.fallbacks > before, find = re => { for (const l of said) { const m = re.exec(l); if (m) return m[1]; } };
    if (fell && !find(/^bestmove (.*)/)) throw new Error(trouble || player.stats.lastError || 'the engine had no answer');
    const list = (s, f) => { try { return JSON.parse(s || '[]').map(f); } catch { return []; } }, v = find(/^info (?:sims|playouts|worlds) .*?\bvalue (-?[\d.]+)/);
    const policy = list(find(/^policy (.*)/), x => [x.choice, x.p]).sort((a, b) => b[1] - a[1]);
    const values = list(find(/^info values (.*)/), x => x).sort((a, b) => b[1] - a[1]).slice(0, d.top || 10);
    return {op: 'best', id: d.id, sheets: mode, choice, policy: policy.length ? policy : [[choice, 1]], values, ...(v === undefined ? {} : {value: +v}), ...(policy.length || req.teamPreview ? {} : {forced: true}), ...(fell ? {fallback: player.stats.lastError || 'not a legal answer'} : {}), info: said.filter(l => /^info (?!values)/.test(l)).map(l => l.slice(5))};
  }
  let chain = Promise.resolve();
  self.onmessage = e => { const d = e.data; chain = chain.then(async () => {
    try {
      if (d.op === 'load') { await load(d.dir); self.postMessage({op: 'loaded', id: d.id}); } else if (d.op === 'best') self.postMessage(await best(d));
    } catch (err) { self.postMessage({op: d.op === 'load' ? 'loaded' : d.op, id: d.id, error: String(err?.message || err)}); }
  }); };
}
