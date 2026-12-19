import type { PokemonSet, BoostID } from '../ps.ts';
import type { KnownInfo } from '../data/sets.ts';

export type StatusID = '' | 'brn' | 'par' | 'slp' | 'psn' | 'tox' | 'frz';

/** One Pokémon as the user describes it on the board. */
export interface MonBoard {
  /** Species as shown on the team sheet (e.g. "Charizard"). */
  species: string;
  /** Full set, when known (always for your own side; for the opponent under open team sheets). */
  set?: PokemonSet;
  /** Revealed details for an opponent under closed team sheets. */
  known?: KnownInfo;
  /** HP percentage, 0-100. */
  hp: number;
  status?: StatusID;
  boosts?: Partial<Record<BoostID, number>>;
  fainted?: boolean;
  /** Active position (0 = left, 1 = right), or null/undefined when on the bench. */
  slot?: 0 | 1 | null;
  /** Your side: in the 4 brought. Opponent: known to be brought (true), known not (false), unknown (undefined). */
  brought?: boolean;
  itemConsumed?: boolean;
  /** Already Mega Evolved. */
  mega?: boolean;
  /** Already Terastallized. */
  tera?: boolean;
  /** Used Protect / Detect / etc. last turn (next one may fail). */
  protectedLastTurn?: boolean;
  /** Has been on the field for at least one turn (Fake Out / First Impression will fail). */
  notFirstTurn?: boolean;
  taunted?: boolean;
  confused?: boolean;
  /** Choice-locked into this move. */
  lockedMove?: string;
}

export interface SideBoard {
  mons: MonBoard[];
  tailwind?: number;
  reflect?: number;
  lightScreen?: number;
  auroraVeil?: number;
}

export interface FieldBoard {
  weather?: string;
  weatherTurns?: number;
  terrain?: string;
  terrainTurns?: number;
  trickRoom?: number;
  gravity?: number;
}

export interface Board {
  formatId: string;
  /** "open" (opponent sets known) or "closed" (opponent sets inferred from usage). */
  sheets: 'open' | 'closed';
  /** True for the very first turn, when lead abilities (Intimidate, weather...) should be applied by the engine. */
  leadTurn?: boolean;
  turn?: number;
  mine: SideBoard;
  opp: SideBoard;
  field: FieldBoard;
}
