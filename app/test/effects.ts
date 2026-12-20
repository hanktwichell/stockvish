// Checks that board effects (Encore, Taunt, Disable, Substitute, Perish Song, charging...) are applied and enforced.
import assert from 'node:assert/strict';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory } from '../src/data/sets.ts';
import { createBattle, type ConcreteBoard } from '../src/engine/state.ts';
import { jointActions, describeAction } from '../src/engine/choices.ts';

const id = 'gen9championsvgc2026regmc';
const f = new SetFactory(id, await loadUsage(id));
const set = (species: string, moves: string[]) => ({ ...f.likelySet(species), moves });
const side = (sets: any[], extra: any[]) => ({
  conditions: {},
  mons: sets.map((s, i) => ({ set: s, board: { species: s.species, hp: 100, slot: i < 2 ? i : null, notFirstTurn: true, ...(extra[i] || {}) } })),
});
const board: ConcreteBoard = {
  formatId: id, leadTurn: false, turn: 4, field: {},
  sides: [
    side([set('Sneasler', ['Close Combat', 'Dire Claw', 'Protect', 'Fake Out']), set('Kingambit', ['Kowtow Cleave', 'Iron Head', 'Sucker Punch', 'Protect']), f.likelySet('Rillaboom'), f.likelySet('Garchomp')],
      [{ encore: { move: 'Protect', turns: 2 }, substituteHp: 20, leechSeeded: true }, { perishCount: 1, taunted: 2, disabled: { move: 'Sucker Punch', turns: 3 } }]),
    side([set('Charizard', ['Heat Wave', 'Protect', 'Weather Ball', 'Solar Beam']), f.likelySet('Incineroar'), f.likelySet('Floette'), f.likelySet('Whimsicott')],
      [{ charging: { move: 'Solar Beam', target: 2 }, saltCured: true }, { drowsy: true, throatChopped: true, confused: true }]),
  ] as any,
};
const b = createBattle(board);
const [sneasler, gambit] = b.sides[0].active, [zard, incin] = b.sides[1].active;
assert.equal(sneasler.volatiles.encore?.move, 'protect');
assert.ok(sneasler.volatiles.substitute?.hp > 0);
assert.equal(gambit.volatiles.perishsong?.duration, 1);
assert.ok(zard.volatiles.twoturnmove && incin.volatiles.yawn && incin.volatiles.throatchop);

const mine = jointActions(b, 0), theirs = jointActions(b, 1);
const labels = (side: number, j: any[], pos: number) => new Set(j.map(a => describeAction(b, side, a.actions[pos])));
const sneaslerMoves = [...labels(0, mine, 0)].filter(l => !l.includes('switch'));
assert.deepEqual(sneaslerMoves, ['Sneasler: Protect'], 'Encore locks the move');
const gambitMoves = [...labels(0, mine, 1)].join(' | ');
assert.ok(!/Sucker Punch|Protect/.test(gambitMoves), 'Taunt and Disable remove moves: ' + gambitMoves);
assert.deepEqual([...labels(1, theirs, 0)].filter(l => !l.includes('switch')), ['Charizard: Solar Beam'], 'charging locks the move');

b.makeChoices(mine.find(j => j.actions[1].kind === 'move')!.choice, theirs[0].choice);
assert.ok(gambit.fainted, 'Perish Song count 1 faints at end of turn');
assert.equal(incin.status, 'slp', 'Yawn puts the drowsy Pokémon to sleep');
console.log('Effects test passed.');
