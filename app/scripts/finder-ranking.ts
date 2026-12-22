// Replays ways of spending games on recorded tables (finder-games.ts): how good is the team each one ranks first?
// "loss" = true win rate of the best finalist minus that of the pick, in points, averaged over draws of the games.
import fs from 'node:fs';
import { race } from '../src/engine/race.ts';
const files = process.argv.slice(2), REPS = 400;
const rngOf = (s: number) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
type T = { n: number; O: number; G: number; v: number[][][]; truth: number[]; fit: number[] };
const load = (f: string): T => {
  const { rows, teams } = JSON.parse(fs.readFileSync(f, 'utf8'));
  const n = 1 + Math.max(...rows.map((r: any) => r.t)), O = 1 + Math.max(...rows.map((r: any) => r.o)), G = 1 + Math.max(...rows.map((r: any) => r.g));
  const v = Array.from({ length: n }, () => Array.from({ length: O }, () => new Array(G).fill(0.5)));
  for (const r of rows) if (!Number.isNaN(r.v) && r.v !== null) v[r.t][r.o][r.g] = r.v;
  const truth = v.map(x => 100 * x.flat().reduce((a, b) => a + b, 0) / (O * G));
  // Fitness by finalist: match on win rate (the result list is sorted).
  const fit = truth.map(w => teams.reduce((a: any, b: any) => Math.abs(b.w - w) < Math.abs(a.w - w) ? b : a).f);
  return { n, O, G, v, truth, fit };
};
const corr = (a: number[], b: number[]) => { const m = (x: number[]) => x.reduce((p, q) => p + q, 0) / x.length, ma = m(a), mb = m(b); return a.reduce((s, x, i) => s + (x - ma) * (b[i] - mb), 0) / Math.sqrt(a.reduce((s, x) => s + (x - ma) ** 2, 0) * b.reduce((s, x) => s + (x - mb) ** 2, 0)); };
for (const f of files) {
  const t = load(f), best = Math.max(...t.truth);
  console.log(`\n${f.split('/').pop()}: ${t.n} finalists, ${t.O} opponents x ${t.G} games; true win rates ${[...t.truth].sort((a, b) => b - a).map(x => x.toFixed(0)).join(' ')}; fitness correlation ${corr(t.truth, t.fit).toFixed(2)}`);
  const run = (name: string, top: number, plan: (play: (t: number, lo: number, hi: number) => number[], n: number) => { order: number[]; games: number }) => {
    let loss = 0, games = 0, right = 0;
    for (let rep = 0; rep < REPS; rep++) {
      const rnd = rngOf(rep + 1);
      // A fresh draw of game numbers per opponent, shared by all teams (the finder's games share seeds too).
      const draw = Array.from({ length: t.O }, () => Array.from({ length: t.G }, () => Math.floor(rnd() * t.G)));
      const { order, games: g } = plan((ti, lo, hi) => Array.from({ length: t.O }, (_, o) => Array.from({ length: hi - lo }, (__, k) => t.v[ti][o][draw[o][(lo + k) % t.G]])).flat(), Math.min(top, t.n));
      loss += best - t.truth[order[0]]; games += g; if (t.truth[order[0]] === best) right++;
    }
    console.log(`  ${name.padEnd(34)} ${String(Math.round(games / REPS)).padStart(5)} games  loss ${(loss / REPS).toFixed(1).padStart(5)}  picks the best ${(100 * right / REPS).toFixed(0)}%`);
  };
  const uniform = (per: number, w: number) => (play: any, n: number) => {
    const s = Array.from({ length: n }, (_, i) => { const x = play(i, 0, per); return 100 * x.reduce((a: number, b: number) => a + b, 0) / x.length + w * t.fit[i]; });
    return { order: s.map((_, i) => i).sort((a, b) => s[b] - s[a]), games: n * per * t.O };
  };
  for (const per of [1, 2, 4, 8]) run(`same for all, ${per} each`, 99, uniform(per, 20));
  for (const rounds of [[1, 1, 2, 4], [1, 2, 4, 8], [2, 2, 4, 8], [2, 3, 6, 12]]) run(`race ${rounds.join('+')}`, 99, (play, n) => {
    const r = race(n, rounds);
    let next = r.next(); let games = 0;
    while (!next.done) { const { teams, lo, hi } = next.value; games += teams.length * (hi - lo) * t.O; next = r.next(teams.map(i => play(i, lo, hi))); }
    return { order: next.value.map(x => x.i), games };
  });
}
