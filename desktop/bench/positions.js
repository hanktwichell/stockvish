#!/usr/bin/env node
'use strict';
// Rebuilds the positions the engine faced on the ladder, as the ladder client sent them: closed sheets, only what
// our side had seen by that turn, the opponent's sets inferred by engine/harness/infer.js.
//
//   node desktop/bench/positions.js OUT.jsonl [--version 1.3] [--every N] [--shard I/N] [--turns A-B]
//
// One JSON line per move decision:
//   {room, version, arm, turn, result, state: the engine's position JSON, chose: what we sent, policy, value: the
//    engine's own win chance then, opp: per opponent slot "move:ID" | "switch:SPECIES" | "-",
//    reveals: {species: {moves, item}} everything the opponent showed by the end of the game}
// $VGC_ENGINE_DIR: another engine/ folder to take the harness from (a checkout with a patch under test).
// The ladder logs hold no request, so our side's is rebuilt from the log and the team file. What it can't show is a
// disabled move or a hidden trap; positions whose played choice doesn't fit the rebuilt side are dropped (counted).
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
if (!process.env.SHOWDOWN_DIR) process.env.SHOWDOWN_DIR = path.join(ROOT, 'app', 'node_modules', 'pokemon-showdown');
const HARNESS = path.join(process.env.VGC_ENGINE_DIR || path.join(ROOT, 'engine'), 'harness');
const {Teams, toID, dex} = require(path.join(HARNESS, 'lib/sd'));
const {Inference} = require(path.join(HARNESS, 'infer'));
const {buildState, maxPP, baseSpeciesOf} = require(path.join(HARNESS, 'state'));
const {oppDid} = require(path.join(HARNESS, 'engine_player'));

function loadTeams() {
  const out = new Map();
  const dir = path.join(ROOT, 'teams');
  const files = [path.join(dir, 'showdown-teams.txt'),
    ...fs.readdirSync(path.join(dir, 'added')).map(f => path.join(dir, 'added', f))];
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8').split('\n').filter(l => !l.startsWith('#')).join('\n');
    for (const part of text.split(/^(?====)/m)) {
      const m = /^===\s*\[[^\]]*\]\s*(?:Stockvish\/)?(.*?)\s*===\s*\n([\s\S]*)$/.exec(part);
      if (m) out.set(m[1], Teams.import(m[2]));
    }
  }
  return out;
}
const TEAMS = loadTeams();
const teamFor = name => TEAMS.get(name) || TEAMS.get(name.replace(/^Recommended S/, 'Team S'));

/** Our request at a turn's start, as Showdown would send it, from the tracker and the team. `order`: base species
 *  in Showdown's side order (actives first). */
function makeRequest(tracker, side, team, order) {
  const ts = tracker.sides[side];
  const pokemon = [];
  for (const base of order) {
    const set = team.find(s => baseSpeciesOf(s.species) === base);
    const mon = ts.mons.find(m => baseSpeciesOf(m.species) === base);
    const species = mon ? dex.species.get(mon.species) : dex.species.get(set.species);
    const name = set.name || set.species;
    const full = maxHP(set);
    const hp = !mon ? `${full}/${full}` : mon.fainted ? '0 fnt' : `${mon.hp}/${mon.maxhp}${mon.status ? ' ' + mon.status : ''}`;
    const ability = species.isMega ? species.abilities[0] : (mon && mon.ability) || set.ability;
    pokemon.push({
      ident: `${side}: ${name}`, details: `${species.name}, L50`, condition: hp,
      moves: set.moves.map(toID), ability: toID(ability), baseAbility: toID(ability),
      item: mon && mon.itemKnown ? mon.item || '' : toID(set.item),
    });
  }
  const active = pokemon.slice(0, 2).map((p, i) => {
    const mon = ts.mons.find(m => baseSpeciesOf(m.species) === order[i]);
    return {moves: p.moves.map(id => ({id, pp: Math.max(0, maxPP(id) - ((mon && mon.ppUsed[id]) || 0)), maxpp: maxPP(id),
      target: dex.moves.get(id).target, disabled: false}))};
  });
  return {active, side: {id: side, pokemon}, maxChosenTeamSize: 4};
}
function maxHP(set) {
  return dex.species.get(set.species).baseStats.hp + ((set.evs && set.evs.hp) || 0) + 75;
}

