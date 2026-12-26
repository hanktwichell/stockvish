// Replay import: the protocol log is replayed into per-turn board snapshots.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseReplay } from '../src/data/replay.ts';
import { boardFromReplay, labelMatches } from '../src/engine/replay-board.ts';
import { positionLog } from '../src/engine/position-log.ts';
import { SetFactory } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';

const log = readFileSync(new URL('./fixtures/regmc-sample.log', import.meta.url), 'utf8');
const r = parseReplay(log);
assert.equal(r.formatId, 'gen9championsvgc2026regmc');
assert.deepEqual(r.players, ['Alice', 'Bob']);
assert.equal(r.winner, 'Alice');
assert.equal(r.turns.length, 10);
assert.deepEqual([r.playedAt, parseReplay(`|t:|1797937737\n${log}\n|t:|1797937999`).playedAt], [undefined, 1797937737000], 'when it started, if the log says');
assert.deepEqual(r.teams.map(t => t.length), [6, 6]);

const mon = (turn: number, side: number, species: string) => r.turns[turn - 1].sides[side].mons.find(m => m.species === species)!;
// Turn 1: leads, nothing revealed, Fake Out available.
assert.equal(mon(1, 0, 'Froslass').slot, 0);
assert.equal(mon(1, 0, 'Sneasler').notFirstTurn, false);
assert.deepEqual(r.turns[0].actions[0].map(a => `${a.species}:${a.mega ? 'M+' : ''}${a.move}`), ['Sneasler:Fake Out', 'Froslass:M+Blizzard']);
// Turn 2: Mega Froslass's Snow Warning set snow on turn 1 (5 turns, one has passed); Protect last turn.
assert.equal(r.turns[1].field.weather, 'snowscape');
assert.equal(r.turns[1].field.weatherTurns, 4);
assert.equal(mon(2, 0, 'Froslass').mega, true);
assert.equal(mon(2, 0, 'Froslass').known.item, 'Froslassite');
assert.equal(mon(2, 1, 'Whimsicott').protectedLastTurn, true);
// Turn 3: Tailwind (set turn 2) has 3 turns left; Focus Sash and White Herb used up; freeze.
assert.equal(r.turns[2].sides[1].tailwind, 3);
assert.equal(mon(3, 1, 'Whimsicott').itemConsumed, true);
assert.equal(mon(3, 1, 'Whimsicott').known.item, 'Focus Sash');
assert.equal(mon(3, 1, 'Sneasler').status, 'frz');
// Turn 3: both sides switched Sneasler out for Basculegion.
assert.ok(r.turns[2].actions[0].some(a => a.kind === 'switch' && a.species === 'Sneasler' && a.switchTo === 'Basculegion'));
// Turn 10: Basculegion is Encored into Protect.
assert.equal(mon(10, 0, 'Basculegion').fx.encoreMove, 'Protect');
assert.equal(mon(10, 1, 'Whimsicott').fainted, true);
// Whom a move was aimed at: who stood there when it was chosen, not who switched in. Unsure when Follow Me drew it, or a Pokémon on that side had just fainted.
const short = (turn: string) => parseReplay(['|gametype|doubles', '|player|p1|A|1|', '|player|p2|B|2|', '|gen|9', '|tier|[Gen 9 Champions] VGC 2026 Reg M-D', '|teampreview|4', '|start',
  '|switch|p1a: Garchomp|Garchomp, L50|100/100', '|switch|p1b: Sneasler|Sneasler, L50|100/100', '|switch|p2a: Heatran|Heatran, L50|100/100', '|switch|p2b: Clefairy|Clefairy, L50|100/100', '|turn|1', ...turn.split('\n'), '|', '|upkeep', '|turn|2'].join('\n')).turns[0].actions[0].map(a => [a.move, a.targetSpecies, !!a.unsure]);
