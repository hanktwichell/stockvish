#!/usr/bin/env node
'use strict';
// fill.js OUT.jsonl PART PARTS [LIMIT]: from the repository's root. The public ladder logs (ladder/logs) with both teams' sheets written in, for
// engine/tools/logs/ingest.js: our six from the team files here (matched by its six species), theirs inferred from the whole game (harness/infer.js).
// Players appear in OUT as p1 and p2 only; `foe` is a number for each opponent, `side` the opponent's side, `t` the game's date. OUT stays out of the repository.
const fs = require('fs'), path = require('path');
const {Inference} = require(path.resolve('engine/harness/infer'));
const {Teams, toID} = require(path.resolve('engine/harness/lib/sd'));
const [out, part, parts, limit] = [process.argv[2], +process.argv[3], +process.argv[4], +(process.argv[5] || 1e9)];
const key = l => l.map(s => toID(s).replace(/mega[xyz]?$/, '')).sort().join();
const sheets = new Map(), byName = new Map();
const walk = d => { for (const e of fs.readdirSync(d, {withFileTypes: true})) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/node_modules|target|ladder$|^\.git|data$/.test(e.name)) walk(p); } else if (/\.txt$/.test(e.name) && fs.statSync(p).size < 3e6) read(p); } };
const read = p => { const txt = fs.readFileSync(p, 'utf8'); if (!/^Ability: /m.test(txt)) return;
  for (const t of txt.split(/^===.*===\s*$/m)) { let team; try { team = Teams.import(t); } catch (e) { continue; } if (team && team.length === 6 && team.every(x => x.moves && x.moves.length)) { const k = key(team.map(x => x.species)); if (!sheets.has(k)) sheets.set(k, team); } } };
['teams', 'engine/teams', 'engine/bench', 'engine/data', 'versus', 'tyranitar', 'dragonite', 'salamence', 'metagross/teams'].forEach(d => fs.existsSync(d) && walk(d));
const games = JSON.parse(fs.readFileSync('ladder/games.json')).games, foes = new Map(), miss = new Map();
games.sort((a, b) => a.date < b.date ? -1 : 1);
const fd = fs.openSync(out, 'w'); let n = 0, bad = 0;
games.forEach((g, i) => {
  if (!foes.has(g.opp)) foes.set(g.opp, foes.size);
  if (i % parts !== part || n >= limit || !g.log) return;
  let rec, log; try { rec = JSON.parse(fs.readFileSync('ladder/games/' + g.room + '.json')); log = fs.readFileSync('ladder/' + g.log, 'utf8'); } catch (e) { bad++; return; }
  const side = rec.us.side, foe = rec.them.side, ours = sheets.get(key(rec.us.preview || []));
  if (!ours) { miss.set(g.team, (miss.get(g.team) || 0) + 1); return; }
  try {
    const names = {}; for (const m of log.matchAll(/^\|player\|(p[12])\|([^|\n]+)/gm)) names[m[2]] = m[1];
    const lines = log.split('\n').filter(l => !/^\|(c|c:|j|l|J|L|raw|html|uhtml|n|N|inactive|inactiveoff|-message)\|/.test(l)).map(l => { const m = /^\|(player|win)\|/.exec(l); if (!m) return l; const p = l.split('|'); if (m[1] === 'win') p[2] = names[p[2]] || p[2]; else if (p[3]) { p[3] = p[2]; p[4] = ''; } return p.join('|'); });
    const inf = new Inference({side, team: ours}); for (const l of lines) inf.feed(l);
    const st = inf.forState(), theirs = [];
    inf.tracker.sideRoster(foe).forEach((r, j) => { const set = st[j] && st[j].sets && st[j].sets[0]; if (!set) return; const sp = (r.preview && r.preview.species) || r.mon.species;
      theirs.push({name: '', species: set.species && !/mega|primal/.test(set.species) ? set.species : sp, item: set.item || '', ability: set.ability || '', moves: set.moves, nature: set.nature || 'serious', evs: set.sp || {}, ivs: {}, level: 50, gender: ''}); });
    const sh = {[side]: Teams.pack(ours), [foe]: Teams.pack(theirs)}, h = lines.findIndex(l => l.startsWith('|teampreview') || l.startsWith('|start'));
    fs.writeSync(fd, JSON.stringify({id: `${foes.get(g.opp)}/${foe === 'p1' ? 0 : 1}/${g.date}/${g.oppBot === true ? 'b' : g.oppBot === false ? 'p' : 'u'}/${i}`, t: 0, log: [...lines.slice(0, h), `|showteam|p1|${sh.p1}`, `|showteam|p2|${sh.p2}`, ...lines.slice(h)].join('\n')}) + '\n'); n++;
  } catch (e) { bad++; if (bad < 4) console.error(String(e.stack).slice(0, 400)); }
});
console.log(`${n} games, ${bad} failed, no sheet of ours: ${[...miss.values()].reduce((a, b) => a + b, 0)} ${JSON.stringify([...miss])}`);
