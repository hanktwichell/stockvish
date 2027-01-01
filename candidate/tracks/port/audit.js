#!/usr/bin/env node
'use strict';
// audit.js FILE: FILE holds the lines AUDIT=1 prints (one a turn: the board, both true choices, the simulator's log, what reader.rs takes as shown). Reads each log again with showdown.js and compares; counts the known cases.
const {read} = require('./showdown.js'); const id = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''), base = s => id(s.split('-')[0]);
const n = {turns: 0, places: 0, same: 0, different: 0, 'knocked out before moving': 0, 'flinched, asleep, paralysed or stopped': 0, 'aim hidden': 0, switched: 0, 'seen whole': 0, 'other unseen': 0, FALSE: 0}; const show = [];
for (const l of require('fs').readFileSync(process.argv[2], 'utf8').split('\n')) { if (!l) continue; const x = JSON.parse(l); n.turns++; const foe = x.foe ? 'p2' : 'p1', me = x.foe ? 'p1' : 'p2', was = {team: {p1: x.p1, p2: x.p2}}; for (const s of ['p1', 'p2']) was[s] = [0, 1].map(q => x[s].find(m => m.at === q) || null);
  const t = x.true.map(y => { const w = y.split(' '); return {mega: w.pop() === 'true', aim: +w.pop(), move: w.join(' ')}; }); const first = [0, 0];
  const lines = x.log.map(y => { const f = y.split('|'); if (['switch', 'drag'].includes(f[1])) f[3] = f[2].split(': ')[1]; if (f[1] === 'move' && f[2].startsWith(foe)) { const q = 'ab'.indexOf(f[2][2]), a = t[q].aim; if (a && !first[q]++) f[4] = a > 0 ? `${me}${'ab'[a - 1]}: x` : `${foe}${'ab'[-a - 1]}: x`; } return f.join('|'); });
  const y = read(lines, foe, was); for (const q of [0, 1]) { const r = x.shown[q], v = y[q]; if (r === 'None') { if (v) n['it could not choose (commanding)'] = (n['it could not choose (commanding)'] || 0) + 1; continue; } n.places++;
    const m = /^Some\((All|Stayed)\((.*)\)\)$/.exec(r), a = m[2]; let rust, js; const none = z => z === 'None' ? null : +/-?\d+/.exec(z)[0];
    if (m[1] === 'Stayed') { const z = a.split(', ').pop(); rust = `stayed ${z === 'None' ? 'null' : /true/.test(z)}`; } else { const w = a.split(', '); rust = +w[1] >= 20000 ? 'switch' : `move ${none(w[2])} ${w[3]}`; }
    js = v.to ? 'switch' : v.stayed ? `stayed ${v.mega}` : `move ${t[q].aim && v.aim === null ? null : t[q].aim} ${v.mega}`; if (v.move && v.move !== id(t[q].move)) { n.FALSE++; show.push([r, v, x]); } if (v.to && +t[q].move < 20000) { n.FALSE++; show.push([r, v, x]); }
    if (rust === js) n.same++; else { n.different++; show.push([rust, js, x]); }
    const here = foe + 'ab'[q], f = x.log.map(z => z.split('|')), i = f.findIndex(z => z[1] === 'move' && z[2].startsWith(here));
    if (m[1] === 'All') n[+a.split(', ')[1] >= 20000 ? 'switched' : a.includes('None') ? 'aim hidden' : 'seen whole']++; else if (i < 0 && f.some(z => z[1] === 'cant' && z[2].startsWith(here))) n['flinched, asleep, paralysed or stopped']++; else if (i < 0 && f.some(z => z[1] === 'faint' && z[2].startsWith(here))) n['knocked out before moving']++; else n['other unseen']++; } }
console.log(JSON.stringify(n)); for (const s of show.slice(0, 6)) console.log(JSON.stringify(s).slice(0, 1500));
