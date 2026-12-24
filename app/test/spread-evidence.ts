// What a match shows about stat points: random games between teams whose points are known, read back from their logs.
import assert from 'node:assert/strict';
import { Battle, type PokemonSet, type StatsTable } from '../src/ps.ts';
import { makeRng, parseSpread, SetFactory } from '../src/data/sets.ts';
import type { UsageData } from '../src/data/usage.ts';
import { MatchEvidence, spreadsSeen, usualSpreads, type MonSpreads } from '../src/engine/spread-evidence.ts';

const formatId = 'gen9championsvgc2026regmd', rng = makeRng(11), zero = parseSpread('', true).evs;
// Speed control, weather, spread moves, screens, Helping Hand, a resist berry, Focus Sash, Unburden and three Megas: what the reader has to follow.
const set = (species: string, item: string, ability: string, nature: string, moves: string[]): PokemonSet => ({ name: species, species, item, ability, nature, moves, gender: '', evs: zero, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, level: 50 });
const sheets: [PokemonSet[], PokemonSet[]] = [[
  set('Charizard', 'Charizardite Y', 'Blaze', 'Modest', ['Heat Wave', 'Weather Ball', 'Protect', 'Air Slash']), set('Whimsicott', 'Focus Sash', 'Prankster', 'Timid', ['Moonblast', 'Tailwind', 'Helping Hand', 'Encore']),
  set('Kingambit', 'Chople Berry', 'Defiant', 'Adamant', ['Sucker Punch', 'Iron Head', 'Kowtow Cleave', 'Protect']), set('Garchomp', 'Choice Scarf', 'Rough Skin', 'Jolly', ['Earthquake', 'Dragon Claw', 'Rock Slide', 'Poison Jab']),
  set('Farigiraf', 'Sitrus Berry', 'Armor Tail', 'Quiet', ['Psychic', 'Trick Room', 'Helping Hand', 'Hyper Voice']), set('Rillaboom', 'Assault Vest', 'Grassy Surge', 'Adamant', ['Fake Out', 'Grassy Glide', 'Wood Hammer', 'U-turn']),
], [
  set('Tyranitar', 'Tyranitarite', 'Sand Stream', 'Adamant', ['Rock Slide', 'Knock Off', 'Low Kick', 'Protect']), set('Sneasler', 'White Herb', 'Unburden', 'Adamant', ['Close Combat', 'Dire Claw', 'Fake Out', 'Protect']),
  set('Milotic', 'Leftovers', 'Competitive', 'Bold', ['Muddy Water', 'Icy Wind', 'Recover', 'Ice Beam']), set('Raichu', 'Raichunite Y', 'Lightning Rod', 'Timid', ['Thunderbolt', 'Fake Out', 'Nuzzle', 'Protect']),
  set('Sylveon', 'Fairy Feather', 'Pixilate', 'Modest', ['Hyper Voice', 'Quick Attack', 'Light Screen', 'Shadow Ball']), set('Incineroar', 'Rocky Helmet', 'Intimidate', 'Careful', ['Flare Blitz', 'Fake Out', 'Parting Shot', 'Knock Off']),
]];
const POINTS = ['2/32/0/32/0/32', '32/32/0/32/2/0', '32/0/32/0/2/0', '32/2/0/2/32/0', '32/4/6/4/4/20', '14/20/6/20/6/20'], SHARES = [0.4, 0.2, 0.15, 0.1, 0.1, 0.05];
const usage: UsageData = {
  formatId, statsId: '', month: '', rating: 0, battles: 0,
  entries: sheets.flat().map(s => ({ species: /ite( Y)?$/.test(s.item) ? `${s.species}-Mega${s.item.endsWith(' Y') ? '-Y' : ''}` : s.species, usage: 0.1, abilities: [], items: [], moves: [], teras: [], teammates: [], spreads: [...POINTS.map((p, i) => [`${s.nature}:${p}`, 0.9 * SHARES[i]] as [string, number]), ['Hardy:11/11/11/11/11/11', 0.1]] })),
};
const factory = new SetFactory(formatId, usage);

assert.deepEqual(usualSpreads(sheets[0][3], factory).map(s => +s.weight.toFixed(3)), [0.36, 0.18, 0.135, 0.09, 0.09, 0.045, 0.1], 'usage of this nature, and a tenth for the others');
assert.deepEqual(usualSpreads({ ...sheets[0][3], evs: { ...zero, spe: 32 } }, factory).map(s => s.weight), [1], 'known points stay');

