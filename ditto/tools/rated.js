#!/usr/bin/env node
'use strict';
// Puts both players' ratings from before the game into the turns that engine/tools/logs/ingest_random.js writes:
//   node engine/tools/logs/ingest_random.js GAMES.jsonl /dev/stdout | node ditto/tools/rated.js GAMES.jsonl | human OUT.rec
// They are read off the log's |player| lines. The ones ingest_random.js gives come from the result's lines and mostly lack the
// loser's, so that a missing rating tells who lost: nothing may learn from those.
const fs = require('fs');
const at = {};
for (const l of fs.readFileSync(process.argv[2], 'utf8').split('\n')) {
  if (!l.trim()) continue;
  const g = JSON.parse(l), r = [null, null];
  for (const m of g.log.matchAll(/^\|player\|p([12])\|[^|\n]*\|[^|\n]*\|(\d+)/gm)) if (r[m[1] - 1] === null) r[m[1] - 1] = +m[2];
  at[g.id] = r;
}
require('readline').createInterface({input: process.stdin}).on('line', l => {
  if (!l.trim()) return;
  const d = JSON.parse(l);
  d.rating = at[d.g] || [null, null];
  process.stdout.write(JSON.stringify(d) + '\n');
});
