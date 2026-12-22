/** Browser build of src/engine/games-file.ts: the same module, fetched from next to the page. */
import { FastGames } from '../src/engine/fast-games.ts';

let loaded: Promise<FastGames> | null = null;
export const loadFastGames = (): Promise<FastGames> => loaded ||= fetch(new URL('games.wasm', self.location.href)).then(async r => {
  if (!r.ok) throw new Error(`games.wasm: ${r.status}`);
  return FastGames.load(await r.arrayBuffer());
});