/** A game of random moves, as someone watching sees it. */
function play(teams: PokemonSet[][]): string {
  const b = new Battle({ formatid: formatId, seed: [1, 2, 3, 4].map(() => Math.floor(rng() * 65536)) });
  teams.forEach((team, i) => b.setPlayer(i ? 'p2' : 'p1', { name: i ? 'Bob' : 'Alice', team }));
  const upTo = (n: number) => 1 + Math.floor(rng() * n);
  const random = (q: any): string => q.teamPreview ? 'team ' + [1, 2, 3, 4, 5, 6].map(n => [rng(), n]).sort((x, y) => x[0] - y[0]).slice(0, 4).map(x => x[1]).join('')
    : !q.active ? 'default' : q.active.map((a: any, i: number) => {
      if (q.side.pokemon[i].condition.endsWith('fnt')) return 'pass';
      if (rng() < 0.12) return `switch ${2 + upTo(2)}`;
      const m = a.moves[upTo(a.moves.length) - 1];
      return `move ${m.id}${['normal', 'any'].includes(m.target) ? ` ${upTo(2)}` : ''}${a.canMegaEvo && rng() < 0.6 ? ' mega' : ''}`;
    }).join(', ');
  for (let n = 0; n < 200 && !b.ended; n++) {
    for (const s of b.sides) if (!s.isChoiceDone()) { let ok = false; for (let k = 0; k < 40 && !ok; k++) ok = s.choose(random(s.activeRequest)); if (!ok) s.autoChoose(); }
    b.commitChoices();
  }
  // Each private line is followed by its public one.
  return b.log.flatMap((l: string, i: number) => l.startsWith('|split|') || b.log[i - 1]?.startsWith('|split|') ? [] : [l]).join('\n');
}

const seen: Record<string, number> = {}, gained: number[] = [], before: number[] = [];
let hits = 0, orders = 0;
for (let m = 0; m < 8; m++) {
  const truth = sheets.map(t => t.map(() => { let r = rng(); return SHARES.findIndex(p => (r -= p) <= 0); })) as [number[], number[]];
  const teams = sheets.map((t, s) => t.map((x, i) => ({ ...x, evs: parseSpread(`:${POINTS[Math.max(0, truth[s][i])]}`, true).evs })));
  // The second game has the players the other way round, as if the logs came from two rooms.
  const logs = [play(teams), play([teams[1], teams[0]]), play(teams)], at = truth.flat().map(k => Math.max(0, k));
  // Without any slack the truth must explain every single fact: the formula and the board are Showdown's own.
  const exact = new MatchEvidence(logs, sheets, factory, { hp: 0.02, speed: 1e-4, wrong: 0 });
  for (const f of exact.facts) {
    const p = f.like[at[f.a] * exact.mons[f.b].spreads.length + at[f.b]];
    assert.ok(p > 1e-3, `match ${m + 1}, game ${f.game}, turn ${f.turn}: ${f.text} can't happen with the true points`);
    if (f.kind === 'hit') hits++; else orders++;
  }
  for (const [k, n] of Object.entries(exact.skipped)) seen[k] = (seen[k] || 0) + n;

  const ev = new MatchEvidence(logs, sheets, factory), weightOf = (w: [MonSpreads[], MonSpreads[]], s: number, i: number) => w[s][i].spreads.find(x => same(x.evs, teams[s][i].evs))!.weight;
  const none = ev.seen({ upTo: { game: 1, turn: 1 } }), all = ev.seen(), chair = ev.seen({ upTo: { game: 1, turn: 1 }, player: 0 }), second = ev.seen({ upTo: { game: 2, turn: 1 }, player: 0 });
  for (const s of [0, 1]) sheets[s].forEach((x, i) => {
    assert.ok(Math.abs(all[s][i].spreads.reduce((t, y) => t + y.weight, 0) - 1) < 1e-9);
    assert.ok(Math.abs(weightOf(none, s, i) - 0.9 * SHARES[at[6 * s + i]]) < 1e-9, 'nothing seen yet: usage');
    before.push(weightOf(none, s, i)); gained.push(weightOf(all, s, i));
  });
  // At the first decision a player knows their own points, and nothing yet of the opponent's.
  assert.deepEqual(chair[1], none[1]);
  assert.notDeepEqual(chair[0], none[0]);
  // What comes later doesn't touch what was thought of the opponent, when the player's own points are known for certain.
  const own: [PokemonSet[], PokemonSet[]] = [teams[0], sheets[1]], now = { upTo: { game: 2, turn: 1 }, player: 0 as const };
  const short = spreadsSeen(logs.slice(0, 1), own, factory, now), long = spreadsSeen(logs, own, factory, now);
  short[1].forEach((x, i) => x.spreads.forEach((y, k) => assert.ok(Math.abs(y.weight - long[1][i].spreads[k].weight) < 1e-6)));
  assert.equal(second[1].length, 6);
}
function same(a: StatsTable, b: StatsTable) { return Object.keys(a).every(k => a[k as keyof StatsTable] === b[k as keyof StatsTable]); }
const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
assert.ok(hits > 200 && orders > 200, `enough was read: ${hits} hits, ${orders} orders`);
assert.ok(mean(gained) > 1.8 * mean(before), `the true points gain: ${mean(before).toFixed(2)} to ${mean(gained).toFixed(2)}`);
assert.deepEqual(new MatchEvidence(['|player|p1|A|1|\n|poke|p1|Pikachu, L50|\n|start\n|turn|1'], sheets, factory).skipped, { 'other teams': 1 });
console.log(`Spread evidence test passed: ${hits} hits and ${orders} orders all possible with the true points, whose weight goes from ${mean(before).toFixed(2)} to ${mean(gained).toFixed(2)} in three games. Left out: ${JSON.stringify(seen)}`);
