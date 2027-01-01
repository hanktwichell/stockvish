'use strict';
// engine_player.js: legalize() on hand-made requests, whole matches against the stub engine (random legal
// answers from the state's options, injectable faults), and a smoke match against the real engine if it is built.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const {runMatch, runBattle} = require('../battle');
const {randomChoice, hiddenRejection} = require('../lib/choices');
const {makePlayer} = require('../players');
const {legalize, parseResponse, defaultEnginePath, fromSpec, whoIs} = require('../engine_player');
const {loadTeams} = require('../lib/teams');

const teams = loadTeams(path.join(__dirname, '..', '..', 'teams', 'sample'));

const mon = (name, cond = '100/100') => ({ident: `p1: ${name}`, details: name, condition: cond, active: false,
  moves: ['protect'], item: '', ability: '', baseAbility: ''});
const sideOf = conds => ({id: 'p1', name: 'a', pokemon: conds.map((c, i) => mon('Mon' + (i + 1), c))});
const free = (canMega = false) => ({moves: [1, 2, 3, 4].map(i => ({move: 'M' + i, id: 'm' + i, pp: 8, maxpp: 8,
  target: i === 4 ? 'self' : 'normal', disabled: false})), canMegaEvo: canMega});

test('who=FILE: the opponent by the name the human model has, anyone else "ladder"', () => {
  const f = path.join(fs.mkdtempSync(path.join(require('os').tmpdir(), 'who-')), 'who.json');
  assert.strictEqual(whoIs(f, {name: 'Some One'}), 'ladder');   // no file yet
  fs.writeFileSync(f, JSON.stringify({someone: 'abc123'}));
  assert.strictEqual(whoIs(f, {name: ' Some One'}), 'abc123');
  assert.strictEqual(whoIs(f, {name: 'constructor'}), 'ladder');
  assert.strictEqual(whoIs(f, null), 'ladder');
});

test('legalize: locked slots, forced switches, mega, team preview', () => {
  // slot 0 locked into Outrage (one move, no PP, trapped): any answer for it becomes "move 1", counted as corrected
  const locked = {active: [{moves: [{move: 'Outrage', id: 'outrage'}], trapped: true}, free()],
    side: sideOf(['100/100', '100/100', '100/100', '100/100'])};
  let r = legalize('move 3 1, move 2 2', locked);
  assert.deepStrictEqual([r.ok, r.choice, r.corrected], [true, 'move 1, move 2 2', [0]]);
  // the last Pokémon has to come in: any answer is that
  r = legalize('move 9 9, move 9 9', {forceSwitch: [true, false], side: sideOf(['0 fnt', '100/100', '50/100', '0 fnt'])});
  assert.deepStrictEqual([r.ok, r.choice, r.corrected.length > 0], [true, 'switch 3, pass', true]);
  r = legalize('move 1, move 4', locked);
  assert.deepStrictEqual([r.ok, r.choice, r.corrected], [true, 'move 1, move 4', []]);
  r = legalize('move 1, move 2', locked);   // slot 1 needs a target: a real error
  assert.strictEqual(r.ok, false);
  r = legalize('move 1, switch 3', locked);
  assert.strictEqual(r.ok, true);
  r = legalize('move 1, switch 1', locked);   // switching to an active Pokémon
  assert.strictEqual(r.ok, false);

  // two slots to fill, one Pokémon left: exactly one switch, the other slot passes
  const short = {forceSwitch: [true, true], side: sideOf(['0 fnt', '0 fnt', '50/100', '0 fnt'])};
  for (const [c, ok] of [['switch 3, pass', true], ['pass, switch 3', true], ['switch 3, switch 3', false],
    ['pass, pass', false]]) assert.strictEqual(legalize(c, short).ok, ok, c);
  // one slot to fill: the engine may name only that slot
  const one = {forceSwitch: [false, true], side: sideOf(['100/100', '0 fnt', '50/100', '20/100'])};
  r = legalize('switch 4', one);
  assert.deepStrictEqual([r.ok, r.choice], [true, 'pass, switch 4']);
  r = legalize('switch 3, switch 4', one);   // slot 0 can only pass: corrected
  assert.deepStrictEqual([r.ok, r.choice, r.corrected], [true, 'pass, switch 4', [0]]);
  // two slots, two left: both must switch, to different Pokémon
  const two = {forceSwitch: [true, true], side: sideOf(['0 fnt', '0 fnt', '50/100', '20/100'])};
  assert.strictEqual(legalize('switch 3, switch 4', two).ok, true);
  assert.strictEqual(legalize('switch 3, pass', two).ok, false);
  assert.strictEqual(legalize('switch 4, switch 4', two).ok, false);

  // one Mega per side
  const megas = {active: [free(true), free(true)], side: sideOf(['100/100', '100/100', '100/100', '100/100'])};
  assert.strictEqual(legalize('move 1 1 mega, move 2 2', megas).ok, true);
  assert.strictEqual(legalize('move 1 1 mega, move 2 2 mega', megas).ok, false);

  const preview = {teamPreview: true, maxChosenTeamSize: 4, side: sideOf(Array(6).fill('100/100'))};
  assert.deepStrictEqual([legalize('team 3142', preview).ok, legalize('team 314256', preview).choice],
    [true, 'team 3142']);
  for (const c of ['team 1123', 'team 127', 'team 12', 'move 1']) assert.strictEqual(legalize(c, preview).ok, false, c);
});

