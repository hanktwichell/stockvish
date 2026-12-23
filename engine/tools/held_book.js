#!/usr/bin/env node
// The `tp` team file (data/teams_md.json) without given teams, so a match with our own published teams doesn't let the
// player look up their exact sets. A team goes when its six Pokémon, items and moves are all the same; the same six with
// other sets stay, as on the ladder.
//   node tools/held_book.js TEAMS.txt OUT.json [BOOK.json]      then play with tp=OUT.json
const fs = require('fs'), path = require('path');
const {speciesKey} = require('../harness/team_prior');
const {loadTeams} = require('../harness/lib/teams');
const {toID} = require('../harness/lib/sd');

const [teamsFile, out, bookFile = path.join(__dirname, '..', 'data', 'teams_md.json')] = process.argv.slice(2);
if (!out) {
  console.error('usage: node tools/held_book.js TEAMS.txt OUT.json [BOOK.json]');
  process.exit(2);
}
const setKey = (species, item, moves) => [speciesKey(species), toID(item), ...moves.map(m => toID(m)).sort()].join('|');
const ours = loadTeams(teamsFile).map(t => t.sets);
const full = new Set(ours.map(t => t.map(s => setKey(s.species, s.item, s.moves)).sort().join('/')));
const sixes = new Set(ours.map(t => t.map(s => speciesKey(s.species)).sort().join('/')));
const book = JSON.parse(fs.readFileSync(bookFile, 'utf8'));
const before = book.teams.length, known = new Set();
book.teams = book.teams.filter(t => {
  const sets = t.slice(0, 6).map(i => book.sets[i]);
  if (full.has(sets.map(([p, item, , , ...m]) => setKey(book.pokemon[p], book.items[item], m.map(x => book.moves[x]))).sort().join('/'))) return false;
  const six = sets.map(s => speciesKey(book.pokemon[s[0]])).sort().join('/');
  if (sixes.has(six)) known.add(six);
  return true;
});
fs.writeFileSync(out, JSON.stringify(book));
console.log(`${ours.length} teams; ${before - book.teams.length} of ${before} taken out; ${known.size} of their ${sixes.size} sixes still known with other sets`);
