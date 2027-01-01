/**
 * What a bot does: every legal play gets a value (a win chance, from its engine or from quick rules), its style adds what it
 * likes and dislikes, and it picks, the more loosely the foggier its judgement. An engine without a style plays its own answer.
 *
 * A bot never cheats. The battle here holds everything, so all but its own side is read from the log as its player sees it,
 * and what that doesn't show is filled in with likely sets. The same record always gets the same decision.
 */
import { Battle, toID, STATS, type PSBattle, type PSPokemon, type PokemonSet } from '../ps.ts';
import '../ps-fast.ts';
import { makeRng, type Rng, type SetFactory } from '../data/sets.ts';
import { parseReplay } from '../data/replay.ts';
import { jointActions, isReviving, type JointAction } from '../engine/choices.ts';
import { canonicalChoice } from '../engine/position-log.ts';
import { boardFromReplay, samePokemon } from '../engine/replay-board.ts';
import { buildWorlds, completeSet } from '../engine/worlds.ts';
import { createBattle, serializeBattle } from '../engine/state.ts';
import { rankJointChoices, policyCandidates } from '../engine/policy.ts';
import { evaluate, bestHit, monValue } from '../engine/eval.ts';
import { evalPairs } from '../engine/sim.ts';
import { solveZeroSum } from '../engine/nash.ts';
import type { Board, StatusID } from '../engine/types.ts';
import { choicesOf, refusal } from './game.ts';
import { StyleReader, arrivalBonus, alive, danger, kindBonus, kindsOf } from './style.ts';
import type { Bot, BotDecision, BotStyle, EngineReply } from './types.ts';

/** What a bot decides from. Only `battle.sides[side]` and the request of that side are looked at; the rest comes from `log`. */
export interface Situation {
  format: string;
  battle: PSBattle;
  side: 0 | 1;
  /** The log as that side's player sees it. */
  log: string;
  sheets: 'open' | 'closed';
  /** Its own team, and the opponent's sheet when sheets are open (the stat points on it are ignored: no sheet shows them). */
  own: PokemonSet[];
  theirs?: PokemonSet[];
  seed: number;
}
interface Valued { choice: string; value: number; /** What its style adds. */ bonus: number }

/** A knockout is about this much win chance: turns the quick rules' scores into the scale styles are written in. */
const SCORE = 0.25;
const clamp = (x: number, lo = 0.01, hi = 0.99) => Math.max(lo, Math.min(hi, x));
const chance = (battle: PSBattle) => clamp((1 + evaluate(battle)) / 2);

const styled = (s: BotStyle) => Object.values(s).some(v => typeof v === 'number' ? v : Object.values(v || {}).some(Boolean));
/** Is it an engine that plays as it is? */
export const pure = (bot: Bot) => !styled(bot.style) && !bot.mind.fog && !bot.mind.blunder && !bot.moods;
export const isEngine = (bot: Bot) => bot.mind.engine !== 'simple' && bot.mind.engine !== 'search';

// ---------------------------------------------------------------- what it knows

const shown = (set: PokemonSet): PokemonSet => ({ ...set, evs: Object.fromEntries(STATS.map(s => [s, 0])) as unknown as PokemonSet['evs'], spreads: undefined });

