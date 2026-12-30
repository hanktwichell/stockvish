'use strict';
// extract.js HARNESS GAMES.jsonl... > turns.jsonl: for every turn and each side's view, the state g3's harness builds at the turn's start, with the true sets filled in, both real choices,
// and what Showdown then did. RAW=1: the state as the player sends it (closed sheets with infer.js). kind: "move" (a turn), "replace" (replacements after a turn), "mid" (a switch in mid-turn: the state only).
const fs = require('fs'), path = require('path');
const [H, ...FILES] = process.argv.slice(2);
const at = f => require(path.join(path.resolve(H), f));
const RAW = !!process.env.RAW, {Inference} = at('infer.js'), {replay} = at('lib/replay'), {Teams, dex, toID} = at('lib/sd'), {StateBuilder, baseSpeciesOf} = at('state.js'), {openSheet} = at('battle.js');
const base = n => toID(dex.species.get(n).baseSpecies);
// LEARN=HARNESS (with infer_open.patch): open-sheet games also get `learned`, the stat points that harness's infer.js holds likely from what this side has seen so far,
// and `prior`, the same before any evidence. infer.js is given our own team, the foe's sheet without stat points and our side's log: nothing else. SCRAMBLE=1 changes the
// foe's true stat points in the record, after the games are replayed as they were; `learned` must not change.
const LEARN = process.env.LEARN && require(path.join(path.resolve(process.env.LEARN), 'infer.js'));
const scramble = team => team.map(s => ({...s, evs: {hp: 11, atk: 11, def: 11, spa: 11, spd: 11, spe: 11}}));
function learnedSets(it, foe) {
  const roster = it.tracker.sideRoster(foe), out = {};
  (it.forState() || []).forEach((x, i) => { const r = roster[i]; if (x && x.sets) out[toID(baseSpeciesOf((r.preview || r.mon).species.replace(/-\*$/, '')))] = x.sets; });
  return out;
}

