#!/usr/bin/env node
'use strict';
// Differential test: replays traces from the Rust `difftrace` binary in Pokémon Showdown with the same fixed-value
// RNG (random(n) = floor(f * n)) and reports the first step where the two simulators' states differ.
//   target/release/difftrace TEAMS GAMES SEED F | node tools/difftest.js [--verbose] [--max N]
const path = require('path');
const fs = require('fs');
const readline = require('readline');

const SD_DIR = process.env.SHOWDOWN_DIR || path.join(__dirname, '..', '..', '..', 'smogon', 'pokemon-showdown');
const sim = require(path.join(SD_DIR, 'dist', 'sim'));
const FORMAT = process.env.VGC_FORMAT || 'gen9championsvgc2026regmd';
const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const maxShow = args.includes('--max') ? +args[args.indexOf('--max') + 1] : 5;

// Imprison disables "hidden" moves: Showdown's request still offers them and wants a target, then makes the
// Pokémon Struggle anyway. Our sim offers Struggle ("move 1", no target). When Showdown will Struggle, retry
// with a target added to each targetless move choice of such a Pokémon.
function struggleRetry(battle, s, c) {
  if (!/needs a target/.test(battle.sides[s].choice.error || '')) return false;
  const side = battle.sides[s];
  const parts = c.split(',').map(x => x.trim());
  const opts = parts.map((part, k) => {
    const mon = side.active[k];
    if (/^move \d+$/.test(part) && mon && mon.getMoves().length === 0) {
      // (a Pokémon whose request is plain Struggle, not hidden moves, takes no target)
      return [part, ...[1, 2, -1, -2].map(t => `${part} ${t}`)];
    }
    return [part];
  });
  const combos = opts.reduce((acc, o) => acc.flatMap(a => o.map(x => a.concat([x]))), [[]]);
  for (const combo of combos) {
    side.clearChoice();
    if (battle.choose(`p${s + 1}`, combo.join(', '))) return true;
  }
  return false;
}

function fixedPrng(f) {
  const prng = new sim.PRNG();
  prng.random = function (from, to) {
    if (from === undefined) return f;
    if (to === undefined) { to = from; from = 0; }
    return Math.min(from + Math.floor(f * (to - from)), to - 1);
  };
  return prng;
}

function sdState(battle) {
  const req = battle.ended ? 'None' :
    battle.sides.some(s => s.requestState === 'switch') ? 'Switch' :
    battle.sides.some(s => s.requestState === 'teampreview') ? 'TeamPreview' : 'Move';
  return {
    turn: battle.turn,
    ended: battle.ended,
    winner: battle.ended ? (battle.winner === battle.sides[0].name ? 0 : battle.winner === battle.sides[1].name ? 1 : null) : null,
    request: req,
    weather: battle.field.weather || '',
    terrain: battle.field.terrain || '',
    trickroom: !!battle.field.pseudoWeather.trickroom,
    sides: battle.sides.map(side => ({
      tailwind: !!side.sideConditions.tailwind,
      reflect: !!side.sideConditions.reflect,
      lightscreen: !!side.sideConditions.lightscreen,
      auroraveil: !!side.sideConditions.auroraveil,
      mons: side.pokemon.map(p => ({
        set: p.set.species,
        species: p.species.name,
        hp: p.hp, maxhp: p.maxhp,
        status: p.status || '',
        fainted: p.fainted || p.hp === 0,
        active: p.isActive && !p.fainted ? p.position : null,
        boosts: ['atk', 'def', 'spa', 'spd', 'spe', 'accuracy', 'evasion'].map(b => p.boosts[b]),
        item: p.item ? sim.Dex.items.get(p.item).name : '',
        pp: p.moveSlots.map(ms => ms.pp),
      })),
    })),
  };
}

// Our snapshot lists the brought Pokémon in team order; Showdown reorders side.pokemon on switches. Match by
// the set's species (Species Clause makes it unique).
function compare(mine, sd) {
  const diffs = [];
  for (const k of ['ended', 'request', 'weather', 'terrain', 'trickroom', 'winner']) {
    if (k === 'request' && (mine.ended || sd.ended)) continue;
    if (JSON.stringify(mine[k]) !== JSON.stringify(sd[k])) diffs.push(`${k}: ours ${JSON.stringify(mine[k])} sd ${JSON.stringify(sd[k])}`);
  }
  for (let s = 0; s < 2; s++) {
    for (const k of ['tailwind', 'reflect', 'lightscreen', 'auroraveil']) {
      if (mine.sides[s][k] !== sd.sides[s][k]) diffs.push(`p${s + 1}.${k}: ours ${mine.sides[s][k]} sd ${sd.sides[s][k]}`);
    }
    for (const m of mine.sides[s].mons) {
      const o = sd.sides[s].mons.find(x => sim.toID(x.set) === sim.toID(m.set)) || sd.sides[s].mons.find(x => sim.toID(x.species) === sim.toID(m.species));
      if (!o) { diffs.push(`p${s + 1}: ${m.species} missing in Showdown`); continue; }
      for (const k of ['species', 'hp', 'maxhp', 'status', 'fainted', 'active', 'boosts', 'item', 'pp']) {
        if (k === 'pp' && (m.pp === undefined || m.fainted)) continue;
        if (k === 'active' && m.fainted) continue;
        if (k === 'status' && m.fainted) continue;
        // Showdown still runs a move's drag-out after the game is won (Dragon Tail into Rocky Helmet's last KO):
        // who is in and their boosts no longer matter once both games have ended with the same winner
        if ((k === 'active' || k === 'boosts') && mine.ended && sd.ended && mine.winner === sd.winner) continue;
        if (JSON.stringify(m[k]) !== JSON.stringify(o[k])) {
          diffs.push(`p${s + 1} ${m.species}.${k}: ours ${JSON.stringify(m[k])} sd ${JSON.stringify(o[k])}`);
        }
      }
    }
  }
  return diffs;
}

