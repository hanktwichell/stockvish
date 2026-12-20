#!/usr/bin/env node
'use strict';
// Checks the worker's `best` op (web/dist/worker.js, after web/build.js) on real positions: plays a local battle in
// Showdown's simulator, and at some of p1's decisions asks the worker as the App would (the log so far as p1 sees it,
// p1's request), on closed and open sheets. Each answer must be one of the request's legal choices, and so must the
// likeliest choice of the `policy` op (the human model, no search) for p1; the opponent's policy must answer too.
//
//   node web/test_best.js [TEAMS.txt] [MS]
const fs = require('fs');
const path = require('path');
const {runBattle} = require('../harness/battle');
const {loadTeams} = require('../harness/lib/teams');
const {heuristicPlayer} = require('../harness/players');
const {legalize} = require('../harness/engine_player');

const DIST = path.join(__dirname, 'dist');

function loadWorker() {
  const pending = [];
  const sandbox = {
    postMessage: m => pending.shift()(m),
  };
  globalThis.self = sandbox;
  globalThis.fetch = async () => ({arrayBuffer: async () => fs.readFileSync(path.join(DIST, 'vgc.wasm'))});
  // eslint-disable-next-line no-eval
  (0, eval)(fs.readFileSync(path.join(DIST, 'worker.js'), 'utf8'));
  return msg => new Promise(res => { pending.push(res); sandbox.onmessage({data: msg}); });
}

async function main() {
  const teamsFile = process.argv[2] || path.join(__dirname, '../teams/recommended.txt');
  const ms = +(process.argv[3] || 300);
  const ask = loadWorker();
  const teams = loadTeams(teamsFile);
  const toText = sets => sets.map(s => `${s.species} @ ${s.item}\nAbility: ${s.ability}\nEVs: ${
    Object.entries(s.evs || {}).map(([k, v]) => `${v} ${k}`).join(' / ')}\n${s.nature} Nature\n${
    s.moves.map(m => `- ${m}`).join('\n')}`).join('\n\n');
  const asked = [];
  const fb = heuristicPlayer();
  const probe = {
    name: 'probe',
    async choose(request, ctx) {
      const n = asked.length;
      if (n < 12) {
        const log = ctx.log().join('\n');
        const open = n % 2 === 1;
        const msg = {op: 'best', id: n, log, request, ms, sheets: open ? 'open' : 'closed',
          teams: open ? [toText(ctx.team), toText(ctx.oppSheet || [])] : [toText(ctx.team), '']};
        const t0 = Date.now();
        const out = await ask(msg);
        const lg = out.choice ? legalize(out.choice, request) : {ok: false};
        const pol = await ask({...msg, op: 'policy', who: 'self', top: 3});
        const pc = pol.policy && pol.policy[0] && pol.policy[0][0];
        const plg = pc ? legalize(pc, request) : {ok: false};
        const opp = request.teamPreview ? null : await ask({...msg, op: 'policy', who: 'opp', top: 2});
        const oppOk = !opp || (Array.isArray(opp.policy) && opp.policy.length > 0);
        asked.push({id: n, preview: !!request.teamPreview, sheets: out.sheets, ok: !!lg.ok && !!plg.ok && oppOk,
          choice: out.choice, p1_win: out.p1_win, top: (out.values || []).slice(0, 2), err: out.error || pol.error,
          human: pol.policy && pol.policy[0], opp: opp && opp.policy && opp.policy[0], ms: Date.now() - t0});
        if (lg.ok) return lg.choice;
      }
      return fb.choose(request, ctx);
    },
  };
  const t1 = teams[0], t2 = teams[1 % teams.length];
  await runBattle({seed: 'best', p1: {name: 'A', team: t1.sets, player: probe}, p2: {name: 'B', team: t2.sets, player: fb}});
  for (const a of asked) console.log(JSON.stringify(a));
  const bad = asked.filter(a => !a.ok);
  console.log(`${asked.length} asked, ${bad.length} not legal`);
  process.exit(bad.length ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
