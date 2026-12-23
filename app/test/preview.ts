// Team preview by quick games: every bring and lead raced against what people bring.
import assert from 'node:assert/strict';
import { SetFactory } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';
import { PLANS, planWeights, quickPreview, realChance, smoothPlans } from '../src/engine/quick-preview.ts';
import { learnPicks } from '../src/engine/opp-history.ts';
import { matchupTable } from '../src/engine/preview.ts';
import { getPool } from '../src/engine/pool.ts';

assert.equal(PLANS.length, 90);
assert.equal(new Set(PLANS.map(p => p.join(''))).size, 90, 'every bring and lead once');
assert.deepEqual([PLANS[0], PLANS[89]], [[0, 1, 2, 3], [4, 5, 2, 3]], "in the order games/ numbers them");

// The Engine names a pick "team 3426": leads third and fourth, second and last behind. Order within a pair doesn't matter.
const w = planWeights([['team 3426', 0.5], ['team 4362', 0.2], ['team 1234', 0.3]]);
assert.ok(Math.abs(w[PLANS.findIndex(p => p.join('') === '2315')] - 0.7) < 1e-9 && w[0] === 0.3, 'its strings land on our plans');
assert.equal(w.filter(x => x > 0).length, 2);
assert.deepEqual(new Set(planWeights(undefined)), new Set([1]), 'no answer: any four');

// Few games lean on what the same Pokémon do in other plans; many speak for themselves.
const lead0 = (i: number) => (PLANS[i].slice(0, 2).includes(0) ? 0.7 : 0.4);
const few = smoothPlans(PLANS.map((_, i) => (i === 0 ? 0 : lead0(i) * 8)), PLANS.map((_, i) => (i === 0 ? 0 : 8)));
assert.ok(few[0] > 0.6, `a plan that never played goes by its Pokémon: ${few[0]}`);
const many = smoothPlans(PLANS.map((_, i) => (i === 0 ? 100 : lead0(i) * 1000)), PLANS.map(() => 1000));
assert.ok(many[0] < 0.15, `1,000 lost games count: ${many[0]}`);

assert.ok(realChance(0.5) === 0.5 && Math.abs(realChance(0.79) - 0.64) < 0.01 && Math.abs(realChance(0.22) + realChance(0.78) - 1) < 1e-9, 'nearer 50%, the same for both sides');

// Earlier games: a winner tends to repeat, a loser less so, and another day says little.
const names6 = ['Charizard', 'Whimsicott', 'Rillaboom', 'Regidrago', 'Gholdengo', 'Sneasler'], people = planWeights([['team 1234', 0.6], ['team 5612', 0.4]]);
const seen = { lead: ['Rillaboom', 'Sneasler'], brought: ['Sneasler', 'Rillaboom', 'Regidrago', 'Gholdengo'], sameSet: true };
const leadShare = (w: number[], a = 2, b = 5) => w.reduce((t, x, i) => t + (PLANS[i][0] === a && PLANS[i][1] === b ? x : 0), 0);
const none = learnPicks(people, names6, []), won = learnPicks(people, names6, [{ ...seen, won: true }]), lost = learnPicks(people, names6, [{ ...seen, won: false }]), before = learnPicks(people, names6, [{ ...seen, won: true, sameSet: false }]);
for (const x of [none, won, lost, before]) assert.ok(Math.abs(x.reduce((a, b) => a + b, 0) - 1) < 1e-9 && x.every(v => v > 0), 'a full set of chances, nothing ruled out');
assert.ok(leadShare(won) > 0.3 && leadShare(won) > leadShare(lost) + 0.1 && leadShare(lost) > leadShare(before) && leadShare(before) > leadShare(none), `${[won, lost, before, none].map(w => leadShare(w).toFixed(3))}`);
const any = learnPicks(planWeights(undefined), names6, [{ ...seen, won: true }]);
assert.equal(any.indexOf(Math.max(...any)), PLANS.findIndex(p => p.join('') === '2534'), 'the same four, led the same way');
assert.ok(leadShare(learnPicks(people, names6, [{ ...seen, won: true }, { ...seen, won: true }])) > leadShare(won), 'twice says more than once');
const part = learnPicks(people, names6, [{ ...seen, brought: ['Rillaboom', 'Sneasler'], won: true }]);
assert.ok(leadShare(part) > leadShare(none), 'a game where only the leads showed counts too');
assert.deepEqual(learnPicks(people, names6, [{ ...seen, lead: ['Pikachu', 'Sneasler'] }]), none, "a lead that isn't on this team is left out");

