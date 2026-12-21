#!/usr/bin/env node
'use strict';
// The win chance the engine gave in its own ladder games against how they ended, at team preview and by turn.
//
//   node desktop/bench/winchance.js [--version 1.2,1.3]
//
// The last columns fit  result ~ logistic(a + b * ln(p / (1 - p))):  a = 0 and b = 1 would be a win chance that
// means what it says; b under 1 is overconfident.
const fs = require('fs');
const path = require('path');
const GAMES = path.join(__dirname, '..', '..', 'ladder', 'games');

const i = process.argv.indexOf('--version');
const versions = (i > 0 ? process.argv[i + 1] : '1.2,1.3').split(',');
const games = fs.readdirSync(GAMES).map(f => JSON.parse(fs.readFileSync(path.join(GAMES, f), 'utf8')))
  .filter(g => versions.includes(g.version) && g.thinking);
const value = t => { const m = t && /(?:^|;| )value ([\d.]+)/.exec((t.info || []).join(';')); return m ? +m[1] : null; };

function fit(rows) {
  let a = 0, b = 1, se = 0;
  for (let k = 0; k < 40; k++) {
    let ga = 0, gb = 0, haa = 0, hab = 0, hbb = 0;
    for (const [p, y] of rows) {
      const c = Math.min(0.99, Math.max(0.01, p)), x = Math.log(c / (1 - c));
      const q = 1 / (1 + Math.exp(-(a + b * x))), w = q * (1 - q);
      ga += y - q; gb += (y - q) * x; haa += w; hab += w * x; hbb += w * x * x;
    }
    const d = haa * hbb - hab * hab;
    a += (hbb * ga - hab * gb) / d;
    b += (haa * gb - hab * ga) / d;
    se = Math.sqrt(haa / d);
  }
  return {a, b, h: 1.96 * se};
}
const pct = x => `${(100 * x).toFixed(0)}%`;
console.log('| When | Games | Engine said | Won | Said 80-90%: won | a | b (95%) |\n| --- | --- | --- | --- | --- | --- | --- |');
const line = (name, find) => {
  const rows = games.map(g => [value(g.thinking.find(find)), g.result === 'win' ? 1 : 0]).filter(r => r[0] !== null);
  if (rows.length < 100) return;
  const mean = k => rows.reduce((s, r) => s + r[k], 0) / rows.length;
  const high = rows.filter(r => r[0] >= 0.8 && r[0] < 0.9);
  const f = fit(rows);
  console.log(`| ${name} | ${rows.length} | ${pct(mean(0))} | ${pct(mean(1))} | ${pct(high.reduce((s, r) => s + r[1], 0) / high.length)} of ${high.length} | ${f.a.toFixed(2)} | ${f.b.toFixed(2)} ±${f.h.toFixed(2)} |`);
};
line('Team preview', t => t.preview);
for (const turn of [1, 2, 3, 4, 6, 8]) line(`Turn ${turn}`, t => !t.preview && t.turn === turn);
