#!/usr/bin/env node
'use strict';
// Generates realistic meta teams for [Gen 9 Champions] VGC 2026 Reg M-D from data/usage.json.
//
// Species are drawn by usage, each next pick boosted by the teammate correlations of those already chosen;
// Species Clause, Item Clause and at most two Mega Stones are enforced. Per Pokémon: ability, item, moves (4,
// without replacement) and nature + stat points are drawn from the species' usage distributions; moves are
// checked against data/dex.json learnsets and fitted to the item (no status moves with Assault Vest or a Choice
// item, Band/Specs prefer their category, Power Herb gets a charge move, Throat Spray a sound move). Every team is
// validated with Showdown's TeamValidator. teams/sample/generated.txt predates the item fitting and is kept as the
// engine's fixed training/benchmark set; teams/generated/usage-v2.txt is the current generator's output.
//
// usage: node teams/gen.js [--n 100] [--seed 1] [--out teams/sample/generated.txt] [--top 120] [--kappa 2.5]
//        [--per-file DIR]   (one paste per file instead of one teambuilder backup file)
//        [--greedy]         (most likely ability/item/moves/spread instead of sampling)
const fs = require('fs');
const path = require('path');
const {dex, toID, FORMAT} = require('../harness/lib/sd');
const {rng, hashSeed} = require('../harness/lib/stats');
const {validate, exportTeam} = require('../harness/lib/teams');

const ROOT = path.join(__dirname, '..');
const usage = require(path.join(ROOT, 'data', 'usage.json')).species;
const dexJson = require(path.join(ROOT, 'data', 'dex.json'));
const learnsets = dexJson.learnsets;
const legalItems = new Set(dexJson.items.map(i => i.id));

const FALLBACK_ITEMS = ['sitrusberry', 'leftovers', 'focussash', 'lifeorb', 'lumberry', 'rockyhelmet', 'mysticwater',
  'charcoal', 'magnet', 'miracleseed', 'expertbelt', 'shellbell', 'quickclaw', 'brightpowder', 'kingsrock',
  'scopelens', 'widelens', 'mentalherb', 'whiteherb', 'blackglasses', 'softsand', 'sharpbeak', 'silkscarf',
  'chopleberry', 'occaberry', 'passhoberry', 'wacanberry', 'rindoberry', 'yacheberry', 'shucaberry', 'cobaberry',
  'payapaberry', 'kebiaberry', 'tangaberry', 'chartiberry', 'kasibberry', 'habanberry', 'colburberry', 'babiriberry',
  'roseliberry', 'aguavberry', 'figyberry', 'iapapaberry', 'magoberry', 'wikiberry', 'leppaberry'];

/** Usage entries resolved to what a set needs: base species, forced item, mega flag. */
function buildPool(top) {
  const entries = Object.entries(usage)
    .map(([name, u]) => {
      const sp = dex.species.get(name);
      if (!sp.exists) return null;
      let base = sp;
      let forcedItem = null;
      if (sp.isMega || sp.forme.startsWith('Mega')) {
        base = dex.species.get(sp.battleOnly || sp.baseSpecies);
        forcedItem = u.items.length ? u.items[0][0] : toID(sp.requiredItem || '');
        if (!forcedItem) return null;
      }
      if (!learnsets[base.id] && !learnsets[sp.id]) return null;
      return {name, sp, base, forcedItem, mega: !!forcedItem, u, usage: u.usage, num: base.num};
    })
    .filter(Boolean)
    .sort((a, b) => b.usage - a.usage);
  return entries.slice(0, top);
}

function legalMoves(species) {
  const ls = learnsets[species.id] || learnsets[toID(species.baseSpecies)] || [];
  return new Set(ls);
}

function pickWeighted(r, list, greedy) {
  // list: [[key, weight], ...]
  const items = list.filter(x => x[1] > 0);
  if (!items.length) return null;
  if (greedy) return items.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  return r.weighted(items, x => x[1])[0];
}