test('parseResponse keeps the policy printed after bestmove', () => {
  const r = parseResponse(['info sims 100 nps 1000', 'info error schema: x', 'bestmove move 1 1, move 2 2',
    'policy [{"choice":"move 1 1, move 2 2","p":0.7},{"choice":"move 1 2, move 2 2","p":0.3}]', 'readyok']);
  assert.strictEqual(r.bestmove, 'move 1 1, move 2 2');
  assert.strictEqual(r.policy.length, 2);
  assert.deepStrictEqual(r.errors, ['schema: x']);
  assert.deepStrictEqual(r.info, ['sims 100 nps 1000']);
});

async function match(a, b, games, seed) {
  return runMatch({makeA: () => makePlayer(a), makeB: () => makePlayer(b), nameA: a, nameB: b, games,
    teamsA: teams, teamsB: teams, seed});
}

test('spec: the preview turn-1 look and the memory weights reach the engine player', () => {
  const o = fromSpec('eng:500:cts:pv=8000:t1=0.6/0.8:te=5:mw=0.9/4:op').options;
  assert.strictEqual(o.previewTime, 8000);
  assert.strictEqual(o.env.VGC_PREVIEW_T1, '0.6/0.8');
  assert.strictEqual(o.env.VGC_TREE_END, '5');
  assert.deepStrictEqual(o.memWeights, {decay: 0.9, same: 4});
  assert.deepStrictEqual(fromSpec('eng:500:ots:mw=0.9/4/0.35').options.memWeights, {decay: 0.9, same: 4, lost: 0.35});
  assert.strictEqual(o.openings, 1);
  assert.strictEqual(fromSpec('eng:500:cts:op=2').options.openings, 2);
  assert.deepStrictEqual(['eng:500:cts:um', 'eng:500:cts'].map(s => fromSpec(s).options.unmoved), [true, undefined]);
  assert.strictEqual((fromSpec('eng:500:cts').options.env || {}).VGC_PREVIEW_T1, undefined);
  assert.strictEqual(fromSpec('eng:500:cts:pv=8000:rc=3').options.env.VGC_PREVIEW_RACE, '3');
  assert.strictEqual(fromSpec('eng:500:cts:rc=3/human/0.5').options.env.VGC_PREVIEW_RACE, '3/human/0.5');
  assert.strictEqual(fromSpec('eng:500:cts:mr=4/0.5/0.6').options.env.VGC_MOVE_RACE, '4/0.5/0.6');
  assert.ok(require('path').isAbsolute(fromSpec('eng:500:cts:rc=6:rh=data/x.json').options.env.VGC_RACE_HUMAN2));
  assert.ok(require('path').isAbsolute(fromSpec('eng:500:cts:rp=data/x.json').options.env.VGC_REPLY));
  assert.equal(fromSpec('eng:500:cts:ag=1:fp=1').options.env.VGC_FIRST_PASS, '1');
  assert.throws(() => fromSpec('eng:500:mr=x'), /unknown option/);
  assert.throws(() => fromSpec('eng:500:rc=x'), /unknown option/);
  assert.throws(() => fromSpec('eng:500:t1=x'), /unknown option/);
});