assert.deepEqual(short('|switch|p2a: Gholdengo|Gholdengo, L50|100/100\n|move|p1a: Garchomp|Earth Power|p2a: Gholdengo\n|move|p1b: Sneasler|Protect|p1b: Sneasler'), [['Earth Power', 'Heatran', false], ['Protect', 'Sneasler', false]]);
assert.deepEqual(short('|move|p2b: Clefairy|Follow Me|p2b: Clefairy\n|move|p1a: Garchomp|Earth Power|p2b: Clefairy'), [['Earth Power', 'Clefairy', true]]);
assert.deepEqual(short('|move|p1b: Sneasler|Close Combat|p2a: Heatran\n|-damage|p2a: Heatran|0 fnt\n|faint|p2a: Heatran\n|move|p1a: Garchomp|Earth Power|p2b: Clefairy'), [['Close Combat', 'Heatran', false], ['Earth Power', 'Clefairy', true]]);
// A Choice item holds a Pokémon to its last move until it leaves, loses the item, or is handed another (Frisk only looks at it).
const held = (turn: string, item = 'Choice Scarf', reply = '') => {
  const log = ['|gametype|doubles', '|player|p1|A|1|', '|player|p2|B|2|', '|gen|9', '|tier|[Gen 9 Champions] VGC 2026 Reg M-D', '|poke|p1|Garchomp, L50|', '|poke|p1|Sneasler, L50|', '|poke|p2|Heatran, L50|', '|poke|p2|Clefairy, L50|', '|teampreview|4',
    `|showteam|p1|Garchomp||${item}|RoughSkin|RockSlide,EarthPower,Protect,DragonClaw|Jolly||M|||50|]Sneasler||WhiteHerb|Unburden|CloseCombat,Protect|Jolly||M|||50|`, '|showteam|p2|Heatran||Leftovers|FlashFire|HeatWave,Protect|Modest||M|||50|]Clefairy||Eviolite|FriendGuard|FollowMe,Protect|Bold||F|||50|', '|start',
    '|switch|p1a: Garchomp|Garchomp, L50|100/100', '|switch|p1b: Sneasler|Sneasler, L50|100/100', '|switch|p2a: Heatran|Heatran, L50|100/100', '|switch|p2b: Clefairy|Clefairy, L50|100/100', '|turn|1', ...turn.split('\n'), '|', '|upkeep', '|turn|2'].join('\n');
  const r = parseReplay(log), sets = r.sets as [any[], any[]];
  return [0, 1].map(me => boardFromReplay(r, 2, me as 0 | 1, sets, 'open')).map((b, me) => (me ? b.opp : b.mine).mons[0].lockedMove);
};
const slide = '|move|p1a: Garchomp|Rock Slide|p2a: Heatran';
assert.deepEqual(held(slide), ['Rock Slide', 'Rock Slide'], 'both players know it');
assert.deepEqual(held(slide, 'Leftovers'), [undefined, undefined]);
assert.deepEqual(held(`${slide}\n|-enditem|p1a: Garchomp|Choice Scarf|[from] move: Knock Off|[of] p2a: Heatran`), [undefined, undefined], 'knocked off');
assert.deepEqual(held(`${slide}\n|-item|p1a: Garchomp|Leftovers|[from] move: Trick`), [undefined, undefined], 'swapped away');
assert.deepEqual(held(`${slide}\n|-item|p1a: Garchomp|Choice Scarf|[from] ability: Frisk|[of] p2a: Heatran`)[0], 'Rock Slide', 'only looked at');
assert.deepEqual(held(`${slide}\n|switch|p1a: Sneasler2|Sneasler, L50|100/100\n|switch|p1a: Garchomp|Garchomp, L50|100/100`)[0], undefined, 'free again after leaving');