function snap(b) {
  return {
    weather: b.field.weather || '', terrain: b.field.terrain || '', pseudo: Object.keys(b.field.pseudoWeather).sort(),
    sides: b.sides.map(s => ({
      cond: Object.fromEntries(Object.entries(s.sideConditions).map(([k, v]) => [k, v.layers || 1])),
      slot: s.slotConditions.flatMap(c => Object.keys(c)).sort(),
      mons: Object.fromEntries(s.pokemon.map(p => [base(p.species.name), {
        species: toID(p.species.name), hp: p.hp, maxhp: p.maxhp, status: p.hp ? p.status : '', fainted: p.fainted || p.hp === 0,
        active: !!(p.isActive && !p.fainted), boosts: ['atk', 'def', 'spa', 'spd', 'spe', 'accuracy', 'evasion'].map(k => p.boosts[k]),
        item: p.item || '', ability: p.ability, volatiles: Object.keys(p.volatiles).sort(),
      }])),
    })),
  };
}
function acts(choice, request, b, side) {
  const list = request.side.pokemon;
  const parts = choice.split(', ');
  return [0, 1].map(i => {
    const p = parts[i] || 'pass';
    let m = /^switch (\d+)/.exec(p);
    if (m) return {switchTo: base(list[+m[1] - 1].details.split(', ')[0])};
    m = /^move (\S+)(.*)$/.exec(p);
    if (!m) return null;
    const moves = request.active && request.active[i] ? request.active[i].moves : [];
    const id = /^\d+$/.test(m[1]) ? moves[+m[1] - 1] && moves[+m[1] - 1].id : toID(m[1]);
    const loc = /(^| )([-+]?\d)( |$)/.exec(m[2]);
    return {move: id, loc: loc ? +loc[2] : 0, mega: / mega/.test(m[2])};
  });
}
function withTruth(state, team, brought) {
  // the opponent's entries get their true sets; those not brought leave the list
  const foe = 1 - state.side, list = state.sides[foe].pokemon, map = new Map();
  const out = [];
  list.forEach((p, i) => {
    const set = team.find(s => baseSpeciesOf(s.species) === p.baseSpecies);
    if (!set || !brought.has(base(set.species))) return;
    map.set(i, out.length);
    const q = {...p, brought: 1, nature: toID(set.nature || 'serious'), sp: Object.fromEntries(['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(k => [k, (set.evs && set.evs[k]) || 0]))};
    delete q.sets;
    if (q.item === '?') q.item = toID(set.item);
    if (!q.ability) q.ability = toID(set.ability);
    q.moves = [...new Set([...set.moves.map(toID), ...q.moves])];
    out.push(q);
  });
  state.sides[foe] = {...state.sides[foe], pokemon: out};
  delete state.sides[foe].backs; delete state.sides[foe].unseen;
  if (state.setters) for (const [k, v] of Object.entries(state.setters)) if (v[0] === foe) { if (map.has(v[1])) state.setters[k] = [foe, map.get(v[1])]; else delete state.setters[k]; }
  delete state.options;
  return state;
}

for (const file of FILES) for (const line of fs.readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
  const game = JSON.parse(line);
  const builders = {}, infers = {}, teams = {}, learners = {};
  let open = null, rows = [];
  const flush = b => { if (!open) return; const after = snap(b); for (const r of open.rows) rows.push({...r, acts: open.acts, mids: open.mids, after}); open = null; };
  const {battle} = replay(game.inputLog, (b, side, request, logs, choice) => {
    for (const s of ['p1', 'p2']) teams[s] ||= Teams.unpack(JSON.parse(game.inputLog.find(l => l.startsWith(`>player ${s} `)).slice(11)).team);
    const truth = s => process.env.SCRAMBLE ? scramble(teams[s]) : teams[s];
    if (request.teamPreview) return;
    const foe = side === 'p1' ? 'p2' : 'p1', si = side === 'p1' ? 0 : 1;
    const sb = builders[side] ||= new StateBuilder({side, format: b.format.id, team: teams[side], oppSheet: openSheet(teams[foe]), log: () => logs.get(side)}, game.mode);
    const lines = logs.get(side);
    const turnAt = lines.map(l => l.startsWith('|turn|')).lastIndexOf(true);
    const mid = !!request.forceSwitch && !lines.slice(turnAt).includes('|upkeep');
    const kind = !request.forceSwitch ? 'move' : mid ? 'mid' : 'replace';
    const key = `${b.turn}:${kind}`;
    if (kind !== 'mid' && open && open.key !== key) flush(b);
    let inference = null;
    if (RAW && game.mode === 'cts') {   // as the player does: what damage and turn order say of the foe's sets
      const inf = infers[side] ||= {it: new Inference({side, team: teams[side]}), fed: 0};
      for (; inf.fed < lines.length; inf.fed++) inf.it.feed(lines[inf.fed]);
      sb.update(); inference = inf.it.forState(sb.tracker);
    }
    let learned, prior;
    if (LEARN && game.mode === 'ots') {
      const sheet = openSheet(truth(foe)).map(({species, item, ability, moves, nature}) => ({species, item, ability, moves, nature}));
      const l = learners[side] ||= {it: new LEARN.Inference({side, team: teams[side], sheet}), fed: 0, prior: null};
      for (; l.fed < lines.length; l.fed++) { l.it.feed(lines[l.fed]); if (!l.prior && l.it.beliefs) l.prior = learnedSets(l.it, foe); }
      learned = learnedSets(l.it, foe); prior = l.prior;
    }
    const state = sb.build(request, inference);
    sb.chose(request, choice);
    if (!state) return;
    const brought = new Set(b.getSide(foe).pokemon.map(p => base(p.species.name)));
    const rec = {game: game.game, mode: game.mode, turn: b.turn, view: si, kind, state: RAW ? state : withTruth(state, truth(foe), brought), before: snap(b), learned, prior};
    if (kind === 'mid') {
      rows.push(rec);
      if (open) acts(choice, request, b, side).forEach((a, slot) => { if (a && a.switchTo) open.mids.push({side: si, slot, to: a.switchTo}); });
      return;
    }
    open ||= {key, rows: [], acts: [[null, null], [null, null]], mids: []};
    open.rows.push(rec);
    open.acts[si] = acts(choice, request, b, side);
  });
  // a side with nothing to choose (the other one replaces alone) is seen from the other side only
  flush(battle);
  for (const r of rows) console.log(JSON.stringify(r));
}