function publicLines(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('|split|')) { out.push(lines[i + 2]); i += 2; continue; }
    if (lines[i] && lines[i] !== '|') out.push(lines[i]);
  }
  return out;
}

function runGame(g) {
  const battle = new sim.Battle({formatid: FORMAT, prng: fixedPrng(g.f)});
  for (let s = 0; s < 2; s++) {
    const team = sim.Teams.import(g.teams[s]);
    battle.setPlayer(`p${s + 1}`, {name: `P${s + 1}`, team: sim.Teams.pack(team)});
  }
  let logPos = battle.log.length;
  const fail = (i, what, extra) => ({ok: false, step: i, what, extra, sdLog: publicLines(battle.log.slice(process.env.FULLLOG ? 0 : logPos)), ours: g.steps[i] && g.steps[i].log});
  for (let s = 0; s < 2; s++) {
    if (battle.requestState === 'teampreview' && !battle.choose(`p${s + 1}`, g.preview[s])) return fail(0, `team preview rejected: ${battle.sides[s].choice.error}`);
  }
  let firstFail = null, firstLog = 0;
  for (let i = 0; i < g.steps.length; i++) {
    const step = g.steps[i];
    // DIFF_EVAL="i:js": evaluate js (with `battle` in scope) before step i, to inspect Showdown's state
    if (process.env.DIFF_EVAL && +process.env.DIFF_EVAL.split(':')[0] === i) {
      console.error(eval(process.env.DIFF_EVAL.slice(process.env.DIFF_EVAL.indexOf(':') + 1)));
    }
    if (i > 0) {
      logPos = battle.log.length;
      // read both sides' requests before choosing: the last needed choice runs the turn on to the next request
      const states = battle.sides.map(side => (battle.ended ? '' : side.requestState));
      for (let s = 0; s < 2; s++) {
        const c = step.choices[s];
        const want = states[s] && states[s] !== 'wait';
        if (c === null) {
          if (want && states[s] === 'switch') return fail(i, `Showdown wants a switch from p${s + 1}, we don't`);
          continue;
        }
        if (!want) return fail(i, `we choose for p${s + 1} (${c}) but Showdown waits`);
        if (!battle.choose(`p${s + 1}`, c) && !struggleRetry(battle, s, c)) {
          return fail(i, `choice rejected for p${s + 1}: "${c}": ${battle.sides[s].choice.error}`);
        }
      }
    }
    const sd = sdState(battle);
    const diffs = compare(step.state, sd);
    if (diffs.length) {
      // DIFF_CONTINUE=N: keep Showdown going N more steps past the first difference, for its log
      if (!process.env.DIFF_CONTINUE) return fail(i, 'state differs', diffs);
      if (!firstFail) { firstFail = fail(i, 'state differs', diffs); firstLog = logPos; }
    }
    if (firstFail && i - firstFail.step >= +process.env.DIFF_CONTINUE) break;
  }
  if (firstFail) { firstFail.sdLog = publicLines(battle.log.slice(firstLog)); return firstFail; }
  return {ok: true, steps: g.steps.length};
}

async function main() {
  const rl = readline.createInterface({input: process.stdin, crlfDelay: Infinity});
  let n = 0, ok = 0, shown = 0, steps = 0;
  const byKind = {};
  for await (const line of rl) {
    if (!line.trim()) continue;
    const g = JSON.parse(line);
    n++;
    let r;
    try { r = runGame(g); } catch (e) { r = {ok: false, step: -1, what: `exception: ${e.stack}`}; }
    if (r.ok) { ok++; steps += r.steps; continue; }
    const kind = r.extra ? r.extra[0].replace(/ours .*/, '').replace(/^p\d /, '').replace(/^[^.]*\./, '.') : r.what.replace(/".*"/, '').slice(0, 60);
    byKind[kind] = (byKind[kind] || 0) + 1;
    if (shown++ < maxShow) {
      console.log(`=== game ${g.game} (${g.names.join(' vs ')}, f=${g.f}) step ${r.step}: ${r.what}`);
      if (r.extra) for (const d of r.extra.slice(0, 12)) console.log('   ' + d);
      if (r.step > 0) {
        const prev = g.steps[r.step - 1];
        console.log('  choices:', JSON.stringify(g.steps[r.step].choices));
        if (verbose) console.log('  prev state:', JSON.stringify(prev.state));
      }
      console.log('  --- ours'); for (const l of (r.ours || [])) console.log('   ' + l);
      console.log('  --- showdown'); for (const l of (r.sdLog || [])) console.log('   ' + l);
    }
  }
  console.log(`\n${ok}/${n} games identical to the end (${steps} steps)`);
  for (const [k, v] of Object.entries(byKind).sort((a, b) => b[1] - a[1])) console.log(`  ${v}  ${k}`);
}
main();
