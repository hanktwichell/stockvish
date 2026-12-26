'use strict';
// CTS inference against the truth of self-played games: reveals become certain, sets are well formed, evidence
// never rules out the true item / ability / spread (each bug found so far cut the truth by 100x or more), and the
// posterior beats the usage prior on average.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const {runBattle} = require('../battle');
const {heuristicPlayer, randomPlayer} = require('../players');
const {loadTeams} = require('../lib/teams');
const {toID} = require('../lib/sd');
const {Inference, runOnGame} = require('../infer');

const teams = loadTeams(path.join(__dirname, '..', '..', 'teams', 'sample'));
const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const spreadKey = (nature, sp = {}) => `${toID(nature)}:${STATS.map(k => sp[k] || 0).join('/')}`;

function baseOf(species) {
  const {dex} = require('../lib/sd');
  const s = dex.species.get(species);
  return toID(s.battleOnly ? [].concat(s.battleOnly)[0] : s.name);
}

async function games(n, seed0, mk) {
  const out = [];
  for (let g = 0; g < n; g++) {
    const t1 = teams[(seed0 + 2 * g) % teams.length].sets;
    const t2 = teams[(seed0 + 2 * g + 1) % teams.length].sets;
    out.push(await runBattle({seed: seed0 + g, keepLog: true, p1: {name: 'a', team: t1, player: mk(0)},
      p2: {name: 'b', team: t2, player: mk(1)}}));
  }
  return out;
}

function check(game, side, acc) {
  const {inf, out, oppTeam} = runOnGame(game, side);
  assert.ok(out, 'beliefs after team preview');
  // the prior: a fresh belief fed only up to team preview
  const fresh = new Inference({side, team: []});
  for (const l of side === 'p1' ? game.p1Log : game.p2Log) { fresh.feed(l); if (fresh.beliefs) break; }
  const roster = inf.tracker.sideRoster(inf.foe);
  roster.forEach((r, idx) => {
    const o = out[idx];
    const b = inf.beliefs[idx];
    const b0 = fresh.beliefs[idx];
    if (!o || !b) return;
    // well-formed output
    const wsum = o.sets.reduce((a, s) => a + s.w, 0);
    assert.ok(o.sets.length >= 1 && o.sets.length <= 8, 'top-k sets');
    assert.ok(Math.abs(wsum - 1) < 0.01, `weights sum to 1 (${wsum})`);
    assert.ok(o.brought >= 0 && o.brought <= 1);
    const mon = r.mon;
    if (!mon || !mon.revealed) return;
    assert.strictEqual(o.brought, 1);
    for (const m of mon.moves) {
      assert.strictEqual(o.moveProbs[m], 1, `revealed move ${m}`);
      for (const s of o.sets) assert.ok(s.moves.includes(m), `set includes revealed ${m}`);
    }
    for (const s of o.sets) {
      assert.ok(s.moves.length <= 4);
      const tot = STATS.reduce((a, k) => a + s.sp[k], 0);
      assert.ok(tot <= 66 && STATS.every(k => s.sp[k] >= 0 && s.sp[k] <= 32), 'legal stat points');
    }
    if (mon.itemKnown && !b.tainted) {
      const orig = mon.item || mon.lostItem;
      assert.ok((o.itemProbs[orig] || 0) > 0.99, `revealed item ${orig}: ${JSON.stringify(o.itemProbs)}`);
    }
    if (mon.baseAbility) assert.ok((o.abilityProbs[mon.baseAbility] || 0) > 0.99, `revealed ability ${mon.baseAbility}`);
    const truth = oppTeam.find(s => baseOf(s.species) === baseOf(r.preview.species));
    if (!truth) return;
    // evidence never cuts the truth by more than 1000x against its prior
    const ratio = (field, key) => {
      const post = b.marginal(field).get(key) || 0;
      const prior = b0.marginal(field).get(key) || 0;
      return prior > 0 ? post / prior : null;
    };
    const tag = `${side} sees ${truth.species}`;
    const ri = ratio(p => p.item, toID(truth.item));
    if (ri !== null) assert.ok(ri > 1e-3, `${tag}: item ${truth.item} cut ${ri}`);
    const ra = ratio(p => p.ability, toID(truth.ability));
    if (ra !== null) assert.ok(ra > 1e-3, `${tag}: ability ${truth.ability} cut ${ra}`);
    const rs = ratio(p => { const s = b.spread(p); return spreadKey(s.nature, s.sp); }, spreadKey(truth.nature, truth.evs));
    if (rs !== null) assert.ok(rs > 1e-3, `${tag}: spread cut ${rs}`);
    if (!mon.itemKnown) {
      acc.post.push(b.marginal(p => p.item).get(toID(truth.item)) || 0);
      acc.prior.push(b0.marginal(p => p.item).get(toID(truth.item)) || 0);
    }
  });
}

