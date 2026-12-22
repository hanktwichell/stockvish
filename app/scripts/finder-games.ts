// Records a table of finder games [finalist][opponent][game] for finder-ranking.ts: finder-games.ts <format> <top> <games> <out> [locked,...]
import fs from 'node:fs';
import { findTeams } from '../src/engine/teamfinder.ts';
const [format, top, games, out, locked] = process.argv.slice(2);
const t0 = Date.now();
let rows: any[] = [];
const r = await findTeams(format, { quality: 'normal', include: locked ? locked.split(',') : [], tune: { top: +top, games: +games, onGames: g => { rows = g; } } });
fs.writeFileSync(out, JSON.stringify({ format, rows, teams: r.teams.map(t => ({ s: t.species.join(), w: t.winRate, f: t.fitness })) }));
console.log(out, rows.length, 'games', ((Date.now() - t0) / 1000).toFixed(0) + 's');
process.exit(0);
