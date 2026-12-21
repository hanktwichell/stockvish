/**
 * Review across many games: run the game review on a player's recent games and sum it up.
 * You get accuracy over all graded turns, the kinds of mistakes they repeat, and the costliest turns.
 *
 * Mistake kinds come from comparing the played play with the engine's best, Pokémon by Pokémon,
 * on Inaccuracies, Mistakes and Blunders only. A turn can carry more than one kind (one per Pokémon).
 */
import type { SetFactory } from '../data/sets.ts';
import type { ReplayData } from '../data/replay.ts';
import { reviewGame, type Grade, type ReviewResult, type RustReview } from './review.ts';
import type { Quality } from './search.ts';

export type MistakeKind = 'overprotect' | 'underprotect' | 'switched' | 'stayed' | 'target' | 'mega' | 'move';
export const MISTAKE_TEXT: Record<MistakeKind, string> = {
  overprotect: 'Protected when attacking was better',
  underprotect: "Didn't Protect when it was needed",
  switched: 'Switched out when staying in was better',
  stayed: 'Stayed in when a switch was better',
  target: 'Right move, wrong target',
  mega: 'Mega Evolution / Tera timing',
  move: 'Picked a weaker move',
};
const PROTECTS = new Set(['Protect', 'Detect', 'Spiky Shield', "King's Shield", 'Baneful Bunker', 'Silk Trap', 'Burning Bulwark', 'Obstruct', 'Max Guard']);

interface Parsed { who: string; kind: 'move' | 'switch' | 'other'; move?: string; target?: string; mega: boolean }
/** Parse a play label: "Species: [Mega Evolve + ][Terastallize + ]Move[ → Target| (spread)]" or "Species: switch to X". */
export function parseLabel(label: string): Parsed {
  const i = label.indexOf(': ');
  const who = i < 0 ? label : label.slice(0, i);
  let rest = i < 0 ? '' : label.slice(i + 2);
  if (rest.startsWith('switch to ')) return { who, kind: 'switch', target: rest.slice(10), mega: false };
  if (rest === '—' || rest === 'must recharge' || !rest) return { who, kind: 'other', mega: false };
  let mega = false;
  for (const pre of ['Mega Evolve + ', 'Terastallize + ']) if (rest.startsWith(pre)) { mega = true; rest = rest.slice(pre.length); }
  const arrow = rest.indexOf(' → ');
  const move = (arrow < 0 ? rest : rest.slice(0, arrow)).replace(/ \(spread\)$/, '');
  return { who, kind: 'move', move, target: arrow < 0 ? undefined : rest.slice(arrow + 3), mega };
}

const sameMon = (a: string, b: string) => {
  const x = a.toLowerCase(), y = b.toLowerCase();
  return x === y || x.startsWith(y + '-') || y.startsWith(x + '-');
};

/** What went wrong on a turn: one kind per Pokémon whose action differs from the engine's best. */
export function classifyMistake(played: string[], engine: string[]): MistakeKind[] {
  const kinds: MistakeKind[] = [];
  for (const pl of played.map(parseLabel)) {
    const en = engine.map(parseLabel).find(e => sameMon(e.who, pl.who));
    if (!en) continue;
    const pProt = pl.kind === 'move' && PROTECTS.has(pl.move!), eProt = en.kind === 'move' && PROTECTS.has(en.move!);
    if (pl.kind === en.kind && pl.move === en.move && pl.target === en.target && pl.mega === en.mega) continue;
    if (pl.kind === 'switch' && en.kind !== 'switch') kinds.push('switched');
    else if (en.kind === 'switch' && pl.kind !== 'switch') kinds.push('stayed');
    else if (pProt && !eProt) kinds.push('overprotect');
    else if (eProt && !pProt) kinds.push('underprotect');
    else if (pl.kind === 'move' && pl.move === en.move && pl.mega === en.mega) kinds.push('target');
    else if (pl.kind === 'move' && pl.move === en.move) kinds.push('mega');
    else if (pl.kind === 'switch') kinds.push('target'); // switched to the wrong Pokémon
    else kinds.push('move');
  }
  return [...new Set(kinds)];
}

