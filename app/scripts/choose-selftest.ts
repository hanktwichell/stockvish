/**
 * Self-test for src/engine/choose.ts: plays full games in Showdown's own simulator, the app's
 * bestChoice (p1) against Showdown's random player (p2), the way an arena would drive it. Fails if a
 * choice is rejected or a game doesn't finish.
 *
 *   npm run choose-selftest -- --games 2 --ms 1000
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bestChoice, shutdown } from '../src/engine/choose.ts';

const require = createRequire(import.meta.url);
const PS = require('pokemon-showdown');
const { RandomPlayerAI } = require('pokemon-showdown/dist/sim/tools/random-player-ai.js');

const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const games = Number(arg('games', '2'));
const ms = Number(arg('ms', '1000'));
const format = arg('format', 'gen9championsvgc2026regmc');
const here = path.dirname(fileURLToPath(import.meta.url));
const team = (f: string) => PS.Teams.pack(PS.Teams.import(readFileSync(path.join(here, '../test/fixtures', f), 'utf8')));

async function playOne(seed: number): Promise<{ winner: string; turns: number; choices: number; errors: string[] }> {
  const stream = new PS.BattleStream();
  const streams = PS.getPlayerStreams(stream);
  const p2 = new RandomPlayerAI(streams.p2, { seed: [seed, 2, 3, 4] });
  void p2.start();
  const log: string[] = [];
  const errors: string[] = [];
  let pending: any = null, choices = 0, winner = '', turns = 0;

  const decide = async () => {
    const req = pending;
    pending = null;
    const c = await bestChoice(format, log, req, { ms });
    if (!c) return;
    choices++;
    void streams.p1.write(c);
  };
  void (async () => {
    for await (const chunk of streams.omniscient) {
      for (const line of String(chunk).split('\n')) {
        if (line.startsWith('|win|')) winner = line.slice(5);
        if (line.startsWith('|turn|')) turns = Number(line.slice(6));
      }
    }
  })();
  const p1Done = (async () => {
    for await (const chunk of streams.p1) {
      const lines = String(chunk).split('\n');
      let gotRequest = false;
      for (const line of lines) {
        if (line.startsWith('|request|')) {
          const req = JSON.parse(line.slice(9));
          if (!req.wait) { pending = req; gotRequest = true; }
        } else if (line.startsWith('|error|')) {
          errors.push(line);
          void streams.p1.write('default');
        } else if (line) log.push(line);
      }
      // Showdown's player stream sends the turn's log first, then the request: decide on the request.
      if (pending && gotRequest) await decide();
      if (lines.some(l => l.startsWith('|win|') || l === '|tie')) break;
    }
  })();
  void stream.write(`>start ${JSON.stringify({ formatid: format, seed: [seed, 7, 11, 13] })}\n` +
    `>player p1 ${JSON.stringify({ name: 'App', team: team('team-mine.txt') })}\n` +
    `>player p2 ${JSON.stringify({ name: 'Random', team: team('team-opp.txt') })}`);
  await p1Done;
  return { winner, turns, choices, errors };
}

let failed = false, wins = 0;
for (let g = 0; g < games; g++) {
  const t0 = Date.now();
  const r = await playOne(100 + g);
  if (r.winner === 'App') wins++;
  console.log(`game ${g + 1}: winner ${r.winner || '?'} after ${r.turns} turns, ${r.choices} choices, ${r.errors.length} rejected, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  for (const e of r.errors) console.log('  ' + e);
  if (r.errors.length || !r.winner) failed = true;
}
console.log(`bestChoice won ${wins}/${games} against Showdown's random player`);
shutdown();
process.exit(failed ? 1 : 0);
