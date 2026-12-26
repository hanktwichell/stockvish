import { toId } from './log.ts';
/** The games of one match share this: the same two people with the same two teams (as checkFairPlay groups them). */
export const matchKey = (players: string[], teams: string[][]) => players.map((p, s) => `${toId(p)}: ${teams[s].map(toId).sort().join()}`).sort().join(' | ');
