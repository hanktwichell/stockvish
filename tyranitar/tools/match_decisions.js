#!/usr/bin/env node
'use strict';
// Games of engine/harness/battle.js (its --logs folders) or of versus/ (its games.logs.jsonl, unpacked) as input for engine/tools/logs/ingest.js, to learn what one of the players chose:
//   node tyranitar/tools/match_decisions.js OUT.jsonl TEAMS.txt[,MORE.txt] NAME LOGS...
// NAME: a word in the learned player's name in the logs, or `A` or `B` for battle.js's first or second player. Both teams are
// known here, so nothing is guessed. A line is {id, t, log, reviewed: the other player's side}, as from ladder_decisions.js.
const fs = require('fs'), path = require('path');
const E = path.join(__dirname, '../../engine'), {Teams, toID} = require(path.join(E, 'harness/lib/sd'));
const [out, files, name, ...dirs] = process.argv.slice(2), teams = new Map(), ws = fs.createWriteStream(out);
const key = l => l.map(s => toID(s).replace(/^floetteeternal$/, 'floette')).sort().join('+');
for (const f of files.split(',')) for (const part of fs.readFileSync(f, 'utf8').split(/^===.*===\s*$/m)) { const t = Teams.import(part.trim()); if (t && t.length === 6) teams.set(key(t.map(s => s.species)), t); }
let n = 0, odd = 0;
function* games() {
  for (const d of dirs) if (fs.statSync(d).isDirectory()) for (const f of fs.readdirSync(d).filter(f => f.endsWith('.json'))) yield [path.basename(d) + '/' + f, JSON.parse(fs.readFileSync(path.join(d, f)))];
    else for (const [k, l] of fs.readFileSync(d, 'utf8').split('\n').entries()) if (l) yield [path.basename(d) + '/' + k, JSON.parse(l)];
}
for (const [id, g] of games()) {
  const lines = (Array.isArray(g.log) ? g.log.flat() : g.log.split('\n')), named = s => (lines.find(l => l.startsWith(`|player|${s}|`)) || '').split('|')[3] || '';
  const side = name === 'A' ? g.aSide : name === 'B' ? {p1: 'p2', p2: 'p1'}[g.aSide] : ['p1', 'p2'].filter(s => named(s).includes(name)).join(''); if (side !== 'p1' && side !== 'p2') { odd++; continue; }
  const six = s => lines.filter(l => l.startsWith(`|poke|${s}|`)).map(l => l.split('|')[3].split(',')[0].replace(/-\*$/, '')), ts = ['p1', 'p2'].map(s => teams.get(key(six(s)))); if (ts.some(t => !t)) { odd++; continue; }
  const at = lines.findIndex(l => l.startsWith('|teampreview') || l.startsWith('|start'));
  ws.write(JSON.stringify({id, t: 0, log: [...lines.slice(0, at), ...ts.map((t, i) => `|showteam|p${i + 1}|${Teams.pack(t)}`), ...lines.slice(at)].join('\n'), reviewed: side === 'p1' ? 1 : 0}) + '\n'); n++;
}
ws.end(() => console.log(n, 'games,', odd, 'left out'));
