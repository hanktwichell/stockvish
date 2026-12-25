/**
 * Made-up players on a LOCAL Showdown server, for trying the whole product and for making the demo.
 *
 *   SHOWDOWN_DIR=... node test/bots.cjs [--server ws://127.0.0.1:8123/showdown/websocket] [--rounds 5] [--at-once 3]
 *
 * "Honest" players pick what the engine's model of human play says a person might do; one player (the last) plays
 * Stockvish's own move every turn. Uses the Engine project's Showdown client, which refuses servers that aren't local.
 */
const path = require('path'), { spawn } = require('child_process'), readline = require('readline');
const ENGINE = path.join(__dirname, '../../engine'), APP = path.join(__dirname, '../../app');
const { LadderClient } = require(path.join(ENGINE, 'harness/ladder.js')), { makePlayer } = require(path.join(ENGINE, 'harness/players.js'));
const { loadTeams, validate } = require(path.join(ENGINE, 'harness/lib/teams.js')), { Teams } = require(path.join(ENGINE, 'harness/lib/sd.js'));
const opt = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const server = opt('server', 'ws://127.0.0.1:8123/showdown/websocket'), rounds = +opt('rounds', 5), atOnce = +opt('at-once', 3), format = 'gen9championsvgc2026regmdbo3';
const NAMES = ['Maple Otter', 'Tin Lantern', 'Pocket Comet', 'Salt Marsh', 'Velvet Anvil', 'Copper Finch', 'Paper Glacier', 'Hazel Orbit', 'Quiet Harbour', 'Lemon Static'];
const FOLLOWER = NAMES.length - 1;

/** The app's engine in a process of its own. */
function host() {
  const p = spawn(process.execPath, [path.join(APP, 'scripts/rust-host.cjs')], { stdio: ['pipe', 'pipe', 'inherit'] }), waits = new Map(); let next = 1;
  readline.createInterface({ input: p.stdout }).on('line', l => { const m = JSON.parse(l); waits.get(m.id)?.(m); waits.delete(m.id); });
  return { ask: m => new Promise(ok => { const id = next++; waits.set(id, ok); p.stdin.write(JSON.stringify({ ...m, id }) + '\n'); }), close: () => p.kill() };
}
const hosts = Array.from({ length: atOnce }, host), stats = { asked: 0, fallback: 0 };

function player(engine, follows) {
  const rest = makePlayer('heuristic-log');
  return {
    name: follows ? 'follower' : 'person',
    async choose(request, ctx) {
      if (request.teamPreview || request.forceSwitch || ctx.error || !ctx.oppSheet.length) return rest.choose(request, ctx);
      const theirs = ctx.oppSheet.map(s => ({ ...s, name: s.species, level: 50, nature: s.nature || 'Serious', evs: { hp: 32, atk: 0, def: 0, spa: 0, spd: 2, spe: 32 }, ivs: {} }));
      const q = { log: ctx.log().join('\n'), request, sheets: 'open', teams: [Teams.export(ctx.team), Teams.export(theirs)] };
      stats.asked++;
      const a = await engine.ask(follows ? { op: 'best', ...q, ms: 600, seed: 1 + Math.floor(ctx.rng() * 1e6), top: 5 } : { op: 'policy', who: 'self', ...q, top: 300 });
      if (follows && a.choice) return a.choice;
      if (!follows && a.policy?.length) { let left = ctx.rng() * a.policy.reduce((t, x) => t + x[1], 0); return (a.policy.find(x => (left -= x[1]) <= 0) || a.policy[0])[0]; }
      if (!stats.fallback++) console.log('no answer from the engine:', a.error || JSON.stringify(a).slice(0, 200));
      return rest.choose(request, ctx);
    },
  };
}

async function main() {
  const teams = loadTeams(path.join(ENGINE, 'teams/real/online-2026-12.txt')).filter(t => !validate(t.sets).length).slice(0, NAMES.length);
  // Round robin by the circle method.
  const order = NAMES.map((_, i) => i), queue = [];
  for (let r = 0; r < rounds; r++) { for (let i = 0; i < order.length / 2; i++) queue.push([order[i], order[order.length - 1 - i]]); order.splice(1, 0, order.pop()); }
  const playing = new Set(); let done = 0; const total = queue.length, t0 = Date.now();
  const one = async engine => {
    for (;;) {
      const at = queue.findIndex(p => !p.some(x => playing.has(x)));
      if (at < 0) { if (!queue.length) return; await new Promise(r => setTimeout(r, 1000)); continue; }
      const [a, b] = queue.splice(at, 1)[0]; playing.add(a); playing.add(b);
      const client = (i, mode, foe) => new LadderClient({ server, format, name: NAMES[i], pass: '', player: player(engine, i === FOLLOWER), team: teams[i].sets, teamName: teams[i].name, mode, opponent: NAMES[foe], games: 1, log: opt('verbose') ? console.log : () => {} });
      const accepter = client(b, 'accept', a), waiting = accepter.run(); waiting.catch(() => {});
      await new Promise(r => setTimeout(r, 1500));
      try { await Promise.all([client(a, 'challenge', b).run(), waiting]); console.log(`${++done}/${total} ${NAMES[a]} v ${NAMES[b]} (${Math.round((Date.now() - t0) / 1000)} s)`); } catch (e) { console.log(`${NAMES[a]} v ${NAMES[b]} failed: ${e.message}`); }
      playing.delete(a); playing.delete(b);
    }
  };
  await Promise.all(hosts.map(one)); hosts.forEach(h => h.close());
  console.log(`${done} matches; ${stats.asked} choices asked, ${stats.fallback} without an answer`); process.exit(0);
}
main();
