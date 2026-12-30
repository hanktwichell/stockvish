'use strict';
// Engine state JSON: schema, OTS/CTS information discipline, own-side exactness.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const {runBattle} = require('../battle');
const {randomPlayer, heuristicPlayer} = require('../players');
const {loadTeams} = require('../lib/teams');
const {replay, parseInputLog} = require('../lib/replay');
const {makeTracker, buildState} = require('../state');
const {Teams, toID} = require('../lib/sd');

const teams = loadTeams(path.join(__dirname, '..', '..', 'teams', 'sample'));

function checkSchema(st) {
  assert.ok(['teampreview', 'move', 'switch'].includes(st.request));
  assert.ok(st.side === 0 || st.side === 1);
  for (const k of ['weather', 'weatherTurns', 'terrain', 'terrainTurns', 'trickRoom', 'gravity']) assert.ok(k in st.field, k);
  assert.strictEqual(st.sides.length, 2);
  for (const side of st.sides) {
    for (const k of ['tailwind', 'reflect', 'lightscreen', 'auroraveil']) assert.strictEqual(typeof side.conditions[k], 'number');
    assert.strictEqual(typeof side.megaUsed, 'boolean');
    for (const p of side.pokemon) {
      for (const k of ['species', 'baseSpecies', 'ability', 'item', 'moves', 'status', 'statusTurns', 'boosts', 'active',
        'fainted', 'volatiles', 'revealed']) assert.ok(k in p, k);
      assert.ok(p.active === null || p.active === 0 || p.active === 1);
    }
  }
  if (st.request !== 'teampreview') assert.ok(Array.isArray(st.options));
  JSON.parse(JSON.stringify(st));
}

async function games(n, seed0, mk) {
  const out = [];
  for (let g = 0; g < n; g++) {
    out.push(await runBattle({seed: seed0 + g, p1: {name: 'a', team: teams[(3 * g) % teams.length].sets, player: mk()},
      p2: {name: 'b', team: teams[(3 * g + 1) % teams.length].sets, player: mk()}}));
  }
  return out;
}

test('state JSON: schema, OTS and CTS views', async () => {
  for (const res of [...await games(8, 300, randomPlayer), ...await games(4, 400, heuristicPlayer)]) {
    const {players} = parseInputLog(res.inputLog);
    for (const side of ['p1', 'p2']) {
      const foe = side === 'p1' ? 'p2' : 'p1';
      const team = Teams.unpack(players[side].team);
      const oppTeam = Teams.unpack(players[foe].team);
      const oppSheet = oppTeam.map(s => ({species: s.species, item: s.item, ability: s.ability, moves: s.moves, nature: s.nature}));
      for (const mode of ['ots', 'cts']) {
        const tracker = makeTracker(side, {team, oppSheet, mode});
        let fed = 0;
        replay(res.inputLog, (battle, s, request, logs) => {
          const lines = logs.get(side);
          for (; fed < lines.length; fed++) tracker.feed(lines[fed]);
          if (s !== side) return;
          const st = buildState({request, tracker, side, mode, team, oppSheet});
          if (!st) return;
          checkSchema(st);
          const me = st.sides[st.side];
          const opp = st.sides[1 - st.side];
          const bside = battle.getSide(side);
          // own side: exact HP and items from Showdown
          for (const p of me.pokemon) {
            const real = bside.pokemon.find(x => x.species.id === p.species || toID(x.baseSpecies.name) === p.baseSpecies);
            assert.ok(real, p.species);
            if (!p.fainted) assert.strictEqual(p.hp, real.hp);
            assert.strictEqual(p.item, real.item);
            assert.ok(p.nature && p.sp);
          }
          assert.strictEqual(opp.pokemon.length, 6);
          for (const p of opp.pokemon) {
            assert.ok(!('sp' in p), 'opponent stat points must stay hidden');
            // Champions' open sheets show the nature
            const sheet = oppSheet.find(x => toID(x.species) === p.baseSpecies || toID(x.species) === p.species);
            if (mode === 'cts') assert.ok(!('nature' in p), 'opponent nature must stay hidden');
            else if (sheet) assert.strictEqual(p.nature, toID(sheet.nature));
            const real = battle.getSide(foe).pokemon.find(x => toID(x.baseSpecies.name) === p.baseSpecies ||
              x.species.id === p.species);
            if (mode === 'cts') {
              if (real) {
                const realMoves = real.baseMoveSlots.map(m => m.id);
                for (const m of p.moves) assert.ok(realMoves.includes(m), `CTS move ${m} not in set`);
                if (p.item !== '?') assert.strictEqual(p.item, real.item, `CTS item of ${p.species}`);
              }
              if (!p.revealed) assert.deepStrictEqual(p.moves, []);
            } else {
              assert.strictEqual(p.moves.length >= 1, true);
              if (real && p.item !== '') assert.ok(p.item === real.item || real.item === '', `OTS item ${p.item}`);
            }
          }
        });
      }
    }
  }
});

test('a shown 50% or 20% that Showdown marks as no more than that is passed on as exact', () => {
  const team = Teams.import('Incineroar @ Sitrus Berry\nAbility: Intimidate\nLevel: 50\n- Fake Out\n- Flare Blitz\n');
  const of = hp => {
    const t = makeTracker('p1', {team, mode: 'cts'});
    t.feedAll(['|switch|p1a: Incineroar|Incineroar, L50, F|100/100', `|switch|p2a: Garchomp|Garchomp, L50, F|${hp}`]);
    const me = {ident: 'p1: Incineroar', details: 'Incineroar, L50, F', condition: '202/202', active: true, stats: {atk: 1, def: 1, spa: 1, spd: 1, spe: 1},
      moves: ['fakeout', 'flareblitz'], baseAbility: 'intimidate', ability: 'intimidate', item: 'sitrusberry'};
    const request = {side: {id: 'p1', pokemon: [me]}, active: [{moves: [{id: 'fakeout', move: 'Fake Out', pp: 16, maxpp: 16, target: 'normal'}]}]};
    const p = buildState({request, tracker: t, side: 'p1', mode: 'cts', team}).sides[1].pokemon.find(x => x.active === 0);
    return [p.hpPercent, !!p.hpExact];
  };
  assert.deepStrictEqual(['50/100y', '50/100g', '20/100r', '20/100y', '49/100y'].map(of),
    [[50, true], [50, false], [20, true], [20, false], [49, false]]);
});
