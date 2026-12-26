'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {OppMemory, sixKey, weighted, factsFromLog, openings, habits, backs, ownResults, ownOpenings, engineOf, fixSwapped} = require('../opp_memory');

const SIX = ['Gardevoir', 'Talonflame', 'Basculegion', 'Pikachu', 'Regidrago', 'Indeedee-F'];
const US = ['Rillaboom', 'Sneasler', 'Garchomp', 'Incineroar', 'Dragapult', 'Floette-Eternal'];
const facts = (a, b) => ({preview: SIX, leads: [a, b], brought: [a, b, 'pikachu', 'regidrago'], sets: {}});
const ours = preview => ({leads: ['rillaboom', 'sneasler'], brought: ['rillaboom', 'sneasler'], preview});

test('the memory keeps the latest games, and weighs them by age and by our team', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oppmem-')), 'mem.json');
  const m = new OppMemory(file);
  for (let i = 0; i < 6; i++) m.record('someone', facts('basculegion', 'pikachu'), ours(['Tyranitar', ...US.slice(1)]), true);
  for (let i = 0; i < 2; i++) m.record('someone', facts('talonflame', 'gardevoir'), ours(US), false);
  const e = new OppMemory(file).lookup('someone', SIX);
  assert.equal(e.n, 8);
  assert.equal(e.recent.length, 8);
  // every game the same: the entry's own counts
  const flat = weighted(e, sixKey(US), {decay: 1, same: 1});
  assert.equal(flat.n, 8);
  assert.deepEqual(flat.leads, e.leads);
  assert.deepEqual(flat.brought, e.brought);
  // by age and team, the lead of the last two games against this team wins over the six before
  const w = weighted(e, sixKey(US));
  assert.ok(w.leads['gardevoir+talonflame'] > w.leads['basculegion+pikachu']);
  assert.ok(Math.abs(w.leads['gardevoir+talonflame'] - 4 * 1.9) < 1e-9);
  assert.ok(Math.abs(w.n - Object.values(w.leads).reduce((a, b) => a + b, 0)) < 1e-9);
  // a game they lost (we won the first six) can count less
  const l = weighted(e, sixKey(US), {decay: 0.9, same: 4, lost: 0.35});
  assert.ok(Math.abs(l.leads['gardevoir+talonflame'] - w.leads['gardevoir+talonflame']) < 1e-9);
  assert.ok(Math.abs(l.leads['basculegion+pikachu'] - 0.35 * w.leads['basculegion+pikachu']) < 1e-9);
});

test('an entry from before the latest games were kept still counts, as older games', () => {
  const old = {n: 10, w: 5, sets: {}, brought: {gardevoir: 10, talonflame: 4}, leads: {'gardevoir+talonflame': 4, 'gardevoir+pikachu': 6}, ours: []};
  const flat = weighted(old, '', {decay: 1, same: 4});
  assert.deepEqual([flat.n, flat.leads, flat.brought], [10, old.leads, old.brought]);
  const w = weighted(old, '', {decay: 0.9, same: 4});
  assert.ok(w.n < 10 && w.n > 6);
  assert.ok(Math.abs(w.leads['gardevoir+pikachu'] / w.n - 0.6) < 1e-9);
  // a new game on top: it counts in full, the old ones a little less
  const e = {...old, n: 11, leads: {...old.leads, 'basculegion+pikachu': 1}, recent: [{l: 'basculegion+pikachu', b: ['basculegion', 'pikachu'], us: ''}]};
  const x = weighted(e, 'none');
  assert.equal(x.leads['basculegion+pikachu'], 1);
  assert.ok(Math.abs(x.leads['gardevoir+pikachu'] - 0.9 * w.leads['gardevoir+pikachu']) < 1e-9);
});

const LOG = `|player|p1|Us|1|1500
|player|p2|someone|2|1500
|poke|p1|Rillaboom, L50, M|
|poke|p1|Sneasler, L50, M|
|poke|p2|Talonflame, L50, M|
|poke|p2|Indeedee-F, L50, F|
|poke|p2|Gardevoir, L50, F|
|start
|switch|p1a: Rilla|Rillaboom, L50, M|100/100
|switch|p1b: Sneasler|Sneasler, L50, M|100/100
|switch|p2a: Bird|Talonflame, L50, M|100/100
|switch|p2b: Indeedee|Indeedee-F, L50, F|100/100
|turn|1
|switch|p2b: Gardevoir|Gardevoir, L50, F|100/100
|detailschange|p2a: Bird|Talonflame-Mega, L50, M
|-mega|p2a: Bird|Talonflame|Talonflamite
|move|p1b: Sneasler|Fake Out|p2b: Gardevoir
|move|p2a: Bird|Brave Bird|p1b: Sneasler
|move|p2a: Bird|Flare Blitz|p1a: Rilla|[from] move: Dancer
|upkeep
|turn|2
|move|p2a: Bird|Protect|p2a: Bird`.split('\n');

