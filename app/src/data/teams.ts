/**
 * Whole teams people played in a regulation (src/data/teams/<format>.json, collected by scripts/fetch-teams.ts), to guess
 * a closed team's sets: teams that share more Pokémon with it say more about it.
 *
 * A Pokémon's set depends on its team. Counting every team the same loses that; here a team counts e^2.5 (about 12)
 * times as much for each Pokémon more it shares. Tested on Reg M-D battles played after the teams were collected
 * (docs/BENCHMARKS.md), it guesses moves and items much better than usage stats, also for sixes nobody had played.
 */

/** A set in the file: indexes into its name lists, [Pokémon, item, ability, nature, ...moves]. */
type Row = number[];
export interface TeamsFile {
  regulation: string;
  /** Teams from tournament lists and from open-sheet ladder battles, and the date of the newest. */
  lists: number;
  ladder: number;
  latest: string;
  pokemon: string[];
  items: string[];
  abilities: string[];
  natures: string[];
  moves: string[];
  sets: Row[];
  /** Six indexes into `sets` for each different team, then how many had it. */
  teams: number[][];
}

/** One set people run, and how much it counts for the team asked about. Items, abilities and moves are ids. */
export interface TeamSet { item: string; ability: string; nature: string; moves: string[]; weight: number }

/** Each Pokémon a team shares multiplies its weight by e^SHARED. */
const SHARED = 2.5;
/** All teams together count like this many that share two other Pokémon: what's left when no close team is known. */
const ALL = 100;
/** Fewer teams than this with a Pokémon say too little: the usage stats answer. */
const ENOUGH = 5;

export const speciesKey = (name: string) => {
  const id = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  return id === 'floette' ? 'floetteeternal' : id;
};

export class TeamBook {
  /** For each Pokémon, the teams it's on and its set there. */
  private on = new Map<string, { team: number; set: number }[]>();
  private cache = new Map<string, TeamSet[]>();

  constructor(readonly file: TeamsFile) {
    file.teams.forEach((t, team) => {
      for (const set of t.slice(0, 6)) {
        const key = file.pokemon[file.sets[set][0]], list = this.on.get(key);
        if (list) list.push({ team, set }); else this.on.set(key, [{ team, set }]);
      }
    });
  }

  /** The sets people run on a Pokémon (base name: a Mega is its stone), weighted for this team, the likeliest first. */
  sets(species: string, team: string[]): TeamSet[] {
    const me = speciesKey(species), others = [...new Set(team.map(speciesKey))].filter(x => x !== me).sort(), key = `${me}|${others}`;
    let out = this.cache.get(key);
    if (out) return out;
    const mine = this.on.get(me) || [], shared = new Map<number, number>(), { file } = this;
    for (const o of others) for (const { team } of this.on.get(o) || []) shared.set(team, (shared.get(team) || 0) + 1);
    const total = mine.reduce((a, x) => a + file.teams[x.team][6], 0), weight = new Map<number, number>();
    if (total >= ENOUGH) for (const { team, set } of mine) weight.set(set, (weight.get(set) || 0) + file.teams[team][6] * (Math.exp(SHARED * ((shared.get(team) || 0) - 2)) + ALL / total));
    out = [...weight].map(([i, weight]) => {
      const [, item, ability, nature, ...moves] = file.sets[i];
      return { item: file.items[item], ability: file.abilities[ability], nature: file.natures[nature], moves: moves.map(m => file.moves[m]), weight };
    }).sort((a, b) => b.weight - a.weight);
    if (this.cache.size > 200) this.cache.clear();
    this.cache.set(key, out);
    return out;
  }
}
