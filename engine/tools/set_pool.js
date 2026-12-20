#!/usr/bin/env node
'use strict';
// The team builder's set pool: for each of the most used Pokémon, its likeliest set with each of its top items
// (teams/gen.js's makeSet, greedy), each checked by Showdown's validator.
//   node tools/set_pool.js [TOP=80] [ITEMS=3] > teams/pool/pool.txt
const {buildPool, makeSet} = require('../teams/gen');
const {TeamValidator, FORMAT, toID} = require('../harness/lib/sd');
const {exportTeam} = require('../harness/lib/teams');

const top = +(process.argv[2] || 80);
const itemsPer = +(process.argv[3] || 3);
const v = TeamValidator.get(FORMAT);
const r = {weighted: list => list[0]};
let out = [], bad = 0;
for (const e of buildPool(top)) {
  const used = new Set();
  for (let k = 0; k < (e.forcedItem ? 1 : itemsPer); k++) {
    const set = makeSet(e, used, r, true);
    if (!set.item) break;
    used.add(toID(set.item));
    const problems = v.validateSet(JSON.parse(JSON.stringify(set)), {});
    if (problems && problems.length) { bad++; console.error(e.name, problems.join('; ')); continue; }
    out.push(`=== [${FORMAT}] ${e.name}#${k} ${e.u.usage.toFixed(4)} ===\n\n${exportTeam([set])}`);
  }
}
// Pokémon with no usage data yet (new in the regulation): a heuristic set each, if strong enough
const {synthSet} = require('./synth_sets');
const {dex} = require('../harness/lib/sd');
const usage = require('../data/usage.json').species;
const have = new Set(Object.keys(usage).map(toID));
const minBst = +(process.env.SYNTH_MIN_BST || 480);
for (const s of require('../data/dex.json').species) {
  if (s.isMega || s.battleOnly || have.has(s.id)) continue;
  const sp = dex.species.get(s.name);
  if (sp.cosmeticFormes === undefined && sp.forme && /Vivillon|Alcremie|Squawkabilly|Castform/.test(sp.name)) continue;
  const mega = (sp.otherFormes || []).map(f => dex.species.get(f)).find(f => f.isMega);
  if ((mega || sp).bst < minBst) continue;
  const set = synthSet(s.name);
  const problems = v.validateSet(JSON.parse(JSON.stringify(set)), {});
  if (problems && problems.length) { bad++; console.error('synth', s.name, problems.join('; ')); continue; }
  out.push(`=== [${FORMAT}] ${s.name}#s 0.0000 ===\n\n${exportTeam([set])}`);
}
process.stdout.write(out.join('\n'));
console.error(`${out.length} sets, ${bad} rejected`);
