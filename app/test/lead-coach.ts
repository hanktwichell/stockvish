// "Why this lead": the recommended lead against each of their likely leads.
import assert from 'node:assert/strict';
import { SetFactory } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';
import { chance, gainOf, leadCoach, leadShares, weighted } from '../src/engine/lead-coach.ts';
import { PLANS, planWeights, quickPreview } from '../src/engine/quick-preview.ts';
import { getPool } from '../src/engine/pool.ts';

// Their plans add up to leads.
const shares = leadShares(planWeights([['team 1234', 0.5], ['team 2156', 0.2], ['team 3412', 0.3]]));
assert.deepEqual(shares.map(x => [x.lead, Math.round(x.share * 100)]), [[[0, 1], 70], [[2, 3], 30]], 'the same two in front, whoever is behind');
assert.equal(leadShares(planWeights(undefined)).length, 15);
for (const x of leadShares(planWeights(undefined))) assert.ok(x.weights.every((w, i) => !w || PLANS[i].slice(0, 2).join() === x.lead.join()), 'only plans with that lead');

const w = weighted([[1, 1, 1, 1], [0, 0, 0, 0]], [0.75, 0.25]);
assert.equal(w.mean, 0.75);
assert.ok(w.error > 0 && chance(1, weighted([Array(100).fill(1)], [1]).error).margin > 0, "winning every game isn't certainty");
assert.equal(chance(0.5, 0.05).win, 50);
for (const [p, d] of [[0.9, 0.5], [0.9, 0.1], [0.4, -0.3]]) assert.ok(Math.abs(gainOf(p, d, 0.01).gain - (chance(p, 0).win - chance(p - d, 0).win)) < 0.11, 'a gain is the difference of the two win chances');

const F = 'gen9championsvgc2026regmd', factory = new SetFactory(F, await loadUsage(F));
const six = (names: string[]) => { const used = new Set<string>(); return names.map(n => { const s = factory.likelySet(n, { team: names }, used); used.add(s.item.toLowerCase().replace(/[^a-z0-9]/g, '')); return s; }); };
const mine = six(['Garchomp', 'Rillaboom', 'Incineroar', 'Gholdengo', 'Whimsicott', 'Charizard']), theirs = six(['Charizard', 'Whimsicott', 'Rillaboom', 'Regidrago', 'Gholdengo', 'Sneasler']);
const policy: [string, number][] = [['team 1234', 0.5], ['team 3612', 0.3], ['team 4512', 0.2]];
const pick = (await quickPreview(factory, mine, theirs, false, policy))!.picks[0];
for (const closed of [false, true]) {
  const r = (await leadCoach(factory, mine, theirs, closed, pick, policy))!, again = (await leadCoach(factory, mine, theirs, closed, pick, policy))!;
  assert.deepEqual({ ...again, ms: 0 }, { ...r, ms: 0 }, 'the same answer every time');
  assert.deepEqual([r.pick.lead, r.pick.back], [pick.lead, pick.back], 'explains the pick it was given');
  assert.deepEqual(r.leads[0].lead, ['Charizard', 'Whimsicott']);
  assert.ok(r.leads.every((l, i) => !i || l.share <= r.leads[i - 1].share), 'likeliest first');
  assert.ok(r.leads.every(l => l.win >= r.leads[r.weak].win), 'the weak spot is the worst of them');
  for (const l of r.leads) for (const b of l.better) assert.ok(b.win > l.win, 'a better answer wins more');
  assert.ok(r.order && [...r.order.lead, ...r.order.back].sort().join() === [...pick.lead, ...pick.back].sort().join() && r.order.lead.join() !== pick.lead.join(), 'the same four, led differently');
  for (const x of r.reasons) assert.ok(pick.lead.includes(x.who) && (!x.clear || Math.abs(x.worth) > x.margin / 1.5), 'a clear reason beats its margin');
  console.log(`Lead coach (${closed ? 'closed' : 'open'}): ${r.pick.lead.join(' + ')} ${r.pick.win}% ±${r.pick.margin}, weak to ${r.leads[r.weak].lead.join(' + ')} (${r.leads[r.weak].win}%); reasons ${r.reasons.map(x => `${x.who} ${x.what} ${x.worth} ±${x.margin}${x.clear ? '!' : ''}`).join(', ') || 'none'}; ${r.games} games in ${r.ms} ms`);
}
// A lead that matters: Fake Out is tried without, whatever comes of it.
const inc = (await leadCoach(factory, mine, theirs, false, { lead: ['Rillaboom', 'Incineroar'], back: ['Garchomp', 'Gholdengo'] }, policy))!;
assert.ok(inc.reasons.some(x => x.what === 'Fake Out' && x.instead !== 'Fake Out'), JSON.stringify(inc.reasons));
assert.ok(inc.reasons.some(x => x.what === 'Intimidate'), 'and Intimidate');
assert.equal(await leadCoach(factory, mine.slice(0, 5), theirs, false, pick, policy), null, 'five Pokémon: not for these games');
assert.equal(await leadCoach(factory, mine, theirs, false, { lead: ['Pikachu', 'Rillaboom'], back: pick.back }, policy), null, "a pick that isn't on the team");
getPool().close();
process.exit(0);
