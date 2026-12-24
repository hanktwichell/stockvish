/**
 * Correcting a misread turn: games are played in the simulator and followed as in test/watch.ts, once as they were and
 * once with one thing misread. After the correction, that turn and every later one have to be as if it was read right.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Battle } from '../src/ps.ts';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory, importTeam, exportTeam, makeRng } from '../src/data/sets.ts';
import { watch, watchAgain, watchMenu, type Reading, type WatchBase, type WatchPast, type WatchTurn } from '../src/engine/watch.ts';
import type { Fix } from '../src/engine/watch-fix.ts';
import type { Did } from '../src/engine/watch-story.ts';
import { policyChoice } from '../src/engine/policy.ts';
import { screen } from './battle-screen.ts';
import { linesOf } from './battle-lines.ts';

const format = 'gen9championsvgc2026regmc', factory = new SetFactory(format, await loadUsage(format)), dex = factory.dex;
const file = (n: string) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), 'utf8');
const all = [importTeam(file('team-mine.txt')), importTeam(file('team-opp.txt'))], sheets: [string, string] = [exportTeam(all[0]), exportTeam(all[1])];
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** A game as the page would read it: one reading a turn, with the lines before it. */
function record(g: number): WatchPast[] {
  const rng = makeRng(g + 1), pick = all.map(t => t.map((_, i) => i).sort(() => rng() - 0.5).slice(0, 4)), order = all.map(t => t.map((_, i) => i).sort(() => rng() - 0.5));
  const battle = new Battle({ formatid: format as any, seed: [g + 1, 2, 3, 4] }), steps: WatchPast[] = [];
  all.forEach((t, s) => battle.setPlayer(s ? 'p2' : 'p1', { name: `P${s}`, team: t.map(x => ({ ...x })) }));
  if (battle.requestState === 'teampreview') battle.makeChoices(...pick.map(p => 'team ' + p.map(i => i + 1).join('')));
  let turn = 0, at = 0, said: any[] = [];
  for (let guard = 0; guard < 80 && !battle.ended; guard++) {
    said.push(...linesOf(battle.log.slice(at).filter((_: string, i: number, a: string[]) => !a[i - 2]?.startsWith('|split')), dex, 'en', false));
    at = battle.log.length;
    if (battle.requestState === 'move' && battle.turn !== turn) { turn = battle.turn; steps.push({ reading: screen(battle, all, order, 0, false), said, script: 'eng' }); said = []; }
    const choices = [0, 1].map(s => (battle.sides[s].requestState || (battle.sides[s].activeRequest && !battle.sides[s].activeRequest.wait) ? policyChoice(battle, s, rng) : ''));
    battle.log.length = at; // the policy's damage estimates write there too
    battle.makeChoices(...choices);
  }
  return steps;
}
const again = (steps: WatchPast[], base: WatchBase = { state: null }) => watchAgain(factory, { format, teams: sheets, base: copy(base), steps: copy(steps) });
/** What the page shows and judges. */
const view = (t: WatchTurn, did = true) => copy({ change: t.change, boards: t.answer.boards, shown: t.answer.shown, ...(did ? { did: t.answer.story?.did } : {}) });
const alike = (got: WatchTurn[], want: WatchTurn[], what: string, did = true) => {
  assert.equal(got.length, want.length, `${what}: turns`);
  got.forEach((t, i) => assert.deepEqual(view(t, did), view(want[i], did), `${what}: turn ${i + 1}`));
};
/** The game with one step changed: it must come out different, and right again with the correction. */
const tried: Record<string, number> = {};
function mend(what: string, g: number, clean: WatchPast[], want: WatchTurn[], k: number, spoil: (s: WatchPast) => void, at: number, fix: Fix, did = true) {
  // From the turn before, as the page does.
  const steps = copy(clean).slice(k - 1), base = want[k - 1].base, name = `game ${g}, ${what} at turn ${k + 1}`;
  want = want.slice(k - 1); at -= k - 1;
  spoil(steps[1]);
  assert.notDeepEqual(again(steps, base).turns.map(t => view(t)), want.map(t => view(t)), `${name}: makes a difference`);
  steps[at].fix = fix;
  const r = again(steps, base);
  alike(r.turns, want, name, did);
  // The misread screen is still there: looked at again, it changes nothing.
  const t = r.turns[at].answer, same = watch(factory, { format, teams: sheets, script: 'eng', state: t.state, met: t.met, was: t.teams, reading: copy(steps[at].reading) });
  assert.equal(same.change, 'same', `${name}: the same screen again`);
  tried[what] = (tried[what] || 0) + 1;
}