test('inference is consistent with the truth of self-played games', async () => {
  const acc = {prior: [], post: []};
  const played = [
    ...await games(10, 300, () => heuristicPlayer()),
    ...await games(6, 900, i => (i ? heuristicPlayer() : randomPlayer())),
  ];
  for (const g of played) for (const side of ['p1', 'p2']) check(g, side, acc);
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(acc.post.length > 20, 'enough unrevealed items');
  assert.ok(mean(acc.post) > mean(acc.prior), `posterior ${mean(acc.post)} > prior ${mean(acc.prior)}`);
});

test('state.js puts the inferred sets on opponent pokemon', async () => {
  const {buildState, makeTracker} = require('../state');
  const {replay, parseInputLog} = require('../lib/replay');
  const {Teams} = require('../lib/sd');
  const [game] = await games(1, 42, () => heuristicPlayer());
  const {players} = parseInputLog(game.inputLog);
  const team = Teams.unpack(players.p1.team);
  const tracker = makeTracker('p1', {team, mode: 'cts'});
  const inf = new Inference({side: 'p1', team});
  let fed = 0;
  let states = 0;
  replay(game.inputLog, (battle, side, request, logs) => {
    const lines = logs.get('p1');
    for (; fed < lines.length; fed++) { tracker.feed(lines[fed]); inf.feed(lines[fed]); }
    if (side !== 'p1' || request.teamPreview) return;
    const st = buildState({request, tracker, side: 'p1', mode: 'cts', team, inference: inf.forState(tracker)});
    if (!st) return;
    const opp = st.sides[1 - st.side];
    for (const p of opp.pokemon) {
      assert.ok(Array.isArray(p.sets) && p.sets.length, `sets on ${p.species}`);
      assert.ok(p.moveProbs && p.itemProbs && p.abilityProbs);
      assert.ok(p.sets.every(s => s.species && s.nature && s.sp && s.item && s.ability));
    }
    states++;
  });
  assert.ok(states > 0);
});

test('a revealed item is certain even after evidence pushed it far down, and sets stay normalized', () => {
  const {Belief} = require('../infer');
  const b = new Belief('Incineroar', 'p2');
  const items = b.marginal(p => p.item);
  const victim = [...items.keys()].find(i => i === 'sitrusberry') || [...items.keys()][0];
  // evidence (e.g. a mis-modelled damage roll) against the true item, 1e-11 in two steps
  b.reweight(p => (p.item === victim ? 1e-6 : 1));
  b.reweight(p => (p.item === victim ? 1e-5 : 1));
  b.forceItem(victim);
  assert.ok(b.marginal(p => p.item).get(victim) > 0.999);
  const sets = b.topSets(8);
  assert.ok(sets.length > 0 && sets.every(s => s.item === victim), JSON.stringify(sets.map(s => s.item)));
  assert.ok(Math.abs(sets.reduce((a, s) => a + s.w, 0) - 1) < 0.01);
  // an adjustment that zeroes every particle still gives sets that sum to 1
  const z = b.topSets(8, () => 0);
  assert.ok(Math.abs(z.reduce((a, s) => a + s.w, 0) - 1) < 0.01, JSON.stringify(z.map(s => s.w)));
});

