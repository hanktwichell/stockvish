/**
 * The hits and turn orders of a watched match (watch-hits.ts): games with known stat points are played in the simulator
 * and shown to the tracker as the video would, screen by screen with the lines in between. Every fact it draws from them
 * has to be possible with the true points, and together they have to bring the guess nearer to those.
 */
import assert from 'node:assert/strict';
import { Battle, STATS, toID, type PokemonSet, type StatsTable } from '../src/ps.ts';
import { exportTeam, makeRng, parseSpread, SetFactory } from '../src/data/sets.ts';
import { about, likeOf, MatchEvidence, usualSpreads, type Sight } from '../src/engine/spread-evidence.ts';
import { fewSpreads } from '../src/engine/match-points.ts';
import { watch, type WatchAnswer, type WatchAsk } from '../src/engine/watch.ts';
import { linesOf } from './battle-lines.ts';
import { screen } from './battle-screen.ts';
import { formatId, POINTS, SHARES, sheets, usage } from './points-teams.ts';

const factory = new SetFactory(formatId, usage), rng = makeRng(7), dex = factory.dex;
let turnsRight = 0, mended = 0;
const upTo = (n: number) => 1 + Math.floor(rng() * n);
/** Random moves, with a liking for attacks. */
const random = (q: any): string => q.teamPreview ? 'team ' + [1, 2, 3, 4, 5, 6].map(n => [rng(), n]).sort((x, y) => x[0] - y[0]).slice(0, 4).map(x => x[1]).join('')
  : !q.active ? 'default' : q.active.map((a: any, i: number) => {
    if (q.side.pokemon[i].condition.endsWith('fnt')) return 'pass';
    if (rng() < 0.12) return `switch ${2 + upTo(2)}`;
    const m = a.moves[upTo(a.moves.length) - 1];
    return `move ${m.id}${['normal', 'any'].includes(m.target) ? ` ${upTo(2)}` : ''}${a.canMegaEvo && rng() < 0.6 ? ' mega' : ''}`;
  }).join(', ');

/** Who is out, HP, faints and Mega Evolutions as they are. */
function followed(b: any, a: WatchAnswer, flipped: boolean) {
  a.state!.sides.forEach((s, k) => s.mons.forEach((m, i) => {
    const side = flipped ? 1 - k : k, p = b.sides[side].pokemon.find((q: any) => q.set.species === sheets[side][i].species), what = `turn ${b.turn}, ${sheets[side][i].species}`;
    if (!p) return;
    assert.equal(m.fainted, p.fainted, `${what}: fainted`);
    assert.equal(m.slot !== null, !p.fainted && b.sides[side].active.includes(p), `${what}: out`);
    if (m.slot !== null) assert.equal(m.hp, Math.max(1, Math.floor(100 * p.hp / p.maxhp)), `${what}: HP`);
  }));
  turnsRight++;
}
/** HP misread, and put right by the viewer: the hit goes with the correction. */
function mend(ask: WatchAsk, right: WatchAnswer, hit: Extract<Sight, { kind: 'hit' }>) {
  const { side, species } = hit.target, hp = right.shown![side].find(m => m.species === species)!.hp, wrong = structuredClone(ask);
  const slot = wrong.reading!.slots.find((x, i) => x && i >> 1 === side && x.number === String(hp) && species.startsWith(x.name))!;
  Object.assign(slot, { number: String(hp + 9), bar: (hp + 9) / 100 });
  const off = watch(factory, structuredClone(wrong)), back = watch(factory, { ...wrong, fix: { mons: [{ side, species, hp }] } });
  assert.notDeepEqual(off.sights, right.sights);
  assert.deepEqual(back.sights, right.sights);
}