let turns = 0;
for (let g = 0; g < 12; g++) {
  const clean = record(g), want = again(clean).turns, rng = makeRng(g + 100), pickOf = <T>(a: T[]) => a[Math.floor(rng() * a.length)];
  assert.equal(want.length, clean.length, `game ${g}`);
  turns += want.length;
  for (let k = 1; k < clean.length; k++) {
    const shown = want[k].answer.shown!, slots = clean[k].reading.slots, here = slots.flatMap((s, i) => (s ? [i] : []));
    const slot = pickOf(here), side = (slot >> 1) as 0 | 1, mon = shown[side].find(m => m.slot === (slot & 1))!;
    // Its HP, by enough that nothing else explains it. Not by chance what it really has a turn later: nobody could tell.
    const later = want[k + 1]?.answer.shown![side].find(m => m.species === mon.species)?.hp ?? 0, by = Math.abs(later - (mon.hp > 50 ? mon.hp - 30 : mon.hp + 30)) > 12 ? 30 : 15;
    const wrong = mon.hp > 50 ? mon.hp - by : mon.hp + by;
    mend('HP', g, clean, want, k, s => { Object.assign(s.reading.slots[slot]!, { number: String(wrong), bar: wrong / 100 }); s.reading.icons![side]!.forEach(x => { if (x.active && Math.abs(x.hp! * 100 - mon.hp) < 1.5) x.hp = wrong / 100; }); }, k, { mons: [{ side, species: mon.species, hp: mon.hp }] });
    if (!mon.status) mend('status', g, clean, want, k, s => { s.reading.slots[slot]!.status = 'par'; }, k, { mons: [{ side, species: mon.species, status: '' }] });
    // Somebody on the bench taken for fainted. Later it comes back, which looked like a new game.
    const bench = shown.flatMap((t, s) => t.filter(m => m.slot === null && m.seen && !m.fainted).map(m => ({ side: s as 0 | 1, m })))[0];
    if (bench) {
      const icon = clean[k].reading.icons![bench.side]!.findIndex(x => !x.active && !x.fainted && x.hp != null);
      mend('fainted', g, clean, want, k, s => { Object.assign(s.reading.icons![bench.side]![icon], { fainted: true, hp: 0, status: '' }); }, k, { mons: [{ side: bench.side, species: bench.m.species, fainted: false, hp: bench.m.hp, status: bench.m.status as any }] });
    }
    // Weather that isn't there; or that's there and was read as another.
    const real = want[k].answer.state!.timers, sky = clean[k].reading.conditions!.findIndex(c => c.zone === 'field' && ['Rain', 'Harsh Sunlight', 'Sandstorm', 'Snow'].includes(c.text));
    mend('weather', g, clean, want, k, s => { if (sky < 0) s.reading.conditions!.push({ zone: 'field', text: 'Sandstorm', count: '4/5' }); else s.reading.conditions![sky].text = s.reading.conditions![sky].text === 'Snow' ? 'Rain' : 'Snow'; }, k, { timers: real });
    // A play: the wrong move read, or none at all. The turn it was made in is the one before.
    const did = want[k].answer.story!.did, moved = did.filter(d => d.kind === 'move' && clean[k].said!.filter(s => s.text.includes(' used ') && s.text.includes(d.species)).length === 1);
    const d = moved.length ? pickOf(moved) : null, line = d && clean[k].said!.findIndex(s => s.text.includes(' used ') && s.text.includes(d.species));
    if (d && line != null) {
      const others = all[d.side].find(x => x.species === d.species)!.moves.map(m => dex.moves.get(m)).filter((m: any) => m.id !== d.move && !m.stallingMove && !dex.moves.get(d.move).stallingMove);
      const plays: Did[] = [{ ...d }], move = dex.moves.get(d.move).name;
      if (others.length) mend('another move', g, clean, want, k, s => { s.said![line].text = s.said![line].text.replace(move, others[0].name); }, k - 1, { plays });
      // Without its line, what the move did to the one that used it may be put down to somebody else, so only the play counts.
      const steps = copy(clean.slice(k - 1, k + 1));
      steps[1].said!.splice(line, 1);
      steps[0].fix = { plays };
      const got = again(steps, want[k - 1].base).turns;
      assert.deepEqual(got[1].answer.story!.did.find(x => x.side === d.side && x.species === d.species), d, `game ${g}, a move not read at turn ${k + 1}`);
      tried['a move not read'] = (tried['a move not read'] || 0) + 1;
    }
    // A screen caught in the middle of the turn, taken for one of its own.
    const half = copy(clean[k]), rest = copy(clean[k]), cut = Math.ceil(clean[k].said!.length / 2);
    half.said = half.said!.slice(0, cut); rest.said = rest.said!.slice(cut);
    half.reading = copy(clean[k - 1].reading);
    Object.assign(half.reading.slots.find(Boolean)!, { number: '37', bar: 0.37 });
    const steps = [copy(clean[k - 1]), half, rest, ...copy(clean.slice(k + 1))], base = want[k - 1].base, now = want.slice(k - 1), extra = again(steps, base).turns;
    if (extra.length === now.length + 1 && extra[1].change === 'turn') {
      half.fix = { join: true };
      const got = again(steps, base).turns;
      assert.equal(got.length, now.length, `game ${g}: not a turn at ${k + 1}`);
      const plain = (t: WatchTurn) => t.answer.shown!.map(s => s.map(m => [m.species, m.hp, m.status, m.fainted, m.slot, m.seen]));
      got.forEach((t, i) => { assert.equal(t.answer.state!.turn, k + i); assert.deepEqual(plain(t), plain(now[i])); });
      assert.deepEqual(got[1].answer.story!.did.map(x => [x.species, x.kind, x.move]), did.map(x => [x.species, x.kind, x.move]), 'the plays of both halves');
      tried['not a turn'] = (tried['not a turn'] || 0) + 1;
    }
  }
}
for (const what of ['HP', 'status', 'weather', 'another move', 'a move not read', 'not a turn']) assert.ok(tried[what] > 20, `${what}: ${tried[what]}`);