// Reg M-D newcomers have no usage data: the prior comes from agent 1's guessed sets (data/synth_sets.json). Real
// players will differ from the guess, so half of these sets get another item and spread.
function newcomerTeam(ids, flip) {
  const {dex} = require('../lib/sd');
  const synth = require('../../data/synth_sets.json');
  const spare = ['sitrusberry', 'leftovers', 'focussash', 'lumberry', 'choicescarf', 'rockyhelmet', 'assaultvest'];
  const used = new Set();
  return ids.map((id, i) => {
    const g = synth[id];
    const [nature, sps] = g.spread.split(':');
    const v = sps.split('/').map(Number);
    const evs = Object.fromEntries(STATS.map((k, j) => [k, v[j]]));
    let item = toID(g.item);
    if ((i + flip) % 2 || used.has(item)) {
      item = spare.find(x => !used.has(x));
      const from = evs.spe >= 16 ? 'spe' : evs.atk >= 16 ? 'atk' : 'spa';
      if (evs[from] >= 16) { evs[from] -= 16; evs.hp = Math.min(32, evs.hp + 16); }
    }
    used.add(item);
    return {name: '', species: dex.species.get(id).name, item, ability: g.ability, moves: g.moves, nature, evs,
      gender: '', level: 50};
  });
}

test('inference on Reg M-D newcomers (guessed-set priors) stays consistent with the truth', async () => {
  const A = newcomerTeam(['latios', 'heatran', 'terrakion', 'dondozo', 'tatsugiri', 'porygonz'], 0);
  const B = newcomerTeam(['lopunny', 'cobalion', 'flygon', 'registeel', 'grafaiai', 'latias'], 1);
  const acc = {prior: [], post: []};
  for (let g = 0; g < 8; g++) {
    const other = teams[g % teams.length].sets;
    const [t1, t2] = g % 4 === 0 ? [A, B] : g % 2 ? [A, other] : [other, B];
    const game = await runBattle({seed: 4400 + g, keepLog: true, p1: {name: 'a', team: t1, player: heuristicPlayer()},
      p2: {name: 'b', team: t2, player: g % 3 ? heuristicPlayer() : randomPlayer()}});
    for (const side of ['p1', 'p2']) check(game, side, acc);
  }
});

test('inference is consistent with the truth on real tournament teams (teams/real)', async () => {
  const real = loadTeams(path.join(__dirname, '..', '..', 'teams', 'real'));
  if (!real.length) return;
  const acc = {prior: [], post: []};
  const n = +(process.env.INFER_REAL_GAMES || 12);   // more for a sweep
  const errs = [];
  for (let g = 0; g < n; g++) {
    const game = await runBattle({seed: 7700 + g, keepLog: true,
      p1: {name: 'a', team: real[(5 * g) % real.length].sets, player: heuristicPlayer()},
      p2: {name: 'b', team: real[(5 * g + 2) % real.length].sets, player: g % 3 ? heuristicPlayer() : randomPlayer()}});
    for (const side of ['p1', 'p2']) {
      try { check(game, side, acc); } catch (e) { errs.push(`game ${7700 + g} ${e.message}`); }
    }
  }
  assert.deepStrictEqual(errs, []);
});

test('what a game said of a set is kept for the next one', () => {
  const {Belief, CARRY} = require('../infer');
  const six = ['Garchomp'];
  const speed = (b, p) => b.spread(p).sp.spe;
  const fast = b => b.particles.reduce((a, p) => a + (speed(b, p) >= 30 ? Math.exp(p.logw) : 0), 0);
  const make = () => new Belief(six[0], 'p2');
  const a = make(), before = fast(a);
  // a reveal is no evidence: it is kept as a fact
  a.reweight(p => (p.item === 'lifeorb' ? 0.5 : 1), p => p.item);
  assert.ok(!a.particles.some(p => p.ll));
  // it moved first twice, which a slow one does 1 time in 10
  a.counting = true;
  for (let i = 0; i < 2; i++) a.reweight(p => (speed(a, p) >= 30 ? 1 : 0.1), p => speed(a, p));
  a.counting = false;
  const ev = JSON.parse(JSON.stringify(a.evidence()));
  assert.ok(Object.keys(ev.s).length <= CARRY.sets && ev.lo < 0 && Math.max(...Object.values(ev.s)) === 0);
  const b = make();
  b.carry(ev);
  assert.ok(fast(b) > before + 0.3 * (fast(a) - before), `${before} ${fast(a)} ${fast(b)}`);
  // but a changed set can still be told: the share that starts afresh
  assert.ok(1 - fast(b) > 0.5 * CARRY.changed * (1 - before));
  const c = make();
  c.carry(ev);
  for (let i = 0; i < 4; i++) c.reweight(p => (speed(c, p) >= 30 ? 0.02 : 1), p => speed(c, p));
  assert.ok(fast(c) < 0.2, String(fast(c)));
  // and it adds up from game to game
  assert.ok(b.evidence().lo < 0);
});