test('stub engine plays whole games in OTS and CTS with no fallbacks and no schema errors', async () => {
  for (const [spec, opp] of [['stub:50:ots', 'heuristic'], ['stub-cts:50', 'random']]) {
    const s = await match(spec, opp, 6, 'stub-' + spec);
    assert.strictEqual(s.games, 6);
    const st = s.statsA;
    // Showdown may reject a switch into a trap nobody had seen (either side); the player asks the engine again
    assert.strictEqual(s.errors, s.trapped || 0, spec);
    assert.ok(st.decisions > 30, `${spec}: ${st.decisions} decisions`);
    assert.strictEqual(st.engine, st.decisions, `${spec}: ${JSON.stringify(st)}`);
    for (const k of ['fallbacks', 'illegal', 'corrected', 'errors', 'rejected', 'crashes', 'timeouts', 'restarts']) {
      assert.strictEqual(st[k], 0, `${spec} ${k}: ${st.lastError} ${JSON.stringify(st)}`);
    }
  }
});

test('the memory of earlier games reaches the engine with open and closed sheets', async () => {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'mem-'));
  for (const mode of ['ots', 'cts']) {
    const states = path.join(dir, mode + '.jsonl');
    const A = fromSpec(`stub:20:${mode}:mem=${path.join(dir, mode + '.json')}:mw=0.9/4:own:op:hb`);
    A.options.env.STUB_STATES = states;
    const B = makePlayer('random');
    const [us, them] = [teams[0].sets, teams[1].sets];
    for (let g = 0; g < 2; g++) {   // the opponent leads and picks alike in both, as in a best-of-three
      const foe = {name: 'random', choose: (r, ctx) => r.teamPreview ? 'team 1234' : B.choose(r, ctx)};
      const ctxs = [];
      const me = {name: 'A', choose: (r, ctx) => { ctxs[0] = ctx; return A.choose(r, ctx); }};
      const res = await runBattle({seed: `mem-${mode}${g}`, p1: {name: 'A', team: us, player: me}, p2: {name: 'Foe', team: them, player: foe}});
      await A.endGame(ctxs[0], res);
    }
    await A.close();
    const previews = fs.readFileSync(states, 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(s => s.request === 'teampreview');
    assert.strictEqual(previews.length, 2, mode);
    assert.ok(previews.every(s => s.cts === (mode === 'cts')), mode);
    assert.strictEqual(previews[0].oppPreview, undefined, mode);
    assert.deepStrictEqual(previews[1].oppPreview.leads.map(l => l.slice(0, 2)), [[0, 1]], mode);
    assert.strictEqual(previews[1].ownResults.games.length, 1, mode);
  }
});

test('the preview book\'s page for our team and their six reaches the engine, in our order of now', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'book-'));
  const [us, them] = [teams[0].sets, teams[1].sets];
  const page = {us: [...us].reverse().map(s => ({species: s.species, item: s.item, moves: [...s.moves].reverse()})),
    them: [...them].reverse().map(s => s.species), tried: [[[5, 4, 0, 1], 0.7, 240], [[0, 1, 2, 3], 0.6, 112]]};
  const other = {...page, us: page.us.map((s, i) => i ? s : {...s, item: 'Leftovers' === s.item ? 'Sitrus Berry' : 'Leftovers'})};
  const book = path.join(dir, 'book.jsonl');
  const plays = async pages => {
    const states = path.join(dir, 'states.jsonl');
    fs.rmSync(states, {force: true});
    if (pages) fs.writeFileSync(book, pages.map(p => JSON.stringify(p) + '\n').join(''));
    const A = fromSpec(`stub:20:cts:book=${pages ? book : path.join(dir, 'none')}`);
    A.options.env.STUB_STATES = states;
    await runBattle({seed: 'book', p1: {name: 'A', team: us, player: A}, p2: {name: 'Foe', team: them, player: makePlayer('random')}});
    await A.close();
    assert.strictEqual(A.stats.fallbacks, 0);
    return JSON.parse(fs.readFileSync(states, 'utf8').split('\n')[0]).previewBook;
  };
  assert.deepStrictEqual(await plays([other, page]), [[[0, 1, 5, 4], 0.7, 240], [[5, 4, 3, 2], 0.6, 112]]);
  assert.strictEqual(await plays([other]), undefined);   // another item: not the team the page was made for
  assert.strictEqual(await plays(null), undefined);
  fs.rmSync(dir, {recursive: true});
});

