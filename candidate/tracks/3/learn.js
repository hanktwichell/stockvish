'use strict';
// learn.js HARNESS GAMES.jsonl...: does the held inference learn stat points? Over the open-sheet games, from each side: for every foe Pokémon
// that came in, at the game's end, the probability of its true stat points and the error of the expected Speed, before any evidence and after.
const path = require('path'), fs = require('fs');
const [H, ...files] = process.argv.slice(2);
const at = f => require(path.join(path.resolve(H), f));
const {Inference} = at('infer.js'), {replay, parseInputLog} = at('lib/replay'), {Teams, toID, dex} = at('lib/sd'), {baseSpeciesOf} = at('state.js'), C = at('lib/calc');
const K = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const sum = {n: 0, p0: 0, p1: 0, e0: 0, e1: 0, up: 0, down: 0, games: 0, errors: 0};
for (const f of files) for (const line of fs.readFileSync(f, 'utf8').split('\n').filter(Boolean)) {
  const g = JSON.parse(line);
  if (g.mode !== 'ots') continue;
  sum.games++;
  const {players} = parseInputLog(g.inputLog), logs = {p1: [], p2: []};
  let seen = null;
  replay(g.inputLog, (battle, side, request, l) => { seen = l; });
  for (const side of ['p1', 'p2']) {
    const foe = side === 'p1' ? 'p2' : 'p1';
    const truth = Teams.unpack(players[foe].team);
    const sheet = truth.map(s => ({species: s.species, item: s.item, ability: s.ability, moves: s.moves, nature: s.nature}));
    const inf = new Inference({side, team: Teams.unpack(players[side].team), sheet});
    let first = null;
    const roster = () => inf.tracker.sideRoster(inf.foe);
    const measure = b => {
      const set = truth.find(s => toID(baseSpeciesOf(s.species)) === toID(baseSpeciesOf(b.preview)));
      if (!set) return null;
      const want = K.map(k => (set.evs && set.evs[k]) || 0), base = dex.species.get(b.variants.find(v => !v.mega).species).baseStats.spe;
      let p = 0, spe = 0;
      for (const s of b.pointSets(1e9)) {
        if (K.every((k, i) => s.sp[k] === want[i])) p += s.w;
        spe += s.w * C.statValue('spe', base, s.sp.spe, dex.natures.get(s.nature).name);
      }
      return {p, e: Math.abs(spe - C.statValue('spe', base, want[5], set.nature || 'Serious'))};
    };
    for (const l of seen.get(side)) {
      inf.feed(l);
      if (!first && inf.beliefs) first = inf.beliefs.map(measure);
    }
    roster().forEach((r, i) => {
      if (!r.mon || !r.mon.revealed || !first[i]) return;
      const now = measure(inf.beliefs[i]), was = first[i];
      sum.n++; sum.p0 += was.p; sum.p1 += now.p; sum.e0 += was.e; sum.e1 += now.e;
      if (now.p > was.p + 0.02) sum.up++;
      if (now.p < was.p - 0.02) sum.down++;
    });
  }
}
console.log(`${sum.games} open-sheet games, ${sum.n} foe Pokémon that came in: P(true points) ${(sum.p0 / sum.n).toFixed(3)} -> ${(sum.p1 / sum.n).toFixed(3)} (up ${sum.up}, down ${sum.down}); Speed error ${(sum.e0 / sum.n).toFixed(2)} -> ${(sum.e1 / sum.n).toFixed(2)}`);
