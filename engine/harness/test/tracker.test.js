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
      if (m.slot !== null) eq(`${who} lastmove`, m.lastMove, p.lastMove ? p.lastMove.id : '');
      eq(`${who} moves used`, [...m.movesUsed].sort().join(), p.moveSlots.filter(x => x.used).map(x => x.id).sort().join());
      const stall = p.volatiles.stall;
      // Unburden is on (the engine doubles its Speed for `itemlost`)
      if (toID(p.ability) === 'unburden' && !p.item) {
        eq(`${who} itemlost`, tracker.volatileStrings(m).includes('itemlost'), !!p.volatiles.unburden);
      }
      // Showdown caps its counter at 3^6 (1/729); Wide/Quick Guard can push consecutive uses past 6
      eq(`${who} protect_count`, Math.min(6, m.protectCount + (m.protectedThisTurn ? 1 : 0)),
        stall ? Math.round(Math.log(stall.counter) / Math.log(3)) : 0);
      if (p.status === 'slp') eq(`${who} sleep turns`, m.statusTurns, p.statusState.startTime - p.statusState.time);
      if (p.status === 'frz' && p.statusState.time !== undefined) eq(`${who} freeze turns`, m.statusTurns, 3 - p.statusState.time);
      eq(`${who} times attacked`, m.timesAttacked, p.timesAttacked);
      const as = p.volatiles.allyswitch;
      eq(`${who} allyswitch_count`, Math.min(6, m.allySwitchCount + (m.allySwitchedThisTurn ? 1 : 0)),
        as ? Math.round(Math.log(as.counter) / Math.log(3)) : 0);
      if (p.status === 'tox') eq(`${who} toxic stage`, m.statusTurns, p.statusState.stage || 0);
      for (const v of ['taunt', 'encore', 'yawn']) {
        eq(`${who} ${v}`, m.volatiles[v] ? m.volatiles[v].turns : 0, p.volatiles[v] ? p.volatiles[v].duration : 0);
      }
      // (Showdown drops the lock of an item given away only at the next turn's start)
      if (p.volatiles.choicelock && side.id === sideId && /^choice/.test(p.item)) eq(`${who} choicelock`, m.choiceLock, p.volatiles.choicelock.move);
      if (/^choice/.test(p.item) && !p.volatiles.choicelock && m.lastMove && m.itemKnown) eq(`${who} new item`, m.itemIsNew, true);
      const ls = p.volatiles.leechseed, src = ls && ls.sourceSlot;   // 'p2a'
      eq(`${who} leechseed`, tracker.volatileStrings(m).find(x => x.startsWith('leechseed')),
        ls ? `leechseed:${src.charCodeAt(2) - 97}${src.slice(0, 2) === side.id ? ':ally' : ''}` : undefined);
      for (const k of ['glaiverush', 'destinybond', 'curse']) eq(`${who} ${k}`, !!m.volatiles[k], !!p.volatiles[k]);
      const pt = p.volatiles.partiallytrapped, mt = m.volatiles.partiallytrapped;
      eq(`${who} bound`, !!mt, !!pt);
      if (pt && mt) {
        if (![mt.turns, mt.turns + 1].includes(pt.duration)) errs.push(`t${turn} ${who} bound turns: ${mt.turns} vs ${pt.duration}`);
        if (pt.source.isActive && pt.source.side !== side) eq(`${who} bound by`, mt.slot, pt.source.position);
      }
      if (p.volatiles.perishsong) {
        eq(`${who} perish`, m.volatiles.perishsong ? m.volatiles.perishsong.turns : 0, p.volatiles.perishsong.duration);
      }
      if (p.volatiles.substitute) eq(`${who} substitute`, !!m.volatiles.substitute, true);
      if (p.volatiles.confusion) eq(`${who} confusion`, !!m.volatiles.confusion, true);
      eq(`${who} commanding`, !!m.volatiles.commanding, !!p.volatiles.commanding);
      eq(`${who} commanded`, !!m.volatiles.commanded, !!p.volatiles.commanded);
      if (!tracker.midTurn) {
        // locks: charge turn, recharge, Outrage-style rampage (updated at the residual, so not mid-turn)
        const mv = v => (v ? v.move : '');
        eq(`${who} twoturnmove`, mv(m.volatiles.twoturnmove), mv(p.volatiles.twoturnmove));
        eq(`${who} mustrecharge`, !!m.volatiles.mustrecharge, !!p.volatiles.mustrecharge);
        // a rampage the tracker marks 'maybe' (fatigue confusion possibly blocked silently) may have ended
        const lk = m.volatiles.lockedmove;
        if (!(lk && lk.maybe && !p.volatiles.lockedmove)) {
          eq(`${who} lockedmove`, mv(lk), mv(p.volatiles.lockedmove));
        }
      }
    }
    // reveals are consistent with the truth
    for (const m of ts.mons) {
      const p = side.pokemon.find(x => x.name === m.name);
      if (!p) { errs.push(`${side.id} ${m.name}: unknown mon`); continue; }
      const real = p.baseMoveSlots.map(s => s.id);
      for (const mv of m.moves) if (!real.includes(mv)) errs.push(`${side.id} ${m.name}: move ${mv} not in set`);
      if (m.firstItem) eq(`${side.id} ${m.name} first item`, m.firstItem, toID(p.set.item));
      if (m.itemKnown) eq(`${side.id} ${m.name} item`, m.item, p.item);
      if (m.baseAbility) eq(`${side.id} ${m.name} ability`, m.baseAbility, toID(p.set.ability));
    }
  }
  return errs;
}

