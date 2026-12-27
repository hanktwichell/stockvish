// match.js: two singles players in Showdown's own simulator, sets hidden, in pairs with the teams swapped.
// node match.js --a "PROGRAM SPEC" --b "PROGRAM SPEC" [--pairs 50] [--seed 1] [--jobs 2]; $SHOWDOWN_DIR: a built copy of Showdown.
'use strict';
const { spawn } = require('child_process'); const path = require('path'); const readline = require('readline');
const PS = require(path.join(process.env.SHOWDOWN_DIR, 'dist/sim')); const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const pairs = +arg('pairs', 50), seed = +arg('seed', 1), jobs = +arg('jobs', 2), F = 'gen9randombattle'; const n = { bad: [0, 0], choices: [0, 0], ms: [0, 0], slow: [0, 0], turns: 0 }; const score = []; const talk = +arg('talk', 0);
class Prog {
  constructor(cmd) { const [p, ...a] = cmd.split(' '); this.c = spawn(p, a, { stdio: ['pipe', 'pipe', 'inherit'] }); this.wait = []; readline.createInterface({ input: this.c.stdout }).on('line', l => this.wait.shift()(l)); this.c.on('exit', () => { while (this.wait.length) this.wait.shift()('default'); }); }
  say(l) { this.c.stdin.write(l + '\n'); } ask() { return new Promise(r => { this.wait.push(r); this.say('>go'); }); }
}
async function game(progs, g, swap) {
  const s = new PS.BattleStream(); const st = PS.getPlayerStreams(s); const sd = k => `gen5,${[g & 65535, g >> 16, seed & 65535, k].map(x => x.toString(16).padStart(4, '0')).join('')}`;
  const teams = [1, 2].map(k => PS.Teams.pack(PS.Teams.generate(F, { seed: sd(k) }))); if (swap) teams.reverse(); let turns = 0;
  const seat = async (k) => {
    const i = swap ? 1 - k : k, prog = progs[i], stream = st['p' + (k + 1)]; prog.say('>new'); let last = '', req = null, fresh = false;
    for await (const chunk of stream) {
      for (const l of chunk.split('\n')) {
        if (l.startsWith('|request|')) { const r = JSON.parse(l.slice(9) || 'null'); if (r) { req = r; prog.say(l); } }
        else { if (l.startsWith('|error|')) { n.bad[i]++; if (n.bad[i] < 9) console.error('AB'[i], l, '(' + last + ')'); if (!l.includes('Unavailable')) stream.write('default'); } else if (l.startsWith('|t:|')) fresh = true; prog.say(l); }
      }
      if (!req || !(fresh || req.update)) continue; const r = req; req = null; fresh = false; if (r.wait) continue;
      const t = Date.now(); last = await prog.ask(); const ms = Date.now() - t; n.choices[i]++; n.ms[i] += ms; if (ms > n.slow[i]) n.slow[i] = ms; if (last === 'default') { n.bad[i]++; } if (talk) prog.say('>why'); stream.write(last);
    }
  };
  let win = null; const watch = (async () => { for await (const c of st.omniscient) for (const l of c.split('\n')) { if (l.startsWith('|turn|')) turns = +l.slice(6); if (l.startsWith('|win|')) win = l.slice(5); if (l === '|tie' || l === '|tie|') win = ''; } })();
  const run = [seat(0), seat(1), watch]; st.omniscient.write(`>start ${JSON.stringify({ formatid: F, seed: sd(3 + swap) })}\n>player p1 ${JSON.stringify({ name: swap ? 'B' : 'A', team: teams[0] })}\n>player p2 ${JSON.stringify({ name: swap ? 'A' : 'B', team: teams[1] })}`);
  await Promise.all(run); n.turns += turns; return win === 'A' ? 1 : win === 'B' ? 0 : .5;
}
(async () => {
  let next = 0; await Promise.all(Array.from({ length: jobs }, async () => { const progs = [new Prog(arg('a')), new Prog(arg('b'))]; while (next < pairs) { const g = next++; let w = 0; for (const s of [0, 1]) w += await game(progs, g + 1, s); score.push(w / 2); } for (const p of progs) p.c.stdin.end(); }));
  const k = score.length, m = score.reduce((a, b) => a + b, 0) / k, sd = Math.sqrt(score.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, k - 1));
  console.log(`${(100 * m).toFixed(1)}% ± ${(196 * sd / Math.sqrt(k)).toFixed(1)} for A over ${2 * k} games, ${(n.turns / 2 / k).toFixed(1)} turns; A / B: ${n.choices.join(' / ')} choices, ${n.bad.join(' / ')} refused or left to Showdown, ${n.ms.map((x, i) => (x / n.choices[i]).toFixed(0)).join(' / ')} ms each, ${n.slow.join(' / ')} at most`);
})();
