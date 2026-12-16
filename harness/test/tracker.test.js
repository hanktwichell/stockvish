'use strict';
// Checks the protocol tracker (which only reads one side's log) against Showdown's internal Battle state at every
// decision of many games: field and side-condition durations, HP, status, boosts, volatiles, reveals.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const {runBattle} = require('../battle');
const {randomPlayer, heuristicPlayer} = require('../players');
const {loadTeams} = require('../lib/teams');
const {replay} = require('../lib/replay');
const {makeTracker} = require('../state');
const {toID} = require('../lib/sd');

const teams = loadTeams(path.join(__dirname, '..', '..', 'teams', 'sample'));

function compare(battle, tracker, sideId) {
  const errs = [];
  const turn = battle.turn;
  const eq = (what, a, b) => { if (a !== b) errs.push(`t${turn} ${what}: tracker ${a} vs showdown ${b}`); };
  const f = battle.field;
  eq('weather', tracker.field.weather, f.weather === 'snow' ? 'snowscape' : f.weather);
  if (f.weather) eq('weatherTurns', tracker.field.weatherTurns, f.weatherState.duration ?? 0);
  eq('terrain', tracker.field.terrain, f.terrain);
  if (f.terrain) eq('terrainTurns', tracker.field.terrainTurns, f.terrainState.duration);
  for (const pw of ['trickroom', 'gravity']) {
    eq(pw, tracker.field.pseudo[pw] || 0, f.pseudoWeather[pw] ? f.pseudoWeather[pw].duration : 0);
  }
  for (const side of battle.sides) {
    const ts = tracker.sides[side.id];
    for (const sc of ['tailwind', 'reflect', 'lightscreen', 'auroraveil']) {
      eq(`${side.id} ${sc}`, ts.conditions[sc] ? ts.conditions[sc].turns : 0,
        side.sideConditions[sc] ? side.sideConditions[sc].duration : 0);
    }
    for (const p of side.active) {
      if (!p) continue;
      const m = ts.active[p.position];
      if (!m) { if (!p.fainted) errs.push(`t${turn} ${side.id} slot ${p.position}: tracker has no mon`); continue; }
      const who = `${side.id} ${p.name}`;
      eq(`${who} name`, m.name, p.name);
      eq(`${who} fainted`, m.fainted, p.fainted);
      if (p.fainted) continue;
      eq(`${who} species`, toID(m.species), p.species.id);
      if (side.id === sideId) eq(`${who} hp`, m.hp, p.hp);
      else eq(`${who} hp%`, m.hp, Math.floor(100 * p.hp / p.maxhp) || 1);
      eq(`${who} status`, m.status, p.status);
      for (const b of ['atk', 'def', 'spa', 'spd', 'spe', 'accuracy', 'evasion']) {
        eq(`${who} boost ${b}`, m.boosts[b] || 0, p.boosts[b] || 0);
      }
      eq(`${who} fakeoutused`, m.moveActions > 0, p.activeMoveActions > 0);
      const stall = p.volatiles.stall;
      // Showdown caps its counter at 3^6 (1/729); Wide/Quick Guard can push consecutive uses past 6
      eq(`${who} protect_count`, Math.min(6, m.protectCount + (m.protectedThisTurn ? 1 : 0)),
        stall ? Math.round(Math.log(stall.counter) / Math.log(3)) : 0);
      if (p.status === 'slp') eq(`${who} sleep turns`, m.statusTurns, p.statusState.startTime - p.statusState.time);
      if (p.status === 'tox') eq(`${who} toxic stage`, m.statusTurns, p.statusState.stage || 0);
      for (const v of ['taunt', 'encore', 'yawn']) {
        eq(`${who} ${v}`, m.volatiles[v] ? m.volatiles[v].turns : 0, p.volatiles[v] ? p.volatiles[v].duration : 0);
      }
      if (p.volatiles.choicelock && side.id === sideId) eq(`${who} choicelock`, m.choiceLock, p.volatiles.choicelock.move);
      if (p.volatiles.perishsong) {
        eq(`${who} perish`, m.volatiles.perishsong ? m.volatiles.perishsong.turns : 0, p.volatiles.perishsong.duration);
      }
      if (p.volatiles.substitute) eq(`${who} substitute`, !!m.volatiles.substitute, true);
      if (p.volatiles.confusion) eq(`${who} confusion`, !!m.volatiles.confusion, true);
    }
    // reveals are consistent with the truth
    for (const m of ts.mons) {
      const p = side.pokemon.find(x => x.name === m.name);
      if (!p) { errs.push(`${side.id} ${m.name}: unknown mon`); continue; }
      const real = p.baseMoveSlots.map(s => s.id);
      for (const mv of m.moves) if (!real.includes(mv)) errs.push(`${side.id} ${m.name}: move ${mv} not in set`);
      if (m.itemKnown) eq(`${side.id} ${m.name} item`, m.item, p.item);
      if (m.baseAbility) eq(`${side.id} ${m.name} ability`, m.baseAbility, toID(p.set.ability));
    }
  }
  return errs;
}

async function check(games, makeP1, makeP2, seed0) {
  const all = [];
  for (let g = 0; g < games; g++) {
    const res = await runBattle({seed: seed0 + g, p1: {name: 'a', team: teams[(2 * g) % teams.length].sets,
      player: makeP1()}, p2: {name: 'b', team: teams[(2 * g + 1) % teams.length].sets, player: makeP2()}});
    const {parseInputLog} = require('../lib/replay');
    const {Teams} = require('../lib/sd');
    const {players} = parseInputLog(res.inputLog);
    for (const sideId of ['p1', 'p2']) {
      // OTS item knowledge, so that rock/Light Clay durations are known (in CTS they are inferred)
      const foe = sideId === 'p1' ? 'p2' : 'p1';
      const tracker = makeTracker(sideId, {team: Teams.unpack(players[sideId].team), mode: 'ots',
        oppSheet: Teams.unpack(players[foe].team)});
      let fed = 0;
      replay(res.inputLog, (battle, side, request, logs) => {
        const lines = logs.get(sideId);
        for (; fed < lines.length; fed++) tracker.feed(lines[fed]);
        if (side !== sideId || request.teamPreview) return;
        for (const e of compare(battle, tracker, sideId)) all.push(`game ${seed0 + g} ${sideId}: ${e}`);
      });
    }
  }
  return all;
}

if (process.env.TRACKER_SWEEP) {
  const n = +process.env.TRACKER_SWEEP;
  test('sweep', async () => {
    const base = +(process.env.TRACKER_SEED || 5000);
    const errs = [...await check(n, randomPlayer, randomPlayer, base), ...await check(Math.ceil(n / 3), heuristicPlayer,
      heuristicPlayer, base + 50000)];
    const kinds = {};
    for (const e of errs) { const k = e.replace(/^game \d+ p\d: t\d+ /, '').replace(/: tracker.*/, ''); kinds[k] = kinds[k] || e; }
    console.log(Object.values(kinds).slice(0, 40).join('\n'));
    assert.strictEqual(errs.length, 0);
  });
}

test('tracker matches Showdown internals (random games)', async () => {
  const errs = await check(30, randomPlayer, randomPlayer, 1000);
  assert.deepStrictEqual(errs.slice(0, 20), []);
});

test('tracker matches Showdown internals (heuristic games)', async () => {
  const errs = await check(20, heuristicPlayer, heuristicPlayer, 2000);
  assert.deepStrictEqual(errs.slice(0, 20), []);
});

module.exports = {compare, check};
