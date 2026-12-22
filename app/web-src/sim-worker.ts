/** Browser build of src/engine/worker.ts: one simulation worker. */
import { evalPairs, rolloutPairs, playGames, lookaheadPairs } from '../src/engine/sim.ts';
import { clearDamageCache } from '../src/engine/eval.ts';
import { loadFastGames } from './games-file-web.ts';

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data;
  try {
    clearDamageCache();
    let out: number[];
    if (msg.type === 'pairs') out = evalPairs(msg.json, msg.items, msg.extraTurns || 0);
    else if (msg.type === 'rollouts') out = rolloutPairs(msg.json, msg.items);
    else if (msg.type === 'lookahead') out = lookaheadPairs(msg.json, msg.items, msg.k || 4);
    else if (msg.type === 'matches') out = (await loadFastGames()).play(msg.items);
    else if (msg.type === 'picks') out = (await loadFastGames()).picks(msg.items);
    else if (msg.type === 'games') out = playGames(msg.items);
    else throw new Error('unknown task ' + msg.type);
    self.postMessage({ id: msg.id, out });
  } catch (err) {
    self.postMessage({ id: msg.id, error: (err as Error).stack || String(err) });
  }
};
