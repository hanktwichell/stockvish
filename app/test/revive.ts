// Revival Blessing: Showdown asks for a "switch" to a fainted teammate, who then stays on the bench at half HP (or comes
// back in, if it fell on the field). The board, the engine's own pick and the Showdown player all have to answer that.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory, exportTeam } from '../src/data/sets.ts';
import { playTurn, turnOptions } from '../src/engine/play.ts';
import { parseReplay } from '../src/data/replay.ts';
import { bestChoice, shutdown } from '../src/engine/choose.ts';

const id = 'gen9championsvgc2026regmc', f = new SetFactory(id, (await loadUsage(id))!);
const set = (species: string, moves?: string[]) => ({ ...f.likelySet(species, { noMega: true }), ...(moves ? { moves } : {}) });
const mine = [set('Pawmot', ['Revival Blessing', 'Close Combat', 'Fake Out', 'Protect']), set('Garchomp', ['Explosion', 'Protect', 'Earthquake', 'Dragon Claw']), set('Rillaboom'), set('Incineroar')];
const opp = [set('Sylveon', ['Protect', 'Calm Mind', 'Hyper Voice', 'Wish']), set('Farigiraf', ['Protect', 'Trick Room', 'Psychic', 'Helping Hand']), set('Milotic'), set('Kingambit')];
/** down: which of mine have fainted. */
const board = (down: number[]): any => ({
  formatId: id, sheets: 'open', leadTurn: false, turn: 5, field: {},
  mine: { mons: mine.map((s, i) => ({ species: s.species, set: s, slot: i < 2 ? i : null, brought: true, hp: down.includes(i) ? 0 : 100, fainted: down.includes(i), status: '', boosts: {}, notFirstTurn: true, known: { moves: [], item: '', ability: '' } })) },
  opp: { mons: opp.map((s, i) => ({ species: s.species, set: s, slot: i < 2 ? i : null, brought: true, hp: 100, fainted: false, status: '', boosts: {}, notFirstTurn: true, known: { moves: [], item: '', ability: '' } })) },
});
const play = (b: any, switches: any[] = []) => {
  const o = turnOptions(b, f), find = (l: any[], ...want: string[]) => l.find(x => want.every((w, i) => x.labels[i]?.includes(w)))!.choice;
  return playTurn(b, f, find(o.mine, 'Revival Blessing', b.mine.mons[1].fainted ? '' : 'Protect'), find(o.opp, 'Protect', 'Protect'), 3, switches);
};
const names = (r: any) => r.pending?.mine?.map((x: any) => x.labels.join()).sort();

// One down, one standing on the bench: only the fallen one can be chosen, and it doesn't come in.
let r = play(board([3]));
assert.deepEqual(names(r), ['Pawmot revives Incineroar']);
assert.ok(r.pending!.mine!.some(x => x.choice === r.pending!.suggested.mine));
r = play(board([3]), [{ mine: r.pending!.mine![0].choice }]);
assert.ok(!r.pending);
let inc = r.board.mine.mons[3];
assert.deepEqual([inc.fainted, inc.hp, inc.slot], [false, 50, null]);
assert.equal(r.board.mine.mons[0].slot, 0, 'Pawmot stays in');

// Nobody left on the bench: Showdown still asks, and "pass" isn't an answer.
r = play(board([2, 3]));
assert.deepEqual(names(r), ['Pawmot revives Incineroar', 'Pawmot revives Rillaboom']);
for (const x of r.pending!.mine!) {
  const done = play(board([2, 3]), [{ mine: x.choice }]), back = done.board.mine.mons.filter((m: any, i: number) => i > 1 && !m.fainted);
  assert.equal(back.length, 1); assert.ok(x.labels[0].endsWith(back[0].species));
}
// The heuristic player settles it too, as in the search's lookahead.
assert.ok(play(board([2, 3]), [{ mine: r.pending!.suggested.mine }]).board.mine.mons.filter((m: any) => !m.fainted).length === 3);

