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
process.stdout.write(out.join('\n'));
console.error(`${out.length} sets, ${bad} rejected`);
