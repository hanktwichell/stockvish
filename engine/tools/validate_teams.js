#!/usr/bin/env node
'use strict';
// Checks every team of a team file with Showdown's validator for the format: node tools/validate_teams.js FILE
const {loadTeams, validate} = require('../harness/lib/teams');
let bad = 0;
for (const t of loadTeams(process.argv[2])) {
  const p = validate(t.sets);
  if (p.length) { bad++; console.log(`${t.name}: ${p.join('; ')}`); }
}
console.log(bad ? `${bad} invalid` : 'all valid');
process.exit(bad ? 1 : 0);