const sampleTeams = g => [teams[(2 * g) % teams.length].sets, teams[(2 * g + 1) % teams.length].sets];

async function check(games, makeP1, makeP2, seed0, teamsFor = sampleTeams) {
  const all = [];
  for (let g = 0; g < games; g++) {
    const [t1, t2] = teamsFor(g);
    const res = await runBattle({seed: seed0 + g, p1: {name: 'a', team: t1, player: makeP1()},
      p2: {name: 'b', team: t2, player: makeP2()}});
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
        tracker.applyRequest(request);   // as buildState does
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

// The sample teams have charge moves (Electro Shot, Solar Beam, Phantom Force) but no rampage or recharge moves.
const {Teams: SDTeams} = require('../lib/sd');
const LOCK_TEAMS = [`Dragonite @ Sitrus Berry
Ability: Inner Focus
EVs: 32 HP / 32 Atk / 2 Spe
Adamant Nature
- Outrage
- Hyper Beam
- Protect
- Substitute

Garchomp @ Life Orb
Ability: Rough Skin
EVs: 2 HP / 32 Atk / 32 Spe
Jolly Nature
- Outrage
- Giga Impact
- Protect
- Earthquake

Arcanine @ Leftovers
Ability: Intimidate
EVs: 32 HP / 32 Atk / 2 Spe
Adamant Nature
- Raging Fury
- Thrash
- Protect
- Snarl

Lilligant @ Focus Sash
Ability: Own Tempo
EVs: 2 HP / 32 SpA / 32 Spe
Timid Nature
- Petal Dance
- Sleep Powder
- Protect
- Hyper Beam

Snorlax @ Chesto Berry
Ability: Thick Fat
EVs: 32 HP / 32 Atk / 2 Def
Brave Nature
- Giga Impact
- Rest
- Outrage
- Protect

Tyranitar @ Chople Berry
Ability: Sand Stream
EVs: 32 HP / 32 Atk / 2 Def
Adamant Nature
- Thrash
- Rock Slide
- Protect
- Hyper Beam`, `Gengar @ Focus Sash
Ability: Cursed Body
EVs: 2 HP / 32 SpA / 32 Spe
Timid Nature
- Shadow Ball
- Substitute
- Protect
- Will-O-Wisp

Clefable @ Leftovers
Ability: Magic Guard
EVs: 32 HP / 32 Def / 2 SpA
Bold Nature
- Moonblast
- Follow Me
- Protect
- Thunder Wave

Dragonite @ Lum Berry
Ability: Multiscale
EVs: 32 HP / 32 Atk / 2 Spe
Adamant Nature
- Outrage
- Extreme Speed
- Protect
- Giga Impact

Amoonguss @ Rocky Helmet
Ability: Regenerator
EVs: 32 HP / 32 Def / 2 SpD
Bold Nature
- Spore
- Rage Powder
- Protect
- Pollen Puff

Tauros-Paldea-Blaze @ Charcoal
Ability: Intimidate
EVs: 2 HP / 32 Atk / 32 Spe
Jolly Nature
- Raging Fury
- Thrash
- Protect
- Close Combat

Sylveon @ Throat Spray
Ability: Pixilate
EVs: 32 HP / 32 SpA / 2 Def
Modest Nature
- Hyper Voice
- Hyper Beam
- Protect
- Quick Attack`].map(t => SDTeams.import(t));

test('tracker follows rampage, recharge and charge locks', async () => {
  const errs = [...await check(24, randomPlayer, randomPlayer, 3000, g => g % 2 ? LOCK_TEAMS : [...LOCK_TEAMS].reverse()),
    ...await check(12, heuristicPlayer, randomPlayer, 3100, () => LOCK_TEAMS)];
  assert.deepStrictEqual(errs.slice(0, 20), []);
});

module.exports = {compare, check};

test('tracker swaps abilities on Skill Swap and Wandering Spirit lines', () => {
  const {Teams} = require('../lib/sd');
  const team = Teams.import('Incineroar @ Sitrus Berry\nAbility: Intimidate\nLevel: 50\n- Fake Out\n- Flare Blitz\n');
  const t = makeTracker('p1', {team, mode: 'ots'});
  t.feedAll([
    '|switch|p1a: Incineroar|Incineroar, L50, F|100/100',
    '|switch|p2a: Runerigus|Runerigus, L50, F|100/100',
    '|switch|p2b: Indeedee|Indeedee-F, L50, F|100/100',
    // Wandering Spirit: |-activate|ATTACKER|Skill Swap|HOLDER'S|ATTACKER'S|[of] HOLDER
    '|-activate|p1a: Incineroar|Skill Swap|Wandering Spirit|Intimidate|[of] p2a: Runerigus',
  ]);
  const inc = t.sides.p1.mons.find(m => m.name === 'Incineroar');
  const rune = t.sides.p2.mons.find(m => m.name === 'Runerigus');
  assert.strictEqual(inc.ability, 'wanderingspirit');
  assert.strictEqual(rune.ability, 'intimidate');
  assert.strictEqual(rune.baseAbility, 'wanderingspirit');
  // between allies the names are hidden: the tracked abilities trade places
  t.feed('|-activate|p2b: Indeedee|Skill Swap|||[of] p2a: Runerigus');
  const ind = t.sides.p2.mons.find(m => m.name === 'Indeedee');
  assert.strictEqual(ind.ability, 'intimidate');
  assert.strictEqual(rune.ability, null);
});

// Counters and lengths a decision depends on and the log only implies: Ally Switch repeats, freeze turns, hits taken (Rage
// Fist), items swapped by Trick, and weather and screens that last 8 turns with an item closed sheets hide.
const set = (name, item, ability, moves) => `${name} @ ${item}\nAbility: ${ability}\nEVs: 32 HP / 2 Def / 32 SpD\nCalm Nature\n${moves.map(m => `- ${m}`).join('\n')}`;
const HIDDEN_TEAMS = [[
  set('Pelipper', 'Damp Rock', 'Drizzle', ['Ice Beam', 'Protect', 'Roost', 'Weather Ball']),
  set('Grimmsnarl', 'Light Clay', 'Prankster', ['Reflect', 'Light Screen', 'Trick', 'Spirit Break']),
  set('Farigiraf', 'Sitrus Berry', 'Armor Tail', ['Ally Switch', 'Trick Room', 'Protect', 'Psychic']),
  set('Annihilape', 'Leftovers', 'Defiant', ['Rage Fist', 'Protect', 'Bulk Up', 'Drain Punch']),
], [
  set('Ninetales-Alola', 'Icy Rock', 'Snow Warning', ['Aurora Veil', 'Blizzard', 'Protect', 'Freeze-Dry']),
  set('Indeedee-F', 'Choice Scarf', 'Psychic Surge', ['Ally Switch', 'Trick', 'Follow Me', 'Psychic']),
  set('Pelipper', 'Focus Sash', 'Drizzle', ['Ice Beam', 'Protect', 'Roost', 'Hurricane']),
  set('Dragapult', 'Mental Herb', 'Clear Body', ['Dragon Darts', 'Light Screen', 'Reflect', 'Protect']),
]].map(t => SDTeams.import(t.join('\n\n')));

test('tracker counts Ally Switch repeats, freeze turns, hits taken and swapped items', async () => {
  const errs = await check(40, randomPlayer, randomPlayer, 7100, () => HIDDEN_TEAMS);
  assert.deepStrictEqual(errs.slice(0, 20), []);
});

// Commander: a Tatsugiri is inside its Dondozo until the Dondozo is gone, fainted or switched out (the turn the
// Tatsugiri came in: once it is inside, neither can leave).
const COMMANDER_TEAM = SDTeams.import([
  set('Dondozo', 'Leftovers', 'Unaware', ['Order Up', 'Wave Crash', 'Protect', 'Earthquake']),
  set('Tatsugiri', 'Sitrus Berry', 'Commander', ['Muddy Water', 'Draco Meteor', 'Protect', 'Icy Wind']),
  set('Farigiraf', 'Mental Herb', 'Armor Tail', ['Ally Switch', 'Trick Room', 'Protect', 'Psychic']),
  set('Pelipper', 'Focus Sash', 'Drizzle', ['Ice Beam', 'Protect', 'Roost', 'Hurricane']),
].join('\n\n'));

test('tracker ends Commander when the Dondozo faints or switches out', async () => {
  const errs = await check(60, randomPlayer, randomPlayer, 7600, () => [COMMANDER_TEAM, COMMANDER_TEAM]);
  assert.deepStrictEqual(errs.slice(0, 20), []);
});

test('closed sheets: a hidden rock or Light Clay adds its 3 turns where a guess holds it, and shows after five', async () => {
  const {parseInputLog} = require('../lib/replay');
  const {buildState} = require('../state');
  const seen = {maybe: 0, long: 0, short: 0};
  for (let g = 0; g < 40; g++) {
    const res = await runBattle({seed: 7300 + g, p1: {name: 'a', team: HIDDEN_TEAMS[0], player: randomPlayer()},
      p2: {name: 'b', team: HIDDEN_TEAMS[1], player: randomPlayer()}});
    const {players} = parseInputLog(res.inputLog);
    for (const [us, foe] of [['p1', 'p2'], ['p2', 'p1']]) {
      const team = SDTeams.unpack(players[us].team);
      const tracker = makeTracker(us, {team, mode: 'cts'});
      let fed = 0;
      replay(res.inputLog, (battle, side, request, logs) => {
        for (const lines = logs.get(us); fed < lines.length; fed++) tracker.feed(lines[fed]);
        if (side !== us || request.teamPreview || request.forceSwitch) return;
        const st = buildState({request, tracker, side: us, mode: 'cts', team, format: 'gen9championsvgc2026regmd'});
        if (!st) return;
        const fi = foe === 'p1' ? 0 : 1;
        const foeSide = battle.sides[fi];
        const look = (name, shown, real) => {
          const by = st.setters && st.setters[name];
          if (!shown && !real) return;
          if (!by) { assert.equal(shown, real, `${name}, game ${g} turn ${battle.turn}`); if (real > 0) seen.long++; return; }
          assert.equal(by[0], fi);
          const p = foeSide.pokemon.find(x => toID(x.set.species) === toID(st.sides[fi].pokemon[by[1]].baseSpecies));
          const item = {weather: {raindance: 'damprock', snowscape: 'icyrock'}[battle.field.weather === 'snow' ? 'snowscape' : battle.field.weather], terrain: 'terrainextender'}[name] || 'lightclay';
          const held = toID(p.set.item) === item;
          seen[held ? 'maybe' : 'short']++;
          assert.equal(shown + (held ? 3 : 0), real, `${name} by ${p.name}, game ${g} turn ${battle.turn}`);
        };
        look('weather', battle.field.weather ? st.field.weatherTurns : 0, battle.field.weather ? battle.field.weatherState.duration : 0);
        look('terrain', battle.field.terrain ? st.field.terrainTurns : 0, battle.field.terrain ? battle.field.terrainState.duration : 0);
        for (const k of ['reflect', 'lightscreen', 'auroraveil']) look(k, st.sides[fi].conditions[k], foeSide.sideConditions[k] ? foeSide.sideConditions[k].duration : 0);
      });
    }
  }
  assert.ok(seen.maybe > 20 && seen.long > 20 && seen.short > 20, JSON.stringify(seen));
});

test('a player who leaves the room keeps their name', () => {
  const {Tracker} = require('../tracker');
  const t = new Tracker({perspective: null});
  for (const l of ['|player|p1|Ann|1|', '|player|p2|Bob|2|', '|player|p1|', '|player|p2||']) t.feed(l);
  assert.deepStrictEqual([t.sides.p1.name, t.sides.p2.name], ['Ann', 'Bob']);
});

test('a disguised Zoroark and the Pokémon it looks like stay apart when both are out', () => {
  const mon = (name, details, hp, ability) => ({ident: `p2: ${name}`, details, condition: hp, baseAbility: ability, ability, moves: [], stats: {}});
  const request = {side: {id: 'p2', pokemon: [mon('Zoroark', 'Zoroark-Hisui, L50, M', '132/132', 'illusion'),
    mon('Whimsicott', 'Whimsicott, L50, M', '137/137', 'prankster'), mon('Regidrago', 'Regidrago, L50', '277/277', 'dragonsmaw')]}};
  const log = hp => ['|poke|p2|Zoroark-Hisui, L50, M|', '|poke|p2|Whimsicott, L50, M|', '|poke|p2|Regidrago, L50|',
    `|switch|p2a: Regidrago|Regidrago, L50|${hp(132)}`, `|switch|p2b: Whimsicott|Whimsicott, L50, M|${hp(137)}`, '|turn|1',
    '|move|p2a: Regidrago|Flamethrower|p1b: Kingambit', '|upkeep', '|turn|2', `|switch|p2b: Regidrago|Regidrago, L50|${hp(277)}`,
    '|move|p2b: Regidrago|Dragon Pulse|p1a: Kingambit', '|move|p2a: Regidrago|Protect|p2a: Regidrago', '|-singleturn|p2a: Regidrago|Protect', '|upkeep', '|turn|3'];
  const {Tracker} = require('../tracker');
  const sees = {p2: new Tracker({perspective: 'p2'}), p1: new Tracker({perspective: 'p1'})};
  sees.p2.applyRequest(request);
  sees.p2.feedAll(log(m => `${m}/${m}`)); sees.p1.feedAll(log(() => '100/100'));
  for (const [who, t] of Object.entries(sees)) {
    const [a, b] = t.sides.p2.active;
    assert.deepStrictEqual([a.name, b.name], ['Zoroark', 'Regidrago'], who);
    assert.deepStrictEqual([a.moves, a.lastMove, a.protectCount], [['flamethrower', 'protect'], 'protect', 1], who);
    assert.deepStrictEqual([b.moves, b.lastMove, b.protectCount], [['dragonpulse'], 'dragonpulse', 0], who);
    t.feedAll(['|replace|p2a: Zoroark|Zoroark-Hisui, L50, M', '|move|p2a: Zoroark|Bitter Malice|p1a: Kingambit']);
    assert.deepStrictEqual([t.sides.p2.active[0], a.lastMove, t.sides.p2.mons.length], [a, 'bittermalice', 3], who);
  }
});

const SEED_TEAM = `Whimsicott @ Leftovers
Ability: Prankster
EVs: 32 HP / 32 Def / 2 SpD
Bold Nature
- Leech Seed
- U-turn
- Substitute
- Protect

Venusaur @ Sitrus Berry
Ability: Overgrow
EVs: 32 HP / 32 Def / 2 SpD
Bold Nature
- Leech Seed
- Sludge Bomb
- Protect
- Amnesia

Espeon @ Lum Berry
Ability: Magic Bounce
EVs: 32 HP / 32 Def / 2 SpD
Bold Nature
- Baton Pass
- Substitute
- Psychic
- Protect

Hatterene @ Focus Sash
Ability: Magic Bounce
EVs: 32 HP / 32 Def / 2 SpD
Bold Nature
- Psychic
- Protect
- Calm Mind
- Dazzling Gleam

Trevenant @ Mental Herb
Ability: Natural Cure
EVs: 32 HP / 32 Def / 2 SpD
Bold Nature
- Leech Seed
- Protect
- Will-O-Wisp
- Horn Leech

Meganium @ White Herb
Ability: Overgrow
EVs: 32 HP / 32 Def / 2 SpD
Bold Nature
- Leech Seed
- Protect
- Light Screen
- Petal Dance`;

test('Leech Seed and the slot it was planted from (U-turn, Baton Pass, Magic Bounce)', async () => {
  const errs = await check(24, randomPlayer, randomPlayer, 4000, () => [SDTeams.import(SEED_TEAM), SDTeams.import(SEED_TEAM)]);
  assert.deepStrictEqual(errs.slice(0, 20), []);
});

const BIND_TEAM = `Baxcalibur @ Leftovers
Ability: Thermal Exchange
EVs: 32 HP / 32 Def / 2 SpD
Bold Nature
- Glaive Rush
- Protect
- Ice Shard
- Substitute

Gengar @ Focus Sash
Ability: Cursed Body
EVs: 32 HP / 32 Def / 2 SpD
Bold Nature
- Destiny Bond
- Curse
- Protect
- Shadow Ball

Politoed @ Sitrus Berry
Ability: Drizzle
EVs: 32 HP / 32 Def / 2 SpD
Bold Nature
- Whirlpool
- Protect
- Perish Song
- Ice Beam

Houndoom @ Lum Berry
Ability: Flash Fire
EVs: 32 HP / 32 Def / 2 SpD
Bold Nature
- Fire Spin
- Destiny Bond
- Protect
- Snarl`;

test('Glaive Rush, Destiny Bond, Curse and binding moves', async () => {
  const errs = await check(40, randomPlayer, randomPlayer, 4500, () => [SDTeams.import(BIND_TEAM), SDTeams.import(BIND_TEAM)]);
  assert.deepStrictEqual(errs.slice(0, 20), []);
});