test('what each of their leads did on turn 1 is kept for the next game with them', () => {
  const log = LOG;
  const m = new OppMemory(null);
  const f = factsFromLog(log, 'p2');
  m.record('someone', f, factsFromLog(log, 'p1'), true);
  const e = m.lookup('someone', f.preview);
  assert.deepEqual(openings(e), [{l: ['talonflame', 'indeedeef'], b: ['rillaboom', 'sneasler'],
    a: [['indeedeef', 'switch:gardevoir', '', 0], ['talonflame', 'bravebird', 'sneasler', 1]]}]);
  // an entry from before turn 1s were kept has none
  assert.deepEqual(openings({n: 1, recent: [{l: 'a+b', b: [], us: ''}]}), []);
});

test('a memory built from game files can take the beliefs of an earlier one', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oppmem-'));
  const f = n => path.join(dir, n);
  fs.writeFileSync(f('g.json'), JSON.stringify({opponent: 'someone', side: 'p1', result: 'win', log: LOG}));
  const key = Object.keys((() => { const m = new OppMemory(null); m.record('someone', factsFromLog(LOG, 'p2'), null, true); return m.data; })())[0];
  fs.writeFileSync(f('old.json'), JSON.stringify({[key]: {n: 3, belief: 0.4}, other: {n: 1, belief: 0.9}}));
  require('child_process').execFileSync(process.execPath, [path.join(__dirname, '..', 'opp_memory.js'), 'build', f('out.json'), `--belief=${f('old.json')}`, f('g.json')], {stdio: 'ignore'});
  const out = JSON.parse(fs.readFileSync(f('out.json'), 'utf8'));
  assert.deepEqual(Object.keys(out), [key]);
  assert.equal(out[key].belief, 0.4);
  assert.equal(out[key].n, 1);
  assert.equal(openings(out[key]).length, 1);
});

test('later turns: what each Pokémon chose, turn 2 by the leads, and no replacements or Choice repeats', () => {
  const log = LOG.filter(l => !/mega/i.test(l)).concat(['|-item|p2a: Bird|Choice Band', '|move|p1a: Rilla|Fake Out|p2b: Gardevoir', '|upkeep', '|switch|p2b: Pika|Pikachu, L50, M|100/100',
    '|turn|3', '|move|p2a: Bird|Protect|p2a: Bird', '|switch|p1b: Chomp|Garchomp, L50, M|100/100', '|upkeep', '|turn|4',
    '|move|p2b: Pika|Nuzzle|p1a: Rilla', '|move|p2a: Bird|Brave Bird|p1a: Rilla']);
  const m = new OppMemory(null);
  const f = factsFromLog(log, 'p2');
  assert.deepEqual(f.habits, {talonflame: {protect: 1, bravebird: 1}, pikachu: {nuzzle: 1}});
  m.record('someone', f, factsFromLog(log, 'p1'), true);
  m.record('someone', f, factsFromLog(log, 'p1'), true);
  const e = m.lookup('someone', f.preview);
  const h = habits(e, 2, ['indeedeef', 'talonflame'], ['rillaboom', 'garchomp']);
  assert.deepEqual(h.moves.talonflame, {protect: 2, bravebird: 2});
  assert.deepEqual(h.t2, [{s: 0, a: [['talonflame', 'protect', 'own', 0]]}, {s: 0, a: [['talonflame', 'protect', 'own', 0]]}]);
  assert.equal(habits(e, 2, ['indeedeef', 'talonflame'], ['sneasler', 'rillaboom']).t2[0].s, 1);
  // other leads, or a later turn: only the counts
  assert.deepEqual(habits(e, 2, ['pikachu', 'talonflame'], []).t2, []);
  assert.deepEqual(habits(e, 3, ['indeedeef', 'talonflame'], []).t2, []);
  assert.equal(habits({n: 1, recent: [{l: 'a+b', b: [], us: ''}]}, 2, [], []), null);
});

