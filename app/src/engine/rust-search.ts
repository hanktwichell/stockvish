/**
 * The Engine project's Rust simulator as a search Stockvish can call from any environment: a
 * RustEngine is anything that answers the WebAssembly worker's messages ({op: 'best', ...}). In
 * Node that's RustHost (rust-host.ts, a child process); in the web build, a nested Worker
 * (web-src/rust-web.ts). This file has no Node imports, so the web bundle can use it.
 */
import { positionLog, canonicalChoice, choicesLike, type EnginePosition, type EngineQuestion } from './position-log.ts';
import { guessedBoards } from './worlds.ts';
import type { SetFactory } from '../data/sets.ts';
import type { Board } from './types.ts';

export interface RustEngine {
  /** One message to the worker; resolves with its reply. */
  ask(msg: Record<string, unknown>): Promise<any>;
}

export interface RustRanked {
  /** Choice string as the worker gave it ("move 1 1, switch 4"). */
  choice: string;
  labels: string[];
  /** 0-100, the reviewed side's chances with this play (the worker's value × 100). */
  score: number;
  /** Share of the engine's mix, 0-100. */
  mix: number;
  rank: number;
}

export interface RustRanking {
  best: RustRanked[];
  value: number;
  sims?: number;
  ms: number;
}

/** How many guesses at a closed team the engine answers. */
const GUESSES = 4;

/**
 * The position with each of several guesses at a closed team as its open sheet, for the engine to answer one by one
 * (mergeAnswers). Its own guesses for closed sheets take each item and move apart, and don't know the teammates: these
 * give up less (docs/BENCHMARKS.md). None on open sheets, or without teams to guess from.
 */
export function closedGuesses(board: Board, factory: SetFactory): EngineQuestion[] | undefined {
  if (board.sheets !== 'closed' || !factory.usage?.teams) return undefined;
  return guessedBoards(board, factory, GUESSES, (board.turn || 1) * 31 + 7).map(b => { const { log, request, teams, sheets } = positionLog(b, factory); return { log, request, teams, sheets }; });
}

/** Several `best` answers for the same decision as one: the average mix and win chances. */
export function mergeAnswers(answers: any[], weights?: number[]): any {
  const ok = (a: any) => a && !a.error && Array.isArray(a.values), good = answers.filter(ok);
  if (good.length < 2) return good[0] || answers[0];
  const w = weights ? weights.filter((_, i) => ok(answers[i])) : good.map(() => 1), whole = w.reduce((a, b) => a + b, 0);
  const average = (field: 'values' | 'policy', missing: (a: any) => number) => {
    const by = good.map(a => new Map<string, number>(a[field]));
    return [...new Set(by.flatMap(m => [...m.keys()]))].map(c => [c, good.reduce((t, a, i) => t + w[i] * (by[i].get(c) ?? missing(a)), 0) / whole] as [string, number]).sort((a, b) => b[1] - a[1]);
  };
  const policy = average('policy', () => 0), mean = (f: string) => typeof good[0][f] === 'number' ? good.reduce((t, a, i) => t + w[i] * (a[f] ?? good[0][f]), 0) / whole : undefined;
  return {
    ...good[0], choice: policy[0]?.[0] ?? good[0].choice, policy, values: average('values', a => Math.min(...a.values.map((v: [string, number]) => v[1]))),
    value: mean('value'), p1_win: mean('p1_win'), sims: good.reduce((t, a) => t + (a.sims || 0), 0), ...(good[0].ms ? { ms: good.reduce((t, a) => t + (a.ms || 0), 0) } : {}),
  };
}

/**
 * The worker's `best` for this position, every ranked choice labelled through positionLog().
 * `spreads`: what the match says about the opponent's stat points.
 * `plays`: choices to rank even if the search would leave them out (choicesLike()); older engine builds ignore it.
 */
export async function rustRanking(engine: RustEngine, pos: EnginePosition, ms: number, top = 200, guesses?: EngineQuestion[], plays?: string[], spreads?: EnginePosition['spreads']): Promise<RustRanking> {
  const t0 = Date.now(), ask = (q: EngineQuestion, ms: number) => engine.ask({ op: 'best', log: q.log, request: q.request, ms, sheets: q.sheets, teams: q.teams, top, ...(plays?.length ? { plays } : {}), ...(spreads ? { spreads } : {}) });
  let out: any;
  if (guesses?.length) {
    const answers = [];
    for (const g of guesses) answers.push(await ask(g, ms / guesses.length));
    out = mergeAnswers(answers);
  } else out = await ask(pos, ms);
  if (!out || out.error || !Array.isArray(out.values)) throw new Error(out?.error || 'Stockvish Dragonite gave no answer.');
  const mix = new Map<string, number>((out.policy || []).map(([c, p]: [string, number]) => [canonicalChoice(c), p]));
  const label = (c: string) => pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)] || [];
  const best = [...out.values as [string, number][]]
    .sort((a, b) => b[1] - a[1])
    .map(([c, v], rank) => ({ choice: c, labels: label(c), score: Math.round(v * 1000) / 10, mix: Math.round((mix.get(canonicalChoice(c)) || 0) * 1000) / 10, rank }));
  return { best, value: Math.round((out.value ?? 0) * 1000) / 10, sims: out.sims, ms: Date.now() - t0 };
}

/** rustRanking() for a board; the plays `like` says yes to are ranked in any case. `points`: the board's sets hold what the match says about stat points. */
export function rustBoardRanking(engine: RustEngine, board: Board, factory: SetFactory, ms: number, top = 200, like?: (labels: string[]) => boolean, points = false) {
  const pos = positionLog(board, factory);
  return rustRanking(engine, pos, ms, top, closedGuesses(board, factory), like && choicesLike(pos, like), points ? pos.spreads : undefined);
}
