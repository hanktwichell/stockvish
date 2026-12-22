// Runs the finder with several seeds and saves each run's teams for finder-judge.ts: finder-find.ts <format> <quality> <out> <seed,...> [tune options as JSON]
import fs from 'node:fs';
import { findTeams } from '../src/engine/teamfinder.ts';
const [format, quality, out, seeds, q] = process.argv.slice(2);
const runs: any[] = [];
for (const seed of seeds.split(',').map(Number)) {
  const r = await findTeams(format, { quality: quality as any, tune: { seed, ...(q ? JSON.parse(q) : {}) } });
  runs.push({ seed, ms: r.ms, games: r.games, teams: r.teams.map(t => ({ species: t.species, paste: t.paste, winRate: t.expected ?? t.winRate, games: t.games })) });
  console.log(out.split('/').pop(), seed, `${(r.ms / 1000).toFixed(0)}s, ${r.games} games;`, r.teams.slice(0, 3).map(t => `${t.winRate}% ${t.species.join('/')}`).join(' | '));
}
fs.writeFileSync(out, JSON.stringify(runs));
process.exit(0);
