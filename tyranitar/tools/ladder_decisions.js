#!/usr/bin/env node
'use strict';
// Our bots' ladder games as input for engine/tools/logs/ingest.js, to learn from what their opponents (nearly all of them bots) chose:
//   node tyranitar/tools/ladder_decisions.js OUT.jsonl [FROM] [TO]      games FROM..TO of ladder/games.json, oldest first
// PREVIEW=BOOK.json: their sets as guessed at team preview, with that file of real teams, and nothing learned from the game. What they
// brought must be learned from this: sets known in hindsight show who stayed home.
// Our own team is the one with the same six among our team files; the opponent's sets are the likeliest in hindsight
// (engine/harness/infer.js over the whole game). A line is {id, t, log, reviewed: our side}.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../..'), E = path.join(root, 'engine');
const {Inference} = require(path.join(E, 'harness/infer')), {Teams, toID, dex} = require(path.join(E, 'harness/lib/sd'));
const base = s => { const x = dex.species.get(s); return toID(x.isMega || x.battleOnly ? x.baseSpecies : x.name).replace(/^floetteeternal$/, 'floette'); };
const key = l => l.map(base).sort().join('+');
const ours = new Map();
const files = [path.join(root, 'teams/showdown-teams.txt'), ...['teams/added', 'engine/teams/recommended.txt', 'engine/teams/built', 'tyranitar/teams/ours.txt', 'engine/data/teams_dragonite_members.txt'].flatMap(p => { const f = path.join(root, p); return !fs.existsSync(f) ? [] : fs.statSync(f).isDirectory() ? fs.readdirSync(f).filter(x => x.endsWith('.txt')).map(x => path.join(f, x)) : [f]; })];
for (const f of files) for (const part of fs.readFileSync(f, 'utf8').split(/^===.*===\s*$/m)) { const t = Teams.import(part.split('\n').filter(l => !l.startsWith('#')).join('\n').trim()); if (t && t.length === 6) { const k = key(t.map(s => s.species)); if (!ours.has(k)) ours.set(k, t); } }
const book = process.env.PREVIEW ? new (require(path.join(E, 'harness/team_prior')).TeamBook)(process.env.PREVIEW) : undefined;
const [out, from = 0, to = 1e9] = process.argv.slice(2), ws = fs.createWriteStream(out);
const games = JSON.parse(fs.readFileSync(path.join(root, 'ladder/games.json'))).games.filter(g => g.log).sort((a, b) => a.date < b.date ? -1 : 1).slice(+from, +to);
let n = 0; const miss = {};
for (const g of games) {
  const skip = why => { miss[why] = (miss[why] || 0) + 1; };
  try {
    const lines = fs.readFileSync(path.join(root, 'ladder', g.log), 'utf8').split('\n');
    const pl = lines.map(l => /^\|player\|(p[12])\|([^|]+)/.exec(l)).find(m => m && m[2] === g.bot); if (!pl) { skip('no player'); continue; }
    const side = pl[1], foe = side === 'p1' ? 'p2' : 'p1';
    const six = lines.filter(l => l.startsWith(`|poke|${side}|`)).map(l => l.split('|')[3].split(',')[0].replace(/-\*$/, '')), team = ours.get(key(six)); if (!team) { skip('our team unknown'); miss[key(six)] = (miss[key(six)] || 0) + 1; continue; }
    const at = lines.findIndex(l => l.startsWith('|teampreview') || l.startsWith('|start')), inf = new Inference({side, team, book}); for (const l of book ? lines.slice(0, at + 1) : lines) inf.feed(l);
    const st = inf.forState(), theirs = [];
    inf.tracker.sideRoster(foe).forEach((r, i) => { const s = st[i] && st[i].sets && st[i].sets[0]; if (!s) return; const sp = (r.preview && r.preview.species) || r.mon.species;
      theirs.push({name: '', species: s.species && !/mega|primal/.test(s.species) ? s.species : sp, item: s.item || '', ability: s.ability || '', moves: s.moves, nature: s.nature || 'serious', evs: s.sp || {}, ivs: {}, level: 50, gender: ''}); });
    if (theirs.length < 4) { skip('their sets unknown'); continue; }
    const sheet = {[side]: Teams.pack(team), [foe]: Teams.pack(theirs)}, head = lines.findIndex(l => l.startsWith('|teampreview') || l.startsWith('|start'));
    ws.write(JSON.stringify({id: g.room, t: 0, log: [...lines.slice(0, head), ...['p1', 'p2'].map(s => `|showteam|${s}|${sheet[s]}`), ...lines.slice(head)].join('\n'), reviewed: side === 'p1' ? 0 : 1, rating: g.oppRating || 0}) + '\n'); n++;
  } catch (e) { skip('error ' + e.message.slice(0, 60)); }
}
ws.end(() => console.error(n, 'games', JSON.stringify(miss).slice(0, 1500)));
