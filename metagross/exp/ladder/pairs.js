// pairs.js OUT_PREFIX COUNT: from the repository's root, after data.sh and picks.py. Up to COUNT games of `late` and of `new` (split as split.py does) as sheets in twos for bin/pickval.
const fs = require('fs'), path = require('path'), rl = require('readline');
const {Teams, toID} = require(path.resolve('engine/harness/lib/sd'));
const [out, count] = [process.argv[2], +process.argv[3]], D = 'metagross/data/ladder/';
const games = JSON.parse(fs.readFileSync('ladder/games.json')).games.sort((a, b) => a.date < b.date ? -1 : 1), cut = games[Math.floor(games.length * .9)].date;
const S = {late: [], new: []}, pl = s => toID(s).replace(/mega[xyz]?$/, '');
(async () => {
  for (const f of [0, 1, 2, 3]) for await (const l of rl.createInterface({input: fs.createReadStream(D + `f${f}.jsonl`)})) {
    const id = l.slice(7, l.indexOf('"', 7)), [foe, side, date, , i] = id.split('/'), k = foe % 8 === 3 ? 'new' : date >= cut ? 'late' : null; if (!k) continue;
    const g = games[+i], r = JSON.parse(fs.readFileSync('ladder/games/' + g.room + '.json')), log = JSON.parse(l).log;
    const sh = {}; for (const m of log.matchAll(/^\|showteam\|(p[12])\|(.*)$/gm)) sh[m[1]] = Teams.unpack(m[2]);
    const foeS = side === '0' ? 'p1' : 'p2', us = sh[foeS === 'p1' ? 'p2' : 'p1'], th = sh[foeS]; if (!us || !th || us.length !== 6 || th.length !== 6) continue;
    const six = th.map(x => pl(x.species)), at = s => six.indexOf(pl(s)), L = r.them.leads.map(at), B = r.them.brought.map(at); if (L.length !== 2 || [...L, ...B].some(x => x < 0)) continue;
    const text = t => Teams.export(t.map(x => ({...x, name: x.species, gender: ''}))).trim();
    S[k].push([Math.sin(+i * 12.9898) * 43758.5453 % 1, `=== us ===\n\n${text(us)}\n\n=== ${foe}/${L.join('')}/${B.join('')} ===\n\n${text(th)}\n\n`]);
  }
  for (const k in S) { S[k].sort((a, b) => a[0] - b[0]); const v = S[k].slice(0, count); fs.writeFileSync(`${out}-${k}.txt`, v.map(x => x[1]).join('')); console.log(k, v.length); }
})();