test('a page of the preview book steps aside when the opponent has brought something else against our six', () => {
  const {bookPage} = require('../engine_player');
  const {baseId, sixKey} = require('../opp_memory');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'book-'));
  const [us, them] = [teams[0].sets, teams[1].sets.map(s => s.species)];
  const page = {us: us.map(s => ({species: s.species, item: s.item, moves: s.moves})), them, tried: [[[0, 1, 2, 3], 0.6, 112]], brought: [1, 1, 1, 1, 0, 0]};
  const file = path.join(dir, 'book.jsonl');
  const ask = (four, n, six = sixKey(us.map(s => s.species)), p = page) => {
    fs.writeFileSync(file, JSON.stringify(p) + '\n');
    return !!bookPage(file, us, them, n && {recent: Array.from({length: n}, () => ({us: six, b: four.map(i => baseId(them[i]))}))});
  };
  assert.ok(ask([0, 1, 2, 3], 0));                       // no memory of them
  assert.ok(ask([3, 2, 1, 0], 20));                      // they play as the page says
  assert.ok(ask([0, 1, 4, 5], 2));                       // twice something else may be chance
  assert.ok(!ask([0, 1, 4, 5], 10));
  assert.ok(ask([0, 1, 4, 5], 10, 'another,six'));       // against another team of ours
  assert.ok(ask([0, 1, 4, 5], 10, undefined, {...page, brought: undefined}));   // a page from before `brought`
  fs.rmSync(dir, {recursive: true});
});

test('engine faults fall back to the heuristic and the engine is restarted', async () => {
  // each is counted as what it is, with and without ENGINE_DUMP
  const dump = fs.mkdtempSync(path.join(os.tmpdir(), 'dump-'));
  const cases = [
    ['crash', st => st.crashes > 0 && st.timeouts === 0 && st.restarts > 0],
    ['hang', st => st.timeouts > 0 && st.crashes === 0 && st.restarts > 0],
    ['crash', st => st.crashes > 0 && st.timeouts === 0 && fs.readdirSync(dump).length > 0, dump],
    ['illegal', st => st.illegal > 0],
    ['garbage', st => st.illegal > 0],
    ['slow', st => st.timeouts > 0],
  ];
  for (const [fault, ok, dir] of cases) {
    if (dir) process.env.ENGINE_DUMP = dir; else delete process.env.ENGINE_DUMP;
    const s = await match(`stub:50:slack=400:fault=${fault}@4`, 'random', 2, 'fault-' + fault);
    const st = s.statsA;
    assert.strictEqual(s.games, 2, fault);
    assert.strictEqual(s.errors, s.trapped || 0, `${fault}: Showdown rejected a choice (other than a hidden trap)`);
    assert.ok(st.fallbacks > 0 && st.engine > 0 && ok(st), `${fault}: ${JSON.stringify(st)}`);
  }
  delete process.env.ENGINE_DUMP;
  fs.rmSync(dump, {recursive: true});
});