function game(g, log) {
  const out = [];
  const team = teamFor(g.us.team);
  if (!team) return {err: 'team', out};
  const side = g.us.side;
  const foe = side === 'p1' ? 'p2' : 'p1';
  const lines = log.split('\n');
  const pv = g.thinking.find(t => t.preview);
  if (!pv || !/^team \d{4}/.test(pv.choice)) return {err: 'preview', out};
  const order = pv.choice.slice(5, 9).split('').map(d => baseSpeciesOf(team[+d - 1].species));
  const inf = new Inference({side, team});
  let bad = 0;
  for (const l of lines) {
    inf.feed(l);
    const f = l.split('|');
    if ((f[1] === 'switch' || f[1] === 'drag') && f[2].startsWith(side)) {
      const slot = f[2][2] === 'a' ? 0 : 1;
      const i = order.indexOf(baseSpeciesOf(f[3].split(',')[0]));
      if (i < 0) return {err: 'order', out};
      [order[slot], order[i]] = [order[i], order[slot]];
    }
    if (f[1] !== 'turn') continue;
    const turn = +f[2];
    const t = g.thinking.find(x => x.turn === turn && !x.preview);
    const info = t && (t.info || []).find(x => x.startsWith('sims'));
    if (!info) continue;
    let state;
    try {
      state = buildState({request: makeRequest(inf.tracker, side, team, order), tracker: inf.tracker, side, mode: 'cts',
        team, inference: inf.forState(inf.tracker)});
    } catch (e) { bad++; continue; }
    delete state.options;   // rebuilt without the request's disabled moves: let the engine work them out
    const did = oppDid(lines, foe, turn);
    out.push({room: g.room.replace(/^battle-gen9championsvgc2026regmd-/, '').replace(/-.*/, ''), version: g.version, arm: g.arm,
      turn, turns: g.turns, result: g.result, rating: g.them.rating, state, chose: t.choice, policy: t.policy,
      value: +/value ([\d.]+)/.exec(info)[1], opp: did});
  }
  const reveals = {};
  for (const m of inf.tracker.sides[foe].mons) {
    reveals[baseSpeciesOf(m.species)] = {moves: [...m.moves], item: m.itemKnown ? m.item || '' : null};
  }
  for (const r of out) r.reveals = reveals;
  return {out, bad};
}

function main() {
  const a = process.argv.slice(2);
  const opt = (k, d) => { const i = a.indexOf(k); if (i < 0) return d; const v = a[i + 1]; a.splice(i, 2); return v; };
  const versions = opt('--version', '1.3').split(',');
  const every = +opt('--every', 1);
  const [si, sn] = opt('--shard', '0/1').split('/').map(Number);
  const dir = path.join(ROOT, 'ladder');
  const files = fs.readdirSync(path.join(dir, 'games')).sort();
  const ws = fs.openSync(a[0], 'w');
  const n = {games: 0, positions: 0, dropped: 0, skipped: {}};
  let k = 0;
  for (const f of files) {
    const g = JSON.parse(fs.readFileSync(path.join(dir, 'games', f), 'utf8'));
    if (!versions.includes(g.version) || !g.thinking || !g.thinking.length) continue;
    k++;
    if (k % every || Math.floor(k / every) % sn !== si) continue;
    const r = game(g, fs.readFileSync(path.join(dir, 'logs', f.replace(/\.json$/, '.log')), 'utf8'));
    if (r.err) { n.skipped[r.err] = (n.skipped[r.err] || 0) + 1; continue; }
    n.games++;
    n.positions += r.out.length;
    n.dropped += r.bad || 0;
    for (const x of r.out) fs.writeSync(ws, JSON.stringify(x) + '\n');
  }
  console.error(JSON.stringify(n));
}
if (require.main === module) main();
module.exports = {game, teamFor};
