/** The fair play check: the same numbers as the study's Python, and only turns whose play is known count. */
import assert from 'node:assert/strict';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory } from '../src/data/sets.ts';
import { parseReplay } from '../src/data/replay.ts';
import { checkFairPlay, clear, evidenceOf, facts, fairStudy, measured, scoreOf, stakes, tail } from '../src/engine/fairplay.ts';
import { MatchGuesses, type Decision } from '../src/engine/decisions.ts';
import type { RustEngine } from '../src/engine/rust-search.ts';

const play = (labels: string, value: number, mix: number, human: number) => ({ labels: labels.split(' / '), value, mix, human });
const d: Decision = {
  turn: 1, whole: true, played: [0], best: 0.61, locked: ['Garchomp'],
  plays: [play('Garchomp: switch to Heatran / Sneasler: Protect', 0.61, 0.7, 0.05), play('Garchomp: Rock Slide (spread) / Sneasler: Close Combat → Heatran', 0.58, 0.3, 0.6), play('Garchomp: Rock Slide (spread) / Sneasler: Protect', 0.31, 0, 0.3)],
};
// From scripts/fairplay/model.py: evidence() on the same decision with these weights.
const weights = { people: [0.7, -0.3, -0.8, -0.6, -0.6, 0.9, 0.7, 0.6, -0.5, -0.1], engines: [0.4, -0.7, -0.4, -1, 0.4, 0.3, 0.4, 0.8, 0.4, 0.1] };
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 1e-4, `${what}: ${a}, expected ${b}`);
const PYTHON = { bits: [0.24512, -0.21536, -0.30037], mean: -0.02117, variance: 0.05495 };
for (const [i, want] of PYTHON.bits.entries()) near(evidenceOf({ ...d, played: [i] }, weights).bits, want, `evidence of play ${i}`);
near(evidenceOf(d, weights).mean, PYTHON.mean, 'mean'); near(evidenceOf(d, weights).variance, PYTHON.variance, 'variance');
assert.ok(PYTHON.mean < 0, "a person's own plays speak against an engine on average");
// Help on some turns: a human play says little against it. And a turn where people go wrong counts for more.
assert.ok(PYTHON.bits.every(b => b > 1.6 * Math.log2(0.75))); const easy = { ...d, plays: d.plays.map((p, i) => ({ ...p, human: i ? 0 : 1 })) };
assert.ok(stakes(facts(easy)) < stakes(facts(d)) && stakes(facts(d)) <= 1.6);

// Several plays that fit the log, or a Pokémon that never acted: not judged.
assert.deepEqual([[[0], true], [[0, 2], true], [[0], false]].map(([played, whole]) => clear({ played, whole } as Decision)), [true, false, false]);

// The normal tail, and a score that can't claim more than the number of people tested allows.
for (const [z, p] of [[0, 0.5], [1.64, 0.0505], [2.33, 0.0099], [-1, 0.8413]]) assert.ok(Math.abs(tail(z) - p) < 1e-4);
const v = fairStudy.variance;
assert.ok(scoreOf(40, 60 * v, 60).oneIn <= fairStudy.people.count + 1, 'no rarer than one in the people tested');
assert.equal(scoreOf(0, 0, 0).z, 0);
assert.ok(scoreOf(10, 20 * v, 20).z > scoreOf(10, 80 * v, 80).z, 'the same excess over more turns is less unusual');
assert.ok(scoreOf(0, 200 * v, 200).caught > scoreOf(0, 15 * v, 15).caught && scoreOf(0, 12 * v, 12).followed < fairStudy.least, 'one match is too little to call it usual');

// A whole check with a stand-in engine that likes the first legal play best.
const LOG = (sheets: boolean) => ['|gametype|doubles', '|player|p1|Ann|1|', '|player|p2|Ben|2|', '|gen|9', '|tier|[Gen 9 Champions] VGC 2026 Reg M-D', '|poke|p1|Garchomp, L50|', '|poke|p1|Sneasler, L50|', '|poke|p2|Heatran, L50|', '|poke|p2|Rillaboom, L50|', '|teampreview|4',
  ...(sheets ? ['|showteam|p1|Garchomp||ChoiceScarf|RoughSkin|RockSlide,EarthPower,Protect,DragonClaw|Jolly||M|||50|]Sneasler||WhiteHerb|Unburden|CloseCombat,DireClaw,FakeOut,Protect|Jolly||M|||50|', '|showteam|p2|Heatran||Leftovers|FlashFire|HeatWave,EarthPower,FlashCannon,Protect|Modest||M|||50|]Rillaboom||MiracleSeed|GrassySurge|GrassyGlide,WoodHammer,FakeOut,Protect|Adamant||M|||50|'] : []), '|start',
  '|switch|p1a: Garchomp|Garchomp, L50|100/100', '|switch|p1b: Sneasler|Sneasler, L50|100/100', '|switch|p2a: Heatran|Heatran, L50|100/100', '|switch|p2b: Rillaboom|Rillaboom, L50|100/100', '|turn|1',
  '|move|p1b: Sneasler|Fake Out|p2a: Heatran', '|cant|p2a: Heatran|flinch', '|move|p1a: Garchomp|Rock Slide|p2a: Heatran|[spread] p2a,p2b', '|-damage|p2a: Heatran|90/100', '|move|p2b: Rillaboom|Wood Hammer|p1b: Sneasler', '|-damage|p1b: Sneasler|60/100', '|', '|upkeep', '|turn|2',
  '|move|p1b: Sneasler|Close Combat|p2a: Heatran', '|-damage|p2a: Heatran|20/100', '|move|p1a: Garchomp|Rock Slide|p2a: Heatran|[spread] p2a,p2b', '|move|p2a: Heatran|Heat Wave|p1a: Garchomp|[spread] p1a,p1b', '|move|p2b: Rillaboom|Protect|p2b: Rillaboom', '|', '|upkeep', '|turn|3', '|win|Ann'].join('\n');
