// What a match shows about stat points: random games between teams whose points are known, read back from their logs.
import assert from 'node:assert/strict';
import { Battle, type PokemonSet, type StatsTable } from '../src/ps.ts';
import { makeRng, parseSpread, SetFactory } from '../src/data/sets.ts';
import { battleLines, parseReplay } from '../src/data/replay.ts';
import { fewSpreads, matchPoints } from '../src/engine/match-points.ts';
import { boardFromReplay } from '../src/engine/replay-board.ts';
import { formatId, POINTS, SHARES, sheets, usage, zero } from './points-teams.ts';
import { about, likeOf, MatchEvidence, spreadsSeen, usualSpreads, type MonSpreads, type Sight, type Strike } from '../src/engine/spread-evidence.ts';

const rng = makeRng(11);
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
let hits = 0, orders = 0, inside = 0, ranges = 0, told = 0, leads = 0, mega = 0;
const off = { usual: 0, now: 0 }, unfit: Record<string, number> = {};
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

  // The Battle Assistant: logs without the chat say the same, my own points are known, and the ranges hold the truth.
  const slim = logs.map(battleLines);
  assert.ok(slim[0].length < logs[0].length);
  const now2 = matchPoints(factory, teams[0], sheets[1], slim.map(log => ({ log }))), start = matchPoints(factory, teams[0], sheets[1], []);
  assert.equal(now2.facts, ev.facts.length);
  now2.mons.forEach((x, i) => {
    assert.equal(start.mons[i].evs, null, 'nothing seen, nothing to say');
    assert.deepEqual(start.mons[i].learned, []);
    if (!x.evs) return;
    for (const r of x.ranges) { const t = teams[1][i].evs[r.stat]; inside += +(t >= r.points[0] && t <= r.points[1]); ranges++; assert.ok(r.value[0] <= r.value[1]); }
    const far = (e: StatsTable) => Object.keys(e).reduce((t, k) => t + Math.abs(e[k as keyof StatsTable] - teams[1][i].evs[k as keyof StatsTable]), 0);
    off.now += far(x.evs); off.usual += far(fewSpreads(usualSpreads(sheets[1][i], factory), 1)[0].evs);
  });

  // What someone tells of a game by hand: the first thing to happen in a turn, on the board as the turn began.
  for (const log of [...logs, ...Array.from({ length: 5 }, () => play(teams))]) {
    const r = parseReplay(log, { formatId }), flip = r.teams[0][0] !== sheets[0][0].species, sights: Sight[] = [];
    if (flip) continue;
    const lines = log.split('\n');
    for (let n = 0, turn = 0; n < lines.length; n++) {
      if (!lines[n].startsWith('|turn|')) continue;
      turn = Number(lines[n].slice(6));
      const rest = lines.slice(n + 1, lines.findIndex((l, j) => j > n && (l === '|' && j > n + 2 || l.startsWith('|upkeep') || l.startsWith('|turn|')))).filter(l => l !== '|' && !l.startsWith('|t:|'));
      // Mega Evolutions come first; whoever tells of the hit has ticked them on the board.
      const megas: string[] = [];
      let weather = '';
      while (/^\|(detailschange|-mega|-weather)\|/.test(rest[0] || '')) { const [, what, x] = rest.shift()!.split('|'); if (what === '-mega') megas.push(x.slice(0, 3)); if (what === '-weather') weather = x; }
      const [, cmd, who, move] = rest[0]?.split('|') || [];
      if (cmd !== 'move') continue;
      const end = rest.findIndex((l, j) => j > 0 && l.startsWith('|move|')), act = rest.slice(1, end < 0 ? undefined : end), dmg = act.filter(l => l.startsWith('|-damage|'));
      if (act.some(l => !/^\|-(damage|crit|supereffective|resisted)\|/.test(l)) || dmg.some(l => l.includes('[from]'))) continue;
      const at = (pos: string) => { const s = pos[1] === '2' ? 1 : 0, m = r.turns[turn - 1].sides[s].mons.find(x => x.slot === (pos[2] === 'b' ? 1 : 0) && !x.fainted); return m && { side: s as 0 | 1, species: m.species }; };
      const board = boardFromReplay(r, turn, 0, sheets, 'open'), user = at(who);
      for (const pos of megas) { const m = at(pos)!; (m.side ? board.opp : board.mine).mons.find(x => x.species === m.species)!.mega = true; mega++; }
      if (weather) board.field.weather = weather;
      if (turn === 1) {
        // As the page has it on the first turn: what the leads set off is left to the engine.
        board.leadTurn = true; board.field = {}; leads++;
        for (const m of [...board.mine.mons, ...board.opp.mons]) m.boosts = {};
      }
      for (const l of dmg) { const [, , pos, hp] = l.split('|'), target = at(pos); if (user && target) sights.push({ kind: 'hit', board, user, move, target, left: Number(hp.split('/')[0].split(' ')[0]), crit: act.some(x => x.startsWith(`|-crit|${pos.slice(0, 3)}`)) }); }
      const next = rest[end]?.split('|'), later = end > 0 && at(next[2]), plainMove = (m: string) => { const d = factory.dex.moves.get(m); return d.priority === 0 && d.category !== 'Status' && m !== 'Grassy Glide'; };
      if (user && later && plainMove(move) && plainMove(next[3]) && !dmg.length) sights.push({ kind: 'order', board, first: user, second: later });
    }
    const seenByHand = new MatchEvidence([sights], sheets, factory, { hp: 0.02, speed: 1e-4, wrong: 0 });
    assert.equal(seenByHand.told.length, sights.length);
    for (const w of seenByHand.told) if (w) unfit[w] = (unfit[w] || 0) + 1;
    for (const f of seenByHand.facts) { const p = f.like[at[f.a] * seenByHand.mons[f.b].spreads.length + at[f.b]]; assert.ok(p > 1e-3, `told: turn ${f.turn}, ${f.text} can't happen with the true points`); told++; }
  }
}
function same(a: StatsTable, b: StatsTable) { return Object.keys(a).every(k => a[k as keyof StatsTable] === b[k as keyof StatsTable]); }
const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
assert.ok(hits > 200 && orders > 200, `enough was read: ${hits} hits, ${orders} orders`);
assert.ok(mean(gained) > 1.8 * mean(before), `the true points gain: ${mean(before).toFixed(2)} to ${mean(gained).toFixed(2)}`);
assert.deepEqual(new MatchEvidence(['|player|p1|A|1|\n|poke|p1|Pikachu, L50|\n|start\n|turn|1'], sheets, factory).skipped, { 'other teams': 1 });
assert.ok(told > 40 && leads > 3 && mega > 3, `${told} told by hand, ${leads} on a first turn`);
assert.ok(!unfit.unlikely, 'no true hit is turned away');
assert.ok(inside / ranges > 0.9, `${inside} of ${ranges} true points inside the ranges`);
assert.ok(off.now < 0.5 * off.usual, `nearer than the usual points: ${off.now} against ${off.usual}`);
// The same six on both sides: whose log it is comes from the side given with it.
{
  const both: [PokemonSet[], PokemonSet[]] = [sheets[0], sheets[0]], one = [32, 0].map(spe => both[0].map(x => ({ ...x, evs: { ...zero, hp: 34 - spe, spe } }))), log = play(one);
  const a = matchPoints(factory, both[0], both[0], [{ log, side: 0 }]), b = matchPoints(factory, both[0], both[0], [{ log, side: 1 }]);
  assert.ok(a.facts > 0 && a.facts === b.facts);
  assert.notDeepEqual(a.mons.map(x => x.ranges), b.mons.map(x => x.ranges));
}
// A sight that can't be: told why, and left out.
{
  const mon = (s: PokemonSet, slot: 0 | 1 | null) => ({ species: s.species, hp: 100, slot, brought: true }), board = { formatId, sheets: 'open' as const, turn: 2, field: {}, mine: { mons: sheets[0].map((x, i) => mon(x, i === 3 ? 0 : i === 2 ? 1 : null)) }, opp: { mons: sheets[1].map((x, i) => mon(x, i === 5 ? 0 : i === 4 ? 1 : null)) } };
  const hit = (move: string, left: number, target = 'Incineroar') => ({ kind: 'hit' as const, board, user: { side: 0 as const, species: 'Garchomp' }, move, target: { side: 1 as const, species: target }, left });
  const r = matchPoints(factory, sheets[0], sheets[1], [{ sights: [hit('Earthquake', 97), hit('Earthquake', 45), hit('Dragon Claw', 100), hit('Rock Slide', 90, 'Milotic'), { kind: 'order', board, first: { side: 1, species: 'Incineroar' }, second: { side: 0, species: 'Garchomp' } }] }]);
  assert.deepEqual(r.told[0].map(x => x.split(' ').slice(0, 2).join(' ')), ['doesn’t fit', '', 'the target’s', 'both have', 'doesn’t fit'], r.told[0].join(' / '));
  assert.equal(r.facts, 1);
  // Watched rather than played: both sides' points are open, and the sides may sit the other way round in another game.
  const sights = [hit('Earthquake', 45)], right = { side: 1 as const, species: 'Garchomp' }, left = { side: 0 as const, species: 'Incineroar' };
  const turned = [{ ...sights[0], board: { ...board, mine: board.opp, opp: board.mine }, user: right, target: left }];
  const a = matchPoints(factory, sheets[0], sheets[1], [{ sights }], true), b = matchPoints(factory, sheets[0], sheets[1], [{ sights: turned, flipped: true }], true);
  assert.deepEqual([a.mons, a.mine], [b.mons, b.mine]);
  assert.deepEqual([a.mine!.length, a.mine!.filter(m => m.hits).map(m => m.species), a.mons.filter(m => m.hits).map(m => m.species)], [6, ['Garchomp'], ['Incineroar']]);
  assert.equal(r.mine, undefined);
  // Struck twice, and only the sum on the screen: worked out here by going through every pair of rolls.
  const pair = [{ board, user: { side: 0 as const, species: 'Garchomp' }, move: 'Earthquake' }, { board, user: { side: 0 as const, species: board.mine.mons.find(x => x.slot === 1)!.species }, move: 'Iron Head' }] as [Strike, Strike], target = { side: 1 as const, species: 'Incineroar' };
  const twice = (left: number): Sight => ({ kind: 'double', hits: pair, target, left }), trust = { hp: 0.01, speed: 1e-4, wrong: 0 }, known = (h: Strike, left: number): Sight => ({ kind: 'hit', ...h, target, left });
  const full = new MatchEvidence([[twice(20)]], sheets, factory, trust), [fact] = full.facts;
  assert.deepEqual([full.told, about(fact).map(k => full.mons[k].set.species)], [[''], [pair[0].user.species, 'Incineroar', pair[1].user.species]]);
  // Whatever is left, it has to be something, and on average what the two take one by one, each from full HP.
  const table = (sight: (left: number) => Sight) => { const e = new MatchEvidence([Array.from({ length: 100 }, (_, l) => sight(l))], sheets, factory, trust); let n = 0; return e.told.map(t => t ? null : e.facts[n++]); };
  const sum = table(twice), ones = pair.map(h => table(l => known(h, l))), cols = full.mons[fact.b].spreads.length, half = (l: number) => l ? l + 0.5 : 0;
  let whole = 0;
  for (let x = 0; x < 3; x++) for (let y = 0; y < cols; y++) for (let z = 0; z < 3; z++) {
    const of = (t: typeof sum, at: number[]) => t.map(f => f ? likeOf(f, at, cols) : 0), all = of(sum, [x, y, z]), [p, q] = [of(ones[0], [x, y]), of(ones[1], [z, y])], total = (l: number[]) => l.reduce((a, b) => a + b, 0), mean = (l: number[]) => l.reduce((a, b, k) => a + b * half(k), 0) / total(l);
    if (all[0] > 1e-6 || p[0] > 1e-6 || q[0] > 1e-6) continue;
    whole++;
    assert.ok(Math.abs(total(all) - 1) < 0.02 && Math.abs(mean(all) - (mean(p) + mean(q) - 100)) < 0.8, `${x} ${y} ${z}: ${total(all)}, ${mean(all)} for ${mean(p)} and ${mean(q)}`);
  }
  assert.ok(whole > 10, `${whole} worked through`);
  const c = matchPoints(factory, sheets[0], sheets[1], [{ sights: [twice(20)] }], true), d = matchPoints(factory, sheets[0], sheets[1], [{ sights: [{ kind: 'double', left: 20, target: left, hits: pair.map(h => ({ ...h, board: turned[0].board, user: { ...h.user, side: 1 as const } })) as [Strike, Strike] }], flipped: true }], true);
  assert.deepEqual([c.mons, c.mine], [d.mons, d.mine]);
  assert.deepEqual([c.mine!.filter(m => m.hits).length, c.mons.filter(m => m.hits).map(m => m.species)], [2, ['Incineroar']]);
}
console.log(`Told by hand: ${told} hits and orders, ${leads} first turns, ${mega} Mega Evolutions; left out ${JSON.stringify(unfit)}. ${(100 * inside / ranges).toFixed(0)}% of true points inside the ranges; ${(off.now / off.usual).toFixed(2)} of the usual points' distance.`);
console.log(`Spread evidence test passed: ${hits} hits and ${orders} orders all possible with the true points, whose weight goes from ${mean(before).toFixed(2)} to ${mean(gained).toFixed(2)} in three games. Left out: ${JSON.stringify(seen)}`);