test('mv=: another engine chooses the moves, this one team preview and any move the other fails at', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mover-'));
  const stub = path.join(__dirname, '..', 'stub_engine.js');
  const [mine, states, run] = ['mine.txt', 'states.txt', 'mover'].map(f => path.join(dir, f));
  const seen = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).request) : [];
  const main = path.join(dir, 'main');
  const sh = (file, env) => fs.writeFileSync(file, `#!/bin/sh\n${env} exec ${process.execPath} ${stub}\n`, {mode: 0o755});
  sh(main, `STUB_STATES=${mine}`);
  for (const fault of ['', 'crash', 'hang', 'illegal', 'garbage']) {
    for (const f of [mine, states]) fs.rmSync(f, {force: true});
    sh(run, `STUB_STATES=${states} STUB_FAULT=${fault} STUB_FAULT_AT=4`);
    const s = await match(`eng:50:slack=600:path=${main}:mv=${run}:ms=floor=1,ph=0.6`, 'random', 2, 'mover-' + fault);
    const st = s.statsA;
    assert.strictEqual(st.fallbacks, 0, `${fault}: ${JSON.stringify(st)}`);
    assert.strictEqual(seen(mine).filter(r => r === 'teampreview').length, 2);
    assert.ok(!seen(states).includes('teampreview') && st.moved > 0);
    assert.strictEqual(seen(mine).length - 2, st.moverFailed || 0);
    // (a bad answer where every slot has one option is put right on the spot, and counted there: nobody else has to choose)
    assert.strictEqual(!!st.moverFailed || (/illegal|garbage/.test(fault) && st.corrected > 0), !!fault, `${fault}: ${JSON.stringify(st)}`);
  }
  fs.rmSync(states, {force: true});
  sh(run, `STUB_STATES=${states}`);
  const st = (await match(`eng:50:slack=20000:path=${main}:mv=${run}:mp=50`, 'random', 2, 'mover-mp')).statsA;
  assert.strictEqual(seen(states).filter(r => r === 'teampreview').length, 2);
  assert.strictEqual(st.fallbacks + (st.moverFailed || 0), 0, JSON.stringify(st));
  // mb: it chooses the preview too, so this engine isn't asked anything
  fs.rmSync(mine);
  const mb = (await match(`eng:50:slack=20000:path=${main}:mv=${run}:mb`, 'random', 2, 'mover-mb')).statsA;
  assert.strictEqual(mb.fallbacks + (mb.moverFailed || 0), 0, JSON.stringify(mb));
  assert.strictEqual(mb.moved, mb.engine);
  assert.strictEqual(fs.existsSync(mine) ? seen(mine).length : 0, 0);
  // mo: it chooses the preview and nothing else
  fs.rmSync(states); fs.rmSync(mine, {force: true});
  const mo = (await match(`eng:50:slack=20000:path=${main}:mv=${run}:mo`, 'random', 2, 'mover-mo')).statsA;
  assert.strictEqual(mo.fallbacks + (mo.moverFailed || 0), 0, JSON.stringify(mo));
  assert.strictEqual(mo.moved, 2);
  assert.deepStrictEqual(seen(states), ['teampreview', 'teampreview']);
  assert.ok(seen(mine).length > 0 && !seen(mine).includes('teampreview'));
  // rf: both choose a turn's moves, this engine second and told of the other's move; its failure leaves the other's
  for (const fault of ['', 'crash', 'illegal']) {
    for (const f of [mine, states]) fs.rmSync(f, {force: true});
    sh(main, `STUB_STATES=${mine} STUB_FAULT=${fault} STUB_FAULT_AT=4`);
    const rf = (await match(`eng:50:slack=20000:path=${main}:mv=${run}:mb:rf=0.02/64`, 'random', 2, 'mover-rf' + fault)).statsA;
    assert.strictEqual(rf.fallbacks + (rf.moverFailed || 0), 0, JSON.stringify(rf));
    assert.ok(rf.refereed > 0 && seen(mine).length >= rf.refereed && !seen(mine).includes('teampreview'), JSON.stringify(rf));
    if (fault === 'crash') assert.ok(rf.refereeFailed > 0, JSON.stringify(rf));
    if (!fault) assert.strictEqual(rf.refereeFailed || 0, 0, JSON.stringify(rf));
  }
  fs.rmSync(dir, {recursive: true});
});

