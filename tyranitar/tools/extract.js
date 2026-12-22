#!/usr/bin/env node
// Resolved Showdown data for the format, in the compact form src/dex.rs reads.
//   SHOWDOWN_DIR=/path/to/pokemon-showdown node tools/extract.js [format]
'use strict';
const fs = require('fs'), path = require('path');
const SD = process.env.SHOWDOWN_DIR || path.join(__dirname, '../../../smogon/pokemon-showdown');
const {Dex} = require(path.join(SD, 'dist/sim'));
const format = Dex.formats.get(process.argv[2] || 'gen9championsvgc2026regmd');
if (!format.exists) throw new Error('unknown format');
const dex = Dex.forFormat(format), rt = Dex.formats.getRuleTable(format);
const TYPES = ['Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic',
  'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'];
const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'], BOOSTS = ['atk', 'def', 'spa', 'spd', 'spe', 'accuracy', 'evasion'];
const t = x => TYPES.indexOf(x);
const boosts = b => b ? BOOSTS.map(k => b[k] || 0) : undefined;
const FLAGS = ['contact', 'protect', 'sound', 'powder', 'punch', 'bite', 'slicing', 'pulse', 'bullet', 'heal', 'charge',
  'recharge', 'reflectable', 'bypasssub', 'wind', 'defrost', 'failencore', 'cantusetwice', 'dance'];
const STATUS = {brn: 1, par: 2, slp: 3, frz: 4, psn: 5, tox: 6};
const VOL = {flinch: 1, confusion: 2};
const species = dex.species.all().filter(s => !s.isNonstandard && !rt.isBannedSpecies(s) && s.tier !== 'Illegal');
const stones = {};
for (const i of dex.items.all()) if (i.megaStone && !i.isNonstandard) for (const b in i.megaStone) (stones[dex.toID(b)] ||= {})[i.id] = dex.toID(i.megaStone[b]);
const effect = s => {
  const o = {chance: s.chance || 100};
  if (s.status) o.status = STATUS[s.status];
  if (s.volatileStatus) o.vol = VOL[s.volatileStatus] || 0;
  if (s.boosts) o.boosts = boosts(s.boosts);
  if (s.self && s.self.boosts) o.selfBoosts = boosts(s.self.boosts);
  return o;
};
const out = {
  format: format.id,
  types: TYPES,
  // chart[attacking][defending]: 0 neutral, 1 super effective, 2 resisted, 3 immune
  chart: TYPES.map(a => TYPES.map(d => dex.types.get(d).damageTaken[a])),
  natures: dex.natures.all().map(n => ({id: n.id, name: n.name, plus: n.plus ? STATS.indexOf(n.plus) : 0, minus: n.minus ? STATS.indexOf(n.minus) : 0})),
  species: species.map(s => ({id: s.id, name: s.name, base: dex.toID(s.baseSpecies), types: s.types.map(t),
    stats: STATS.map(k => s.baseStats[k]), abilities: Object.values(s.abilities).map(a => dex.toID(a)), weight: s.weighthg,
    mega: !!s.isMega, megas: stones[s.id] || {}})),
  items: dex.items.all().filter(i => !i.isNonstandard).map(i => ({id: i.id, name: i.name, stone: !!i.megaStone, berry: !!i.isBerry, choice: !!i.isChoice, fling: i.fling?.basePower})),
  abilities: dex.abilities.all().filter(a => !a.isNonstandard).map(a => ({id: a.id, name: a.name, breakable: !!a.flags.breakable})),
  moves: dex.moves.all().filter(m => !m.isNonstandard || m.id === 'struggle').map(m => {
    const o = {id: m.id, name: m.name, type: t(m.type), cat: ['Physical', 'Special', 'Status'].indexOf(m.category), bp: m.basePower,
      acc: m.accuracy === true ? 0 : m.accuracy, prio: m.priority, target: m.target, flags: FLAGS.filter(f => m.flags[f])};
    const sec = (m.secondaries || (m.secondary ? [m.secondary] : [])).filter(Boolean);
    if (sec.length) o.sec = sec.map(effect);
    if (m.self && m.self.boosts) o.selfBoosts = boosts(m.self.boosts);
    if (m.selfBoost && m.selfBoost.boosts) o.selfBoosts = boosts(m.selfBoost.boosts), o.selfOnce = true;
    if (m.boosts) o.boosts = boosts(m.boosts);
    if (m.status) o.status = STATUS[m.status];
    for (const k of ['drain', 'recoil', 'heal']) if (m[k]) o[k] = m[k];
    if (m.multihit) o.multihit = Array.isArray(m.multihit) ? m.multihit : [m.multihit, m.multihit];
    if (m.multiaccuracy) o.multiacc = true;
    if (m.critRatio && m.critRatio > 1) o.crit = m.critRatio;
    if (m.willCrit) o.willCrit = true;
    if (m.selfSwitch) o.selfSwitch = true;
    if (m.forceSwitch) o.forceSwitch = true;
    if (m.breaksProtect) o.breaksProtect = true;
    if (m.selfdestruct) o.boom = true;
    if (m.ignoreDefensive) o.ignoreDef = true;
    if (m.ignoreAbility) o.ignoreAbility = true;
    if (m.overrideDefensiveStat) o.hitsDef = true;
    if (m.mindBlownRecoil) o.mindBlown = true;
    if (m.hasCrashDamage) o.crash = true;
    if (m.stallingMove) o.stall = true;
    if (m.smartTarget) o.smart = true;
    if (m.volatileStatus) o.vol = m.volatileStatus;
    if (m.sideCondition) o.side = m.sideCondition;
    if (m.weather) o.weather = dex.toID(m.weather);
    if (m.terrain) o.terrain = m.terrain;
    return o;
  }),
};
const file = path.join(__dirname, '../data/dex.json');
// one entry a line, so a new Showdown commit shows up as a readable diff
const body = Object.entries(out).map(([k, v]) => JSON.stringify(k) + ':' + (Array.isArray(v) && typeof v[0] === 'object'
  ? '[\n' + v.map(x => JSON.stringify(x)).join(',\n') + '\n]' : JSON.stringify(v))).join(',\n');
fs.writeFileSync(file, '{' + body + '}\n');
console.log(format.name, ['species', 'moves', 'items', 'abilities'].map(k => `${out[k].length} ${k}`).join(', '));