/** The board as the bot sees it, itself as `mine`: the opponent from the log alone, its own Pokémon as they are, in Showdown's order. */
function boardOf(s: Situation, factory: SetFactory): Board {
  const lines = s.log.trimEnd().split('\n'), turn = Math.max(1, s.battle.turn);
  // A snapshot is taken where a turn starts; replacements are chosen before that.
  if (s.battle.sides[s.side].activeRequest?.forceSwitch) lines.push(`|turn|${turn}`);
  const r = parseReplay(lines.join('\n'), { formatId: s.format });
  const setsFor = (side: 0 | 1, sets: PokemonSet[] | undefined) => r.teams[side].map(sp => sets?.find(x => samePokemon(x.species, sp)) as PokemonSet);
  const theirs = s.sheets === 'open' ? s.theirs?.map(shown) : undefined, foe = (1 - s.side) as 0 | 1;
  const teams = [setsFor(0, s.side ? theirs : s.own), setsFor(1, s.side ? s.own : theirs)] as [PokemonSet[], PokemonSet[]];
  r.sets[foe] = null;
  const board = boardFromReplay(r, r.turns.length, s.side, teams, theirs ? 'open' : 'closed', s.format), seen = board.mine.mons;
  const side = s.battle.sides[s.side];
  board.mine.mons = side.pokemon.map((p: PSPokemon, i: number) => {
    const active = i < side.active.length, lost = !p.item && !!p.set.item;
    return {
      ...seen.find(m => samePokemon(m.species, p.set.species)), species: p.set.species, set: { ...p.set, item: p.item || p.set.item }, brought: true, slot: active ? i as 0 | 1 : null,
      hp: p.hp / p.maxhp * 100, fainted: p.fainted, status: (p.fainted ? '' : p.status) as StatusID, itemConsumed: lost, mega: !!p.species.isMega,
      boosts: active ? { ...p.boosts } : {}, notFirstTurn: active && (p.activeMoveActions > 0 || p.activeTurns > 1), lastMove: active ? p.lastMove?.id : undefined, lockedMove: p.volatiles.choicelock?.move, protectedLastTurn: !!p.volatiles.stall,
    };
  });
  return { ...board, log: undefined };
}

/** Battles that fit what the bot knows, itself as side 0: the likeliest one first, then drawn ones. */
export function beliefs(s: Situation, factory: SetFactory, count = 1): PSBattle[] {
  return buildWorlds(boardOf(s, factory), factory, count, s.seed % 100000).map(w => {
    // Showdown asks nothing of a side with nobody standing, and won't start there: its first one falls once the battle is up.
    const felled = w.sides.flatMap((side, i) => {
      const [x, y] = side.mons, down = (m: typeof x | undefined) => !m || !!m.board.fainted || m.board.hp <= 0;
      if (!x || !down(x) || !down(y)) return [];
      side.mons[0] = { ...x, board: { ...x.board, fainted: false, hp: 1 } };
      return [i];
    });
    const b = createBattle(w);
    for (const i of felled) { const side = b.sides[i], p = side.pokemon[0]; p.hp = 0; p.fainted = true; p.status = 'fnt'; side.pokemonLeft--; side.totalFainted++; }
    // What each did last: Encore needs it, and so does who dislikes doing the same again.
    w.sides.forEach((side, k) => side.mons.slice(0, 2).forEach((m, i) => { const p = b.sides[k].active[i]; if (p && !p.lastMove && m.board.lastMove) p.lastMove = b.dex.moves.get(m.board.lastMove); }));
    return b;
  });
}

// ---------------------------------------------------------------- what plays are worth

/** How many plays and replies a search of this many ms looks at. Counts, not a clock: the same question has to get the same answer. */
export const searchSize = (ms = 600) => ({ rows: Math.max(4, Math.min(24, Math.round(Math.sqrt(ms / 6)))), cols: Math.max(3, Math.min(8, Math.round(Math.sqrt(ms / 16)))), worlds: ms >= 500 ? 2 : 1 });