function parseSpread(s) {
  const [nature, sps] = s.split(':');
  const v = sps.split('/').map(Number);
  if (v.length !== 6 || v.some(x => !(x >= 0 && x <= 32))) return null;
  if (v.reduce((a, b) => a + b, 0) > 66) return null;
  return {nature, evs: {hp: v[0], atk: v[1], def: v[2], spa: v[3], spd: v[4], spe: v[5]}};
}

/**
 * How well a move fits the item (a weight factor; 0 = never): Assault Vest cannot use status moves, Choice items
 * lock into one move so Protect and other status moves are wasted (Trick / Switcheroo excepted), Choice Band /
 * Specs want attacks of their own category.
 */
function moveFit(moveId, itemId) {
  const m = dex.moves.get(moveId);
  const item = toID(itemId || '');
  if (item === 'assaultvest') return m.category === 'Status' ? 0 : 1;
  if (CHOICE.has(item)) {
    if (m.category === 'Status') return ['trick', 'switcheroo'].includes(m.id) ? 0.5 : 0;
    if (item === 'choiceband' && m.category === 'Special') return 0.1;
    if (item === 'choicespecs' && m.category === 'Physical') return 0.1;
  }
  return 1;
}
const CHOICE = new Set(['choiceband', 'choicespecs', 'choicescarf']);

/** Builds one set for a pool entry given the items already used on the team. */
function makeSet(entry, usedItems, r, greedy) {
  const {sp, base, u} = entry;
  // ability: for megas the set carries the base forme's ability (from the base species' usage if any)
  let abilityList = u.abilities;
  if (entry.mega) {
    const bu = usage[base.name];
    abilityList = bu ? bu.abilities : [[toID(base.abilities[0]), 1]];
  }
  const baseAbilities = new Set(Object.values(base.abilities).map(toID));
  abilityList = abilityList.filter(([a]) => baseAbilities.has(a));
  const ability = pickWeighted(r, abilityList, greedy) || toID(base.abilities[0]);

  let item = entry.forcedItem;
  if (!item) {
    const cands = u.items.filter(([i]) => !usedItems.has(i) && legalItems.has(i));
    item = pickWeighted(r, cands, greedy);
    if (!item) item = FALLBACK_ITEMS.find(i => !usedItems.has(i) && legalItems.has(i));
  }

  const legal = legalMoves(base);
  const moveCands = u.moves.filter(([m]) => legal.has(m)).map(([m, w]) => [m, w * moveFit(m, item)])
    .filter(([, w]) => w > 0);
  const moves = [];
  const pool = moveCands.map(x => [...x]);
  while (moves.length < 4 && pool.length) {
    const m = pickWeighted(r, pool, greedy);
    moves.push(m);
    pool.splice(pool.findIndex(x => x[0] === m), 1);
  }
  if (moves.length < 4) {
    // rare species: fill with legal damaging STAB moves, then anything
    const extra = [...legal].filter(m => !moves.includes(m)).map(m => dex.moves.get(m))
      .filter(m => m.exists && !m.isNonstandard && moveFit(m.id, item) > 0)
      .sort((a, b) => (b.category !== 'Status' && base.types.includes(b.type) ? b.basePower : 0) -
        (a.category !== 'Status' && base.types.includes(a.type) ? a.basePower : 0));
    for (const m of extra) { if (moves.length >= 4) break; moves.push(m.id); }
  }

  // items that need a kind of move: swap the least likely pick for the likeliest legal move of that kind
  const needs = {powerherb: m => m.flags.charge, throatspray: m => m.flags.sound && m.category !== 'Status'}[toID(item)];
  if (needs && !moves.some(m => needs(dex.moves.get(m)))) {
    const fix = moveCands.filter(([m]) => needs(dex.moves.get(m)) && !moves.includes(m)).sort((x, y) => y[1] - x[1])[0];
    if (fix && moves.length) moves[moves.length - 1] = fix[0];
  }

  const spreads = u.spreads.map(([s, w]) => [s, w]).filter(([s]) => parseSpread(s));
  const sp0 = pickWeighted(r, spreads, greedy);
  const spread = sp0 ? parseSpread(sp0) : {nature: 'Hardy', evs: {hp: 32, atk: 16, def: 0, spa: 16, spd: 0, spe: 2}};

  return {
    name: '', species: base.name, item: dex.items.get(item).name, ability: dex.abilities.get(ability).name,
    moves: moves.map(m => dex.moves.get(m).name), nature: spread.nature, evs: spread.evs,
    ivs: {hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31}, level: 50, gender: '',
  };
}

