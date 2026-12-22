#!/usr/bin/env node
// Replays `trace` games (stdin) in Showdown under the same fixed dice and reports the first difference of each.
//   target/release/trace TEAMS 200 1 0.5 | node tools/difftest.js [--show N] [--log]
'use strict';
const path = require('path');
const SD = process.env.SHOWDOWN_DIR || path.join(__dirname, '../../../smogon/pokemon-showdown');
const {Battle, Teams, Dex} = require(path.join(SD, 'dist/sim'));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const show = +arg('--show', 0), wantLog = process.argv.includes('--log');
const W = {'': 0, sunnyday: 1, raindance: 2, sandstorm: 3, snowscape: 4}, T = {'': 0, electricterrain: 1, grassyterrain: 2, mistyterrain: 3, psychicterrain: 4};
const id = p => p.set.sid;
function run(g) {
  const b = new Battle({formatid: 'gen9championsvgc2026regmd'});
  b.prng.rng = {next: () => Math.floor(g.f * 2 ** 32), getSeed: () => '1,2,3,4'};
  g.teams.forEach((t, i) => {
    const team = Teams.import(t);
    for (const s of team) s.sid = Dex.toID(s.species), s.name = s.sid.slice(0, 18);
    b.setPlayer(['p1', 'p2'][i], {name: 'P' + i, team});
  });
  const answer = (rep, acts) => {
    for (let k = 0; k < 12 && !b.ended; k++) {
      const need = b.sides.filter(s => s.requestState && !s.isChoiceDone() && s.activeRequest && !s.activeRequest.wait);
      if (!need.length) return null;
      if (need[0].requestState === 'move') return null;
      const choices = [];
      for (const s of need) {
        const parts = s.active.map((p, i) => {
          if (!s.activeRequest.forceSwitch[i]) return 'pass';
          const j = rep.findIndex(r => r[0] === s.n * 2 + i);
          if (j < 0) return 'pass';
          const name = rep.splice(j, 1)[0][1];
          return 'switch ' + (s.pokemon.findIndex(p => id(p) === name) + 1);
        });
        choices.push([s, parts.join(', ')]);
      }
      for (const [s, c] of choices) if (!b.choose(s.id, c)) return `switch rejected: ${c}: ${s.choice.error}`;
    }
    return null;
  };
  const snap = () => ({turn: b.turn, weather: W[b.field.weather] ?? 9, terrain: T[b.field.terrain] ?? 9, tr: b.field.pseudoWeather.trickroom?.duration || 0,
    sides: b.sides.map(s => ({tw: s.sideConditions.tailwind?.duration || 0, act: s.active.map(p => p && !p.fainted ? id(p) : ''),
      mons: Object.fromEntries(s.pokemon.map(p => [id(p), {hp: p.hp, st: p.fainted ? '' : p.status, b: p.isActive && !p.fainted ? [p.boosts.atk, p.boosts.def, p.boosts.spa, p.boosts.spd, p.boosts.spe, p.boosts.accuracy, p.boosts.evasion] : [0, 0, 0, 0, 0, 0, 0], item: !!p.item}]))}))});
  const diff = o => {
    if (b.ended) return o.winner === 255 ? 'Showdown ended, ours goes on' : (b.winner === 'P' + o.winner ? null : `winner ${b.winner} ours ${o.winner}`);
    if (o.winner !== 255) return 'ours ended, Showdown goes on';
    const s = snap(), d = [];
    for (const k of ['turn', 'weather', 'terrain', 'tr']) if (s[k] !== o[k]) d.push(`${k} ${s[k]} ours ${o[k]}`);
    s.sides.forEach((x, i) => {
      const y = o.sides[i];
      if (x.tw !== y.tw) d.push(`p${i + 1} tailwind ${x.tw} ours ${y.tw}`);
      if (x.act.join() !== y.act.map((n, j) => n && y.mons.find(m => m.n === n).hp ? n : '').join()) d.push(`p${i + 1} active ${x.act} ours ${y.act}`);
      for (const m of y.mons) for (const k of ['hp', 'st', 'b', 'item']) { if (k === 'item' && !m.hp) continue; const v = x.mons[m.n][k]; if (String(v) !== String(m[k])) d.push(`p${i + 1} ${m.n} ${k} ${v} ours ${m[k]}`); }
    });
    return d.length ? d.join('; ') : null;
  };
  let at = 0;
  const fin = why => ({why, tie: g.turns[Math.min(at, g.turns.length - 1)].state.ties > 0, turn: g.turns[at]?.acts, log: b.log.slice(b.log.lastIndexOf(`|turn|${at}`)).filter(l => !/^\|(t:|split|upkeep|$|debug)/.test(l))});
  try {
    if (b.sides[0].requestState === 'teampreview') for (const s of b.sides) b.choose(s.id, 'team 1234');
    let e = answer(g.turns[0].rep) || diff(g.turns[0].state);
    if (e) return fin('start: ' + e);
    for (at = 1; at < g.turns.length; at++) {
      const t = g.turns[at];
      for (const s of b.sides) {
        const parts = [0, 1].map(i => { const a = t.acts[s.n * 2 + i]; return a.startsWith('switch') ? 'switch ' + (s.pokemon.findIndex(p => id(p) === a.slice(7)) + 1) : a; });
        const active = s.activeRequest.active;
        parts.forEach((a, i) => { if (active?.[i]?.moves.length === 1 && a.startsWith('move')) parts[i] = 'move 1' + (/ -?\d/.exec(a) && active[i].moves[0].target && active[i].moves[0].id !== 'struggle' && !active[i].trapped ? / -?\d/.exec(a)[0] : ''); });
        if (!b.choose(s.id, parts.join(', '))) return fin(`choice rejected: ${parts}: ${s.choice.error}`);
      }
      e = answer(t.rep) || diff(t.state);
      if (e) return fin(e);
      if (b.ended) break;
    }
  } catch (err) { return fin('crash ' + err.stack.split('\n').slice(0, 3).join(' ')); }
  return null;
}
const lines = require('fs').readFileSync(0, 'utf8').trim().split('\n');
let same = 0, tied = 0; const bad = [];
for (const l of lines) { const g = JSON.parse(l), r = run(g); if (!r) same++; else if (r.tie) tied++; else bad.push([g.g, r]); }
console.log(`${same}/${lines.length - tied} games identical (${tied} more differ after a speed tie)`);
for (const [g, r] of bad.slice(0, show)) { console.log(`#${g} ${r.why}`); if (wantLog) console.log('   ' + (r.turn || []).join(' / ') + '\n   ' + r.log.join('\n   ')); }
process.exitCode = 0;
