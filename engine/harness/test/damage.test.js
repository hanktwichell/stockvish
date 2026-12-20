'use strict';
// The inference's damage model against Showdown: every damage likelihood it evaluates for the opponent's TRUE set
// (item, ability, stat spread) must give the damage Showdown dealt. A miss is a calc or modelling error: the calc's
// Champions mechanics missing Assault Vest, Choice Band / Specs, Transistor (fixed in lib/calc.js), Fairy Aura from
// a Mega Floette on the field, a type changed by Protean (fixed in infer.js). DAMAGE_GAMES=n plays n games per team
// directory (default 8); 150 per directory gave 0 misses in about 4000 checks.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const {runBattle} = require('../battle');
const {heuristicPlayer, randomPlayer} = require('../players');
const {loadTeams} = require('../lib/teams');
const {Inference} = require('../infer');
const {Teams, toID, dex} = require('../lib/sd');
const {parseInputLog} = require('../lib/replay');
const C = require('../lib/calc');

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const baseOf = sp => {
  const s = dex.species.get(sp);
  return toID(s.battleOnly ? [].concat(s.battleOnly)[0] : s.baseSpecies);
};

/** Damage checks of one side's inference against the opponent's true sets: [{key, hit, line}]. */
function audit(game, side) {
  const pl = parseInputLog(game.inputLog).players;
  const opp = Teams.unpack(pl[side === 'p1' ? 'p2' : 'p1'].team);
  const groups = new Map();
  let line = -1;
  const inf = new Inference({side, team: Teams.unpack(pl[side].team), debug: d => {
    const b = inf.byName.get(d.mon);
    if (!b) return;
    const truth = opp.find(s => baseOf(s.species) === baseOf(b.variants[0].species));
    if (!truth) return;
    const s = d.spread;
    const mon = inf.tracker.sides[inf.foe].mons.find(m => m.name === d.mon);
    if (toID(s.nature) !== toID(truth.nature) || !STATS.every(k => (s.sp[k] || 0) === ((truth.evs || {})[k] || 0))) return;
    if (!(mon && mon.itemKnown) && d.p.item !== toID(truth.item)) return;
    if (d.p.ability !== toID(truth.ability)) return;
    const key = `${line}|${d.dir}|${d.mon}|${d.move}`;
    const hit = d.dir === 'theirs' ? d.rs.some(r => (d.killed || d.endured ? r >= d.dmg : r === d.dmg)) : d.hit > 0;
    const g = groups.get(key) || {key, hit: false, line, d};
    g.hit = g.hit || hit;
    groups.set(key, g);
  }});
  const lines = side === 'p1' ? game.p1Log : game.p2Log;
  lines.forEach((l, i) => { line = i; inf.feed(l); });
  return [...groups.values()].map(g => ({...g, context: lines.slice(Math.max(0, g.line - 3), g.line + 1)}));
}

test('lib/calc.js patches the Champions calc (Assault Vest, Choice Band / Specs, Transistor)', () => {
  assert.strictEqual(C.CALC_PATCH_STATE, 'patched');
  const def = C.mkPokemon({species: 'Kingambit', nature: 'Adamant', sp: {hp: 32, atk: 32, spd: 2}, ability: 'defiant'});
  const av = C.mkPokemon({species: 'Kingambit', nature: 'Adamant', sp: {hp: 32, atk: 32, spd: 2}, ability: 'defiant',
    item: 'assaultvest'});
  const eleki = item => C.mkPokemon({species: 'Regieleki', nature: 'Timid', sp: {}, ability: 'transistor', item});
  const max = (a, d) => Math.max(...C.rolls(a, d, C.mkMove('Volt Switch'), C.mkField({})));
  // Showdown: Regieleki (0 SP, Timid, Transistor) Volt Switch left this Kingambit (207 HP) at 68%, 65 or 66 damage;
  // the unpatched calc said 45-54
  assert.ok(C.rolls(eleki(), def, C.mkMove('Volt Switch'), C.mkField({})).some(r => r === 65 || r === 66));
  assert.ok(max(eleki('choicespecs'), def) > max(eleki(), def) * 1.4);
  assert.ok(max(eleki(), av) < max(eleki(), def) * 0.7);
  // types changed in battle survive the calc's clone(); a single type is not merged into the species' two
  const gren = C.mkPokemon({species: 'Greninja', nature: 'Timid', sp: {}, ability: 'noability', types: ['Dark']});
  assert.deepStrictEqual(gren.clone().types, ['Dark']);
});

for (const dir of ['real', 'generated', 'sample']) {
  test(`damage evidence for the true sets matches Showdown (teams/${dir})`, async () => {
    const teams = loadTeams(path.join(__dirname, '..', '..', 'teams', dir));
    if (teams.length < 2) return;
    const n = +(process.env.DAMAGE_GAMES || 8);
    let checks = 0;
    const misses = [];
    for (let g = 0; g < n; g++) {
      const game = await runBattle({seed: 9100 + g, keepLog: true,
        p1: {name: 'a', team: teams[(7 * g) % teams.length].sets, player: heuristicPlayer()},
        p2: {name: 'b', team: teams[(7 * g + 3) % teams.length].sets, player: g % 4 ? heuristicPlayer() : randomPlayer()}});
      for (const side of ['p1', 'p2']) {
        for (const r of audit(game, side)) {
          checks++;
          if (!r.hit) {
            const d = r.d;
            misses.push(`game ${9100 + g} ${side} ${r.key}: ` + (d.dir === 'theirs' ? `rolls ${d.rs.join(',')} dmg ${d.dmg}` :
              `rolls ${d.rs.join(',')} hp ${d.lo}-${d.hi}/${d.maxhp} ${d.before}% -> ${d.after}%`) +
              `\n  ${r.context.filter(x => x && x !== '|').join('\n  ')}`);
          }
        }
      }
    }
    assert.ok(checks > n * 2, `damage checks made (${checks})`);
    assert.deepStrictEqual(misses, []);
  });
}

module.exports = {audit};
