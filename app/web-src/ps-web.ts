/**
 * Browser build of src/ps.ts: imports the simulator's modules directly instead of the package
 * index (which drags in Showdown's server code). Same exports as src/ps.ts.
 */
// @ts-expect-error Showdown's built JS has no type declarations
import { Battle as PSBattleClass } from 'pokemon-showdown/dist/sim/battle.js';
// @ts-expect-error see above
import { Dex as PSDex } from 'pokemon-showdown/dist/sim/dex.js';
// @ts-expect-error see above
import { Pokemon as PSPokemonClass } from 'pokemon-showdown/dist/sim/pokemon.js';
// @ts-expect-error see above
import { Side as PSSideClass } from 'pokemon-showdown/dist/sim/side.js';
// @ts-expect-error see above
import { Teams as PSTeams } from 'pokemon-showdown/dist/sim/teams.js';
// @ts-expect-error see above
import { TeamValidator as PSValidator } from 'pokemon-showdown/dist/sim/team-validator.js';
// @ts-expect-error see above
import { toID as psToID } from 'pokemon-showdown/dist/sim/dex-data.js';

export type { AnyObj, PSBattle, PSSide, PSPokemon, StatsTable, StatID, PokemonSet, BoostID } from '../src/ps.ts';
import type { StatID } from '../src/ps.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
export const Battle: any = PSBattleClass;
export const Pokemon: any = PSPokemonClass;
export const Side: any = PSSideClass;
export const Dex: any = PSDex;
export const Teams: any = PSTeams;
export const TeamValidator: any = PSValidator;
export const toID: (s: unknown) => string = psToID;

export const STATS: StatID[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export const BOOST_IDS = ['atk', 'def', 'spa', 'spd', 'spe', 'accuracy', 'evasion'] as const;

export function dexFor(formatId: string): any {
  const format = Dex.formats.get(formatId);
  return Dex.mod(format.mod || 'gen9');
}
