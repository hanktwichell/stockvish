'use strict';
// In place of a version's harness/lib/sd.js (Showdown's simulator) in the browser: the dex from the table dex.ts wrote, and the engine page's own
// reader of teams and sheets (engine/web/src/sd_shim.js).
const D = require('play:dex');
const {Teams, toID, FORMAT} = require('../../engine/web/src/sd_shim.js');

const NONE = {exists: false, num: 0, gen: 0, flags: {}, types: [], abilities: {}, baseSpecies: '', forme: '', baseStats: {hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0}};
function table(list, none = {}) {
  const by = new Map(list.map(x => [x.id, x])), made = new Map();
  return {all: () => list, get(x) {
    if (x && typeof x !== 'string') return x;
    let id = toID(x);
    if (!by.has(id) && by.has(D.aliases[id])) id = D.aliases[id];
    if (by.has(id)) return by.get(id);
    if (!made.has(id)) made.set(id, {...NONE, ...none, id, name: String(x || ''), baseSpecies: String(x || '')});
    return made.get(id);
  }};
}
const types = table(D.types);
types.names = () => D.types.map(t => t.name);
module.exports = {
  SD_DIR: '', REPO: '/engine', FORMAT, toID, Teams,
  dex: {species: table(D.species), moves: table(D.moves, {category: 'Status', basePower: 0, target: 'normal'}), items: table(D.items), abilities: table(D.abilities), natures: table(D.natures), types},
  Dex: null, Battle: null, TeamValidator: null, PRNG: null, extractChannelMessages: null,
};
