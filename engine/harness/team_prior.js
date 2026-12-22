'use strict';
// Which sets a closed team's Pokémon hold, guessed from whole real teams: a set depends on its teammates, so a team
// counts e^2.5 (about 12) times as much for each Pokémon more it shares with the one we face. The App project found
// and tested the weighting (app/src/data/teams.ts, app/docs/BENCHMARKS.md); here it seeds infer.js's beliefs.
//
// The file (app/src/data/teams/<format>.json) holds name lists, `sets` as indexes into them
// [Pokémon, item, ability, nature, ...moves], and `teams` as six indexes into `sets` and how many players had the team.
const fs = require('fs');
const {dex, toID} = require('./lib/sd');

const SHARED = 2.5;   // each shared Pokémon multiplies a team's weight by e^SHARED
const ALL = 100;      // all teams together count like this many that share two others: the fallback for a new team
const ENOUGH = 5;     // fewer teams than this with a Pokémon say too little: usage stats alone

/** One key for a species' formes that share a team slot in the data: cosmetic formes, and Floette for its Eternal. */
function speciesKey(species) {
  const s = dex.species.get(species);
  const id = s.exists ? (s.isMega || s.battleOnly ? toID(s.battleOnly || s.changesFrom || s.baseSpecies) : s.id) : toID(species);
  return id === 'floette' ? 'floetteeternal' : id;
}

class TeamBook {
  constructor(file) {
    this.file = typeof file === 'string' ? JSON.parse(fs.readFileSync(file, 'utf8')) : file;
    this.on = new Map();   // species -> [{team, set}]
    const names = this.file.pokemon.map(speciesKey);
    this.file.teams.forEach((t, team) => {
      for (const set of t.slice(0, 6)) {
        const key = names[this.file.sets[set][0]];
        if (!this.on.has(key)) this.on.set(key, []);
        this.on.get(key).push({team, set});
      }
    });
  }

  /** The sets people run on a Pokémon in a team of these six: [{item, ability, nature, moves, w}], w summing to 1;
   *  null when too few teams have it. */
  sets(species, six) {
    const f = this.file;
    const me = speciesKey(species);
    const mine = this.on.get(me) || [];
    const total = mine.reduce((a, x) => a + f.teams[x.team][6], 0);
    if (total < ENOUGH) return null;
    const shared = new Map();
    for (const o of new Set(six.map(speciesKey))) {
      if (o !== me) for (const {team} of this.on.get(o) || []) shared.set(team, (shared.get(team) || 0) + 1);
    }
    const weight = new Map();
    for (const {team, set} of mine) {
      weight.set(set, (weight.get(set) || 0) +
        f.teams[team][6] * (Math.exp(SHARED * ((shared.get(team) || 0) - 2)) + ALL / total));
    }
    const tot = [...weight.values()].reduce((a, w) => a + w, 0);
    return [...weight].map(([i, w]) => {
      const [, item, ability, nature, ...moves] = f.sets[i];
      const n = f.natures[nature];
      return {item: toID(f.items[item]), ability: toID(f.abilities[ability]), nature: n[0].toUpperCase() + n.slice(1),
        moves: moves.map(m => toID(f.moves[m])), w: w / tot};
    }).sort((a, b) => b.w - a.w);
  }
}

const books = new Map();
/** The TeamBook of a file, read once per process; null without a file. */
function teamBook(file) {
  if (!file) return null;
  if (!books.has(file)) books.set(file, new TeamBook(file));
  return books.get(file);
}

module.exports = {TeamBook, teamBook, speciesKey};