/** Quick rules for every play; with `look`, the best of them are played out for a turn against the opponent's likeliest replies. */
function quickValues(worlds: PSBattle[], legal: JointAction[], like: (j: JointAction) => number, look?: { rows: number; cols: number }): { values: Map<string, number>; value: number } {
  const [belief] = worlds, now = chance(belief), values = new Map<string, number>();
  const score = new Map(rankJointChoices(belief, 0, () => 0.5, { temperature: 0 }, 99).map(r => [r.choice, r.score]));
  // The quick player counts what Explosion takes out, not who goes with it.
  for (const j of legal) for (const a of j.actions) if (a.kind === 'move' && belief.dex.moves.get(a.moveId).selfdestruct) score.set(j.choice, (score.get(j.choice) ?? 0) - 1.2 * monValue(belief.sides[0].active[a.pos]));
  const low = Math.min(0, ...score.values()), top = score.size ? Math.max(...score.values()) : 0;
  for (const j of legal) values.set(j.choice, clamp(now + SCORE * ((score.get(j.choice) ?? low) - top)));
  if (!look) return { values, value: now };
  const rows = [...legal].sort((a, b) => values.get(b.choice)! + like(b) - values.get(a.choice)! - like(a)).slice(0, look.rows).map(j => j.choice);
  const sum = new Array<number>(rows.length).fill(0), game: number[] = [];
  for (const [w, world] of worlds.entries()) {
    const cols = policyCandidates(world, 1, look.cols, () => 0.5), json = serializeBattle(world);
    const m = rows.map((r, i) => evalPairs(json, cols.map((c, k) => [r, c, 101 + w * 7919 + i * 31 + k]))).map(row => {
      const known = row.filter(v => !Number.isNaN(v)), mean = known.length ? known.reduce((a, b) => a + b, 0) / known.length : -1;
      return row.map(v => (1 + (Number.isNaN(v) ? mean : v)) / 2);
    });
    const { col, value } = solveZeroSum(m, 500);
    // Nobody plays the perfect mix: half of what they do is taken to be any of their good plays.
    m.forEach((row, i) => { sum[i] += row.reduce((t, v, k) => t + v * (0.5 * col[k] + 0.5 / row.length), 0); });
    game.push(value);
  }
  const looked = new Map(rows.map((r, i) => [r, sum[i] / worlds.length])), worst = Math.min(...looked.values()), best = Math.max(...rows.map(r => values.get(r)!));
  for (const [c, v] of values) values.set(c, looked.has(c) ? clamp(looked.get(c)! * 0.8 + 0.2 * v) : clamp(worst - 0.02 - (best - v) * 0.5));
  return { values, value: clamp(game.reduce((a, b) => a + b, 0) / game.length) };
}

/** The engine's values by our spelling of each legal play; what it left out counts less than its worst. */
function replyValues(reply: EngineReply, legal: string[]): Map<string, number> | undefined {
  const find = matcher(legal), given = new Map<string, number>(), share = new Map<string, number>();
  for (const [c, v] of reply.values || []) { const l = find(c); if (l && Number.isFinite(v)) given.set(l, Math.max(v, given.get(l) ?? 0)); }
  for (const [c, p] of reply.policy || []) { const l = find(c); if (l) share.set(l, (share.get(l) || 0) + p); }
  if (!given.size && share.size) {
    // Some answers (team preview) are shares only: half as likely is a little worse.
    const top = Math.max(...share.values());
    for (const [l, p] of share) given.set(l, clamp((reply.value ?? 0.5) + 0.03 * Math.log(Math.max(p, 0.001) / top)));
  }
  if (!given.size) return undefined;
  const low = Math.min(...given.values());
  // Its mix breaks ties between plays it values the same.
  return new Map(legal.map(l => [l, given.has(l) ? given.get(l)! + 0.02 * (share.get(l) || 0) : low - 0.05]));
}

/** Finds an engine's writing of a choice among the legal ones: targets it leaves out, or passes. */
function matcher(legal: string[]) {
  const exact = new Map(legal.map(l => [canonicalChoice(l), l])), loose = new Map<string, string>(), lone = new Map<string, string>();
  for (const l of legal) {
    const bare = canonicalChoice(l, false), alone = canonicalChoice(l.split(', ').filter(p => p !== 'pass').join(', '));
    if (!loose.has(bare)) loose.set(bare, l);
    if (!lone.has(alone)) lone.set(alone, l);
  }
  return (c: string): string | undefined => {
    if (c.startsWith('team')) return legal.find(l => l === teamChoice(c));
    return exact.get(canonicalChoice(c)) || lone.get(canonicalChoice(c)) || loose.get(canonicalChoice(c, false));
  };
}

// ---------------------------------------------------------------- picking

