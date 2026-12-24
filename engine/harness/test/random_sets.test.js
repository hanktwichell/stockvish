'use strict';
// Random Doubles: the state an engine gets, against the truth of games between generated teams.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const test = require('node:test');
const assert = require('node:assert');
const {runBattle} = require('../battle');
const {heuristicPlayer, randomPlayer} = require('../players');
const {StateBuilder} = require('../state');
const {setsFor, unseen, fits, ownPoints, setSpecies, generatorId, tableId} = require('../random_sets');
const {Teams, dex, toID} = require('../lib/sd');

const FORMAT = 'gen9championsrandomdoublesbattle';
const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
// against another version of Showdown's generator than the table's, the sets differ: nothing to check
const skip = generatorId() !== tableId() && 'data/random_doubles.json is from another version of Showdown (tools/random_sets.js)';
const gen = Teams.getGenerator(FORMAT, [9, 9, 9, 9]);

test('a set the generator deals is always among the sets listed for its species and level', {skip}, () => {
  for (let i = 0; i < 300; i++) {
    for (const s of gen.getTeam()) {
      const seen = {item: toID(s.item), ability: toID(s.ability), moves: s.moves.slice(0, 2).map(toID)};
      const list = setsFor(s.species, s.level, seen);
      assert.ok(list.some(x => x.item === seen.item && x.ability === seen.ability && s.moves.every(m => x.moves.includes(toID(m)))), s.species);
      assert.ok(Math.abs(list.reduce((a, x) => a + x.w, 0) - 1) < 1e-9);
    }
  }
});

test('the guesses at the rest of a team are teams the generator could deal', () => {
  const seen = [{species: 'Pinsir-Mega', level: 48}, {species: 'Milotic', level: 50}];
  for (const g of unseen(seen, 6, 50)) {
    assert.strictEqual(g.length, 4);
    assert.ok(fits([...seen.map(x => setSpecies(x.species)), ...g.map(x => x.species)]));
    assert.ok(g.every(x => !dex.items.get(x.item).megaStone));   // the Mega is out already
  }
  assert.strictEqual(unseen(seen, 2).length, 0);
});

test('states of random games: our stats exact, their true set possible, nobody counted twice', {skip}, async () => {
  let ditto;
  while (!ditto) ditto = gen.getTeam().find(s => s.species === 'Ditto');
  let states = 0, reads = 0, kept = 0, copies = 0, copied = 0;
  for (let g = 0; g < 12; g++) {
    const teams = [gen.getTeam(), gen.getTeam()];
    if (g < 4) teams[g % 2][0] = {...ditto, evs: {...ditto.evs}};   // a Ditto leads some of them
    const mk = () => {
      const p = g % 2 ? heuristicPlayer() : randomPlayer();
      const choose = p.choose || p;
      return {name: 'spy', choose(req, ctx) {
        assert.deepStrictEqual([ctx.team, ctx.oppSheet], [[], []]);   // a player of a random game is told neither
        ctx.memo.spy ||= new StateBuilder(ctx, 'ots');
        const st = ctx.memo.spy.build(req);
        states++;
        assert.ok(st.cts);
        assert.strictEqual(st.teamSize, 6);
        const me = ctx.battle.sides[ctx.sideIndex], foe = ctx.battle.sides[1 - ctx.sideIndex];
        st.sides[ctx.sideIndex].pokemon.forEach((p, i) => {
          const m = me.pokemon[i];
          assert.strictEqual(p.level, m.level);
          const base = dex.species.get(m.set.species).baseStats;
          for (const k of STATS) {
            const at = x => Math.floor((2 * base[k] + 31 + Math.max(2 * x - 1, 0)) * m.level / 100);
            assert.strictEqual(at(p.sp[k]), at(m.set.evs[k]), `${m.set.species} ${k}`);
          }
          if (m.isActive && !m.fainted && !m.transformed) assert.strictEqual(p.species, m.species.isCosmeticForme ? toID(m.species.baseSpecies) : m.species.id);
          if (!m.isActive || m.fainted || !m.transformed) return assert.strictEqual(p.transform, undefined);
          copies++;
          assert.strictEqual(p.transform.species, m.species.id);
          assert.deepStrictEqual(p.boosts, Object.fromEntries(Object.keys(p.boosts).map(k => [k, m.boosts[k]])));
          if (p.transform.moves) { copied++; assert.deepStrictEqual(p.transform.moves, m.moves); }
        });
        const them = st.sides[1 - ctx.sideIndex];
        const known = them.pokemon.length + ((them.unseen || [[]])[0] || []).length;
        if (!foe.pokemon.some(m => m.baseAbility === 'illusion')) assert.strictEqual(known, 6);
        for (const p of them.pokemon) {
          const m = foe.pokemon.find(x => setSpecies(x.set.species) === setSpecies(p.species));
          if (!m || m.baseAbility === 'illusion') continue;
          reads++;
          if (m.isActive && !m.fainted && m.transformed) assert.strictEqual(p.transform.species, m.species.id);
          const has = p.sets.some(s => s.item === toID(m.set.item) && m.set.moves.every(v => s.moves.includes(toID(v))));
          if (has) kept++;
          assert.ok(p.sets.length > 0);
        }
        return choose.call(p, req, ctx);
      }};
    };
    await runBattle({seed: 70 + g, format: FORMAT, p1: {name: 'a', team: teams[0], player: mk()}, p2: {name: 'b', team: teams[1], player: mk()}});
  }
  assert.ok(states > 200 && reads > 500, `${states} states, ${reads} foes`);
  assert.ok(copies > 5 && copied > 3, `${copies} states with our Ditto transformed`);
  assert.ok(kept / reads > 0.99, `the true set stayed possible in ${kept} of ${reads}`);
  assert.strictEqual(ownPoints('Milotic', 50, null, null).hp, 11);
});

test('every name the generator deals is one the engine knows, on our side and on theirs', {skip}, async t => {
  const exe = [process.env.VGC_ENGINE, path.join(__dirname, '..', '..', 'target', 'release', 'engine')].find(f => f && fs.existsSync(f));
  if (!exe) return t.skip('no engine built');
  const sets = new Map();
  for (let i = 0; i < 6000; i++) for (const s of gen.getTeam()) sets.set(s.species, s);
  assert.ok(sets.size > 320, `${sets.size} names`);
  const all = [...sets.values()], states = [];
  // each name leads once: the first turn's state from both sides
  for (let i = 0; i < all.length; i += 4) {
    const four = [0, 1, 2, 3].map(k => all[(i + k) % all.length]);
    const spy = {name: 'spy', choose(req, ctx) {
      const st = new StateBuilder(ctx, 'cts').build(req);
      states.push([ctx.battle.sides[ctx.sideIndex].active.map(m => m.set.species).join(' + '), st]);
      return 'default';
    }};
    // (a species twice on the two sides is fine; on one side the format's validator isn't asked)
    await runBattle({seed: i, format: FORMAT, maxTurns: 1, p1: {name: 'a', team: four.slice(0, 2), player: spy}, p2: {name: 'b', team: four.slice(2), player: spy}});
  }
  const text = states.map(([, st]) => `position ${JSON.stringify(st)}\nisready\n`).join('') + 'quit\n';
  const answers = execFileSync(exe, {input: text, encoding: 'utf8', maxBuffer: 1 << 28}).split('readyok\n').slice(0, -1);
  assert.strictEqual(answers.length, states.length);
  answers.forEach((a, i) => assert.ok(!/error/.test(a), `${states[i][0]}: ${a}`));
});