// ---- somebody on the bench taken for fainted: when it comes back, that looks like a new game ----
{
  const icon = (hp: number | null, active = false) => ({ active, hp, status: '', fainted: hp === 0 }), rest = [icon(null), icon(null), icon(null)];
  const see = (names: string[], left: number[], hp: number, more: object[]): WatchPast => ({ script: 'eng', reading: { view: 'spectator', slots: names.map(name => ({ name, number: String(hp), bar: hp / 100, status: '' })), icons: [left.map((h, i) => icon(h, i < 2 ? names.slice(0, 2).includes(['Charizard', 'Incineroar'][i]) : names.includes('Rillaboom'))).concat(rest), [icon(hp / 100, true), icon(hp / 100, true), icon(null), ...rest]], conditions: [], ...Object.assign({}, ...more) } });
  const foes = ['Whimsicott', 'Farigiraf'], steps = [see(['Charizard', 'Incineroar', ...foes], [1, 1], 100, []), see(['Rillaboom', 'Incineroar', ...foes], [0.6, 0.8, 0.8], 80, []), see(['Charizard', 'Incineroar', ...foes], [0.6, 0.6, 0.6], 60, [])];
  steps[0].reading.icons![0]!.push(icon(null));
  assert.deepEqual(again(steps).turns.map(t => t.change), ['game', 'turn', 'turn']);
  Object.assign(steps[1].reading.icons![0]![0], { fainted: true, hp: 0 });
  assert.deepEqual(again(steps).turns.map(t => t.change), ['game', 'turn', 'game']);
  steps[1].fix = { mons: [{ side: 0, species: 'Charizard', fainted: false, hp: 60 }] };
  const r = again(steps).turns;
  assert.deepEqual(r.map(t => [t.change, t.answer.state!.turn]), [['game', 1], ['turn', 2], ['turn', 3]]);
}

// ---- what only the viewer can know ----
{
  const steps = record(3), base = again(steps).turns, k = 1, at = base[k].answer, mon = at.shown![0].find(m => m.slot === 0)!;
  const menu = watchMenu(factory, { format, teams: sheets, script: 'eng', state: at.state, met: at.met, was: at.teams });
  assert.deepEqual(menu.map(s => [s.open, s.mons.length]), [[false, 6], [false, 6]]);
  assert.deepEqual(menu[0].mons.map(m => m.moves.length), [4, 4, 4, 4, 4, 4]);
  steps[k].fix = { mons: [{ side: 0, species: mon.species, gone: true, boosts: { atk: 2, spe: 9 }, effects: { taunt: true, substitute: true } }], timers: [{ key: 'tailwind', side: 1, what: '', left: 3 }] };
  const b = again(steps).turns[k].answer.boards![0], m = b.mine.mons.find(x => x.species === mon.species)!;
  assert.deepEqual([m.itemConsumed, m.boosts, m.taunted, m.substituteHp, b.opp.tailwind], [true, { atk: 2, spe: 6 }, 2, 25, 3]);
  // Another Pokémon than the one that was read, on a side without a sheet.
  const show = (names: string[], hp: number): Reading => ({ view: 'spectator', slots: names.map(name => ({ name, number: String(hp), bar: hp / 100, status: '' })), icons: [null, null], conditions: [] });
  const ask = { format, teams: ['', ''] as [string, string], base: { state: null }, steps: [show(['Garchomp', 'Incineroar', 'Pelipper', 'Archaludon'], 100), show(['Garchomp', 'Rillaboom', 'Pelipper', 'Archaludon'], 60)].map(reading => ({ reading, script: 'eng' })) };
  const r = watchAgain(factory, { ...ask, named: [{ side: 0, name: 'Incineroar', species: 'Volcarona' }] });
  assert.deepEqual(r.turns.map(t => t.answer.met[0]), [['Garchomp', 'Volcarona'], ['Garchomp', 'Volcarona', 'Rillaboom']]);
  assert.ok(watchMenu(factory, { ...ask, script: 'eng', state: r.end.state, met: r.end.met, was: r.end.teams })[0].mons[0].moves.length > 4, 'a guessed set: every move it may have');
}
console.log(`Watch, corrections: ${turns} turns of 12 games; put right again: ${Object.entries(tried).map(([k, n]) => `${k} ${n}`).join(', ')}.`);
process.exit(0);