const F = 'gen9championsvgc2026regmd', factory = new SetFactory(F, await loadUsage(F));
const six = (names: string[]) => { const used = new Set<string>(); return names.map(n => { const s = factory.likelySet(n, { team: names }, used); used.add(s.item.toLowerCase().replace(/[^a-z0-9]/g, '')); return s; }); };
const mine = six(['Garchomp', 'Rillaboom', 'Incineroar', 'Gholdengo', 'Whimsicott', 'Charizard']), theirs = six(['Charizard', 'Whimsicott', 'Rillaboom', 'Regidrago', 'Gholdengo', 'Sneasler']);
// The damage table works with one Pokémon on a side too (doubles need two): the finder compares its pool in blocks, and the last can be one.
for (const [x, y] of [[1, 1], [1, 2], [3, 1], [6, 6]]) {
  const t = matchupTable(F, mine.slice(0, x), theirs.slice(0, y)), full = matchupTable(F, mine, theirs);
  assert.deepEqual([t.mine.length, t.theirs.length, t.m.length, ...t.m.map(r => r.length)], [x, y, x, ...t.m.map(() => y)], `${x} against ${y}`);
  assert.equal(t.myHits[0][0].move, full.myHits[0][0].move, 'the same best move');
}
const open = (await quickPreview(factory, mine, theirs, false))!, closed = (await quickPreview(factory, mine, theirs, true))!;
for (const r of [open, closed]) {
  assert.equal(r.picks.length, 6);
  assert.ok(r.games > 2000 && r.games < 2700, `${r.games} games`);
  assert.deepEqual(r.picks.map(p => p.winChance), r.picks.map(p => p.winChance).sort((a, b) => b - a), 'best first');
  for (const p of r.picks) assert.equal(new Set([...p.lead, ...p.back]).size, 4, 'four different Pokémon');
  assert.equal(r.theirs.length, 6);
  assert.ok(r.picks[0].winChance > 5 && r.picks[0].winChance < 95);
}
assert.deepEqual([open.guesses, closed.guesses], [0, 16]);
assert.deepEqual((await quickPreview(factory, mine, theirs, false))!.picks, open.picks, 'the same question, the same answer');
const knows = (await quickPreview(factory, mine, theirs, false, undefined, { seen: [{ ...seen, won: true }] }))!;
assert.deepEqual([[...knows.theirs[0].lead].sort(), [...knows.theirs[0].back].sort()], [['Rillaboom', 'Sneasler'], ['Gholdengo', 'Regidrago']], 'their last winning four is what it expects');
// Last game's pick is judged beside the new ones, however bad it is.
const poor = open.picks[5], asked = (await quickPreview(factory, mine, theirs, false, undefined, { last: { lead: [...poor.back].reverse(), back: poor.lead } }))!;
assert.equal(asked.picks.length, 6);
assert.ok(asked.last && asked.last.games >= 100 && asked.last.winChance <= asked.picks[0].winChance, `${JSON.stringify(asked.last)}`);
assert.deepEqual([[...asked.last!.lead].sort(), [...asked.last!.back].sort()], [[...poor.back].sort(), [...poor.lead].sort()]);
assert.equal((await quickPreview(factory, mine, theirs, false, undefined, { last: { lead: ['Pikachu', 'Garchomp'], back: ['Rillaboom', 'Gholdengo'] } }))!.last, undefined, "a pick this team can't make");
// Hopeless members stay home: a level-50 team with two Pokémon that can't do anything brings the other four.
const weak = mine.map((s, i) => (i > 3 ? { ...s, moves: ['Protect'], item: '', evs: { hp: 1, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } } : s));
const w4 = (await quickPreview(factory, weak, theirs, false))!.picks[0];
assert.deepEqual([...w4.lead, ...w4.back].sort(), mine.slice(0, 4).map(s => s.species).sort(), 'brings the four that fight');
assert.equal(await quickPreview(factory, mine.slice(0, 5), theirs, false), null, 'five Pokémon: not for these games');
assert.equal(await quickPreview(factory, mine.map((s, i) => (i ? s : { ...s, moves: ['Splash of nothing'] })), theirs, false), null, 'something they lack');
console.log(`Quick preview: lead ${open.picks[0].lead.join(' + ')}, ${open.picks[0].winChance}% over ${open.games} games in ${open.ms} ms; closed ${closed.picks[0].lead.join(' + ')} in ${closed.ms} ms`);
getPool().close();
process.exit(0);
