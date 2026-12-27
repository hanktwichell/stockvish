/**
 * What a bot does at a decision point of a record: the question its engine gets, and its choice (think.ts). You may have
 * chosen already in the record it's given; it plays as if you hadn't.
 */
import { toID } from '../ps.ts';
import type { SetFactory } from '../data/sets.ts';
import { playBattle, sideLog, engineView, shownSheet } from './game.ts';
import { think, isEngine, type Situation } from './think.ts';
import type { Bot, BotDecision, BotQuestion, EngineReply, PlayRecord } from './types.ts';

/** Builds that don't answer team preview, and who does it for them. */
const NO_PREVIEW = new Set<string>(), PREVIEWER = 'dragonite-1.9';
/** Enough for every play a position can have: a style may like one the engine thinks little of. */
const TOP = 400;

/** The record without a choice of yours that waits for the bot's. */
function unseen(record: PlayRecord): { record: PlayRecord; battle: ReturnType<typeof playBattle> } {
  const last = record.choices.at(-1);
  if (last?.you && !last.bot) {
    const before = { ...record, choices: record.choices.slice(0, -1) }, battle = playBattle(before);
    if (battle.sides[1].requestState) return { record: before, battle };
  }
  return { record, battle: playBattle(record) };
}

const seedOf = (r: PlayRecord) => (r.seed.reduce((a, x) => Math.imul(a ^ x, 0x01000193) >>> 0, 0x811c9dc5) + r.choices.length * 7919) >>> 0;

/** What to ask the bot's engine: nothing for the app's own players, or where there's nothing to choose. */
export function question(bot: Bot, given: PlayRecord, _factory: SetFactory): BotQuestion {
  const { engine } = bot.mind;
  if (!isEngine(bot)) return { engine, msg: null };
  const { record, battle } = unseen(given);
  if (!battle.sides[1].requestState) return { engine, msg: null };
  const { log, request, sheets, teams } = engineView(battle, 1), preview = !!request.teamPreview;
  return { engine: preview && NO_PREVIEW.has(engine) ? PREVIEWER : engine, msg: { op: 'best', log, request, sheets, teams, ms: bot.mind.ms ?? 1000, top: TOP, seed: seedOf(record) % 0x7fffffff || 1 } };
}

export function decide(bot: Bot, given: PlayRecord, factory: SetFactory, reply?: EngineReply): BotDecision {
  const { record, battle } = unseen(given);
  if (!battle.sides[1].requestState) return { choice: '' };
  const log = sideLog(battle, 1), sheet = shownSheet(log.split('\n'), 0);
  const s: Situation = { format: toID(record.format), battle, side: 1, log, sheets: sheet ? 'open' : 'closed', own: battle.sides[1].team, theirs: sheet || undefined, seed: seedOf(record) };
  return think(bot, s, factory, reply);
}