test('mt=: among moves the mover holds nearly as good, the one this engine values most', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tie-'));
  // engines that offer every joint choice of the state's options with a weight or value of its own
  const say = (file, worst) => fs.writeFileSync(file, `#!${process.execPath}
let s; require('readline').createInterface({input: process.stdin}).on('line', l => {
  const [w] = l.split(' ');
  if (w === 'vgc') console.log('id name x\\nvgcok');
  if (w === 'position') s = JSON.parse(l.slice(9));
  if (w === 'teampreview') console.log('bestmove default');
  if (w === 'go') { let c = ['']; for (const o of s.options || []) c = c.flatMap(a => o.map(b => a ? a + ', ' + b : b));
    c = c.slice(0, 40); console.log('bestmove ' + c[0]);
    console.log('policy ' + JSON.stringify(c.map((x, i) => ({choice: x, p: ${worst} && i ? 0.1 : 1, v: i})))); }
  if (w === 'isready') console.log('readyok');
  if (w === 'quit') process.exit(0);
});
`, {mode: 0o755});
  const [own, even, sure] = ['own', 'even', 'sure'].map(f => path.join(dir, f));
  say(own, 0); say(even, 0); say(sure, 1);
  const a = (await match(`eng:50:slack=20000:path=${own}:mv=${even}:mt=0.25/20`, 'random', 2, 'tie-even')).statsA;
  assert.ok(a.ties > 0 && a.tiesChanged > 0, JSON.stringify(a));
  assert.strictEqual(a.tiesUnknown || 0, 0, JSON.stringify(a));
  // one clear best move: this engine isn't asked
  const b = (await match(`eng:50:slack=20000:path=${own}:mv=${sure}:mt=0.25`, 'random', 2, 'tie-sure')).statsA;
  assert.strictEqual(b.ties || 0, 0, JSON.stringify(b));
  fs.rmSync(dir, {recursive: true});
});

test('a move Imprison seals is asked of the engine again, not left to the fallback', async () => {
  const sets = teams.flatMap(t => t.sets);
  const user = sets.find(s => s.moves.includes('Imprison'));
  const rest = teams.find(t => !t.sets.some(s => s.species === user.species)).sets.slice(0, 5);
  const shared = user.moves.filter(m => m !== 'Imprison').slice(0, 2);
  const ours = {...user, moves: [...shared, 'Trick Room', 'Psychic'].filter((m, i, a) => a.indexOf(m) === i)};
  const imprison = (request, ctx) => {
    if (request.teamPreview) return 'team 1234';
    const c = randomChoice(request, ctx.rng);
    const act = request.active && request.active[0];
    return act && !act.trapped && act.moves.some(m => m.id === 'imprison' && !m.disabled) && !ctx.memo.used &&
      request.side.pokemon[0].ident.includes(user.species) ? (ctx.memo.used = true, c.replace(/^[^,]+/, 'move imprison')) : c;
  };
  const A = makePlayer('stub:20:ots');
  // on the right: Showdown shows a sealed move as disabled on the left, and hides it on the last active Pokemon
  const lead = {...A, stats: A.stats, choose: (request, ctx) => request.teamPreview ? 'team 2134' : A.choose(request, ctx)};
  let sealed = 0;
  for (let g = 0; g < 12; g++) {
    const res = await runBattle({seed: 'imprison' + g, p1: {name: 'A', team: [ours, ...rest], player: lead},
      p2: {name: 'B', team: [user, ...rest], player: imprison}});
    for (const e of res.errors) assert.ok(hiddenRejection(e.error), e.error);
    sealed += res.errors.filter(e => e.side === 'p1' && /is disabled/.test(e.error)).length;
  }
  const st = A.stats;
  if (A.close) await A.close();
  assert.ok(sealed > 0, 'no sealed move came up');
  assert.strictEqual(st.rejected + st.fallbacks, 0, JSON.stringify(st));
});

const enginePath = defaultEnginePath();
test('real engine smoke match (skipped unless target/release/engine is built)',
  {skip: !fs.existsSync(enginePath) && `no engine binary at ${enginePath}`}, async () => {
    for (const spec of ['engine:50:ots:slack=20000', 'engine-cts:50:slack=20000']) {   // a busy machine may be slow to answer
      const s = await match(spec, 'random', 2, 'smoke-' + spec);
      const st = s.statsA;
      assert.strictEqual(s.games, 2);
      assert.strictEqual(s.errors, s.trapped || 0, `${spec}: Showdown rejected a choice (other than a hidden trap)`);
      assert.strictEqual(st.crashes + st.timeouts, 0, `${spec}: ${JSON.stringify(st)}`);
      // the engine may still answer the odd illegal choice; most decisions must be its own
      assert.ok(st.engine >= 0.8 * st.decisions, `${spec}: ${JSON.stringify(st)}`);
    }
  });
