// Stockvish Salamence as WebAssembly (salamence/, web/salamence.wasm) in the Engine's worker: its answers are legal plays
// with our labels, plays can be asked about by name, and it sees a win on the board.
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory } from '../src/data/sets.ts';
import { positionLog, canonicalChoice } from '../src/engine/position-log.ts';
import { RustHost } from '../src/engine/rust-host.ts';
import { salamenceWorker } from '../src/engine/salamence-worker.ts';

const root = path.join(import.meta.dirname, '..'), dist = mkdtempSync(path.join(os.tmpdir(), 'salamence-'));
writeFileSync(path.join(dist, 'worker.js'), salamenceWorker(readFileSync(path.join(root, 'site/engine/worker.js'), 'utf8')));
copyFileSync(path.join(root, 'web/salamence.wasm'), path.join(dist, 'vgc.wasm'));

const id = 'gen9championsvgc2026regmc', f = new SetFactory(id, (await loadUsage(id))!), engine = new RustHost(dist);
const set = (species: string, moves?: string[]) => ({ ...f.likelySet(species, { noMega: true }), ...(moves ? { moves } : {}) });
const mine = ['Garchomp', 'Incineroar', 'Rillaboom', 'Kingambit'].map(s => set(s)), opp = ['Sylveon', 'Farigiraf', 'Milotic', 'Sneasler'].map(s => set(s));
const side = (sets: any[], change: Record<number, any> = {}) => ({ mons: sets.map((s, i) => ({ species: s.species, set: s, slot: i < 2 ? i : null, brought: true, hp: 100, fainted: false, status: '', boosts: {}, notFirstTurn: true, known: { moves: [], item: '', ability: '' }, ...change[i] })) });
const board = (a = {}, b = {}): any => ({ formatId: id, sheets: 'open', leadTurn: false, turn: 5, field: {}, mine: side(mine, a), opp: side(opp, b) });
const down = { hp: 0, fainted: true, slot: null };

async function ask(b: any, more: Record<string, unknown> = {}) {
  const pos = positionLog(b, f), label = (c: string) => pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)];
  const r = await engine.ask({ op: 'best', log: pos.log, request: pos.request, sheets: 'open', teams: pos.teams, ms: 300, seed: 1, top: 300, ...more });
  assert.ok(!r.error, r.error);
  for (const [c] of [[r.choice], ...r.values, ...r.policy]) assert.ok(label(c), `no label for ${c}`);
  assert.equal(r.model, 'salamence');
  return { pos, r, label };
}
try {
  // An open position, and the plays its own search leaves out when they are asked for by name.
  const { pos, r, label } = await ask(board());
  assert.ok(r.values.length > 5 && r.sims > 200 && r.value > 0 && r.value < 1, JSON.stringify(r));
  assert.ok(Math.abs(r.policy.reduce((t: number, x: any) => t + x[1], 0) - 1) < 0.12, 'the mix adds up, but for the plays under 1%');
  // A play goes by its labels: the list has it under more than one spelling, as the page passes them on.
  const named = (l: any[], at: typeof label) => new Set(l.map(x => at(x[0]).join(' / '))), known = named(r.values, label);
  const out = [...new Set(Object.values(pos.labels).map(l => l.join(' / ')))].filter(l => !known.has(l)).slice(0, 3);
  assert.equal(out.length, 3);
  const more = await ask(board(), { plays: Object.keys(pos.labels).filter(c => out.includes(pos.labels[c].join(' / '))) }), got = named(more.r.values, more.label);
  for (const l of out) assert.ok(got.has(l), `${l} was asked about`);
  // A win and a loss that anyone would see.
  const good = (await ask(board({}, { 0: { hp: 10 }, 1: down, 2: down, 3: down }))).r, bad = (await ask(board({ 0: { hp: 10 }, 1: down, 2: down, 3: down }))).r;
  assert.ok(good.value > 0.9 && bad.value < 0.1, `${good.value} ${bad.value}`);
  // Asleep, both sides: nothing breaks, whatever the length of the sleep.
  await ask(board({ 0: { status: 'slp' } }, { 0: { status: 'slp' } }));
  // One more question at once with the model of human play, which is the Engine's own in the same module.
  const human = await engine.policy(pos, 'self');
  assert.ok(Math.abs(Object.values(human).reduce((a, b) => a + b, 0) - 1) < 0.35, 'the model of human play answers too');
  console.log(`Salamence test passed: ${r.sims} looks in 0.3 s, ${(100 * r.value).toFixed(1)}% on an open board.`);
} finally { engine.close(); rmSync(dist, { recursive: true }); }
process.exit(0);