/** The best play, or with fog anything not clearly worse: plays `fog` apart are picked about 20 to 1. */
function pick(plays: Valued[], fog: number, blunder: number, rng: Rng): string {
  const slip = rng(), at = rng();
  if (blunder && slip < blunder) return plays[Math.floor(at * plays.length)].choice;
  const worth = plays.map(p => p.value + p.bonus), top = Math.max(...worth);
  if (!(fog > 0)) return plays[worth.indexOf(top)].choice;
  const w = worth.map(v => Math.exp((v - top) * 3 / fog));
  let r = at * w.reduce((a, b) => a + b, 0);
  return (plays.find((_, i) => (r -= w[i]) <= 0) || plays[worth.indexOf(top)]).choice;
}

/** The bot as it is at this point of the game: some panic when behind, some get careless when ahead. */
function inMood(bot: Bot, value: number): { fog: number; blunder: number; style: BotStyle } {
  const mood = value < 0.35 ? bot.moods?.behind : value > 0.7 ? bot.moods?.ahead : undefined, style = { ...bot.style, ...mood?.style };
  if (mood?.style?.moves) style.moves = { ...bot.style.moves, ...mood.style.moves };
  return { fog: mood?.fog ?? bot.mind.fog ?? 0, blunder: mood?.blunder ?? bot.mind.blunder ?? 0, style };
}

// ---------------------------------------------------------------- team preview

/** "team 6, 3, 1, 5" or "team 6315" as "team 3615": leads and backs each in order, for the order doesn't matter. */
function teamChoice(c: string): string {
  const d = (c.match(/\d+/g) || []).flatMap(x => x.length > 1 ? [...x] : [x]).map(Number);
  return `team ${[...d.slice(0, 2).sort((a, b) => a - b), ...d.slice(2, 4).sort((a, b) => a - b)].join('')}`;
}

/** Every way to lead two and bring two more. */
function plans(n: number, bring: number): number[][] {
  const out: number[][] = [], back = Math.min(bring, n) - 2;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const rest = Array.from({ length: n }, (_, i) => i).filter(i => i !== a && i !== b);
    const rec = (from: number, got: number[]) => { if (got.length === back) { out.push([a, b, ...got]); return; } for (let i = from; i < rest.length; i++) rec(i + 1, [...got, rest[i]]); };
    rec(0, []);
  }
  return out;
}