// A real game, answered by the Showdown player: the partner blows itself up, then is brought back.
const PS = createRequire(import.meta.url)('pokemon-showdown');
for (const alone of [false, true]) {
  const team = alone ? mine.slice(0, 3).map((s, i) => (i === 2 ? { ...set('Glimmora', ['Explosion', 'Protect', 'Sludge Bomb', 'Power Gem']) } : s)) : mine;
  const pack = (t: any[]) => PS.Teams.pack(PS.Teams.import(exportTeam(t)));
  const b = new PS.Battle({ formatid: 'gen9doublescustomgame', seed: [1, 2, 3, 4], p1: { name: 'A', team: pack(team) }, p2: { name: 'B', team: pack(opp) } });
  // Both sides choose; the other side only ever sets up, and fills its gaps by default.
  const go = (mineIs: string) => {
    if (b.sides[0].activeRequest && !b.sides[0].activeRequest.wait) assert.ok(b.sides[0].choose(mineIs), `${mineIs}: ${b.sides[0].choice.error}`);
    if (b.sides[1].activeRequest && !b.sides[1].activeRequest.wait && !b.sides[1].choose('move calmmind, move trickroom')) b.sides[1].choose('default');
    if (b.allChoicesDone()) b.commitChoices();
    while (b.requestState === 'switch' && b.sides[0].activeRequest?.wait) { b.sides[1].choose('default'); b.commitChoices(); }
  };
  go('default');
  go('move protect, move explosion');
  go('pass, switch 3');
  if (alone) { go('move fakeout 1, move protect'); go('move protect, move explosion'); }
  go(alone ? 'move revivalblessing, pass' : 'move revivalblessing, move 1 1');
  const req = b.sides[0].activeRequest;
  assert.ok(req?.forceSwitch && req.side.pokemon.some((p: any) => p.reviving), 'the game asks whom to revive');
  // What the player would see: its own copy of split lines.
  const log: string[] = []; for (let i = 0; i < b.log.length; i++) { const m = /^\|split\|(p\d)/.exec(b.log[i]); if (m) { log.push(b.log[i + (m[1] === 'p1' ? 1 : 2)]); i += 2; } else log.push(b.log[i]); }
  const choice = await bestChoice(id, log, JSON.parse(JSON.stringify(req)), { ms: 500 });
  if (process.env.SHOW) console.log(JSON.stringify(req.side.pokemon.map((p: any) => [p.ident, p.condition])), choice);
  assert.ok(b.sides[0].choose(choice), `${alone ? 'alone' : 'with a bench'}: "${choice}" refused: ${b.sides[0].choice.error}`);
}

// One use a game: the board remembers it, the replay reader too, and the play isn't offered again.
const used = play(board([3]), [{ mine: 'switch 4, pass' }]).board;
assert.equal(used.mine.mons[0].revivalUsed, true);
assert.ok(!turnOptions({ ...used, turn: 6 }, f).mine.some(x => x.labels.join().includes('Revival Blessing')), 'no second Revival Blessing');
assert.ok(turnOptions(board([3]), f).mine.some(x => x.labels.join().includes('Revival Blessing')));
const log = ['|player|p1|A', '|player|p2|B', ...mine.map(s => `|poke|p1|${s.species}|`), ...opp.map(s => `|poke|p2|${s.species}|`), '|teampreview', '|start',
  '|switch|p1a: Pawmot|Pawmot|100/100', '|switch|p1b: Garchomp|Garchomp|100/100', '|switch|p2a: Sylveon|Sylveon|100/100', '|switch|p2b: Farigiraf|Farigiraf|100/100', '|turn|1',
  '|move|p1b: Garchomp|Explosion|p2a: Sylveon', '|faint|p1b: Garchomp', '|upkeep', '|switch|p1b: Rillaboom|Rillaboom|100/100', '|turn|2',
  '|move|p1a: Pawmot|Revival Blessing|p1a: Pawmot', '|-heal|p1: Garchomp|50/100|[from] move: Revival Blessing', '|upkeep', '|turn|3'];
const back = parseReplay(log.join('\n'), { id: 'x', formatId: id }).turns.at(-1)!.sides[0].mons;
const g = back.find(m => m.species === 'Garchomp')!;
assert.deepEqual([g.fainted, g.hp, g.slot, back.find(m => m.species === 'Pawmot')!.revivalUsed], [false, 50, null, true]);

shutdown();
console.log('Revival Blessing passed.');
process.exit(0);
