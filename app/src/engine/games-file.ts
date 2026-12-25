/** The finder's fast games on the local app. The browser build has its own: web-src/games-file-web.ts. */
import { readFile } from 'node:fs/promises';
import { FastGames } from './fast-games.ts';

let loaded: Promise<FastGames> | null = null;
export const loadFastGames = (): Promise<FastGames> => loaded ||= readFile(new URL('../../web/games.wasm', import.meta.url)).then(b => FastGames.load(b));
