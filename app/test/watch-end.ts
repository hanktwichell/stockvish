/**
 * How a watched game ended: games are played in the simulator to the end and followed as in test/watch.ts. No screen
 * comes after the last turn, so who won has to come from what the game writes; and it must never be the wrong side.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory, importTeam, exportTeam, makeRng } from '../src/data/sets.ts';
import { watch, watchAgain, type Ending, type WatchPast } from '../src/engine/watch.ts';
import type { Said } from '../src/engine/battle-text.ts';
import { record, type Past } from './battle-screen.ts';
import { smudge } from './battle-lines.ts';

const format = 'gen9championsvgc2026regmc', factory = new SetFactory(format, await loadUsage(format));
const file = (n: string) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), 'utf8');
const all = [importTeam(file('team-mine.txt')), importTeam(file('team-opp.txt'))], sheets: [string, string] = [exportTeam(all[0]), exportTeam(all[1])], names = all.map(t => t.map(s => s.species).join('\n')) as [string, string];
const follow = (steps: WatchPast[], teams = sheets) => watchAgain(factory, { format, teams, base: { state: null }, steps });
type At = ReturnType<typeof follow>['end'];
const ended = (at: At, said: Said[], ending: Ending = {}, teams = sheets) => watch(factory, { format, teams, script: 'eng', state: at.state, met: at.met, was: at.teams, said, ending });

const GAMES = 16, count = { games: 0, known: 0, rough: 0, roughKnown: 0, plays: 0, moves: 0 };
for (let g = 0; g < GAMES; g++) {
  const { steps, rest, won } = record(all, g), r = follow(steps), last = r.turns.at(-1)!.answer, name = `game ${g}`;
  if (won === null) continue;
  count.games++;
  // It isn't over a line too early, nor in any turn before.
  const faints = rest.flatMap((s, i) => (/ fainted!/.test(s.text) ? [i] : []));
  // (Where one of the winner's went down after the loser's last, it was.)
  const early = ended(r.end, rest.slice(0, faints.at(-1)!)).end ?? null, a = ended(r.end, rest), e = a.end!;
  assert.ok(e, `${name}: over`);
  if (early) { assert.equal(e.left[won], early.left[won] - 1, `${name}: not over yet`); assert.equal(early.won, won, name); }
  steps.slice(1).forEach((s, i) => assert.equal(ended({ state: r.turns[i].answer.state, met: r.turns[i].answer.met, teams: r.turns[i].answer.teams }, s.said!).end ?? null, null, `${name}: still on in turn ${i + 1}`));
  if (e.won !== null) { count.known++; assert.equal(e.won, won, `${name}: who won`); assert.equal(e.how, 'faints'); assert.equal(e.left[1 - won], 0); assert.ok(e.left[won] > 0); assert.match(e.last || '', / fainted/, name); } else assert.deepEqual(e.left, [0, 0], `${name}: only both at once leaves it open`);
  assert.equal(a.change, 'end');
  assert.equal(a.boards, null);
  assert.equal(a.state!.turn, last.state!.turn + 1);
  // The last turn has its plays, like any other.
  for (const d of a.story!.did) { count.plays++; if (d.kind !== 'unknown') count.moves++; }
  // Read badly, with lines missing, and without sheets: it may stay open, but is never wrong.
  for (let k = 0; k < 2; k++) {
    const rng = makeRng(100 * g + k), bad = (s: Said[]) => smudge(s.filter(() => rng() > 0.08), rng, 0.02), closed = follow(steps.map(s => ({ ...s, said: bad(s.said!) })), names);
    const b = ended(closed.end, bad(rest), {}, names).end;
    count.rough++;
    if (b && b.won !== null) { count.roughKnown++; assert.equal(b.won, won, `${name}, read badly: who won`); }
  }
  // The next game: its first screen comes with this one's last lines. Later games start from turn 1 and keep the end.
  const next = record(all, g + 50).steps.slice(0, 2), end: WatchPast = { script: 'eng', said: rest, ending: {} };
  const both = follow([...steps, end, { ...next[0], said: [...rest, ...next[0].said!] }, next[1]]).turns;
  assert.deepEqual(both.slice(steps.length).map(t => [t.change, t.answer.state!.turn]), [['end', steps.length + 1], ['game', 1], ['turn', 2]], name);
}
assert.ok(count.known >= 0.9 * count.games && count.roughKnown > 0.7 * count.rough, JSON.stringify(count));

// ---- what else ends a game ----
{
  const { steps } = record(all, 3), two = follow(steps.slice(0, 2)), say = (...t: string[]): Said[] => t.map(text => ({ text, gap: true }));
  const quit = ended(two.end, say('The battle has ended due to a forfeit.')).end!;
  assert.deepEqual([quit.won, quit.how], [null, 'forfeit'], 'the notice doesn’t say who');
  assert.deepEqual([ended(two.end, [], { won: 1 }).end!.won, ended(two.end, [], { won: 1 }).end!.how], [1, 'viewer']);
  assert.equal(ended(two.end, []).end ?? null, null);
  assert.equal(ended(two.end, [], { force: true }).end!.won, null, 'the next game is on, and nobody saw this one end');
  // By a player's name, known from whom they sent out.
const out = [0, 1].map(k => steps[0].reading.slots.slice(2 * k, 2 * k + 2).map(x => x!.name)), [left, right] = [0, 1].map(k => out[k].find(n => !out[1 - k].includes(n)));
  steps[0].said = say(`Misty sent out ${left}!`, `Brock sent out ${right}!`);
  const said = follow([steps[0], { ...steps[1], said: [] }]).end;
  assert.deepEqual([['Misty', 0], ['Brock', 1], ['Somebody', null]].map(([n]) => ended(said, say(`${n} won the battle!`)).end!.won), [0, 1, null]);
  // Taken for over by mistake: the next turn shows that it wasn't.
  const on: Past[] = [steps[0], steps[1], steps[2]], wrong: WatchPast = { script: 'eng', said: say('The battle has ended due to a forfeit.'), ending: {} };
  assert.deepEqual(follow([on[0], on[1], wrong, on[2]]).turns.map(t => [t.change, t.answer.state!.turn, t.from]), [['game', 1, 0], ['turn', 2, 1], ['turn', 3, 2]]);
  // The viewer said so, and the next screen is another: that's the next game, even in the middle of it.
  assert.deepEqual(follow([on[0], on[1], { script: 'eng', said: [], ending: { won: 0 } }, on[2]]).turns.map(t => t.change), ['game', 'turn', 'end', 'game']);
}
console.log(`Watch, endings: ${count.known} of ${count.games} winners known, ${count.moves} of ${count.plays} last plays; read badly and without sheets ${count.roughKnown} of ${count.rough}, none wrong.`);
process.exit(0);
