// Measures how much better or worse each Pokémon does with the other sets people run on it, into src/data/sets/<format>.json
// for the Team Finder: tune-sets.ts [format...]. Every version plays the same quick games (same luck), in real tournament
// teams with that Pokémon against real tournament teams. The promising ones play the most. About ten minutes a format;
// run it after fetch-lists.ts, then rebuild the site.
import fs from 'node:fs';
import path from 'node:path';
import { SetFactory, exportTeam, makeRng } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';
import { USUAL, setKey, type TunedSets } from '../src/data/tuned-sets.ts';
import { getPool } from '../src/engine/pool.ts';
import { loadFastGames } from '../src/engine/games-file.ts';
import type { MatchItem } from '../src/engine/fast-games.ts';
import { toID, type PokemonSet } from '../src/ps.ts';
import { fullSet, realLists } from './real-lists.ts';

// Games of each version after each round; a version goes on while its best guess plus two errors beats the usual set.
const ROUNDS = [400, 1600, 5000], CONTEXTS = 40, LISTS = 12;
const formats = process.argv.slice(2);
if (!formats.length) formats.push('gen9championsvgc2026regmd', 'gen9championsvgc2026regmc');
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / (v.length || 1);

for (const format of formats) {
  const factory = new SetFactory(format, (await loadUsage(format))!), games = await loadFastGames(), rng = makeRng(7), t0 = Date.now();
  const teams = (await realLists(format, factory)).teams.map(t => ({ names: t.sets.map(s => s.name), sets: t.sets.map(s => fullSet(factory, s)) })).filter(t => games.team(exportTeam(t.sets)) >= 0);
  const pastes = teams.map(t => exportTeam(t.sets)), counts = new Map<string, number>();
  for (const t of teams) for (const n of t.names) counts.set(n, (counts.get(n) || 0) + 1);
  const out: TunedSets = { teams: teams.length, games: 0, pokemon: {} };
  const measured: { name: string; base: string; sets: { set: PokemonSet; mean: number; error: number; n: number; usual: number }[] }[] = [];
  for (const [name, n] of [...counts].filter(([, n]) => n >= LISTS).sort((a, b) => b[1] - a[1])) {
    const base = factory.likelySet(name, factory.dex.species.get(name).isMega ? {} : { noMega: true });
    const sets = [base, ...factory.variants(name, base)].filter(s => games.team(exportTeam([s])) >= 0);
    if (sets.length < 2 || sets[0] !== base) continue;
    const homes = teams.filter(t => t.names.includes(name)).map(t => [rng(), t] as const).sort((a, b) => a[0] - b[0]).slice(0, CONTEXTS).map(x => x[1]);
    const versions = sets.map(s => homes.map(t => exportTeam(t.sets.map((x, i) => (t.names[i] === name ? { ...s, name: x.name } : x)))));
    const foes = Array.from({ length: ROUNDS.at(-1)! / 2 }, () => pastes[Math.floor(rng() * pastes.length)]);
    const usual = sets.map(s => USUAL * (factory.usualness(name, s) - factory.usualness(name, base)) / 6);
    const results: number[][] = sets.map(() => []);
    let alive = sets.map((_, i) => i), from = 0;
    const versus = (i: number) => { const d = results[i].map((v, g) => v - results[0][g]), m = mean(d); return { mean: m, n: d.length, error: Math.sqrt(mean(d.map(x => (x - m) ** 2)) / d.length) }; };
    for (const to of ROUNDS) {
      const items: MatchItem[] = alive.flatMap(i => Array.from({ length: (to - from) / 2 }, (_, k) => { const g = from / 2 + k; return { a: versions[i][g % homes.length], b: foes[g], seed: 77_000 + g, lo: 0, hi: 2, scout: 0 }; }));
      const values = await getPool().run<MatchItem>({ type: 'matches', key: 'finder' }, items);
      alive.forEach((i, k) => results[i].push(...values.slice(k * (to - from), (k + 1) * (to - from))));
      out.games += values.length;
      from = to;
      alive = alive.filter(i => { if (!i) return true; const x = versus(i); return x.mean + usual[i] + 2 * x.error > 0; });
      if (alive.length < 2) break;
    }
    measured.push({ name, base: setKey(base.item, base.moves), sets: sets.slice(1).map((set, i) => ({ set, ...versus(i + 1), usual: usual[i + 1] })) });
    const best = [...measured.at(-1)!.sets].sort((a, b) => b.mean + b.usual - a.mean - a.usual)[0];
    console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)}s ${name} (${n} teams, ${sets.length - 1} versions): ${base.item}, ${base.moves.join('/')} -> ${best.set.item}, ${best.set.moves.join('/')} ${(best.mean * 100).toFixed(1)}±${(best.error * 196).toFixed(1)} usual ${(best.usual * 100).toFixed(1)} (${best.n} games)`);
  }
  // How much such versions really differ, once luck is taken out: how far to believe each measurement.
  const all = measured.flatMap(m => m.sets), centre = mean(all.map(x => x.mean)), real = Math.max(1e-5, mean(all.map(x => (x.mean - centre) ** 2 - x.error ** 2)));
  for (const m of measured) out.pokemon[toID(m.name)] = { base: m.base, sets: m.sets.map(x => ({
    item: toID(x.set.item), moves: x.set.moves.map(toID).sort(), ability: toID(x.set.ability), nature: x.set.nature, n: x.n,
    gain: +(centre + (x.mean - centre) * real / (real + x.error ** 2)).toFixed(4), error: +Math.sqrt(real * x.error ** 2 / (real + x.error ** 2)).toFixed(4),
  })).sort((a, b) => b.gain - a.gain) };
  const file = path.join(import.meta.dirname, '../src/data/sets', `${format}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out));
  console.log(`${format}: ${all.length} versions of ${measured.length} Pokémon, average ${(centre * 100).toFixed(1)} points, spread ${(Math.sqrt(real) * 100).toFixed(1)}; ${out.games} games, ${((Date.now() - t0) / 1000).toFixed(0)} s; ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
process.exit(0);
