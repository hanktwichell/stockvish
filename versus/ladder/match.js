#!/usr/bin/env node
'use strict';
// One block of a match between two versions of Dragonite under ladder conditions: Showdown's simulator, closed team
// sheets, each version playing through its own harness (so its preview, set guesses and opponent memory are its own).
//
//   SHOWDOWN_DIR=... node match.js BLOCK    with these in the environment:
//     A, B          the two engine folders (…/engine), built, npm dependencies installed; A's battle.js referees, or that of REF
//     A_SPEC, B_SPEC   harness/engine_player.js specs; MEM and ENGINE in them become the block's memory file and the binary
//     A_KEY, B_KEY  what the two are called in the results    TEAMS  the teams    OUT  the folder for the results
//     UNTIL         unix time after which no new game starts
//
// A block is every ordered pairing of the teams once, shuffled; A is player 1 in even blocks. Both memories start empty.
// With ROUNDS=10 SPLIT=2 the argument is a part (0 or 1) instead: all ten blocks one after the other, of the pairings where
// B's team is in this part, with one memory from start to end. What A remembers of a team of B's is then what it would
// remember in one process, for a version that learns from its own earlier games in a pairing.
// With SETS=3 as well (and ROUNDS=9) the match is played in sets of three with open team sheets (`ots` in the specs): three sets of
// every pairing, a set's three games in a row, all of them played whatever the score. Each set both players have a new name, so
// all they remember of each other is that set.
// Stopped, it carries on where it left off, with the memories as they were after the last game on record.
const fs = require('fs'), path = require('path');
const E = process.env, block = +process.argv[2], at = (d, f) => require(path.join(path.resolve(d), 'harness', f));
const {runBattle} = at(E.REF || E.A, 'battle.js'), {loadTeams} = at(E.A, 'lib/teams'), {rng, hashSeed} = at(E.A, 'lib/stats'), {extractChannelMessages, dex} = at(E.A, 'lib/sd');
const K = [E.A_KEY, E.B_KEY], teams = loadTeams(E.TEAMS), out = f => path.join(E.OUT, f);
fs.mkdirSync(out('mem'), {recursive: true});

const rounds = +(E.ROUNDS || 0), split = +(E.SPLIT || 1), sets = +(E.SETS || 0);
const mem = K.map(k => path.resolve(out(`mem/${k}.${block}.json`)));
const lines = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }) : [];
const key = (b, x) => rounds ? b * 1000 + x : x;   // of a game in this process
const done = new Set(lines(out('games.jsonl')).filter(r => rounds ? r.j % split === block : r.game === block).map(r => key(r.game, r.at)));
function shuffled(block) {
  const order = teams.flatMap((_, i) => teams.map((_, j) => [i, j])), r = rng(hashSeed('block:' + block));
  for (let k = order.length - 1; k > 0; k--) { const x = r.int(k + 1); [order[k], order[x]] = [order[x], order[k]]; }
  return order.map(([i, j], x) => ({b: block, x, i, j}));
}
const order = sets ? Array.from({length: sets}, (_, s) => shuffled(s).flatMap(g => [0, 1, 2].map(n => ({b: 3 * s + n, x: 3 * g.x + n, i: g.i, j: g.j, set: s, n}))))
  .flat().filter(g => g.j % split === block) : rounds ? Array.from({length: rounds}, (_, b) => shuffled(b)).flat().filter(g => g.j % split === block) : shuffled(block);
// a game cut short after it was remembered and before it was recorded: take the memories from before it
for (const m of mem) for (const f of fs.readdirSync(path.dirname(m))) {
  const x = f.startsWith(path.basename(m) + '.before') && +f.split('.before')[1];
  if (x === false) continue;
  if (!done.has(x)) { const b = fs.readFileSync(path.join(path.dirname(m), f)); if (b.length) fs.writeFileSync(m, b); else fs.rmSync(m, {force: true}); }
  fs.rmSync(path.join(path.dirname(m), f));
}
const player = [E.A, E.B].map((d, x) => at(d, 'engine_player.js').fromSpec(E[x ? 'B_SPEC' : 'A_SPEC'].replace('MEM', mem[x]).replace('ENGINE', path.join(path.resolve(d), 'target/release/engine'))));

