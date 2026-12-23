#!/usr/bin/env node
'use strict';
// Games of engine/harness/battle.js (its --logs folders) as input for engine/tools/logs/ingest.js, to learn what one of the players chose:
//   node tyranitar/tools/match_decisions.js OUT.jsonl TEAMS.txt[,MORE.txt] NAME LOGS...
// NAME: a word in the learned player's name (nameA or nameB of the logs); without a match in a folder, `A` or `B` says which. Both teams are
// known here, so nothing is guessed. A line is {id, t, log, reviewed: the other player's side}, as from ladder_decisions.js.
const fs = require('fs'), path = require('path');
const E = path.join(__dirname, '../../engine'), {Teams, toID} = require(path.join(E, 'harness/lib/sd'));
const [out, files, name, ...dirs] = process.argv.slice(2), teams = new Map(), ws = fs.createWriteStream(out);
const key = l => l.map(s => toID(s).replace(/^floetteeternal$/, 'floette')).sort().join('+');
for (const f of files.split(',')) for (const part of fs.readFileSync(f, 'utf8').split(/^===.*===\s*$/m)) { const t = Teams.import(part.trim()); if (t && t.length === 6) teams.set(key(t.map(s => s.species)), t); }
let n = 0, odd = 0;
for (const d of dirs) for (const f of fs.readdirSync(d).filter(f => f.endsWith('.json'))) {
  const g = JSON.parse(fs.readFileSync(path.join(d, f))), a = name === 'A' || (name !== 'B' && String(g.nameA).includes(name) && !String(g.nameB).includes(name));
  if (name !== 'A' && name !== 'B' && !a && !String(g.nameB).includes(name)) { odd++; continue; }
  const side = a ? g.aSide : g.aSide === 'p1' ? 'p2' : 'p1', lines = Array.isArray(g.log) ? g.log : g.log.split('\n');
  const six = s => lines.filter(l => l.startsWith(`|poke|${s}|`)).map(l => l.split('|')[3].split(',')[0].replace(/-\*$/, '')), ts = ['p1', 'p2'].map(s => teams.get(key(six(s)))); if (ts.some(t => !t)) { odd++; continue; }
  const at = lines.findIndex(l => l.startsWith('|teampreview') || l.startsWith('|start'));
  ws.write(JSON.stringify({id: path.basename(d) + '/' + f, t: 0, log: [...lines.slice(0, at), ...ts.map((t, i) => `|showteam|p${i + 1}|${Teams.pack(t)}`), ...lines.slice(at)].join('\n'), reviewed: side === 'p1' ? 1 : 0}) + '\n'); n++;
}
ws.end(() => console.log(n, 'games,', odd, 'left out'));
