/**
 * Checks the demo's battles again, for when the detector changed:  node demo/recheck.ts [--first N] [--out FILE]
 * About 40 seconds a match for each checker; it uses half the cores.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { Checker } from '../src/checkers.ts';
import { demoData } from '../src/demo.ts';
const arg = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
const cache = fileURLToPath(new URL('../data/cache', import.meta.url)); mkdirSync(cache, { recursive: true });
const demo = demoData(), todo = [...demo.matches.entries()].slice(0, Number(arg('first')) || undefined), all = todo.length, checkers = Array.from({ length: Math.max(1, availableParallelism() >> 1) }, () => new Checker(cache));
await Promise.all(checkers.map(async c => {
  for (let x = todo.shift(); x; x = todo.shift()) {
    const { people } = await c.ask('check', { games: x[1].games });
    demo.matches[x[0]].report = { people: people.map((p: any) => ({ name: p.name, games: [{ opponent: p.games[0].opponent }], decisions: p.decisions, excess: p.excess, variance: p.variance, open: p.open, givenUp: p.givenUp, picks: p.picks, skipped: p.skipped, turns: p.turns })) };
    console.log(`${all - todo.length}/${all}`);
  }
  c.stop();
}));
writeFileSync(arg('out') || new URL('demo.json.gz', import.meta.url), gzipSync(JSON.stringify(demo), { level: 9 }));
