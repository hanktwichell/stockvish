#!/usr/bin/env node
'use strict';
// How well the sets the engine is given (each opponent's `sets`, which the search draws its guesses from) cover what
// the opponent then does. Reads positions.js output.
//
//   node desktop/bench/hidden.js POSITIONS.jsonl
//
// Counts the moves an opponent used for the first time that turn. For each: the chance the listed sets gave it
// (their weights' share holding the move), and the chance the same inference's own marginals (`moveProbs`) gave it.
// A move the sets give 0 can't appear in any of the search's guesses.
const fs = require('fs');
const readline = require('readline');

async function main() {
  const rows = [];
  const items = [];
  const seenItem = new Set();
  const calib = {sets: {}, marg: {}};
  for await (const line of readline.createInterface({input: fs.createReadStream(process.argv[2])})) {
    const r = JSON.parse(line);
    const foe = r.state.sides[1 - r.state.side];
    foe.pokemon.forEach(p => {
      const w = f => (p.sets || []).reduce((a, s) => a + (f(s) ? s.w : 0), 0);
      if (p.active !== null && p.active !== undefined && r.opp && !p.fainted) {
        const m = /^move:(.+)$/.exec(r.opp[p.active] || '');
        if (m && !p.moves.includes(m[1]) && p.moves.length < 4 && p.sets) {
          rows.push({move: m[1], species: p.baseSpecies, turn: r.turn, sets: w(s => s.moves.includes(m[1])), marg: (p.moveProbs || {})[m[1]] || 0, room: r.room});
        }
      }
      // items: once a game and Pokémon, at its first position with the item still unknown and shown later
      const key = r.room + p.baseSpecies;
      const true_ = r.reveals[p.baseSpecies] && r.reveals[p.baseSpecies].item;
      if (p.item === '?' && true_ && p.sets && !seenItem.has(key)) {
        seenItem.add(key);
        items.push({sets: w(s => s.item === true_), marg: (p.itemProbs || {})[true_] || 0});
      }
    });
  }
  const show = (name, xs) => {
    const n = xs.length;
    const mean = k => xs.reduce((a, x) => a + x[k], 0) / n;
    const zero = k => xs.filter(x => x[k] === 0).length / n;
    const pct = x => (100 * x).toFixed(1) + '%';
    console.log(`${name.padEnd(26)} n ${String(n).padStart(5)}  mean chance given: sets ${pct(mean('sets'))}, marginals ${pct(mean('marg'))}` +
      `  given no chance: sets ${pct(zero('sets'))}, marginals ${pct(zero('marg'))}`);
  };
  show('new moves', rows);
  show('  turns 1-3', rows.filter(x => x.turn <= 3));
  show('  turns 4+', rows.filter(x => x.turn > 3));
  const stall = new Set(['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark']);
  show('  Protect and kin', rows.filter(x => stall.has(x.move)));
  show('items shown later', items);
  const c = {};
  for (const x of rows) if (x.sets === 0) { const k = `${x.species} ${x.move}`; c[k] = c[k] || [0, 0]; c[k][0]++; c[k][1] += x.marg; }
  console.log('most often missed (times, mean marginal):');
  for (const [k, v] of Object.entries(c).sort((a, b) => b[1][0] - a[1][0]).slice(0, 15)) console.log(`  ${k}: ${v[0]}, ${(v[1] / v[0]).toFixed(2)}`);
}
main();
