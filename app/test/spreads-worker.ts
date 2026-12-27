// The opponent's likely stat points on their way to the engine: a few spreads that stand for all that's likely, in the question
// of a board that has them, and in the position the module is handed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { SetFactory, importTeam } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';
import { parseReplay } from '../src/data/replay.ts';
import { fewSpreads } from '../src/engine/match-points.ts';
import { positionLog } from '../src/engine/position-log.ts';
import { boardFromReplay, inferReplaySets } from '../src/engine/replay-board.ts';
import { RustHost } from '../src/engine/rust-host.ts';
import { spreadsWorker } from '../src/engine/spreads-worker.ts';
import { salamenceWorker } from '../src/engine/salamence-worker.ts';

const evs = (hp: number, atk: number, spe: number) => ({ hp, atk, def: 0, spa: 0, spd: 0, spe });
// Two camps: one spread is in the bigger one, two are one of each with the camps' weights.
const camps = [[evs(32, 32, 0), 0.3], [evs(30, 32, 2), 0.35], [evs(2, 32, 32), 0.2], [evs(4, 30, 32), 0.15]].map(([e, weight]) => ({ evs: e, weight })) as any;
assert.equal(fewSpreads(camps, 1)[0].evs, camps[1].evs);
assert.deepEqual(fewSpreads(camps, 2).map(x => [x.w, x.evs.spe > 20]), [[0.65, false], [0.35, true]]);
assert.equal(fewSpreads(camps, 9).length, 4);
assert.ok(Math.abs(fewSpreads(camps, 3).reduce((t, x) => t + x.w, 0) - 1) < 0.01);

const F = 'gen9championsvgc2026regmd', factory = new SetFactory(F, (await loadUsage(F))!);
const r = parseReplay(readFileSync(new URL('./fixtures/set-game1.log', import.meta.url), 'utf8'));
const board = boardFromReplay(r, 2, 0, inferReplaySets(r, factory), 'open', F), on = board.opp.mons.filter(m => m.set);
assert.equal(positionLog(board, factory).spreads, undefined, 'the usual points are only a guess: the engine draws its own');
const [a, b] = on, fast = { ...evs(2, 0, 32), spa: 32 }, slow = { ...evs(32, 0, 0), spa: 32 };
a.set = { ...a.set!, spreads: [{ w: 0.7, evs: slow }, { w: 0.3, evs: fast }] };
b.set = { ...b.set!, evs: { ...evs(1, 2, 3), spa: 4, spd: 5, def: 6 } };
const pos = positionLog(board, factory);
assert.deepEqual(pos.spreads, [{ species: a.set.species, sets: a.set.spreads }, { species: b.set.species, sets: [{ w: 1, evs: b.set.evs }] }]);

// Both engines' workers, with a stand-in for the module that says what it was handed.
const site = (f: string) => readFileSync(new URL(`../site/engine/${f}`, import.meta.url), 'utf8');
const plain = site('worker.js').replace(/^[\s\S]*?(?=var module = )/, '').replace(/\n\/\/ One message at a time[\s\S]*$/, '');
assert.ok(!plain.includes('self.spreads'));
for (const source of [spreadsWorker(plain), spreadsWorker(salamenceWorker(plain))]) {
  let memory = new ArrayBuffer(0), out = 0;
  const said: any[] = [], reply = (_: number, len: number) => { const s = new Uint8Array(memory, 0, len).slice(); said.push(JSON.parse(new TextDecoder().decode(s))); memory = new TextEncoder().encode('{"choice":"x"}').buffer as ArrayBuffer; out = 14; return 0; };
  const len = () => out, exports = { memory: { get buffer() { return memory; } }, vgc_alloc: (n: number) => { memory = new ArrayBuffer(n); return 0; }, vgc_free: () => {}, vgc_out_len: len, sal_out_len: len, vgc_best: reply, sal_best: reply, vgc_policy: reply };
  const answers: any[] = [], scope: any = { postMessage: (m: any) => answers.push(m) };
  const context = vm.createContext({ self: scope, TextEncoder, TextDecoder, performance, console, fetch: async () => ({ arrayBuffer: async () => null }) });
  (vm.runInContext('WebAssembly', context) as any).instantiate = async () => ({ instance: { exports } });
  vm.runInContext(source, context);
  const q = { op: 'best', log: pos.log, request: pos.request, teams: pos.teams, sheets: 'open', ms: 10 };
  // Asked at once: each keeps its own points.
  await Promise.all([{ ...q, id: 1, spreads: pos.spreads }, { ...q, id: 2 }].map(data => scope.onmessage({ data })));
  assert.deepEqual(answers.map(x => [x.id, x.error, x.choice]), [[1, undefined, 'x'], [2, undefined, 'x']]);
  const theirs = said.map(s => s.sides[1].pokemon);
  assert.deepEqual(theirs[0].filter((p: any) => p.sets).map((p: any) => p.sets), pos.spreads!.map(x => x.sets.map(s => ({ w: s.w, sp: s.evs }))).sort((x, y) => theirs[0].findIndex((p: any) => p.sets?.[0].w === x[0].w) - theirs[0].findIndex((p: any) => p.sets?.[0].w === y[0].w)));
  assert.ok(theirs[1].every((p: any) => !p.sets), 'none asked for, none there');
  assert.ok(said.every(s => s.sides[0].pokemon.every((p: any) => !p.sets)), 'yours are known');
}

// The real one listens: a team with everything in bulk is slower and hits less than one with everything in attack and Speed.
const host = new RustHost(), all = (e: any) => on.map(m => ({ species: m.set!.species, sets: [{ w: 1, evs: e }] }));
const ask = async (spreads?: any) => (await host.ask({ op: 'best', log: pos.log, request: pos.request, teams: pos.teams, sheets: 'open', ms: 500, seed: 3, spreads })).value as number;
const [soft, hard] = [await ask(all({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 })), await ask(all({ hp: 32, atk: 32, def: 32, spa: 32, spd: 32, spe: 32 }))];
assert.ok(soft > hard + 0.05, `win chance ${soft} against no points at all, ${hard} against all there are`);
host.close();
console.log('Spreads for the engine: tests passed.');
process.exit(0);