/* ---------- the replay, in the viewer's format ---------- */
const DROP = new Set(['', 'debug', 't:', 'gametype', 'player', 'teamsize', 'gen', 'tier', 'rule', 'clearpoke', 'poke', 'teampreview', 'start', 'upkeep', 'inactive', 'request', 'split', 'error', '-anim', '-hint', '-message', 'message', '-singleturn', '-singlemove', '-mustrecharge', '-center', '-combine', 'rated', 'raw', 'c', 'showteam', 'done', 'uhtml', 'uhtmlchange', 'html']);
const UP = ['tailwind', 'reflect', 'lightscreen', 'auroraveil', 'safeguard', 'mist', 'spikes', 'toxicspikes', 'stealthrock', 'stickyweb'];
function recorder() {
  let pos = 0, four = null;
  const name = {}, hp = {}, steps = [], raw = [];   // "p1 NAME IN THE LOG" -> forme now, HP now
  const mon = id => { const m = /^(p[12])[ab]?: (.*)$/.exec(id || ''); return m && `${m[1]} ${m[2]}`; };
  const cause = l => { const c = l.find(x => x.startsWith('[from] ')); if (!c) return ''; const t = c.slice(7).replace(/^(item|ability|move): /, ''); return t === 'Sandstorm' || t === 'Recoil' ? t.toLowerCase() : t; };
  function convert(l) {
    const f = l.split('|'), k = f[1], tags = f.filter(x => x.startsWith('[')), a = f.slice(2).filter(x => !x.startsWith('[')), id = mon(a[0]);
    if (DROP.has(k) || !l.startsWith('|')) return null;
    if (k === 'switch' || k === 'drag' || k === 'replace') {
      name[id] = a[1].split(',')[0]; hp[id] = parseInt(a[2]);
      return `|switch|${a[0].slice(0, 5)}${name[id]}|${a[2]}`;
    }
    if ((k === 'detailschange' || k === '-formechange')) {
      const to = a[1].split(',')[0]; if (/-Mega/.test(to)) { name[id] = to; return null; }   // the -mega line follows
      name[id] = to; return `|detailschange|${a[0].slice(0, 5)}${to}|${to}`;
    }
    const as = a.map(x => { const m = mon(x); return m && name[m] && /^p[12][ab]: /.test(x) ? x.slice(0, 5) + name[m] : x; });
    if (id && !/^p[12][ab]: /.test(a[0])) { if (!k.startsWith('-side')) return null; as[0] = a[0].slice(0, 2); }   // a benched Pokémon
    switch (k) {
    case 'win': return `|win|${a[0] === 'P1' ? 'p1' : 'p2'}`;
    case '-mega': return `|-mega|${as[0]}|${name[id]}`;
    case '-weather': return tags.includes('[upkeep]') ? null : `|-weather|${a[0].toLowerCase()}`;
    case '-fieldstart': case '-fieldend': return `|${k}|${a[0]}`;
    case '-damage': case '-heal': case '-sethp': {
      const was = hp[id]; hp[id] = parseInt(a[1]); const c = cause(tags);
      return `|${k === '-sethp' ? (hp[id] < was ? '-damage' : '-heal') : k}|${as[0]}|${a[1]}${c ? '|[from] ' + c : ''}`;
    }
    case '-enditem': return `|-enditem|${as[0]}|${a[1]}${tags.includes('[eat]') ? '|[eat]' : /Knock Off/.test(cause(tags)) ? '|[off]' : ''}`;
    case 'move': return `|move|${as[0]}|${a[1]}`;
    default: return `|${k}|${as.join('|')}`;
    }
  }
  function state(b) {
    if (!four) four = b.sides.map(s => s.pokemon.slice(0, 4));   // the picks, leads first, kept in this order
    const F = b.field;
    return {turn: b.turn, field: [F.weather, F.terrain, F.pseudoWeather.trickroom && 'trickroom'].filter(Boolean), sides: b.sides.map((s, x) => ({
      mons: four[x].map(p => { const bo = p.isActive ? Object.values(p.boosts) : []; const n = p.boosts; const v = p.isActive ? [n.atk, n.def, n.spa, n.spd, n.spe, n.accuracy, n.evasion] : [];
        return [p.species.name, p.hp, p.maxhp, p.status === 'fnt' ? '' : p.status || '', p.item ? dex.items.get(p.item).name : '', bo.some(Boolean) ? v : []]; }),
      active: s.active.map(p => p ? four[x].indexOf(p) : -1), up: UP.filter(c => s.sideConditions[c]).map(c => dex.conditions.get(c).name)}))};
  }
  return {steps, raw, step({battle}) {
    const chunk = extractChannelMessages(battle.log.slice(pos).join('\n'), [-1])[-1]; pos = battle.log.length;
    raw.push(chunk); const log = chunk.map(convert).filter(Boolean);
    if (battle.requestState !== 'teampreview' || four) steps.push({log, state: state(battle)});
  }};
}