/** Samples one team of 6 using usage + teammate correlations. */
function makeTeam(pool, r, opts = {}) {
  const kappa = opts.kappa ?? 2.5;
  const greedy = !!opts.greedy;
  const byName = new Map(pool.map(e => [e.name, e]));
  const team = [];
  const nums = new Set();
  const items = new Set();
  let megas = 0;
  while (team.length < 6) {
    const cands = pool.filter(e => !nums.has(e.num) && !(e.forcedItem && items.has(e.forcedItem)) &&
      !(e.mega && megas >= 2));
    if (!cands.length) return null;
    const score = e => {
      let s = e.usage;
      for (const t of team) {
        const tm = t.u.teammates.find(x => x[0] === e.name);
        if (tm) s += kappa * tm[1];
      }
      if (e.mega && megas >= 1) s *= 0.3;
      return s;
    };
    const e = team.length === 0 && opts.first ? byName.get(opts.first) : r.weighted(cands, score);
    if (!e) return null;
    team.push(e);
    nums.add(e.num);
    if (e.forcedItem) { items.add(e.forcedItem); megas++; }
  }
  // non-mega items in order of usage (the most used Pokémon get first pick of contested items)
  const sets = new Array(6);
  const order = [...team.keys()].sort((a, b) => (team[b].forcedItem ? 1 : 0) - (team[a].forcedItem ? 1 : 0) ||
    team[b].usage - team[a].usage);
  for (const i of order) {
    const set = makeSet(team[i], items, r, greedy);
    items.add(toID(set.item));
    sets[i] = set;
  }
  return sets;
}

function generate(n, seed, opts = {}) {
  const pool = buildPool(opts.top || 120);
  const r = rng(hashSeed('teams:' + seed));
  const out = [];
  let fails = 0;
  while (out.length < n && fails < n * 20) {
    const sets = makeTeam(pool, r, opts);
    if (!sets) { fails++; continue; }
    const problems = validate(sets);
    if (problems.length) {
      fails++;
      if (opts.verbose) console.error('invalid:', problems.join('; '));
      continue;
    }
    out.push(sets);
  }
  return {teams: out, fails};
}

function main() {
  const a = {n: 100, seed: 1, out: path.join(__dirname, 'sample', 'generated.txt'), top: 120, kappa: 2.5};
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--n') a.n = +argv[++i];
    else if (k === '--seed') a.seed = argv[++i];
    else if (k === '--out') a.out = argv[++i];
    else if (k === '--top') a.top = +argv[++i];
    else if (k === '--kappa') a.kappa = +argv[++i];
    else if (k === '--per-file') a.perFile = argv[++i];
    else if (k === '--greedy') a.greedy = true;
    else if (k === '--verbose') a.verbose = true;
    else throw new Error('unknown argument ' + k);
  }
  const {teams, fails} = generate(a.n, a.seed, a);
  if (a.perFile) {
    fs.mkdirSync(a.perFile, {recursive: true});
    teams.forEach((t, i) => fs.writeFileSync(path.join(a.perFile, `gen-${String(i + 1).padStart(3, '0')}.txt`),
      exportTeam(t)));
    console.log(`${teams.length} teams -> ${a.perFile} (${fails} rejected)`);
  } else {
    fs.mkdirSync(path.dirname(a.out), {recursive: true});
    const text = teams.map((t, i) => `=== [${FORMAT}] gen-${String(i + 1).padStart(3, '0')} ===\n\n${exportTeam(t)}`)
      .join('\n');
    fs.writeFileSync(a.out, text);
    console.log(`${teams.length} teams -> ${a.out} (${fails} rejected)`);
  }
}

if (require.main === module) main();
module.exports = {generate, makeTeam, buildPool, makeSet, parseSpread};
