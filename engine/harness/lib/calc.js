'use strict';
// Thin wrapper over @smogon/calc's Champions mechanics (Generation 0), with fallbacks from Showdown's dex
// for species/moves the calc does not know yet (Heatran, Latias/Latios, Aegislash, ...).
const fs = require('fs');
const path = require('path');
const Module = require('module');
const {dex, toID} = require('./sd');

/**
 * @smogon/calc 0.12.0's Champions mechanics (mechanics/champions.js) leave out items and abilities that are legal in
 * this format, that its gen 9 code has and Showdown applies: Assault Vest (1.5x SpD), Choice Band / Specs (1.5x
 * Atk / SpA), Transistor (1.3x Electric attack: Regieleki), Dragon's Maw (1.5x Dragon attack: Regidrago) and
 * Toxic Boost (2x physical power while poisoned in Champions: Zangoose). Showdown's Regieleki did 65 to a Kingambit
 * the calc put at 45-54, and the inference then ruled out Kingambit's true spread; every Assault Vest holder took
 * 2/3 of the calc's damage. The calc chains these modifiers with the other items and abilities, so a fix outside it
 * (scaling a stat or the base power) is off by a point now and then; instead the module is compiled here from its
 * own source plus the lines gen789.js has, into the require cache, before @smogon/calc loads it. node_modules is
 * not modified. CALC_PATCH=0 turns it off; harness/test/damage.test.js checks the calc against Showdown's damage.
 */
const CALC_PATCHES = [
  {at: "    else if (attacker.hasAbility('Stakeout') && attacker.abilityOn) {",
    add: "    else if (attacker.hasAbility('Transistor') && move.hasType('Electric')) {\n" +
      '        atMods.push(5325);\n        desc.attackerAbility = attacker.ability;\n    }\n' +
      "    else if (attacker.hasAbility(\"Dragon's Maw\") && move.hasType('Dragon')) {\n" +
      '        atMods.push(6144);\n        desc.attackerAbility = attacker.ability;\n    }\n'},
  {at: "    if (attacker.hasItem('Light Ball') && attacker.name.includes('Pikachu')) {",
    add: "    if ((attacker.hasItem('Choice Band') && move.category === 'Physical') ||\n" +
      "        (attacker.hasItem('Choice Specs') && move.category === 'Special')) {\n" +
      '        atMods.push(6144);\n        desc.attackerItem = attacker.item;\n    }\n'},
  {at: '    return dfMods;\n}\nexports.calculateDfModsChampions',
    add: "    if (!hitsPhysical && defender.hasItem('Assault Vest')) {\n" +
      '        dfMods.push(6144);\n        desc.defenderItem = defender.item;\n    }\n'},
  {at: '    if (field.attackerSide.isCharge && move.hasType(\'Electric\')) {',
    add: "    if (attacker.hasAbility('Toxic Boost') && attacker.hasStatus('psn', 'tox') && move.category === 'Physical') {\n" +
      '        bpMods.push(8192);\n        desc.attackerAbility = attacker.ability;\n    }\n'},
];
function patchCalc() {
  if (process.env.CALC_PATCH === '0') return 'off';
  const file = path.join(path.dirname(require.resolve('@smogon/calc')), 'mechanics', 'champions.js');
  if (require.cache[file]) return 'already loaded';
  let src = fs.readFileSync(file, 'utf8');
  if (src.includes("hasItem('Assault Vest')")) return 'not needed';
  for (const p of CALC_PATCHES) {
    if (src.split(p.at).length !== 2) {
      console.error(`lib/calc.js: @smogon/calc changed, patch anchor not found (${p.at.trim()}); using it unpatched`);
      return 'anchor missing';
    }
    src = src.replace(p.at, p.add + p.at);
  }
  const m = new Module(file, module);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(src, file);
  m.loaded = true;
  require.cache[file] = m;
  return 'patched';
}
const CALC_PATCH_STATE = patchCalc();
const calc = require('@smogon/calc');

// Types changed in battle (Protean / Libero, Soak, Reflect Type...): the calc takes types only through species
// overrides, which it deep-merges into the species' own array (['Water', 'Dark'] + ['Dark'] = ['Dark', 'Dark']) and
// rebuilds in clone(), which calculate() calls. mkPokemon sets them directly and clone() keeps them.
const origClone = calc.Pokemon.prototype.clone;
calc.Pokemon.prototype.clone = function () {
  const c = origClone.call(this);
  if (this.typesOverride) setTypes(c, this.typesOverride);
  return c;
};
function setTypes(p, types) {
  p.typesOverride = types.slice();
  p.species = {...p.species, types: types.slice()};
  p.types = p.species.types;
}

const gen = calc.Generations.get(0);

const WEATHER = {sunnyday: 'Sun', desolateland: 'Harsh Sunshine', raindance: 'Rain', primordialsea: 'Heavy Rain',
  sandstorm: 'Sand', snowscape: 'Snow', snow: 'Snow', hail: 'Hail', deltastream: 'Strong Winds'};
const TERRAIN = {electricterrain: 'Electric', grassyterrain: 'Grassy', mistyterrain: 'Misty', psychicterrain: 'Psychic'};

