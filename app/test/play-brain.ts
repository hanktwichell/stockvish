// What bots do (src/play/brain.ts, think.ts, style.ts): legal choices, the same ones for the same record, none from what's hidden, and a style that shows.
import assert from 'node:assert/strict';
import { SetFactory } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';
import { playBattle, choicesOf, refusal } from '../src/play/game.ts';
import { question, decide } from '../src/play/brain.ts';
import { think, beliefs, type Situation } from '../src/play/think.ts';
import { sideLog } from '../src/play/game.ts';
import type { Bot, BotMind, BotStyle, PlayRecord } from '../src/play/types.ts';
import type { PokemonSet } from '../src/ps.ts';

const F = 'gen9championsvgc2026regmd', factory = new SetFactory(F, await loadUsage(F)), t0 = Date.now();
const six = (names: string[]) => names.map(n => factory.likelySet(n, { team: names }));
const TEAMS = [
  ['Garchomp', 'Rillaboom', 'Incineroar', 'Gholdengo', 'Charizard', 'Whimsicott'], ['Pelipper', 'Archaludon', 'Basculegion', 'Sneasler', 'Rillaboom', 'Incineroar'],
  ['Farigiraf', 'Torkoal', 'Hatterene', 'Incineroar', 'Rhyperior', 'Rillaboom'], ['Dragapult', 'Kingambit', 'Primarina', 'Pawmot', 'Sinistcha', 'Tyranitar'],
].map(six);
const bot = (mind: BotMind, style: BotStyle = {}, id = 'test'): Bot => ({ id, name: id, title: '', bio: '', avatar: '', color: '#888888', group: 'beginner', mind, style, teams: [], lines: {} });
const plain = bot({ engine: 'simple' });

/** What you do in these games: the plain player from your side, or now and then something else. */
function yours(record: PlayRecord, n: number): string {
  const battle = playBattle(record), log = sideLog(battle, 0);
  const s: Situation = { format: F, battle, side: 0, log, sheets: record.sheets, own: battle.sides[0].team, theirs: record.sheets === 'open' ? battle.sides[1].team : undefined, seed: record.seed[0] * 997 + n };
  return think(bot({ engine: 'simple', fog: 0.05, blunder: 0.1 }), s, factory).choice;
}
interface Seen { record: PlayRecord; choice: string; fallback?: string }
function game(b: Bot, g: number, sheets: 'open' | 'closed', on?: (x: Seen) => void): { record: PlayRecord; winner: string } {
  const record: PlayRecord = { format: F, seed: [g + 1, 22, 333, 4444], bot: b.id, teams: [TEAMS[g % 4], TEAMS[(g * 3 + 1) % 4]], sheets, choices: [] };
  for (let n = 0; n < 120; n++) {
    const battle = playBattle(record);
    if (battle.ended || battle.turn > 40) return { record, winner: battle.winner };
    const step: PlayRecord['choices'][number] = {};
    if (battle.sides[1].requestState) {
      const d = decide(b, record, factory);
      assert.equal(refusal(battle, 1, d.choice), null, `${d.choice} on ${sheets} sheets, game ${g}, decision ${n}`);
      on?.({ record: { ...record, choices: [...record.choices] }, ...d });
      step.bot = d.choice;
    }
    if (battle.sides[0].requestState) step.you = yours(record, n);
    record.choices.push(step);
  }
  assert.fail('a game without an end');
}

// ---- legal, and the same answer for the same record, whatever you have chosen already ----
const seen: Seen[] = [];
let fallbacks = 0;
const wild = bot({ engine: 'simple', fog: 0.6, blunder: 0.5 }), KINDS = [plain, wild, bot({ engine: 'simple', fog: 0.05 }, { damage: 0.2, protect: -0.1, moves: { fakeout: 0.2 } })];
for (let g = 0; g < 60; g++) game(KINDS[g % 3], g, g % 2 ? 'open' : 'closed', x => { fallbacks += Number(!!x.fallback); if (g % 3 === 0) seen.push(x); });
for (let g = 0; g < 3; g++) game(bot({ engine: 'search', ms: 200 }), g, 'closed', x => { fallbacks += Number(!!x.fallback); });
assert.equal(fallbacks, 0, 'every position could be read');
const some = seen.filter((_, i) => i % 5 === 0);
for (const { record, choice } of some) {
  assert.equal(decide(plain, structuredClone(record), factory).choice, choice, 'same record, same choice');
  const you = playBattle(record).sides[0].requestState ? yours(record, 1) : '';
  if (you) assert.equal(decide(plain, { ...record, choices: [...record.choices, { you }] }, factory).choice, choice, 'your choice isn\'t looked at');
}

