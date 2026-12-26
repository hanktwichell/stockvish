/**
 * Thin wrapper around the Pokémon Showdown simulator (installed from GitHub and built by
 * scripts/build-showdown.mjs). Showdown ships no type declarations in its built output, so the
 * shapes we rely on are described loosely here.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-var-requires
const PS = require('pokemon-showdown');

/* eslint-disable @typescript-eslint/no-explicit-any */
export type AnyObj = Record<string, any>;
export type PSBattle = AnyObj;
export type PSSide = AnyObj;
export type PSPokemon = AnyObj;

export interface StatsTable { hp: number; atk: number; def: number; spa: number; spd: number; spe: number }
export type StatID = keyof StatsTable;
export interface PokemonSet {
  name: string;
  species: string;
  item: string;
  ability: string;
  moves: string[];
  nature: string;
  gender: string;
  evs: StatsTable;
  ivs: StatsTable;
  level: number;
  teraType?: string;
  shiny?: boolean;
  happiness?: number;
  /** Stat points an opponent's Pokémon may well have, with weights: what a match has given away (engine/match-points.ts). */
  spreads?: { w: number; evs: StatsTable }[];
}

export const Battle: any = PS.Battle;
export const Pokemon: any = PS.Pokemon;
export const Side: any = PS.Side;
export const Dex: any = PS.Dex;
export const Teams: any = PS.Teams;
export const TeamValidator: any = PS.TeamValidator;
export const toID: (s: unknown) => string = PS.toID;

export const STATS: StatID[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export const BOOST_IDS = ['atk', 'def', 'spa', 'spd', 'spe', 'accuracy', 'evasion'] as const;
export type BoostID = typeof BOOST_IDS[number];

/** Showdown's dex for a format's mod (e.g. Champions has its own data). */
export function dexFor(formatId: string): any {
  const format = Dex.formats.get(formatId);
  return Dex.mod(format.mod || 'gen9');
}

