#!/usr/bin/env node
// Extracts the resolved Showdown data for one format into compact JSON for the Rust engine.
// Usage: SHOWDOWN_DIR=/path/to/pokemon-showdown (built with `node build`) node tools/extract_dex.js [format] [outdir]
const path = require('path');
const fs = require('fs');
const SD = process.env.SHOWDOWN_DIR || path.join(__dirname, '..', '..', '..', 'smogon', 'pokemon-showdown');
const {Dex} = require(path.join(SD, 'dist', 'sim'));
const formatId = process.argv[2] || 'gen9championsvgc2026regmd';
const outDir = process.argv[3] || path.join(__dirname, '..', 'data');
const format = Dex.formats.get(formatId);
if (!format.exists) throw new Error('unknown format ' + formatId);
const dex = Dex.forFormat(format);
const rt = Dex.formats.getRuleTable(format);

const handlers = obj => Object.keys(obj).filter(k => typeof obj[k] === 'function').sort();

const species = dex.species.all().filter(s => !s.isNonstandard && !rt.isBannedSpecies(s) && s.tier !== 'Illegal');
const speciesIds = new Set(species.map(s => s.id));
// learnsets: union over prevo chain via the validator is expensive; Showdown's champions learnsets are flat per species.
const moveIds = new Set();
const learnsets = {};
for (const s of species) {
  let ls = new Set();
  let cur = s;
  const seen = new Set();
  while (cur && cur.exists && !seen.has(cur.id)) {
    seen.add(cur.id);
    const data = dex.species.getLearnsetData(cur.id);
    if (data && data.learnset) for (const m in data.learnset) ls.add(m);
    // formes inherit the base species learnset when they have none
    if (cur.changesFrom || cur.battleOnly) {
      const base = dex.species.get(Array.isArray(cur.battleOnly) ? cur.battleOnly[0] : (cur.battleOnly || cur.changesFrom));
      if (base.exists && !seen.has(base.id)) { cur = base; continue; }
    }
    if ((!data || !data.learnset) && cur.baseSpecies !== cur.name) { cur = dex.species.get(cur.baseSpecies); continue; }
    cur = cur.prevo ? dex.species.get(cur.prevo) : null;
  }
  ls = [...ls].filter(m => { const mv = dex.moves.get(m); return mv.exists && !mv.isNonstandard; }).sort();
  ls.forEach(m => moveIds.add(m));
  learnsets[s.id] = ls;
}
for (const m of ['struggle']) moveIds.add(m);

const outSpecies = species.map(s => ({
  id: s.id, name: s.name, num: s.num, types: s.types, baseStats: s.baseStats,
  abilities: Object.values(s.abilities), weightkg: s.weightkg,
  baseSpecies: s.baseSpecies, forme: s.forme || '', isMega: !!s.isMega,
  requiredItem: s.requiredItem || null, battleOnly: s.battleOnly || null,
  otherFormes: s.otherFormes || [], gender: s.gender || '', nfe: !!s.nfe,
  tier: s.tier,
}));

const MOVE_FIELDS = ['num', 'name', 'type', 'category', 'basePower', 'accuracy', 'pp', 'priority', 'target', 'flags',
  'secondary', 'secondaries', 'self', 'drain', 'recoil', 'heal', 'multihit', 'multiaccuracy', 'critRatio', 'willCrit',
  'boosts', 'status', 'volatileStatus', 'sideCondition', 'slotCondition', 'weather', 'terrain', 'pseudoWeather',
  'selfSwitch', 'forceSwitch', 'ignoreImmunity', 'breaksProtect', 'selfdestruct', 'overrideOffensiveStat',
  'overrideOffensivePokemon', 'overrideDefensiveStat', 'ignoreDefensive', 'ignoreEvasion', 'ignoreAbility',
  'hasCrashDamage', 'mindBlownRecoil', 'stealsBoosts', 'struggleRecoil', 'thawsTarget', 'tracksTarget', 'smartTarget',
  'damage', 'ohko', 'noPPBoosts', 'isZ', 'isMax', 'nonGhostTarget', 'pressureTarget', 'sleepUsable', 'stallingMove',
  'hasSheerForce', 'basePowerCallback', 'selfBoost'];
const clean = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'function' ? undefined : x));
const outMoves = [...moveIds].sort().map(id => {
  const m = dex.moves.get(id);
  const o = {id: m.id};
  for (const f of MOVE_FIELDS) {
    if (m[f] === undefined || m[f] === null || (m[f] === false && f !== 'ignoreImmunity')) continue;
    if (f === 'basePowerCallback') { o.basePowerCallback = true; continue; }
    o[f] = clean(m[f]);
  }
  if (m.condition) o.conditionHandlers = handlers(m.condition), o.conditionDuration = m.condition.duration;
  o.handlers = handlers(m);
  return o;
});

const items = dex.items.all().filter(i => !i.isNonstandard && !rt.isBanned('item:' + i.id));
const outItems = items.map(i => ({
  id: i.id, name: i.name, num: i.num, megaStone: i.megaStone || null, isBerry: !!i.isBerry,
  isChoice: !!i.isChoice, fling: i.fling ? clean(i.fling) : null, onPlate: i.onPlate || null,
  naturalGift: i.naturalGift || null, boosts: i.boosts || null, handlers: handlers(i),
}));

const abIds = new Set();
for (const s of species) for (const a of Object.values(s.abilities)) abIds.add(dex.toID(a));
// Abilities only a move can give (Simple Beam's Simple) go after the sorted list, so no other ability's index moves.
const MOVE_GIVEN_ABILITIES = ['simple'];
const outAbilities = [...[...abIds].sort(), ...MOVE_GIVEN_ABILITIES.filter(id => !abIds.has(id))].map(id => {
  const a = dex.abilities.get(id);
  return {id: a.id, name: a.name, num: a.num, flags: a.flags, handlers: handlers(a), isNonstandard: a.isNonstandard || null};
});

const typeChart = {};
for (const t of dex.types.all()) {
  if (t.isNonstandard) continue;
  typeChart[t.name] = t.damageTaken; // defender-side: 0 normal, 1 weak, 2 resist, 3 immune
}
const natures = dex.natures.all().map(n => ({name: n.name, plus: n.plus || null, minus: n.minus || null}));

const out = {
  format: {id: format.id, name: format.name, mod: format.mod, gameType: format.gameType, ruleset: format.ruleset,
    banlist: format.banlist, pickedTeamSize: rt.pickedTeamSize || 4},
  extractedFrom: process.env.SHOWDOWN_COMMIT || null,
  species: outSpecies, moves: outMoves, items: outItems, abilities: outAbilities, typeChart, natures, learnsets,
};
fs.mkdirSync(outDir, {recursive: true});
fs.writeFileSync(path.join(outDir, 'dex.json'), JSON.stringify(out));
console.log(`${format.name}: ${outSpecies.length} species, ${outMoves.length} moves, ${outItems.length} items, ` +
  `${outAbilities.length} abilities -> ${path.join(outDir, 'dex.json')}`);