/** Plans by who hits whom how hard, and what its style wants out in front. The opponent's sets are the sheet's or likely ones. */
function previewPlays(s: Situation, factory: SetFactory, style: BotStyle, given?: (legal: string[]) => Map<string, number> | undefined): Valued[] {
  const species = parseReplay(s.log, { formatId: s.format }).teams[1 - s.side], used = new Set<string>();
  const guess = species.map(sp => {
    const sheet = s.sheets === 'open' ? s.theirs?.find(x => samePokemon(x.species, sp)) : undefined;
    const set = sheet ? completeSet(shown(sheet), factory) : factory.likelySet(sp, { team: species }, used);
    if (set.item) used.add(toID(set.item));
    return set;
  });
  const b: PSBattle = new Battle({ formatid: s.format, seed: [1, 2, 3, 4] });
  b.setPlayer('p1', { name: 'You', team: s.own.map(x => ({ ...x, level: 50 })) });
  b.setPlayer('p2', { name: 'Opponent', team: guess.map(x => ({ ...x, level: 50 })) });
  const mine: PSPokemon[] = b.sides[0].pokemon, foes: PSPokemon[] = b.sides[1].pokemon;
  const hit = (a: PSPokemon, d: PSPokemon) => { const h = bestHit(b, a, [d], () => 1); return h ? h.ko + (1 - h.ko) * h.frac * 0.6 : 0; };
  const give = mine.map(m => foes.map(f => hit(m, f))), take = mine.map(m => foes.map(f => hit(f, m)));
  const mean = (x: number[]) => x.reduce((a, c) => a + c, 0) / Math.max(1, x.length);
  const faster = mine.map(m => mean(foes.map(f => m.getStat('spe') > f.getStat('spe') ? 1 : 0)));
  const kinds = mine.map(m => kindsOf(b, m)), stone = kinds.map(k => k.mega > 0);
  const worth = mine.map((_, i) => mean(give[i]) * (0.85 + 0.3 * faster[i]) - 0.8 * mean(take[i]) + (stone[i] ? 0.15 : 0));
  const legal = plans(mine.length, b.sides[0].activeRequest?.maxChosenTeamSize || 4), name = (p: number[]) => `team ${p.map(i => i + 1).join('')}`;
  const engine = given?.(legal.map(name)), scale = 0.3;
  const score = legal.map(p => {
    const lead = p.slice(0, 2), cover = mean(foes.map((_, f) => Math.max(...lead.map(i => give[i][f])))), all = mean(foes.map((_, f) => Math.max(...p.map(i => give[i][f]))));
    const support = lead.some(i => kinds[i].speed === 1 || kinds[i].redirect === 1 || kinds[i].disrupt === 1) ? 0.12 : 0;
    return lead.reduce((t, i) => t + 0.5 * worth[i], 0) + p.slice(2).reduce((t, i) => t + 0.35 * worth[i], 0) + 0.5 * cover + 0.6 * all + support - (p.filter(i => stone[i]).length > 1 ? 0.12 : 0);
  }), top = Math.max(...score);
  const power = mine.map((_, i) => mean(give[i])), safe = mine.map((_, i) => 1 - mean(take[i]));
  const likes = mine.map((m, i) => kindBonus({ ...style, damage: 0, ko: 0, switch: 0 }, kinds[i], m.moves) + 1.5 * ((style.damage || 0) + (style.ko || 0)) * power[i] + ((style.protect || 0) + (style.switch || 0)) * safe[i]);
  return legal.map((p, k) => ({ choice: name(p), value: engine?.get(name(p)) ?? 0.5 + scale * (score[k] - top), bonus: p.reduce((t, i, at) => t + likes[i] * (at < 2 ? 0.7 : 0.25), 0) }));
}

// ---------------------------------------------------------------- deciding

/** Who comes in after a knockout: the quick player's rule, and whom its style would rather see. */
function switchPlays(belief: PSBattle, legal: string[], style: BotStyle): Valued[] {
  const side = belief.sides[0], foes = belief.sides[1].active.filter(alive), now = chance(belief);
  const plays = legal.map(choice => {
    let score = 0, bonus = 0;
    choice.split(', ').forEach((part, pos) => {
      const i = Number(/^switch (\d+)$/.exec(part)?.[1]), p: PSPokemon = side.pokemon[i - 1];
      if (!i || !p) return;
      // Whoever Revival Blessing brings back has half its HP.
      const was = isReviving(side, pos) || p.fainted ? { hp: p.hp, fainted: p.fainted, status: p.status } : null;
      if (was) { p.hp = Math.ceil(p.maxhp / 2); p.fainted = false; p.status = ''; }
      score += (bestHit(belief, p, foes, monValue)?.value || 0) - danger(belief, p, foes) * 0.8 + p.hp / p.maxhp * 0.2;
      bonus += arrivalBonus(belief, style, p, foes);
      if (was) Object.assign(p, was);
    });
    return { choice, score, bonus };
  }), top = Math.max(...plays.map(p => p.score));
  return plays.map(p => ({ choice: p.choice, value: clamp(now + SCORE * (p.score - top)), bonus: p.bonus }));
}