const format = 'gen9championsvgc2026regmd', factory = new SetFactory(format, (await loadUsage(format))!), asked: any[] = [];
const engine: RustEngine = {
  async ask(m: any) {
    asked.push(m);
    if (m.op === 'policy') return { policy: [] };
    return { choice: m.plays[0], value: 0.6, p1_win: 0.6, sims: 1, values: m.plays.map((c: string, i: number) => [c, 0.6 - i / 1000]), policy: [[m.plays[0], 1]] };
  },
};
const game = (id: string, sheets = true) => ({ id, load: async () => ({ replay: parseReplay(LOG(sheets), { id, formatId: format }), factory }) });
const both = await checkFairPlay(engine, [game('one'), game('two'), game('shut', false)], undefined);
assert.deepEqual(both.people.map(p => [p.name, p.games.length, p.decisions, p.skipped]).sort(), [['Ann', 2, 4, { 'nothing in the log': 2 }], ['Ben', 2, 2, { 'a Pokémon never got to act': 2, 'nothing in the log': 2 }]], 'a match adds up; a flinch hides a choice');
assert.deepEqual(both.left.map(x => x.id), ['shut'], 'closed sheets were not measured');
assert.deepEqual(['gen9championsvgc2026regmd', 'gen9championsvgc2026regmcbo3', 'gen9championsvgc2026regmb', 'gen9vgc2025regi'].map(measured), [true, true, false, false]);
const older = await checkFairPlay(engine, [{ id: 'older', load: async () => ({ replay: parseReplay(LOG(true), { formatId: 'gen9championsvgc2026regmb' }), factory }) }], undefined);
assert.ok(!older.people.length && /not checked/.test(older.left[0].why), 'nor were other regulations');
const best = asked.filter(m => m.op === 'best');
assert.ok(best.every(m => m.sheets === 'open' && m.plays.length > 5), 'every legal play gets a value');
assert.ok(new Set(best.slice(0, 2).map(m => m.teams.join())).size === 2 && new Set(best.slice(0, 2).map(m => m.seed)).size === 2, 'a second look with other stat points');
const ann = both.people.find(p => p.name === 'Ann')!, second = ann.turns.find(t => t.turn === 2)!;
assert.deepEqual(second.played, ['Garchomp: Rock Slide (spread)', 'Sneasler: Close Combat → Heatran']);
// Choice Scarf: on turn 2 Garchomp has Rock Slide and nothing else.
assert.ok(best.some(m => /Rock Slide/.test(m.log) && m.request.active[0].moves.filter((x: any) => !x.disabled).length === 1), 'the engine is told of the Choice lock');
// The next game of a match, with the players the other way round: everyone keeps their own stat points, and what was learned carries over.
const turned = parseReplay(LOG(true).replace(/\bp([12])(?=[ab]?(?:[:|,]|$))/gm, (_, n) => 'p' + (3 - n)), { formatId: format }), match = new MatchGuesses([parseReplay(LOG(true), { formatId: format }), turned], factory);
assert.deepEqual(match.at(1, 1, 0).map(sets => sets.map(t => t.map(s => s.species))), Array(2).fill([['Heatran', 'Rillaboom'], ['Garchomp', 'Sneasler']]));
assert.ok(match.at(0, 1, 0).flat(2).every(s => Object.values(s.evs).some(v => v > 0)), 'nobody is left without points');

const one = await checkFairPlay(engine, [game('one')], 'ann');
assert.deepEqual(one.people.map(p => p.name), ['Ann']);
assert.match((await checkFairPlay(engine, [game('one')], 'Cat')).left[0].why, /didn't play/);
console.log('Fair play test passed.');