// ---- no peeking: another secret, the same decision ----
const NEVER = { item: 'Leftovers', nature: 'Bold', evs: { hp: 32, atk: 0, def: 32, spa: 0, spd: 2, spe: 0 } };
let peeks = 0;
for (const { record, choice } of seen.filter((x, i) => x.record.sheets === 'closed' && i % 4 === 1)) {
  const battle = playBattle(record);
  if (battle.sides[1].requestState === 'teampreview') {
    const others = record.teams[0].map(s => ({ ...s, ...NEVER, moves: ['Protect', 'Substitute', 'Rest', 'Sleep Talk'] })) as PokemonSet[];
    assert.equal(decide(plain, { ...record, teams: [others, record.teams[1]] }, factory).choice, choice, 'preview shows six Pokémon, no sets');
    continue;
  }
  // The same log, with another truth behind it.
  const log = sideLog(battle, 1), side = battle.sides[0], s: Situation = { format: F, battle, side: 1, log, sheets: 'closed', own: battle.sides[1].team, seed: 5 };
  const before = think(plain, s, factory).choice, belief = JSON.stringify(beliefs(s, factory)[0].sides[1].pokemon.map((p: any) => [p.set, p.hp]));
  for (const p of side.pokemon) { p.item = 'leftovers'; p.set = { ...p.set, ...NEVER, moves: ['Splash'] }; p.moveSlots = []; p.baseStoredStats = p.storedStats = { atk: 1, def: 999, spa: 1, spd: 999, spe: 1 }; p.maxhp = p.hp = 999; }
  side.pokemon.splice(2, 2, side.pokemon[3], side.pokemon[2]);
  side.team = [];
  assert.equal(think(plain, s, factory).choice, before, 'only the log says anything about you');
  assert.equal(JSON.stringify(beliefs(s, factory)[0].sides[1].pokemon.map((p: any) => [p.set, p.hp])), belief);
  peeks++;
}
assert.ok(peeks > 15);
{
  // On open sheets the stat points stay hidden.
  const { record, choice } = seen.find(x => x.record.sheets === 'open' && x.record.choices.length === 0)!, other = record.teams[0].map(s => ({ ...s, evs: NEVER.evs }));
  assert.equal(decide(plain, { ...record, teams: [other, record.teams[1]] }, factory).choice, choice);
}

// ---- engines ----
{
  const { record } = seen.find(x => x.record.choices.length === 1 && playBattle(x.record).sides[1].requestState === 'move')!, engine = bot({ engine: 'dragonite-1.9', ms: 700 });
  const q = question(engine, record, factory), legal = choicesOf(playBattle(record), 1).legal;
  assert.ok(q.engine === 'dragonite-1.9' && q.msg && q.msg.ms === 700 && (q.msg.request as any).side.id === 'p2');
  assert.equal(question(plain, record, factory).msg, null);
  assert.ok(!JSON.stringify(q.msg).includes(record.teams[0][5].moves.find(m => !record.teams[1].some(s => s.moves.includes(m)))!) , 'the question gives nothing away');
  const [a, b, c] = [legal[7], legal[3], legal[11]], reply = { choice: b, value: 0.6, values: [[a, 0.6], [b, 0.59], [c, 0.2]] as [string, number][] };
  assert.deepEqual(decide(engine, record, factory, reply), { choice: b, value: 0.6 }, 'without a style, the engine\'s own answer');
  assert.equal(decide({ ...engine, style: { damage: 0.0001 } }, record, factory, reply).choice, a, 'with one, its values');
  for (const r of [undefined, { error: 'x' }, { choice: 'move 9, move 9' }]) { const d = decide(engine, record, factory, r); assert.ok(d.fallback && legal.includes(d.choice)); }
  const start = { ...record, choices: [] };
  assert.equal(decide(engine, start, factory, { choice: 'team 5163' }).choice, 'team 1536');
  assert.ok(decide(engine, start, factory, { error: 'no preview' }).fallback);
}

// ---- styles show: rates per decision against a neutral bot's, in the same positions ----
type Rate = (parts: string[], x: Seen) => number;
const moveIn = (x: Seen, i: number, part: string): string | undefined => { const m = /^move (\d)/.exec(part); return m ? playBattle(x.record).sides[1].activeRequest.active[i].moves[Number(m[1]) - 1]?.id : undefined; };
const count = (ids: string): Rate => (parts, x) => parts.filter((p, i) => ids.split(' ').includes(moveIn(x, i, p) || '')).length;
const RATES: [string, BotStyle, Rate, 1 | -1][] = [
  ['Protect, careful', { protect: 0.2 }, count('protect spikyshield detect'), 1], ['Protect, reckless', { protect: -0.2 }, count('protect spikyshield detect'), -1],
  ['switching, slippery', { switch: 0.25 }, p => p.filter(x => x.startsWith('switch')).length, 1], ['switching, stubborn', { switch: -0.25 }, p => p.filter(x => x.startsWith('switch')).length, -1],
  ['setup', { setup: 0.25 }, count('swordsdance nastyplot calmmind dragondance bulkup'), 1], ['speed control', { speed: 0.25 }, count('tailwind trickroom icywind'), 1],
  ['disruption', { disrupt: 0.2 }, count('fakeout taunt encore willowisp snarl partingshot'), 1], ['favourite move', { moves: { flareblitz: 0.3, heatwave: 0.3 } }, count('flareblitz heatwave'), 1],
  ['Mega, held back', { mega: -0.3 }, p => p.filter(x => x.endsWith('mega')).length, -1],
  ['one target', { focus: 0.15 }, p => { const t = p.map(x => /^move \d ([12])/.exec(x)?.[1]); return Number(!!t[0] && t[0] === t[1]); }, 1],
];
const neutral = (style: BotStyle) => bot({ engine: 'simple', fog: 0.4 }, style);
const moves = seen.filter(x => playBattle(x.record).sides[1].requestState === 'move'), lines: string[] = [];
for (const [name, style, rate, way] of RATES) {
  const of = (b: Bot) => moves.reduce((t, x) => { const choice = decide(b, x.record, factory).choice; return t + rate(choice.split(', '), { ...x, choice }); }, 0) / moves.length;
  const base = of(neutral({})), mine = of(neutral(style));
  lines.push(`${name} ${base.toFixed(2)} → ${mine.toFixed(2)}`);
  assert.ok(way * (mine - base) > 0, `${name}: ${base} → ${mine}`);
}

// ---- better judgement wins ----
let won = 0;
for (let g = 0; g < 16; g++) won += Number(game(wild, g, 'closed').winner === 'Opponent');
assert.ok(won <= 5, `a bot that hardly looks wins ${won} of 16`);
console.log(`Bots: ${seen.length} decisions checked, ${peeks} positions with other secrets, ${lines.join('; ')}; ${Math.round((Date.now() - t0) / 1000)} s.`);
