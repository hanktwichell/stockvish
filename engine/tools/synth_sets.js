'use strict';
// Heuristic sets for Pokémon without usage data (new in the regulation): Protect, the strongest reliable STAB
// attacks of the better attacking side, a coverage move; Mega Stone if it has a Mega, else Life Orb / Sitrus Berry;
// 32 SP in the attacking stat and Speed (or HP for slow ones), nature to match.
const {dex, toID} = require('../harness/lib/sd');
const path = require('path');
const dexJson = require(path.join(__dirname, '..', 'data', 'dex.json'));

const BAD = new Set(['hyperbeam', 'gigaimpact', 'solarbeam', 'solarblade', 'skyattack', 'meteorbeam', 'explosion',
  'selfdestruct', 'focuspunch', 'futuresight', 'doomdesire', 'dreameater', 'belch', 'lastresort', 'synchronoise',
  'steelbeam', 'mindblown', 'finalgambit', 'shelltrap', 'skullbash', 'razorwind', 'freezeshock', 'iceburn',
  'bide', 'counter', 'mirrorcoat', 'metalburst', 'fling', 'naturalgift', 'spitup', 'trumpcard', 'eruption',
  'waterspout', 'dragonenergy', 'snore', 'sleeptalk', 'retaliate', 'echoedvoice', 'round', 'struggle']);

function value(m, sp) {
  let bp = m.basePower;
  if (m.multihit) bp *= Array.isArray(m.multihit) ? 3 : m.multihit;
  const acc = m.accuracy === true ? 1 : m.accuracy / 100;
  let v = bp * acc;
  if (m.recoil || m.self && m.self.boosts && Object.values(m.self.boosts).some(x => x < 0)) v *= 0.85;
  if (['allAdjacentFoes', 'allAdjacent'].includes(m.target)) v *= m.target === 'allAdjacent' ? 0.8 : 1.05;
  if (m.priority > 0) v *= 0.8;
  if (sp.types.includes(m.type)) v *= 1.5;
  return v;
}

function synthSet(speciesName, usedItems = new Set()) {
  const sp = dex.species.get(speciesName);
  const learn = dexJson.learnsets[sp.id] || dexJson.learnsets[toID(sp.baseSpecies)] || [];
  const megaName = (sp.otherFormes || []).map(f => dex.species.get(f)).find(f => f.isMega);
  const statSrc = megaName || sp;
  const phys = statSrc.baseStats.atk >= statSrc.baseStats.spa;
  const cat = phys ? 'Physical' : 'Special';
  const moves = learn.map(id => dex.moves.get(id)).filter(m => m.exists && !m.isNonstandard && !BAD.has(m.id));
  const attacks = moves.filter(m => m.category === cat && m.basePower > 0 && !m.flags.charge && !m.flags.recharge)
    .map(m => ({m, v: value(m, statSrc)})).sort((a, b) => b.v - a.v);
  const chosen = [];
  if (learn.includes('protect')) chosen.push('Protect');
  const types = new Set();
  for (const {m} of attacks) {
    if (chosen.length >= 4) break;
    if (types.has(m.type)) continue;
    // STAB first, then coverage
    if (!statSrc.types.includes(m.type) && [...types].filter(t => statSrc.types.includes(t)).length < statSrc.types.length &&
      attacks.some(a => statSrc.types.includes(a.m.type) && !types.has(a.m.type))) continue;
    chosen.push(m.name);
    types.add(m.type);
  }
  for (const {m} of attacks) { if (chosen.length >= 4) break; if (!chosen.includes(m.name)) chosen.push(m.name); }
  if (chosen.length < 4 && learn.includes('fakeout')) chosen.push('Fake Out');
  let item;
  if (megaName && megaName.requiredItem && !usedItems.has(toID(megaName.requiredItem))) item = megaName.requiredItem;
  else item = ['Life Orb', 'Sitrus Berry', 'Focus Sash', 'Leftovers'].find(i => !usedItems.has(toID(i)));
  const fast = statSrc.baseStats.spe >= 70;
  const evs = {hp: fast ? 2 : 32, atk: 0, def: 0, spa: 0, spd: 0, spe: fast ? 32 : 0};
  evs[phys ? 'atk' : 'spa'] = 32;
  if (!fast) evs.def = 2;
  const nature = fast ? (phys ? 'Jolly' : 'Timid') : (phys ? 'Adamant' : 'Modest');
  const abilities = Object.values(sp.abilities);
  return {name: '', species: sp.name, item, ability: abilities[0], moves: chosen.slice(0, 4), nature, evs,
    ivs: {hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31}, level: 50, gender: ''};
}

module.exports = {synthSet};

// node tools/synth_sets.js > data/synth_sets.json: a set for every legal Pokémon with no usage data (the engine's
// guess at an opponent it has no statistics for).
if (require.main === module) {
  const usage = require('../data/usage.json').species;
  const have = new Set(Object.keys(usage).map(toID));
  const out = {};
  for (const s of dexJson.species) {
    if (s.isMega || s.battleOnly || have.has(s.id)) continue;
    const set = synthSet(s.name);
    out[s.id] = {item: set.item, ability: set.ability, moves: set.moves,
      spread: `${set.nature}:${['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(k => set.evs[k]).join('/')}`};
  }
  process.stdout.write(JSON.stringify(out, null, 1) + '\n');
}
