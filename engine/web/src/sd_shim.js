'use strict';
// The browser's stand-in for harness/lib/sd (Pokémon Showdown's simulator, which the page doesn't carry): the
// parts the battle tracker and the replay ingest use, from the engine's own dex (web/build.js writes the slim copy).
// Teams.unpack follows Showdown's sim/teams.ts (MIT).
const D = require('../../data/dex.json');

const toID = t => (typeof t === 'string' ? t : t && (t.id || t.name) ? (t.id || t.name) : '').toLowerCase().replace(/[^a-z0-9]+/g, '');

function table(list) {
  const m = new Map(list.map(x => [toID(x.id || x.name), x]));
  return {get(name) {
    const x = m.get(toID(name));
    return x ? {exists: true, ...x, flags: x.flags || {}} : {exists: false, name: String(name || ''), flags: {}};
  }};
}
const species = table(D.species), moves = table(D.moves), items = table(D.items), abilities = table(D.abilities);
const natures = table(D.natures);

function unpackName(name, t) {
  if (!name) return '';
  if (t) {
    const o = t.get(name);
    if (o.exists) return o.name;
  }
  return name.replace(/([0-9]+)/g, ' $1 ').replace(/([A-Z])/g, ' $1').replace(/[ ][ ]/g, ' ').trim();
}

function unpack(buf) {
  if (!buf || typeof buf !== 'string') return null;
  const team = [];
  let i = 0, j = 0;
  const next = () => {
    j = buf.indexOf('|', i);
    if (j < 0) return null;
    const s = buf.substring(i, j);
    i = j + 1;
    return s;
  };
  for (let count = 0; count < 24; count++) {
    const set = {};
    team.push(set);
    let f;
    if ((f = next()) === null) return null;
    set.name = f;
    if ((f = next()) === null) return null;
    set.species = unpackName(f, species) || set.name;
    if ((f = next()) === null) return null;
    set.item = unpackName(f, items);
    if ((f = next()) === null) return null;
    if (['', '0', '1', 'H', 'S'].includes(f)) {
      const ab = species.get(set.species).abilities || [];
      const list = Array.isArray(ab) ? ab : Object.values(ab);
      set.ability = f === '' ? '' : (f === '0' ? list[0] : f === '1' ? (list[1] || list[0]) : list[list.length - 1]) || '';
    } else {
      set.ability = unpackName(f, abilities);
    }
    if ((f = next()) === null) return null;
    set.moves = f.split(',', 24).map(n => unpackName(n, moves));
    if ((f = next()) === null) return null;
    set.nature = unpackName(f, natures);
    if ((f = next()) === null) return null;
    if (f) {
      const e = f.split(',', 6).map(x => Number(x) || 0);
      set.evs = {hp: e[0], atk: e[1], def: e[2], spa: e[3], spd: e[4], spe: e[5]};
    }
    if ((f = next()) === null) return null;
    if (f) set.gender = f;
    if ((f = next()) === null) return null;
    if (f) {
      const v = f.split(',', 6).map(x => (x === '' ? 31 : Number(x) || 0));
      set.ivs = {hp: v[0], atk: v[1], def: v[2], spa: v[3], spd: v[4], spe: v[5]};
    }
    if ((f = next()) === null) return null;
    if (f) set.shiny = true;
    if ((f = next()) === null) return null;
    if (f) set.level = parseInt(f);
    j = buf.indexOf(']', i);
    if (j < 0) break;
    i = j + 1;
  }
  return team;
}

// Showdown's export text ("Name (Species) @ Item", "Ability: ...", "EVs: ...", "Jolly Nature", "- Move") to sets.
// Champions' "EVs:" lines hold stat points; they are kept as written.
const STAT = {hp: 'hp', atk: 'atk', def: 'def', spa: 'spa', spd: 'spd', spe: 'spe'};
function importTeam(text) {
  const team = [];
  let set = null;
  for (let line of String(text || '').split('\n')) {
    line = line.trim();
    if (!line) { set = null; continue; }
    if (line.startsWith('===')) { set = null; continue; }
    if (!set) {
      set = {name: '', species: '', item: '', ability: '', moves: [], nature: '', evs: {}, level: 50};
      team.push(set);
      let [head, item] = line.split(' @ ');
      if (item) set.item = item.trim();
      head = head.replace(/ \((M|F)\)$/, m => { set.gender = m.slice(2, 3); return ''; }).trim();
      const m = /^(.*) \(([^()]+)\)$/.exec(head);
      if (m && species.get(m[2]).exists) { set.name = m[1].trim(); set.species = m[2].trim(); }
      else set.species = head;
      if (!set.name) set.name = set.species;
      continue;
    }
    if (line.startsWith('Ability:')) set.ability = line.slice(8).trim();
    else if (line.startsWith('Level:')) set.level = +line.slice(6).trim() || 50;
    else if (line.startsWith('EVs:')) {
      for (const part of line.slice(4).split('/')) {
        const [n, k] = part.trim().split(/\s+/);
        const key = STAT[toID(k)];
        if (key) set.evs[key] = +n || 0;
      }
    } else if (/ Nature$/.test(line)) set.nature = line.replace(/ Nature$/, '').trim();
    else if (line.startsWith('- ')) set.moves.push(line.slice(2).split(' / ')[0].trim());
  }
  return team.filter(s => s.species);
}

module.exports = {
  FORMAT: 'gen9championsvgc2026regmd', toID, dex: {species, moves, items, abilities, natures},
  Teams: {unpack, import: importTeam}, Dex: null,
};
