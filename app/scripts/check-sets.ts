// A strong simulated player checks what the quick one found (scripts/tune-sets.ts), in src/data/sets/<format>.json:
// check-sets.ts [format...] [--games 1000]. The quick player's favourites play again with a pilot as good as Tyranitar's best
// (games/src/bin/sets.rs, needs Rust), always with the Pokémon brought. How well the quick results predict the strong ones is
// learned over all versions, and each gain becomes the best guess from both. About an hour a format on four cores.
// Not part of the routine: for Reg M-D its picks won no more than the quick player's (docs/BENCHMARKS.md), so the app keeps
// those. To try it again, run it after tune-sets.ts and compare whole teams with games/src/bin/versions.rs before using the result.
import { execFileSync, spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import fs from 'node:fs';
import path from 'node:path';
import { SetFactory, exportTeam, makeRng } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';
import { regulationOf } from '../src/data/curated.ts';
import { USUAL, setKey, type TunedSet, type TunedSets } from '../src/data/tuned-sets.ts';
import { toID, type PokemonSet } from '../src/ps.ts';
import { fullSet, realLists } from './real-lists.ts';

const args = process.argv.slice(2), at = args.indexOf('--games'), GAMES = Number(at < 0 ? 1000 : args.splice(at, 2)[1]);
/** Games of each version in each round; versions checked for each Pokémon, how far behind the quick player may have them, and teams they play on. */
const ROUNDS = [GAMES, 2 * GAMES, 3 * GAMES], VERSIONS = 6, BEHIND = 0.02, HOMES = 40;
/** A version plays on while its best guess plus this many errors reaches the best one's. */
const HOPE = 1.5;
/** Four of six are brought: a set matters in two games of three. */
const BROUGHT = 4 / 6;
const formats = args.length ? args : ['gen9championsvgc2026regmd', 'gen9championsvgc2026regmc'];
const games = path.join(import.meta.dirname, '../games');
execFileSync('cargo', ['build', '--release', '--bin', 'sets'], { cwd: games, stdio: 'inherit' });

interface Version { x: TunedSet; paste: string; habit: number; q: number; parts: { won: number; error: number; n: number }[]; alive: boolean; gain: number; error: number }
interface Mon { name: string; base: string; homes: string; versions: Version[] }
const pooled = (v: Version) => { const w = v.parts.map(p => 1 / p.error ** 2), t = w.reduce((a, b) => a + b, 0); return { won: v.parts.reduce((s, p, i) => s + p.won * w[i], 0) / t, error: Math.sqrt(1 / t) }; };

/** What the strong player says of a version, from what the quick one said: a line through all of them, and what it leaves open. */
function relation(all: Version[]) {
  const y = all.map(pooled);
  let spread = 0.0001, from = 0, slope = 1;
  for (let k = 0; k < 20; k++) {
    const w = y.map(p => 1 / (p.error ** 2 + spread)), sum = (f: (i: number) => number) => w.reduce((t, x, i) => t + x * f(i), 0), n = sum(() => 1);
    const mx = sum(i => all[i].q) / n, my = sum(i => y[i].won) / n;
    slope = sum(i => (all[i].q - mx) * (y[i].won - my)) / Math.max(1e-9, sum(i => (all[i].q - mx) ** 2));
    from = my - slope * mx;
    spread = Math.max(1e-6, sum(i => (y[i].won - from - slope * all[i].q) ** 2 - y[i].error ** 2) / n);
  }
  return { from, slope, spread };
}

for (const format of formats) {
  const file = path.join(import.meta.dirname, '../src/data/sets', `${format}.json`), data: TunedSets = JSON.parse(fs.readFileSync(file, 'utf8'));
  const factory = new SetFactory(format, (await loadUsage(format))!), rng = makeRng(9), t0 = Date.now(), line = (sets: PokemonSet[]) => exportTeam(sets).replace(/\n/g, '\x01');
  const lists = (await realLists(format, factory)).teams, teams = lists.map(t => ({ names: t.sets.map(s => s.name), sets: t.sets.map(s => fullSet(factory, s)) }));
  const mons: Mon[] = [];
  for (const name of new Set(teams.flatMap(t => t.names))) {
    const known = data.pokemon[toID(name)];
    if (!known) continue;
    const base = factory.likelySet(name, factory.dex.species.get(name).isMega ? {} : { noMega: true }), usual = factory.usualness(name, base);
    if (setKey(base.item, base.moves) !== known.base) { console.warn(`  ${name}: its most common set changed, run tune-sets.ts first`); continue; }
    const versions = known.sets.map(x => {
      const set = factory.likelySet(name, { item: factory.dex.items.get(x.item).name, moves: x.moves, ability: x.ability, nature: x.nature });
      return { x, paste: line([set]), habit: USUAL / 6 * (factory.usualness(name, set) - usual), q: (x.quick || [x.gain])[0], parts: [], alive: false, gain: 0, error: 0 } as Version;
    }).sort((a, b) => b.q + b.habit - a.q - a.habit);
    versions.filter(v => v.q + v.habit > -BEHIND).slice(0, VERSIONS).forEach(v => { v.alive = true; });
    const homes = teams.filter(t => t.names.includes(name)).map(t => [rng(), t] as const).sort((a, b) => a[0] - b[0]).slice(0, HOMES).map(([, t]) => `${t.names.indexOf(name)}@${line(t.sets)}`).join('|');
    mons.push({ name, base: line([base]), homes, versions });
  }
  const last = new Date(`${lists.map(t => t.date).sort().at(-1)}T00:00:00Z`), asof = new Date(last.getTime() + 86_400_000).toISOString().slice(0, 10);
  let played = 0, fit = { from: 0, slope: 1, spread: 0 };
  for (const [round, blocks] of ROUNDS.entries()) {
    const going = mons.filter(m => m.versions.some(v => v.alive)), byName = new Map(going.map(m => [m.name, m]));
    console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(5)}s ${format} round ${round + 1}: ${going.reduce((t, m) => t + m.versions.filter(v => v.alive).length, 0)} versions of ${going.length} Pokémon, ${blocks} games each`);
    const child = spawn(path.join(games, 'target/release/sets'), [regulationOf(format)!, asof, String(round + 1)], { stdio: ['pipe', 'pipe', 'inherit'] });
    child.stdin.end(going.map(m => [m.name, blocks, [m.base, ...m.versions.filter(v => v.alive).map(v => v.paste)].join('|'), m.homes].join('\t')).join('\n') + '\n');
    for await (const l of createInterface({ input: child.stdout })) {
      const [name, n, , ...won] = l.split('\t'), alive = byName.get(name)!.versions.filter(v => v.alive);
      if (!+n) { console.warn(`  ${name}: can't be played`); alive.forEach(v => { v.alive = false; }); continue; }
      alive.forEach((v, i) => { const [w, e] = won[i].split(',').map(Number); v.parts.push({ won: w * BROUGHT, error: Math.max(e, 0.001) * BROUGHT, n: +n }); });
      played += +n * (alive.length + 1);
    }
    // Only the first round fits the line: later ones play the winners, which were partly lucky.
    if (!round) { fit = relation(mons.flatMap(m => m.versions).filter(v => v.parts.length)); console.log(`       strong = ${(fit.from * 100).toFixed(2)} + ${fit.slope.toFixed(2)} x quick, ${(Math.sqrt(fit.spread) * 100).toFixed(2)} left over`); }
    for (const m of mons) {
      for (const v of m.versions) {
        const p = 1 / fit.spread, s = v.parts.length ? pooled(v) : { won: 0, error: Infinity }, q = 1 / s.error ** 2;
        v.gain = ((fit.from + fit.slope * v.q) * p + s.won * q) / (p + q);
        v.error = Math.sqrt(1 / (p + q));
      }
      const best = Math.max(0, ...m.versions.map(v => v.gain + v.habit));
      for (const v of m.versions) v.alive &&= v.gain + v.habit + HOPE * v.error > best;
    }
  }
  for (const m of mons) {
    data.pokemon[toID(m.name)].sets = m.versions.map(({ x, gain, error, parts }) => ({ ...x, gain: +gain.toFixed(4), error: +error.toFixed(4), quick: x.quick || [x.gain, x.error] as [number, number], strong: parts.reduce((t, p) => t + p.n, 0) })).sort((a, b) => b.gain - a.gain);
    const top = [...m.versions].sort((a, b) => b.gain + b.habit - a.gain - a.habit)[0];
    if (top && top.gain + top.habit > 0) console.log(`  ${m.name}: ${setKey(top.x.item, top.x.moves)} ${(top.gain * 100).toFixed(1)}±${(top.error * 196).toFixed(1)}, quick ${(top.q * 100).toFixed(1)}`);
  }
  fs.writeFileSync(file, JSON.stringify(data));
  console.log(`${format}: ${mons.length} Pokémon checked, ${played} strong games, ${((Date.now() - t0) / 60_000).toFixed(0)} min; ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
process.exit(0);
