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
  /** Has used Revival Blessing (it has 1 PP, so it's gone for the game). */
  revivalUsed?: boolean;
  /** Already Mega Evolved. */
  mega?: boolean;
  /** Already Terastallized. */
  tera?: boolean;
  /** Used Protect / Detect / etc. last turn (next one may fail). */
  protectedLastTurn?: boolean;
  /** Has been on the field for at least one turn (Fake Out / First Impression will fail). */
  notFirstTurn?: boolean;
  /** Taunt: true (3 turns) or the number of turns left. */
  taunted?: boolean | number;
  confused?: boolean;
  /** The last move it used since it came in, when known (what Encore and Disable hit). */
  lastMove?: string;
  /** Turns it has slept through so far. */
  slept?: number;
  /** Choice-locked into this move. */
  lockedMove?: string;
  /** Encored into a move for this many more turns (including this one). */
  encore?: { move: string; turns: number };
  /** Substitute up, with this much HP left as a % of the Pokémon's max HP (a fresh one is 25). */
  substituteHp?: number;
  /** Perish Song count as last shown (3, 2 or 1; 1 = faints at the end of this turn). */
  perishCount?: number;
  /** A move disabled by Disable / Cursed Body, with turns left. */
  disabled?: { move: string; turns: number };
  leechSeeded?: boolean;
  saltCured?: boolean;
  /** Hit by Yawn last turn: falls asleep at the end of this turn. */
  drowsy?: boolean;
  /** Hit by Throat Chop last turn: can't use sound moves this turn. */
  throatChopped?: boolean;
  /** Halfway through a two-turn move (e.g. charging Solar Beam / Meteor Beam); fires this turn. */
  charging?: { move: string; target?: number };
  /** Must recharge this turn (after Hyper Beam etc.). */
  recharging?: boolean;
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
  /** A logged game's own lines up to this decision, player 1 being you: says more than the board can. */
  log?: string;
}