test('a game played with a memory starts from the earlier ones', async () => {
  const [g] = await games(1, 77, () => heuristicPlayer());
  const {OppMemory, factsFromLog} = require('../opp_memory');
  const {parseInputLog} = require('../lib/replay');
  const {Teams} = require('../lib/sd');
  const team = Teams.unpack(parseInputLog(g.inputLog).players.p1.team);
  const mem = new OppMemory(null);
  const play = () => {
    const inf = new Inference({side: 'p1', team, memory: mem.lookup('x', factsFromLog(g.p1Log, 'p2').preview)});
    inf.feedAll(g.p1Log);
    mem.record('x', {...factsFromLog(g.p1Log, 'p2'), evidence: inf.evidence()}, factsFromLog(g.p1Log, 'p1'), true);
    return inf;
  };
  play();
  const e = mem.lookup('x', factsFromLog(g.p1Log, 'p2').preview);
  const kept = Object.values(e.sets).filter(s => s.ev);
  assert.ok(kept.length > 0, 'evidence of a Pokémon that came in');
  const again = play();
  assert.ok(again.beliefs.some(b => b.particles.some(p => p.ll)));
  assert.ok(again.forState().every(o => o && Math.abs(o.sets.reduce((a, x) => a + x.w, 0) - 1) < 0.02));
});

test('one knocked out before it could move was the slower one: a Scarf shows in a mirror', () => {
  const {loadTeams} = require('../lib/teams');
  const team = loadTeams(path.join(__dirname, '..', '..', 'data', 'teams_dragonite_members.txt')).map(t => t.sets)
    .find(t => t.some(s => s.species === 'Regidrago' && s.item === 'Choice Scarf'));
  const play = (first, unmoved = true) => {
    const inf = new Inference({side: 'p1', team, unmoved});
    const foe = ['Regidrago', 'Metagross', 'Kingambit', 'Farigiraf', 'Whimsicott', 'Sneasler'];
    const [a, b] = first === 'p1' ? ['p1a', 'p2a'] : ['p2a', 'p1a'];
    const names = a[1] === '1' ? ['p1a', 'p2a'] : ['p2a', 'p1a'];
    inf.feedAll(['|gametype|doubles', '|player|p1|a||', '|player|p2|b||', '|clearpoke', ...team.map(s => `|poke|p1|${s.species}, L50|`),
      ...foe.map(s => `|poke|p2|${s}, L50|`), '|teampreview|4', '|start', '|switch|p1a: Regidrago|Regidrago, L50|276/276',
      '|switch|p2a: Regidrago|Regidrago, L50|100/100', '|turn|1', '|', `|move|${names[0]}: Regidrago|Dragon Energy|${names[1]}: Regidrago`,
      `|-damage|${b}: Regidrago|0 fnt`, `|faint|${b}: Regidrago`, '|', '|upkeep', '|turn|2']);
    return inf.forState()[0].itemProbs.choicescarf || 0;
  };
  const [ours, theirs] = [play('p1'), play('p2')];
  assert.ok(theirs > 0.6, `it moved before our Scarf: ${theirs}`);
  assert.ok(ours < 0.3 && ours > 0.01, `ours moved first: ${ours}`);
  assert.ok(Math.abs(play('p1', false) - play('p2', false)) < 0.1);   // without the option (the default) it says little
});