test('an item we swapped onto them is not taken for theirs', () => {
  const swap = (a, b) => ['|move|p1b: Sneasler|Trick|p2b: Indeedee', '|-activate|p1b: Sneasler|move: Trick|[of] p2b: Indeedee',
    `|-item|p2b: Indeedee|${a}|[from] move: Trick`, `|-item|p1b: Sneasler|${b}|[from] move: Trick`];
  const log = LOG.slice(0, LOG.indexOf('|turn|1') + 1);
  const item = lines => factsFromLog(log.concat(lines), 'p2').sets.indeedeef.item;
  assert.equal(item([]), null);
  assert.equal(item(swap('Sitrus Berry', 'Choice Scarf')), 'choicescarf');
  // swapped back, eaten, knocked off: still the one it came with
  assert.equal(item([...swap('Sitrus Berry', 'Choice Scarf'), ...swap('Choice Scarf', 'Sitrus Berry')]), 'choicescarf');
  assert.equal(item([...swap('Sitrus Berry', 'Choice Scarf'), '|-enditem|p2b: Indeedee|Sitrus Berry|[eat]']), 'choicescarf');
  assert.equal(item(['|-enditem|p2b: Indeedee|Focus Sash', ...swap('Sitrus Berry', 'Choice Scarf').slice(0, 3)]), 'focussash');
  // it had nothing to give back: we don't know what it came with
  assert.equal(item(swap('Sitrus Berry', '').slice(0, 3)), null);
  assert.equal(item(['|-item|p2b: Indeedee|Air Balloon', '|-enditem|p2b: Indeedee|Air Balloon']), 'airballoon');
  assert.equal(item(['|-enditem|p2b: Indeedee|Leftovers|[from] move: Knock Off|[of] p1b: Sneasler']), 'leftovers');
  assert.equal(item(['|-item|p2b: Indeedee|Leftovers|[from] ability: Frisk|[of] p1a: Rilla']), 'leftovers');
});

test('a memory with such an item in it is corrected from the games', () => {
  const log = LOG.slice(0, LOG.indexOf('|turn|1') + 1);
  const swap = ['|move|p1b: Sneasler|Trick|p2b: Indeedee', '|-activate|p1b: Sneasler|move: Trick|[of] p2b: Indeedee',
    '|-item|p2b: Indeedee|Sitrus Berry|[from] move: Trick', '|-item|p1b: Sneasler|Choice Scarf|[from] move: Trick'];
  const m = new OppMemory(null);
  for (const [name, item] of [['one', 'sitrusberry'], ['two', 'sitrusberry'], ['three', 'leftovers']]) {
    m.record(name, {...factsFromLog(log, 'p2'), sets: {indeedeef: {item, moves: []}}}, null, true);
  }
  const game = (opponent, lines) => ({opponent, side: 'p1', log: log.concat(lines)});
  const games = [game('one', swap), game('two', swap.slice(0, 3)), game('three', swap), game('four', swap)];
  assert.deepEqual(fixSwapped(m, games).map(x => [x.species, x.was, x.now]),
    [['indeedeef', 'sitrusberry', 'choicescarf'], ['indeedeef', 'sitrusberry', null]]);
  assert.deepEqual(['one', 'two', 'three'].map(n => m.lookup(n, factsFromLog(log, 'p2').preview).sets.indeedeef.item), ['choicescarf', null, 'leftovers']);
  assert.deepEqual(fixSwapped(m, games), []);
});

test('the back follows the leads they show, and what they have shown since', () => {
  const m = new OppMemory(null);
  const play = (l, b) => m.record('someone', {preview: SIX, leads: l, brought: [...l, ...b], sets: {}}, ours(US), true);
  for (let i = 0; i < 6; i++) play(['gardevoir', 'indeedeef'], ['basculegion', 'pikachu']);
  for (let i = 0; i < 6; i++) play(['talonflame', 'regidrago'], ['pikachu', 'gardevoir']);
  const e = m.lookup('someone', SIX), ids = SIX.map(x => x.toLowerCase().replace('-', ''));
  const b = backs(e, ids, [0, 5], [0, 5], sixKey(US));
  assert.equal(b.length, 6);
  assert.deepEqual(b[0][0], [2, 3]);
  assert.ok(b[0][1] > 0.7, `${b[0][1]}`);
  assert.ok(Math.abs(b.reduce((a, x) => a + x[1], 0) - 1) < 1e-3);
  assert.deepEqual(backs(e, ids, [1, 4], [1, 4], sixKey(US))[0][0], [0, 3]);
  // one of the back has come in: only the other is left to guess
  const c = backs(e, ids, [0, 5], [0, 3, 5], sixKey(US));
  assert.deepEqual([c.length, c[0][0]], [3, [2]]);
  assert.equal(backs(e, ids, [0, 5], [0, 2, 3, 5], sixKey(US)), null);
  assert.equal(backs(null, ids, [0, 5], [0, 5], ''), null);
});

