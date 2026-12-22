/**
 * The Engine project's Rust simulator as a search Stockvish can call from any environment: a
 * RustEngine is anything that answers the WebAssembly worker's messages ({op: 'best', ...}). In
 * Node that's RustHost (rust-host.ts, a child process); in the web build, a nested Worker
 * (web-src/rust-web.ts). This file has no Node imports, so the web bundle can use it.
 */
import { positionLog, canonicalChoice, type EnginePosition } from './position-log.ts';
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

/** The worker's `best` for this position, every ranked choice labelled through positionLog(). */
export async function rustRanking(engine: RustEngine, pos: EnginePosition, ms: number, top = 200): Promise<RustRanking> {
  const t0 = Date.now();
  const out = await engine.ask({ op: 'best', log: pos.log, request: pos.request, ms, sheets: pos.sheets, teams: pos.teams, top });
  if (!out || out.error || !Array.isArray(out.values)) throw new Error(out?.error || 'Stockvish Dragonite gave no answer.');
  const mix = new Map<string, number>((out.policy || []).map(([c, p]: [string, number]) => [canonicalChoice(c), p]));
  const label = (c: string) => pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)] || [];
  const best = [...out.values as [string, number][]]
    .sort((a, b) => b[1] - a[1])
    .map(([c, v], rank) => ({ choice: c, labels: label(c), score: Math.round(v * 1000) / 10, mix: Math.round((mix.get(canonicalChoice(c)) || 0) * 1000) / 10, rank }));
  return { best, value: Math.round((out.value ?? 0) * 1000) / 10, sims: out.sims, ms: Date.now() - t0 };
}

/** rustRanking() for a board. */
export function rustBoardRanking(engine: RustEngine, board: Board, factory: SetFactory, ms: number, top = 200) {
  return rustRanking(engine, positionLog(board, factory), ms, top);
}
