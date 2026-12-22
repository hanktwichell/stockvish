import { parentPort } from 'node:worker_threads';
import { evalPairs, rolloutPairs, playGames, lookaheadPairs } from './sim.ts';
import { clearDamageCache } from './eval.ts';
import { loadFastGames } from './games-file.ts';

parentPort!.on('message', async (msg: any) => {
  try {
    // A fresh damage cache per task keeps results independent of which worker ran what before,
    // so the same search gives the same answer every time.
    clearDamageCache();
    let out: number[];
    if (msg.type === 'pairs') out = evalPairs(msg.json, msg.items, msg.extraTurns || 0);
    else if (msg.type === 'rollouts') out = rolloutPairs(msg.json, msg.items);
    else if (msg.type === 'lookahead') out = lookaheadPairs(msg.json, msg.items, msg.k || 4);
    else if (msg.type === 'matches') out = (await loadFastGames()).play(msg.items);
    else if (msg.type === 'picks') out = (await loadFastGames()).picks(msg.items);
    else if (msg.type === 'games') out = playGames(msg.items);
    else throw new Error('unknown task ' + msg.type);
    parentPort!.postMessage({ id: msg.id, out });
  } catch (e) {
    parentPort!.postMessage({ id: msg.id, error: (e as Error).stack || String(e) });
  }
});