export interface ProfileGame { id: string; side: 0 | 1; opponent: string; won: boolean | null; accuracy: number | null; graded: number; turns: number }
export interface ProfileTurn { gameId: string; side: 0 | 1; opponent: string; turn: number; played: string[]; engine: string[]; regret: number; grade: Grade; kinds: MistakeKind[] }
export interface PlayerProfile {
  player: string;
  games: ProfileGame[];
  /** Turn-weighted accuracy over every graded turn. */
  accuracy: number | null;
  record: { won: number; lost: number };
  counts: Record<Grade, number>;
  mistakes: { kind: MistakeKind; text: string; count: number; cost: number; examples: ProfileTurn[] }[];
  worst: ProfileTurn[];
  failed: { id: string; error: string }[];
  ms: number;
}

const CREDIT: Record<Grade, number> = { best: 1, excellent: 1, good: 0.85, inaccuracy: 0.55, mistake: 0.25, blunder: 0 };
const toId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export async function reviewPlayer(player: string, games: { id: string; load: () => Promise<{ replay: ReplayData; factory: SetFactory }> }[],
  quality: Quality, onProgress?: (msg: string, frac: number) => void, rust?: RustReview): Promise<PlayerProfile> {
  const t0 = Date.now();
  const out: PlayerProfile = {
    player, games: [], accuracy: null, record: { won: 0, lost: 0 },
    counts: { best: 0, excellent: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 }, mistakes: [], worst: [], failed: [], ms: 0,
  };
  const bad: ProfileTurn[] = [];
  let credit = 0, graded = 0;
  for (let g = 0; g < games.length; g++) {
    const { id } = games[g];
    let res: ReviewResult, replay: ReplayData;
    try {
      onProgress?.(`Game ${g + 1} of ${games.length}: loading`, g / games.length);
      const loaded = await games[g].load();
      replay = loaded.replay;
      const side = replay.players.findIndex(p => toId(p) === toId(player));
      if (side < 0) throw new Error(`${player} didn't play in this game.`);
      const factory = loaded.factory;
      res = await reviewGame(replay, side as 0 | 1, factory, quality,
        (msg, frac) => onProgress?.(`Game ${g + 1} of ${games.length}: ${msg.toLowerCase()}`, (g + frac) / games.length), Infinity, rust);
      out.player = replay.players[side];
    } catch (e: any) {
      out.failed.push({ id, error: e.message || String(e) });
      continue;
    }
    const opponent = replay.players[1 - res.side];
    const gGraded = res.turns.filter(t => t.grade);
    out.games.push({ id, side: res.side, opponent, won: res.won, accuracy: res.accuracy, graded: gGraded.length, turns: res.turns.length });
    if (res.won === true) out.record.won++;
    else if (res.won === false) out.record.lost++;
    for (const t of gGraded) {
      out.counts[t.grade!]++;
      credit += CREDIT[t.grade!];
      graded++;
      // Rust-engine Inaccuracies are losses under 15 points, mostly noise (review.ts RUST_GRADE_LIMITS): not evidence of a habit.
      if ((t.grade === 'inaccuracy' && res.engine !== 'rust') || t.grade === 'mistake' || t.grade === 'blunder') {
        bad.push({ gameId: id, side: res.side, opponent, turn: t.turn, played: t.playedLabels || [], engine: t.engine || [], regret: t.regret || 0, grade: t.grade, kinds: classifyMistake(t.playedLabels || [], t.engine || []) });
      }
    }
  }
  out.accuracy = graded ? Math.round(credit / graded * 100) : null;
  const byKind = new Map<MistakeKind, { count: number; cost: number; examples: ProfileTurn[] }>();
  for (const t of bad) for (const k of t.kinds) {
    const e = byKind.get(k) ?? { count: 0, cost: 0, examples: [] };
    e.count++;
    e.cost += t.regret;
    e.examples.push(t);
    byKind.set(k, e);
  }
  out.mistakes = [...byKind].map(([kind, e]) => ({ kind, text: MISTAKE_TEXT[kind], count: e.count, cost: Math.round(e.cost * 10) / 10, examples: e.examples.sort((a, b) => b.regret - a.regret).slice(0, 3) }))
    .sort((a, b) => b.cost - a.cost);
  out.worst = bad.sort((a, b) => b.regret - a.regret).slice(0, 6);
  out.ms = Date.now() - t0;
  return out;
}