test('how our own plans did, for the games with these two teams', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oppmem-')), 'mem.json');
  const m = new OppMemory(file);
  const us = US.map(x => x.toLowerCase().replace(/[^a-z]/g, ''));
  const plan = (l, b, preview = US) => ({leads: l, brought: [...l, ...b], preview});
  m.record('someone', facts('basculegion', 'pikachu'), plan(['rillaboom', 'sneasler'], ['garchomp', 'dragapult']), false);
  m.record('someone', facts('basculegion', 'pikachu'), plan(['tyranitar', 'sneasler'], ['garchomp', 'dragapult'], ['Tyranitar', ...US.slice(1)]), true);
  m.record('someone', facts('basculegion', 'pikachu'), plan(['incineroar', 'floetteeternal'], ['rillaboom']), true);
  const e = m.lookup('someone', SIX);
  const want = [[[0, 1], [0, 1, 2, 4], 0], [[3, 5], [3, 5, 0], 1]];
  assert.deepEqual(ownResults(e, us), want);
  // an entry from before `ours` kept our six: taken from the latest games', which may be fewer
  const old = {...e, ours: [{leads: ['rillaboom', 'sneasler'], brought: [], won: true}, ...e.ours.map(({us: _, ...g}) => g)]};
  assert.deepEqual(ownResults(old, us), want);
  assert.deepEqual(ownResults(null, us), []);
});