const speciesOverrideCache = new Map();
function speciesOverrides(name) {
  const id = toID(name);
  if (gen.species.get(id)) return null;
  if (speciesOverrideCache.has(id)) return speciesOverrideCache.get(id);
  const s = dex.species.get(name);
  const o = s.exists ? {name: s.name, id: s.id, types: [...s.types], baseStats: {...s.baseStats}, weightkg: s.weightkg,
    abilities: {0: s.abilities[0]}, nfe: !!s.nfe, gender: s.gender || undefined} : null;
  speciesOverrideCache.set(id, o);
  return o;
}

/**
 * Builds a calc Pokemon. spec: {species, nature, sp|evs, ability, item, boosts, status, hpFrac|curHP, abilityOn,
 * types (current types when changed in battle)}
 */
function mkPokemon(spec) {
  const ov = speciesOverrides(spec.species);
  const opts = {
    level: spec.level || 50,
    nature: spec.nature || 'Serious',
    evs: spec.sp || spec.evs || {},
    ivs: {hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31},
    ability: spec.ability ? dex.abilities.get(spec.ability).name : undefined,
    item: spec.item ? dex.items.get(spec.item).name : undefined,
    boosts: spec.boosts || {},
    status: spec.status || '',
    abilityOn: spec.abilityOn,
  };
  if (ov) opts.overrides = ov;
  const name = ov ? 'Pikachu' : dex.species.get(spec.species).name;
  const p = new calc.Pokemon(gen, ov ? ov.name : name, opts);
  if (spec.types && spec.types.length) setTypes(p, spec.types);
  if (spec.curHP !== undefined) p.originalCurHP = Math.max(0, Math.min(p.maxHP(), spec.curHP));
  else if (spec.hpFrac !== undefined) p.originalCurHP = Math.max(1, Math.round(p.maxHP() * spec.hpFrac));
  return p;
}

const moveCache = new Map();
function mkMove(name, opts = {}) {
  const id = toID(name);
  let ov = moveCache.get(id);
  if (ov === undefined) {
    ov = null;
    if (!gen.moves.get(id)) {
      const m = dex.moves.get(id);
      if (m.exists) ov = {name: m.name, basePower: m.basePower, type: m.type, category: m.category, target: m.target,
        priority: m.priority, flags: m.flags};
    }
    moveCache.set(id, ov);
  }
  const mo = {...opts};
  // overrides survive Move.clone() (which calculate() does); fields set on the object afterwards do not
  if (ov || opts.overrides) mo.overrides = {...(ov || {}), ...(opts.overrides || {})};
  return new calc.Move(gen, ov ? 'Tackle' : dex.moves.get(id).name, mo);
}

/**
 * Field for a calc from the attacker's view. f: {weather, terrain, gravity, fairyAura,
 * attacker: {tailwind, helpingHand, ...},
 * defender: {reflect, lightScreen, auroraVeil, friendGuard}}
 */
function mkField(f = {}) {
  const atk = f.attacker || {};
  const def = f.defender || {};
  return new calc.Field({
    gameType: 'Doubles',
    weather: WEATHER[toID(f.weather || '')] || undefined,
    terrain: TERRAIN[toID(f.terrain || '')] || undefined,
    isGravity: !!f.gravity,
    isFairyAura: !!f.fairyAura,
    attackerSide: {isHelpingHand: !!atk.helpingHand, isTailwind: !!atk.tailwind, isBattery: !!atk.battery,
      isPowerSpot: !!atk.powerSpot, isFlowerGift: !!atk.flowerGift},
    defenderSide: {isReflect: !!def.reflect, isLightScreen: !!def.lightScreen, isAuroraVeil: !!def.auroraVeil,
      isFriendGuard: !!def.friendGuard, isProtected: !!def.protected},
  });
}

function flatDamage(d) {
  if (typeof d === 'number') return [d];
  if (Array.isArray(d) && Array.isArray(d[0])) {
    // multi-hit: per-hit roll arrays; combine hit-wise by roll index (approximation: same roll each hit)
    const n = d[0].length;
    const out = [];
    for (let i = 0; i < n; i++) out.push(d.reduce((s, hit) => s + hit[Math.min(i, hit.length - 1)], 0));
    return out;
  }
  return d;
}

/** Damage rolls (array of 16, or [0]) for attacker → defender with a move; null when the calc fails. */
function rolls(att, def, move, field, opts = {}) {
  try {
    const m = typeof move === 'string' ? mkMove(move, {isCrit: !!opts.crit, hits: opts.hits}) : move;
    const r = calc.calculate(gen, att, def, m, field || mkField());
    return flatDamage(r.damage);
  } catch (e) {
    if (process.env.CALC_DEBUG) console.error('calc failed', att.name, def.name, move, e.message);
    return null;
  }
}

function summary(rs) {
  if (!rs || !rs.length) return {min: 0, max: 0, avg: 0};
  let s = 0;
  for (const x of rs) s += x;
  return {min: Math.min(...rs), max: Math.max(...rs), avg: s / rs.length};
}

/** Champions stat from base, SP and nature (mirrors data/mods/champions/scripts.ts statModify). */
function statValue(stat, base, sp, nature) {
  if (stat === 'hp') return base + sp + 75;
  let v = base + sp + 20;
  const n = dex.natures.get(nature || 'Serious');
  if (n.plus === stat) v = Math.floor(Math.floor(v * 110) / 100);
  else if (n.minus === stat) v = Math.floor(Math.floor(v * 90) / 100);
  return v;
}

module.exports = {CALC_PATCH_STATE, calc, gen, mkPokemon, mkMove, mkField, rolls, summary, statValue, WEATHER, TERRAIN};