/** The legal choices in Showdown's words, and for moves what each Pokémon does. Asks nothing about what the other side does. */
function legalPlays(s: Situation): { kind: 'move' | 'switch'; joint: JointAction[]; choices: string[] } {
  const { battle, side } = s;
  if (battle.sides[side].activeRequest.forceSwitch) return { kind: 'switch', joint: [], choices: choicesOf(battle, side).legal };
  let joint = jointActions(battle, side);
  // It leaves out odd corners (Encore on a Helping Hand with nobody left to help): then everything the page would offer.
  if (joint.length < 2 && refusal(battle, side, joint[0]?.choice || '')) {
    const { options, legal } = choicesOf(battle, side);
    joint = legal.filter(c => !refusal(battle, side, c)).map(choice => ({ choice, actions: choice.split(', ').map((part, pos) => {
      const o = options[pos].find(x => x.choice === part)!;
      return { kind: o.kind, pos, moveIndex: Number(/^move (\d)/.exec(part)?.[1]) || undefined, moveId: o.move, target: o.target, mega: o.mega, tera: o.tera, switchTo: o.switchTo };
    }) }));
  }
  return { kind: 'move', joint, choices: joint.map(j => j.choice) };
}

/** The decision itself, for either side of a battle: scripts/rate-bots.ts plays bots against each other with it. */
export function think(bot: Bot, s: Situation, factory: SetFactory, reply?: EngineReply): BotDecision {
  const req = s.battle.sides[s.side].activeRequest, rng = makeRng(s.seed);
  if (!req || req.wait) return { choice: '' };
  const good = reply && !reply.error && (reply.choice || reply.values?.length || reply.policy?.length) ? reply : undefined;
  let fallback = isEngine(bot) && !good ? (reply?.error ? `Its engine couldn't answer (${reply.error}).` : 'Its engine gave no answer.') : undefined;
  const lost = 'Its engine\'s answer didn\'t fit the position.';
  if (req.teamPreview) {
    const n = s.own.length, legal = plans(n, req.maxChosenTeamSize || 4).map(p => `team ${p.map(i => i + 1).join('')}`);
    if (good && pure(bot)) {
      const own = good.choice && legal.find(l => l === teamChoice(good.choice!));
      if (own) return { choice: own, value: good.value };
      fallback = lost;
    }
    const { fog, blunder, style } = inMood(bot, good?.value ?? 0.5);
    try {
      return { choice: pick(previewPlays(s, factory, style, good && (l => replyValues(good, l))), fog, blunder, rng), fallback, value: good?.value };
    } catch { return { choice: legal[Math.floor(rng() * legal.length)], fallback: 'It couldn\'t judge the teams.' }; }
  }
  const { kind, joint, choices } = legalPlays(s);
  if (good && pure(bot)) {
    const own = good.choice && matcher(choices)(good.choice);
    if (own) return { choice: own, value: good.value };
    fallback = lost;
  }
  if (choices.length < 2) return { choice: choices[0] || 'pass', value: good?.value };
  try {
    const search = !good && bot.mind.engine !== 'simple', size = searchSize(isEngine(bot) ? undefined : bot.mind.ms);
    const worlds = beliefs(s, factory, search && kind === 'move' ? size.worlds : 1), now = good?.value ?? chance(worlds[0]), { fog, blunder, style } = inMood(bot, now);
    const known = good && replyValues(good, choices);
    if (good && !known) fallback = lost;
    if (kind === 'switch') {
      const plays = switchPlays(worlds[0], choices, style);
      return { choice: pick(known ? plays.map(p => ({ ...p, value: known.get(p.choice)! })) : plays, fog, blunder, rng), fallback, value: now };
    }
    const reader = new StyleReader(worlds[0]), bonus = new Map(joint.map(j => [j.choice, reader.bonus(style, j.actions)]));
    const values = known || quickValues(worlds, joint, j => bonus.get(j.choice)!, search ? size : undefined).values;
    return { choice: pick(choices.map(c => ({ choice: c, value: values.get(c)!, bonus: bonus.get(c)! })), fog, blunder, rng), fallback, value: now };
  } catch (e) {
    if (typeof process !== 'undefined' && process.env?.VGC_DEBUG) console.error('think', e);
    const { fog, blunder } = inMood(bot, 0.5), known = good && replyValues(good, choices);
    return { choice: known ? pick(choices.map(c => ({ choice: c, value: known.get(c)!, bonus: 0 })), fog, blunder, rng) : choices[Math.floor(rng() * choices.length)], fallback: 'It couldn\'t make out the position.' };
  }
}