const looked = m => { for (const t of m.thinking || []) if (t.preview) for (const s of t.info) { const y = /searches (\d+).*?judge (\w+)/.exec(s); if (y) return `${y[1]} ${y[2]}`; } return null; };
(async () => {
  for (const {b: block, x, i, j, set, n} of order) {
    const id = key(block, x); if (done.has(id)) continue;
    if (Date.now() / 1000 > +(E.UNTIL || Infinity)) break;
    const ap = block % 2, sides = ap ? [1, 0] : [0, 1], rec = recorder(), memo = [];
    for (const m of mem) fs.writeFileSync(`${m}.before${id}`, fs.existsSync(m) ? fs.readFileSync(m) : '');
    const before = player.map(p => ({...p.stats})), t0 = Date.now();
    const spy = z => ({choose: (q, c) => (memo[z] = c.memo, player[z].choose(q, c)), endGame: (c, w) => player[z].endGame(c, w)});
    const spec = sides.map(z => ({name: sets ? `${K[z]}s${set}x${i}x${j}` : K[z], team: teams[z ? j : i].sets, player: spy(z)}));
    const res = await runBattle({seed: `${K.join('-')}:${block}:${i}:${j}`, p1: spec[0], p2: spec[1], onStep: s => rec.step(s)});
    // the log's |win| line names the player; the viewer wants the side
    for (const s of rec.steps) s.log = s.log.map(l => l.startsWith('|win|') ? `|win|${res.winner}` : l);
    const w = {p1: K[sides[0]], p2: K[sides[1]]}[res.winner] || null;
    // each side's estimate of its own winning chance as it chose a turn's moves
    const evals = memo.map(m => { const v = new Map(); for (const t of m.thinking || []) { if (t.preview || !t.turn || v.has(t.turn)) continue; const y = t.info.map(s => /^(?:sims|playouts) .*?value (-?[\d.]+)/.exec(s)).filter(Boolean).pop(); if (y) v.set(t.turn, +y[1]); } return [...v]; });
    const last = rec.steps.at(-1).state.sides;
    const row = {i, j, game: block, at: x, ...(sets ? {set, n} : {}), p1: K[sides[0]], winner: w, turns: res.turns, eval: evals[0], other_eval: evals[1],
      ...Object.fromEntries(K.flatMap((k, z) => [[k + '_team', teams[z ? j : i].name.replace('Stockvish/', '')]])),
      brought: Object.fromEntries(K.map((k, z) => [k, last[ap ^ z].mons.map(m => m[0])])), left: Object.fromEntries(K.map((k, z) => [k, last[ap ^ z].mons.filter(m => m[1] > 0).length])),
      // what went wrong for each player this game (engine's answer not used, engine restarted, ...)
      trouble: Object.fromEntries(K.map((k, z) => [k, Object.fromEntries(['fallbacks', 'rejected', 'trapped', 'illegal', 'corrected', 'errors', 'timeouts', 'crashes', 'restarts', 'moverFailed'].map(s => [s, (player[z].stats[s] || 0) - (before[z][s] || 0)]).filter(y => y[1]))])),
      why: memo.flatMap((m, z) => (m.thinking || []).filter(t => t.why).map(t => `${K[z]} turn ${t.turn}: ${t.why}`)),
      // moves chosen for a player by another engine (Dragonite v1.13 plays Salamence's); moverFailed above: chosen by itself after all
      ...(player.some(p => p.stats.moved) ? {moved: Object.fromEntries(K.map((k, z) => [k, (player[z].stats.moved || 0) - (before[z].moved || 0)]))} : {}),
      // how many searches a team preview by Salamence's program got through, and with which networks (`both`: the wide one too)
      ...(memo.some(m => looked(m)) ? {preview: Object.fromEntries(K.map((k, z) => [k, looked(memo[z])]))} : {}),
      met: Object.fromEntries(K.map((k, z) => [k, memo[z].memEntry ? memo[z].memEntry.n : 0])), decisions: memo.map(m => (m.thinking || []).length), seed: res.seed, seconds: Math.round((Date.now() - t0) / 100) / 10};
    fs.appendFileSync(out('games.logs.jsonl'), JSON.stringify({i, j, game: block, log: rec.raw}) + '\n');   // Showdown's own log, step by step
    fs.appendFileSync(out('games.replays.jsonl'), JSON.stringify({i, j, game: block, steps: rec.steps}) + '\n');
    fs.appendFileSync(out('games.jsonl'), JSON.stringify(row) + '\n');
    for (const m of mem) fs.rmSync(`${m}.before${id}`);
    if (E.TELL) console.log(JSON.stringify(row));
  }
  for (const p of player) await p.close();
  process.exit(0);
})().catch(e => { console.error(`block ${block}:`, e); process.exit(1); });