// What the engine is told about a logged game: the log itself, from the player's side, in the request's names.
const regmd = 'gen9championsvgc2026regmd', factory = new SetFactory(regmd, (await loadUsage(regmd))!);
const sheet = (list: string[]) => list.map(m => { const [name, item, ability, moves] = m.split('/'); return `${name}||${item}|${ability}|${moves}|Jolly||M|||50|`; }).join(']');
const game = (p1: string[], p2: string[], leads: string, turns: string[]) => {
  const names = (l: string[]) => l.map(x => x.split('/')[0]), on = (id: string, n: string) => `|switch|${id}: ${n === 'Garchomp' ? 'Chompy' : n}|${n}, L50, M|100/100`, [a, b, c, d] = leads.split(' ');
  return parseReplay(['|gametype|doubles', '|player|p1|Ann|1|', '|player|p2|Ben|2|', '|gen|9', '|tier|[Gen 9 Champions] VGC 2026 Reg M-D', ...names(p1).map(n => `|poke|p1|${n}, L50, M|`), ...names(p2).map(n => `|poke|p2|${n}, L50, M|`), '|teampreview|4', `|showteam|p1|${sheet(p1)}`, `|showteam|p2|${sheet(p2)}`, '|start',
    on('p1a', a), on('p1b', b), on('p2a', c), on('p2b', d), ...turns.flatMap((t, i) => [`|turn|${i + 1}`, ...t.split('\n').filter(Boolean), '|', '|upkeep']), `|turn|${turns.length + 1}`].join('\n'), { formatId: regmd });
};
const asked = (r: ReturnType<typeof game>, turn: number, me: 0 | 1) => positionLog(boardFromReplay(r, turn, me, r.sets as any, 'open', regmd), factory);
const CHOMP = 'Garchomp/ChoiceScarf/RoughSkin/RockSlide,EarthPower,Protect,DragonClaw', PRIM = 'Primarina/LightClay/Torrent/LightScreen,Encore,Moonblast,Protect', HEAT = 'Heatran/Leftovers/FlashFire/HeatWave,Protect,EarthPower,FlashCannon', CLEF = 'Clefable/SitrusBerry/Unaware/Encore,Protect,Moonblast,ThunderWave';
{
  const r = game([CHOMP, PRIM], [HEAT, CLEF], 'Garchomp Primarina Heatran Clefable', ['|move|p1b: Primarina|Light Screen|p1b: Primarina\n|-sidestart|p1: Ann|move: Light Screen\n|move|p1a: Chompy|Earth Power|p2a: Heatran\n|-damage|p2a: Heatran|10/100\n|move|p2a: Heatran|Protect||[still]\n|-fail|p2a: Heatran',
    '|move|p2b: Clefable|Encore|p1b: Primarina\n|-start|p1b: Primarina|Encore\n|move|p1b: Primarina|Light Screen|p1b: Primarina\n|-fail|p1b: Primarina\n|-damage|p1a: Chompy|50/100\n|move|p1a: Chompy|Earth Power|p2a: Heatran']);
  const first = asked(r, 1, 0).log, mine = asked(r, 3, 0), theirs = asked(r, 3, 1);
  assert.deepEqual([first, mine.log].map(l => l.split('\n').at(-1)), ['|turn|1', '|turn|3'], 'the turn it is');
  assert.ok(!/Chompy|Ann|Ben|showteam/.test(mine.log + first) && mine.log.includes('|move|p1a: Garchomp|Earth Power|p2a: Heatran'), "the request's names, and no players'");
  const max = Number(/\/(\d+)/.exec(mine.request.side.pokemon[0].condition)![1]);
  assert.ok(max > 100 && mine.log.includes(`|-damage|p1a: Garchomp|${Math.round(max / 2)}/${max}`), 'your own HP in points');
  assert.ok(theirs.log.includes('|move|p2a: Chompy|Earth Power|p1a: Heatran') && theirs.log.includes('|-sidestart|p2: Opponent|move: Light Screen'), 'the other side sees itself as player 1');
  assert.equal(r.turns[1].sides[0].lightScreen, 7, 'Light Clay: eight turns');
  assert.equal(r.turns[1].sides[1].mons[0].protectedLastTurn, false, 'a Protect that failed is no Protect');
  const [prim] = r.turns[1].actions[0]; assert.equal(prim.forced, true);
  assert.ok(labelMatches('Primarina: Moonblast → Heatran', prim) && !labelMatches('Garchomp: Earth Power → Heatran', prim), 'Encore changed the move: it may have been told anything');
  assert.deepEqual(r.brought, [['Garchomp', 'Primarina'], ['Heatran', 'Clefable']]);
}
{
  // A Tatsugiri inside its Dondozo has nothing to choose; the Dondozo has. Sleep is counted.
  const r = game(['Dondozo/Leftovers/Unaware/WaveCrash,OrderUp,Protect,Earthquake', 'Tatsugiri/FocusSash/Commander/DracoMeteor,MuddyWater,Protect,Taunt'], [HEAT, CLEF], 'Dondozo Tatsugiri Heatran Clefable', ['|-status|p2b: Clefable|slp|[from] move: Yawn\n|cant|p2b: Clefable|slp\n|move|p1a: Dondozo|Wave Crash|p2a: Heatran']);
  const labels = Object.values(asked(r, 2, 0).labels);
  assert.ok(labels.length > 3 && labels.every(l => l[1] === 'Tatsugiri: —') && labels.some(l => l[0] === 'Dondozo: Order Up → Clefable'), 'Commander');
  assert.equal(r.turns[1].sides[1].mons[1].slept, 1);
}
console.log('Replay test passed.');
