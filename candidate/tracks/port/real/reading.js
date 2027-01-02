#!/usr/bin/env node
'use strict';
// Does harness/shown.js ever read a choice wrongly? Random play on real Showdown, each side reading the other from its own log through the harness's own state, half with open sheets, half closed.
// ENGINE=…/engine SHOWDOWN_DIR=… TEAMS=FILE [GAMES=400] [SEED=1] node reading.js
const path = require('path'), {chosen, compare, fresh, H} = require('./truth'), at = f => require(path.join(H, f)), {runBattle} = at('battle.js'), {loadTeams} = at('lib/teams'), {rng, hashSeed} = at('lib/stats'), {randomChoice} = at('lib/choices'), {StateBuilder} = at('state.js'), {before, read, word, turnLines} = at('shown.js');
const teams = loadTeams(process.env.TEAMS), GAMES = +(process.env.GAMES || 400), SEED = process.env.SEED || '1', n = {ots: fresh(), cts: fresh()};
(async () => { for (let g = 0; g < GAMES; g++) {
  const r = rng(hashSeed(`${SEED}:${g}`)), mode = g % 2 ? 'cts' : 'ots', six = [teams[r.int(teams.length)], teams[r.int(teams.length)]], said = [{}, {}], open = [null, null];
  const settle = (ctx, i) => { const o = open[i]; if (!o) return; open[i] = null; const l = turnLines(ctx.log(), o.turn), foe = ctx.side === 'p1' ? 'p2' : 'p1', c = said[1 - i][o.turn]; if (l && c) compare(n[mode], read(l, foe, o.was).map(word), c, l, {g, turn: o.turn, foe}); };
  const player = i => ({choose: (q, ctx) => { const m = ctx.memo; m.sb ||= new StateBuilder(ctx, mode); m.sb.update(); let c;
      if (q.active && !q.forceSwitch) { const turn = m.sb.tracker.turn; if (!open[i] || open[i].turn !== turn) { settle(ctx, i); open[i] = {turn, was: before(m.sb.build(q, null))}; } c = randomChoice(q, ctx.rng); m.q = q; m.turn = turn; } else { m.q = null; c = randomChoice(q, ctx.rng); } return c; },
    endGame: ctx => settle(ctx, i)});
  const ps = [player(0), player(1)], memo = [null, null]; for (const [i, p] of ps.entries()) { const f = p.choose; p.choose = (q, c) => { memo[i] = c.memo; return f(q, c); }; }
  await runBattle({seed: `${SEED}:${g}`, p1: {name: 'A', team: six[0].sets, player: ps[0]}, p2: {name: 'B', team: six[1].sets, player: ps[1]}, onStep: ({choices}) => choices.forEach((c, i) => { const m = memo[i]; if (c && m && m.q) { if (c !== 'default') said[i][m.turn] = chosen(m.q, c); m.q = null; } })});
} for (const k of ['ots', 'cts']) { const {show, ...x} = n[k]; console.log(k, JSON.stringify(x)); for (const s of show) console.log('  ', JSON.stringify(s)); } process.exit(Object.keys(n.ots.wrong).length + Object.keys(n.cts.wrong).length ? 1 : 0); })();
