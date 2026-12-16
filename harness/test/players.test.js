'use strict';
// The heuristic's log-based snapshot (request + protocol log, what a server client sees: harness/ladder.js)
// against the Battle-based one.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const {runBattle} = require('../battle');
const P = require('../players');
const {loadTeams} = require('../lib/teams');
const {toID} = require('../lib/sd');

const teams = loadTeams(path.join(__dirname, '..', '..', 'teams', 'real'));
const nz = b => JSON.stringify(Object.entries(b || {}).filter(([, v]) => v).sort());

/** Differences that matter to the heuristic; abilities may differ (the log sees Trace and Mega abilities). */
function compare(a, b, out) {
  const eq = (k, u, v) => { if (u !== v) out.push(`${k}: ${u} vs ${v}`); };
  eq('turn', a.b.turn, b.b.turn);
  for (const k of ['weather', 'terrain', 'trickRoom', 'gravity']) eq(k, a.field[k] || '', b.field[k] || '');
  for (const k of ['tailwind', 'reflect', 'lightScreen', 'auroraVeil']) {
    eq('my ' + k, a.mySide[k], b.mySide[k]);
    eq('foe ' + k, a.foeSide[k], b.foeSide[k]);
  }
  eq('own count', a.own.length, b.own.length);
  a.own.forEach((x, i) => {
    const y = b.own[i];
    const k = `own ${x.species}`;
    eq(k + ' species', x.species, y.species);
    eq(k + ' fainted', x.fainted, y.fainted);
    eq(k + ' hp', x.curHP, y.curHP);
    eq(k + ' item', toID(x.item), toID(y.item));
    eq(k + ' moves', x.moves.join(), y.moves.join());
    if (x.fainted) return;
    eq(k + ' active', x.active, y.active);
    eq(k + ' status', x.status, y.status);
    eq(k + ' boosts', nz(x.boosts), nz(y.boosts));
    eq(k + ' types', x.types.join('/'), y.types.join('/'));
    if (x.active !== null) {
      eq(k + ' firstTurn', x.firstTurn, y.firstTurn);
      eq(k + ' spe', x.spe, y.spe);
    }
  });
  for (let s = 0; s < 2; s++) {
    const x = a.foes[s], y = b.foes[s];
    eq(`foe ${s} present`, !!x, !!y);
    if (!x || !y) continue;
    const k = `foe ${x.species}`;
    eq(k + ' species', x.species, y.species);
    eq(k + ' item', toID(x.item), toID(y.item));
    eq(k + ' status', x.status, y.status);
    eq(k + ' boosts', nz(x.boosts), nz(y.boosts));
    eq(k + ' types', x.types.join('/'), y.types.join('/'));
    eq(k + ' moves', [...x.moves].sort().join(), [...y.moves].sort().join());
    if (Math.abs(x.hpFrac - y.hpFrac) > 0.011) out.push(`${k} hp ${x.hpFrac} vs ${y.hpFrac}`);
  }
}

test('log snapshot matches the Battle snapshot', async () => {
  const heur = P.heuristicPlayer();
  const diffs = [];
  let checks = 0;
  const player = {name: 'cmp', choose(req, ctx) {
    if (!req.teamPreview && !req.wait) {
      const out = [];
      compare(P.snapshot(ctx), P.snapshot(ctx, {fromLog: true}), out);
      checks++;
      if (out.length) diffs.push(`turn ${ctx.battle.turn} ${ctx.side}: ${out.join('; ')}`);
    }
    return heur.choose(req, ctx);
  }};
  for (let g = 0; g < 12; g++) {
    await runBattle({seed: 4200 + g, p1: {team: teams[(2 * g) % teams.length].sets, player},
      p2: {team: teams[(2 * g + 1) % teams.length].sets, player}});
  }
  assert.ok(checks > 100, `${checks} checks`);
  // protect counters can differ in rare mid-turn cases; allow a stray difference, not a pattern
  assert.ok(diffs.length <= 2, diffs.slice(0, 5).join('\n'));
});

test('heuristic-cts plays from the log alone, without exceptions', async () => {
  const prev = process.env.HEURISTIC_DEBUG;
  const errors = [];
  const orig = console.error;
  console.error = (...a) => { errors.push(a.map(String).join(' ')); };
  process.env.HEURISTIC_DEBUG = '1';
  try {
    for (let g = 0; g < 4; g++) {
      const res = await runBattle({seed: 4300 + g, p1: {team: teams[g].sets, player: P.makePlayer('heuristic-cts')},
        p2: {team: teams[g + 10].sets, player: P.makePlayer('heuristic')}});
      assert.deepStrictEqual(res.errors, []);
    }
  } finally {
    console.error = orig;
    if (prev === undefined) delete process.env.HEURISTIC_DEBUG; else process.env.HEURISTIC_DEBUG = prev;
  }
  assert.deepStrictEqual(errors, []);
});

test('guessSheet fills unrevealed moves, item and ability from usage', () => {
  const g = P.guessSheet('Incineroar', {moves: ['knockoff'], item: null, ability: null, baseAbility: null});
  assert.strictEqual(g.moves.length, 4);
  assert.strictEqual(g.moves[0], 'knockoff');
  assert.ok(g.ability);
  assert.ok(g.item);
  assert.strictEqual(P.guessSheet('Incineroar', {moves: [], item: '', ability: 'intimidate'}).item, '');
});
