// The faster event lookup (src/ps-fast.ts) must not change a single line of a battle: npm run test (or npx tsx test/ps-fast.ts).
import assert from 'node:assert/strict';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory, makeRng } from '../src/data/sets.ts';
import { Battle } from '../src/ps.ts';
import { createBattle } from '../src/engine/state.ts';
import { playout } from '../src/engine/policy.ts';
import { clearDamageCache } from '../src/engine/eval.ts';

const F = 'gen9championsvgc2026regmc', proto = Battle.prototype, fast = proto.findEventHandlers;
const usage = (await loadUsage(F))!, factory = new SetFactory(F, usage);
// Many different Pokémon, for many different effects: weather, terrain, screens, rooms, abilities, items.
const mons = [...usage.entries].sort((a, b) => b.usage - a.usage).slice(0, 96).flatMap(e => { try { return [factory.likelySet(e.species)]; } catch { return []; } }).filter(s => s.moves.length);
const seenEffects = new Set<string>();
function play(seed: number) {
  const r = makeRng(seed), side = () => ({ mons: [0, 1, 2, 3].map(k => { const set = mons[Math.floor(r() * mons.length)]; return { set, board: { species: set.species, hp: 100, slot: k < 2 ? k as 0 | 1 : null } }; }), conditions: { mons: [] } });
  clearDamageCache();
  const b = createBattle({ formatId: F, leadTurn: true, turn: 1, field: {}, sides: [side(), side()] } as any, [seed, seed * 3, 77, 131]);
  const { result } = playout(b, makeRng(seed), 30);
  return { result, log: b.log.filter((l: string) => !l.startsWith('|t:|')) as string[] };
}
const N = 60, time = { fast: 0, slow: 0 };
let lines = 0;
for (let seed = 1; seed <= N; seed++) {
  const run = (f: any) => { proto.findEventHandlers = f; const t = performance.now(); const x = play(seed); time[f === fast ? 'fast' : 'slow'] += performance.now() - t; return x; };
  const [a, b] = seed % 2 ? [run(fast), run(proto.slowFindEventHandlers)] : [run(proto.slowFindEventHandlers), run(fast)].reverse();
  assert.deepEqual(a, b, `game ${seed}`);
  lines += a.log.length;
  for (const l of a.log) { const m = /^\|(-weather|-fieldstart|-sidestart|-item|-enditem|-ability|-status|-start)\|/.exec(l); if (m) seenEffects.add(m[1]); }
}
proto.findEventHandlers = fast;
assert.ok(lines > N * 40 && seenEffects.size >= 6, `the games cover many effects: ${lines} lines, ${[...seenEffects].join(' ')}`);
console.log(`Event lookup: ${N} games, ${lines} log lines the same both ways; ${(time.slow / time.fast).toFixed(1)}x as fast.`);
process.exit(0);