test('our own turn 1s, for the games with these two teams', () => {
  const m = new OppMemory(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oppmem-')), 'mem.json'));
  const them = {...factsFromLog(LOG, 'p2')};
  const us = {...factsFromLog(LOG, 'p1'), brought: ['rillaboom', 'sneasler', 'garchomp', 'dragapult']};
  // the log has only what happened: Rillaboom never moved
  assert.deepEqual(us.opening.map(a => a.slice(0, 2)), [['sneasler', 'fakeout']]);
  m.record('someone', them, us, false);
  const acts = [['rillaboom', 'woodhammer', 'gardevoir', 0], ['sneasler', 'fakeout', 'gardevoir', 0]];
  m.record('someone', them, {...us, opening: acts}, true);
  const e = m.lookup('someone', them.preview);
  const o = ownOpenings(e, sixKey(us.preview), us.brought);
  assert.deepEqual(o.games.map(g => g.w), [0, 1]);
  assert.deepEqual(o.games[1], {l: ['rillaboom', 'sneasler'], b: them.dexLeads, f: us.brought, a: acts, w: 1});
  assert.equal(ownOpenings(e, 'another team', []), null);
});

test('two ages: games with our team of now by those since, others by all since; and the back by the lead', () => {
  const m = new OppMemory(null);
  const play = (l, b, us) => m.record('someone', {preview: SIX, leads: l, brought: [...l, ...b], sets: {}}, ours(us), true);
  const them = ['Tyranitar', ...US.slice(1)];
  play(['gardevoir', 'pikachu'], ['basculegion', 'indeedeef'], US);
  play(['gardevoir', 'pikachu'], ['basculegion', 'indeedeef'], US);
  for (let i = 0; i < 3; i++) play(['talonflame', 'regidrago'], ['pikachu', 'gardevoir'], them);
  const w = weighted(m.lookup('someone', SIX), sixKey(US), {decay: 0.9, same: 8, other: 0.8});
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  near(w.leads['gardevoir+pikachu'], 8 * 1.9);
  near(w.leads['regidrago+talonflame'], 1 + 0.8 + 0.64);
  near(w.with['gardevoir+pikachu'].basculegion, 8 * 1.9);
  near(w.with['regidrago+talonflame'].gardevoir, 2.44);
  assert.equal(w.with['regidrago+talonflame'].basculegion, undefined);
  near(w.brought.gardevoir, 8 * 1.9 + 2.44);
  assert.equal(weighted(m.lookup('someone', SIX), sixKey(US)).with, undefined);
});

test('a memory several engines share: their games of the opponent, our own results', () => {
  assert.deepEqual(['1.8', 'pilots', 'tyranitar-1.9'].map(engineOf), ['dragonite', 'dragonite', 'tyranitar']);
  const m = new OppMemory(null);
  for (const by of ['dragonite', 'tyranitar', undefined]) m.record('someone', facts('basculegion', 'pikachu'), ours(US), by === 'tyranitar', undefined, by);
  const e = m.lookup('someone', SIX);
  const us = US.map(x => x.toLowerCase().replace(/\W/g, ''));
  assert.equal(e.n, 3);
  assert.deepEqual(ownResults(e, us).map(g => g[2]), [0, 1, 0]);
  assert.deepEqual(ownResults(e, us, 'dragonite').map(g => g[2]), [0, 0]);
});

test('several bots can write to one memory at once', async () => {
  const {spawn} = require('child_process');
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mem-')), 'mem.json');
  const code = `const {OppMemory} = require(${JSON.stringify(require.resolve('../opp_memory'))}); const m = new OppMemory(${JSON.stringify(file)});
    for (let i = 0; i < 40; i++) m.record('foe', {preview: ['a', 'b', 'c', 'd', 'e', 'f'], brought: ['a', 'b'], leads: ['a', 'b'], sets: {}}, null, false, undefined, 'x');`;
  const ends = await Promise.all([0, 1, 2, 3].map(() => new Promise(done => spawn(process.execPath, ['-e', code], {stdio: 'inherit'}).on('exit', done))));
  assert.deepEqual(ends, [0, 0, 0, 0]);
  const [e] = Object.values(JSON.parse(fs.readFileSync(file, 'utf8')));
  assert.equal(e.n, 160);
  assert.deepEqual(fs.readdirSync(path.dirname(file)), ['mem.json']);
});

test('building onto a memory adds only the games it lacks', () => {
  const {execFileSync} = require('child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mem-')), file = path.join(dir, 'mem.json');
  const poke = (s, l) => l.map(x => `|poke|${s}|${x}, L50|`);
  const log = ['|player|p1|Us|1', '|player|p2|Foe|2', ...poke('p1', ['Rillaboom', 'Incineroar', 'Kingambit', 'Sneasler', 'Milotic', 'Garchomp']),
    ...poke('p2', ['Pelipper', 'Archaludon', 'Golisopod', 'Sinistcha', 'Heatran', 'Salamence']), '|teampreview|4', '|start',
    '|switch|p1a: Rillaboom|Rillaboom, L50|100/100', '|switch|p1b: Sneasler|Sneasler, L50|100/100',
    '|switch|p2a: Pelipper|Pelipper, L50|100/100', '|switch|p2b: Archaludon|Archaludon, L50|100/100', '|turn|1', '|win|Us'];
  const game = i => { const f = path.join(dir, `g${i}.json`); fs.writeFileSync(f, JSON.stringify({room: `battle-gen9championsvgc2026regmd-${i}`, side: 'p1', opponent: 'Foe', result: 'win', version: '1.8', log})); return f; };
  const run = (...f) => execFileSync(process.execPath, [require.resolve('../opp_memory'), 'build', file, ...f], {stdio: 'pipe'});
  const n = () => Object.values(JSON.parse(fs.readFileSync(file, 'utf8')))[0].n;
  run(game(1), game(2));
  assert.equal(n(), 2);
  run(game(2), game(3));
  assert.equal(n(), 3);
  run(game(5));
  run(game(4), game(5));   // another bot's, in late
  assert.deepEqual(Object.values(JSON.parse(fs.readFileSync(file, 'utf8')))[0].recent.map(g => g.r), ['1', '2', '3', '4', '5']);
  const many = fs.mkdtempSync(path.join(os.tmpdir(), 'mem-'));   // more than `recent` holds, from a folder, twice
  for (let i = 100; i < 420; i++) fs.renameSync(game(i), path.join(many, `battle-${i}.json`));
  run(many);
  assert.equal(n(), 325);
  run(many);
  assert.equal(n(), 325);
});