/** A game as watched: what each turn gave away. `missed`: how many of the lines go unread. */
function game(teams: PokemonSet[][], flipped: boolean, missed: number): Sight[][] {
  const b: any = new Battle({ formatid: formatId as any, seed: [1, 2, 3, 4].map(() => Math.floor(rng() * 65536)) as any }), out: Sight[][] = [];
  teams.forEach((team, i) => b.setPlayer(i ? 'p2' : 'p1', { name: i ? 'Bob' : 'Alice', team: team.map(x => ({ ...x })) }));
  const order = teams.map(t => t.map((_, i) => i).sort(() => rng() - 0.5)), given = (flipped ? [1, 0] : [0, 1]).map(s => exportTeam(sheets[s])) as [string, string];
  let last: WatchAnswer | null = null, at = 0, turn = 0, said: any[] = [];
  const out2 = new Map<string, string>();
  for (let n = 0; n < 120 && !b.ended; n++) {
    said.push(...linesOf(b.log.slice(at).filter((_: string, i: number, a: string[]) => !a[i - 2]?.startsWith('|split')), dex, 'en', flipped, out2).filter(() => rng() >= missed));
    at = b.log.length;
    if (b.requestState === 'move' && b.turn !== turn) {
      turn = b.turn;
      const ask: WatchAsk = { format: formatId, script: 'eng', teams: given, state: last?.state || null, was: last?.teams, met: last?.met, reading: screen(b, teams, order, 0, flipped), said };
      last = watch(factory, ask);
      said = [];
      if (!missed) followed(b, last, flipped);
      const hit = last.sights?.find(s => s.kind === 'hit' && s.left > 0);
      if (hit?.kind === 'hit' && !mended) { mended++; mend(ask, last, hit); }
      assert.deepEqual(last.unknown, []);
      if (last.sights) out.push(last.sights);
      if (process.env.SHOW && last.sights) console.log(turn, last.sights.map(s => s.kind === 'hit' ? `${s.user.species} ${s.move} ${s.target.species} ${s.left}` : s.kind === 'double' ? `${s.hits.map(h => `${h.user.species} ${h.move}`).join(' + ')} ${s.target.species} ${s.left}` : `${s.first.species}<${s.second.species}`).join(' | '));
    }
    for (const s of b.sides) if (!s.isChoiceDone()) { let ok = false; for (let k = 0; k < 40 && !ok; k++) ok = s.choose(random(s.activeRequest)); if (!ok) s.autoChoose(); }
    b.commitChoices();
  }
  return out;
}

const far = (a: StatsTable, b: StatsTable) => STATS.reduce((t, k) => t + Math.abs(a[k] - b[k]), 0);
let hits = 0, doubles = 0, orders = 0, turns = 0, wrong = 0, rough = 0, misled = 0; const off = { usual: 0, now: 0, rough: 0 }, why: Record<string, number> = {};
const GAMES = 3, MATCHES = Number(process.env.MATCHES || 8);
for (let m = 0; m < MATCHES; m++) {
  const at = sheets.map(t => t.map(() => { let r = rng(); return Math.max(0, SHARES.findIndex(p => (r -= p) <= 0)); }));
  const teams = sheets.map((t, s) => t.map((x, i) => ({ ...x, evs: parseSpread(`:${POINTS[at[s][i]]}`, true).evs }))), flipped = m % 2 === 1, own = (flipped ? [sheets[1], sheets[0]] : sheets) as [PokemonSet[], PokemonSet[]];
  for (const missed of [0, 0.08]) {
    const games = Array.from({ length: GAMES }, () => game(teams, flipped, missed)), sights = games.map(g => g.flat());
    {
      if (!missed) turns += games.flat().length;
      // Without any slack the truth has to explain every fact: nothing may be put down to the wrong move.
      const exact = new MatchEvidence(sights, own, factory, { hp: 0.1, speed: 1e-4, wrong: 0 });
      if (!missed) for (const w of exact.told) if (w) why[w] = (why[w] || 0) + 1;
      for (const f of exact.facts) {
        const place = (k: number) => { const c = exact.mons[k]; return at[flipped ? 1 - c.side : c.side][c.index]; };
        const p = likeOf(f, about(f).map(place), exact.mons[f.b].spreads.length);
        if (!(p > (f.trio ? 1e-5 : 1e-3))) { if (missed) misled++; else wrong++; if (process.env.SHOW) console.log(`WRONG match ${m} game ${f.game} turn ${f.turn}: ${f.text}`); }
        if (missed) rough++; else if (f.trio) doubles++; else if (f.kind === 'hit') hits++; else orders++;
      }
    }
    const seen = new MatchEvidence(sights, own, factory).seen();
    own.forEach((t, s) => t.forEach((x, i) => { const truth = teams[flipped ? 1 - s : s][i].evs; if (missed) off.rough += far(fewSpreads(seen[s][i].spreads, 1)[0].evs, truth); else { off.now += far(fewSpreads(seen[s][i].spreads, 1)[0].evs, truth); off.usual += far(fewSpreads(usualSpreads(x, factory), 1)[0].evs, truth); } }));
  }
}
console.log(`Watched hits: ${hits} hits, ${doubles} pairs of hits and ${orders} orders from ${turns} turns of ${MATCHES} matches, ${wrong} impossible; with 1 line in 12 unread ${rough} facts, ${misled} impossible. Points off the real ones per Pokémon: ${[off.usual, off.now, off.rough].map(x => (x / MATCHES / 12).toFixed(1)).join(', ')} (before, after three games, with lines unread).`, why);
assert.equal(wrong, 0);
assert.ok(misled <= rough * 0.01, 'unread lines mislead');
assert.ok(mended && turnsRight > 100);
assert.ok(hits > turns * 0.4 && doubles > turns * 0.05 && orders > turns, 'too few facts');
assert.ok(off.now < off.usual * 0.7 && off.rough < off.usual * 0.8, 'the points come nearer');
