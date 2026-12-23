// Finds better stat points for the sets the Team Finder gives out, into src/data/spreads/<format>.json:
// tune-spreads.ts [format...] [--games 20000] [--hold FILE]. Each set is tuned over up to 40 real tournament teams that run the
// Pokémon, against the metagame Tyranitar expects, by games/src/bin/spreads.rs (needs Rust). About an hour a format on
// four cores; run it after tune-sets.ts, then rebuild the site. `--hold`: tune on half the lists only and write the other
// half to FILE, to test on. `--since FILE`: src/data/sets/<format>.json as it was when this last ran; only sets the finder didn't
// give out then are measured, and added to what's there.
import { execFileSync, spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import fs from 'node:fs';
import path from 'node:path';
import { SetFactory, exportTeam, makeRng } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';
import { setKey, type TunedSets, type TunedSpreads } from '../src/data/tuned-sets.ts';
import { regulationOf } from '../src/data/curated.ts';
import { toID, type PokemonSet } from '../src/ps.ts';
import { fullSet, realLists } from './real-lists.ts';

const args = process.argv.slice(2), option = (name: string) => { const i = args.indexOf(name); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const GAMES = Number(option('--games') || 20_000), hold = option('--hold'), since = option('--since');
/** Lists a Pokémon needs (at least, and as a share of them all), teams to tune it on, versions of its set (the finder picks among its best five), and the share of players a nature needs. */
const LISTS = 12, SHARE = 0.0075, HOMES = 40, VERSIONS = 5, NATURE = 0.04;
/**
 * A change has to be worth this much (win rate in games it's brought to), and this many of its own errors. Less sure ones
 * won too, but mostly by giving up Speed, which only weak simulated players let you do (docs/BENCHMARKS.md).
 */
const WORTH = 0.002, SURE = 1.5;
const formats = args.length ? args : ['gen9championsvgc2026regmd', 'gen9championsvgc2026regmc'];
const games = path.join(import.meta.dirname, '../games');
execFileSync('cargo', ['build', '--release', '--bin', 'spreads'], { cwd: games, stdio: 'inherit' });

interface Answer { name: string; key: string; usual: string; best: string; guess: number; won: number; error: number; games: number }
/** Weighted least squares: what the games that checked said, from what the search had said. */
function trust(all: Answer[]) {
  const w = all.map(a => 1 / (a.error ** 2 + 0.007 ** 2)), sum = (f: (a: Answer) => number) => all.reduce((t, a, i) => t + w[i] * f(a), 0), n = sum(() => 1);
  const x = sum(a => a.guess) / n, y = sum(a => a.won) / n;
  const slope = sum(a => (a.guess - x) * (a.won - y)) / Math.max(1e-9, sum(a => (a.guess - x) ** 2)), from = y - slope * x;
  return { slope, from, spread: Math.max(1e-5, sum(a => (a.won - from - slope * a.guess) ** 2 - a.error ** 2) / n) };
}

for (const format of formats) {
  const usage = (await loadUsage(format))!, factory = new SetFactory(format, usage), rng = makeRng(5), t0 = Date.now();
  const file = path.join(import.meta.dirname, '../src/data/spreads', `${format}.json`), before: TunedSpreads | null = since ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  if (since && !before?.trust) throw new Error(`${file} doesn't say how far to believe a search: run without --since`);
  const then = since ? new SetFactory(format, { ...usage, tuned: (JSON.parse(fs.readFileSync(since, 'utf8')) as TunedSets).pokemon }) : null;
  const given = (f: SetFactory, name: string) => f.tunedSets(name).slice(0, VERSIONS).filter(v => !v.gain || v.value > -0.012).map(v => v.set);
  const lists = (await realLists(format, factory)).teams, all = lists.map(t => ({ names: t.sets.map(s => s.name), sets: t.sets.map(s => fullSet(factory, s)) }));
  const teams = hold ? all.filter((_, i) => i % 2 === 0) : all;
  if (hold) fs.writeFileSync(hold, all.filter((_, i) => i % 2).map((t, i) => `=== [${format}] held out ${i} ===\n\n${exportTeam(t.sets)}\n`).join('\n'));
  const counts = new Map<string, number>(), line = (sets: PokemonSet[]) => exportTeam(sets).replace(/\n/g, '\x01');
  for (const t of teams) for (const n of t.names) counts.set(n, (counts.get(n) || 0) + 1);
  const questions = [...counts].filter(([, n]) => n >= Math.max(LISTS / (hold ? 2 : 1), SHARE * teams.length)).sort((a, b) => b[1] - a[1]).flatMap(([name]) => {
    const homes = teams.filter(t => t.names.includes(name)).map(t => [rng(), t] as const).sort((a, b) => a[0] - b[0]).slice(0, HOMES).map(x => x[1]);
    const natures = (factory.entriesFor(name)[0]?.natures || []).filter(([, p]) => p >= NATURE).map(([n]) => n);
    const known = new Set(then ? given(then, name).map(s => setKey(s.item, s.moves)) : []);
    return given(factory, name).filter(s => !known.has(setKey(s.item, s.moves))).map(set => {
      const on = homes.map(t => { const k = t.names.indexOf(name); return `${k}@${line(t.sets.map((x, i) => (i === k ? { ...set, name: x.name } : x)))}`; });
      return [`${name}|${setKey(set.item, set.moves)}`, [...new Set([set.nature, ...natures])].join(','), line([set]), on.join('|')].join('\t');
    });
  });
  // The day after the regulation's last event: the metagame to expect then.
  const last = new Date(`${lists.map(t => t.date).sort().at(-1)}T00:00:00Z`);
  const asof = new Date(last.getTime() + 86_400_000).toISOString().slice(0, 10);
  console.log(`${format}: ${questions.length} sets of ${counts.size} Pokémon, metagame of ${asof}`);
  const child = spawn(path.join(games, 'target/release/spreads'), [regulationOf(format)!, asof, String(GAMES), ...(hold ? [`exclude=${hold}`] : [])], { stdio: ['pipe', 'pipe', 'inherit'] });
  child.stdin.end(questions.join('\n') + '\n');
  const answers: Answer[] = [];
  for await (const l of createInterface({ input: child.stdout })) {
    const [id, usual, best, guess, , won, error, , played] = l.split('\t'), [name, key] = id.split('|');
    if (!played) { console.warn(`  ${id}: can't be played`); continue; }
    answers.push({ name, key, usual, best, guess: +guess, won: +won, error: +error, games: +played });
    if (answers.length % 20 === 0) console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(5)}s ${answers.length}/${questions.length} ${name}: ${usual} -> ${best} ${(+won * 100).toFixed(1)}±${(+error * 196).toFixed(1)}`);
  }
  // A spread's worth: what the search said, as far as such guesses held up, and what the checking games said.
  const { slope, from, spread } = before?.trust || trust(answers), out: TunedSpreads = {
    games: answers.reduce((t, a) => t + a.games, before?.games || 0), measured: answers.length + (before?.measured || 0),
    trust: { slope: +slope.toFixed(4), from: +from.toFixed(5), spread: +spread.toFixed(7) }, pokemon: before?.pokemon || {},
  };
  let used = 0;
  for (const a of answers) {
    const p = 1 / spread, q = 1 / a.error ** 2, gain = ((from + slope * a.guess) * p + a.won * q) / (p + q), error = Math.sqrt(1 / (p + q));
    if (gain < WORTH || gain < SURE * error) continue;
    used++;
    (out.pokemon[toID(a.name)] ||= {})[a.key] = { usual: a.usual, best: a.best, gain: +gain.toFixed(4), error: +error.toFixed(4) };
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out));
  console.log(`${format}: ${used} of ${answers.length} sets have better points; checks = ${(from * 100).toFixed(2)} + ${slope.toFixed(2)} x search, ${(Math.sqrt(spread) * 100).toFixed(2)} left over; ${out.games} games, ${((Date.now() - t0) / 60_000).toFixed(0)} min; ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
process.exit(0);
