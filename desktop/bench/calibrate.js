#!/usr/bin/env node
'use strict';
// Is the engine's win chance right? Searches ladder positions with one or more engine binaries and scores the win
// chance against how the game ended.
//
//   node desktop/bench/calibrate.js POSITIONS.jsonl [--ms 300] [--n N] [--only repeat-protect|unburden]
//        [--jobs 3] ENGINE [ENGINE...]
//
// repeat-protect: an opponent used Protect last turn and has at most two Pokémon left.
// unburden: a Pokémon on the field has Unburden and lost its item since it came in (needs a harness that sends
// `itemlost`: positions.js with VGC_ENGINE_DIR).
const {Engine, readPositions} = require('./proto');
const live = s => s.pokemon.filter(m => !m.fainted && m.active !== null && m.active !== undefined);
const ONLY = {
  'repeat-protect': r => {
    const o = r.state.sides[1 - r.state.side];
    return o.pokemon.filter(m => m.fainted).length >= 2 && live(o).some(m => m.volatiles.includes('protect_count:1'));
  },
  unburden: r => r.state.sides.some(s => live(s).some(m => m.volatiles.includes('itemlost') &&
    (m.ability === 'unburden' || (!m.ability && (m.sets || []).some(x => x.ability === 'unburden'))))),
};
async function main() {
  const a = process.argv.slice(2);
  const opt = (k, d) => { const i = a.indexOf(k); if (i < 0) return d; const v = a[i + 1]; a.splice(i, 2); return v; };
  const ms = +opt('--ms', 300), n = +opt('--n', 0), jobs = +opt('--jobs', 3), only = opt('--only', null);
  const [file, ...bins] = a;
  const pos = readPositions(file, n, only ? ONLY[only] : undefined);
  const val = bins.map(() => new Array(pos.length).fill(null));
  let next = 0;
  await Promise.all(Array.from({length: jobs}, async () => {
    const es = bins.map(b => new Engine(b));
    for (let i; (i = next++) < pos.length;) for (let k = 0; k < es.length; k++) val[k][i] = (await es[k].go(pos[i].state, {ms})).value;
    es.forEach(e => e.close());
  }));
  const keep = pos.map((_, i) => i).filter(i => val.every(v => v[i] !== null));
  const y = i => pos[i].result === 'win' ? 1 : 0;
  const ll = (v, i) => { const p = Math.min(0.99, Math.max(0.01, v[i])); return -Math.log(y(i) ? p : 1 - p); };
  const mean = f => keep.reduce((s, i) => s + f(i), 0) / keep.length;
  console.log(`${keep.length} positions from ${new Set(keep.map(i => pos[i].room)).size} games, won ${(100 * mean(y)).toFixed(1)}%, ${ms} ms`);
  bins.forEach((b, k) => {
    const sure = keep.filter(i => val[k][i] >= 0.97);
    let line = `${b}: mean win chance ${(100 * mean(i => val[k][i])).toFixed(1)}%  log loss ${mean(i => ll(val[k], i)).toFixed(4)}` +
      `  sure of a win (97%+): ${sure.length}, lost ${sure.filter(i => !y(i)).length}`;
    if (k) {
      // games, not positions, are independent: the interval is over per-game sums
      const g = new Map();
      for (const i of keep) g.set(pos[i].room, (g.get(pos[i].room) || 0) + ll(val[k], i) - ll(val[0], i));
      const t = [...g.values()].reduce((s, x) => s + x, 0);
      const h = 1.96 * Math.sqrt([...g.values()].reduce((s, x) => s + x * x, 0));
      line += `  against the first ${(t / keep.length).toFixed(4)} [${((t - h) / keep.length).toFixed(4)}, ${((t + h) / keep.length).toFixed(4)}]`;
    }
    console.log(line);
  });
}
main().catch(e => { console.error(e); process.exit(1); });
