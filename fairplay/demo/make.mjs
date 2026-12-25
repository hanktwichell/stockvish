/**
 * Makes demo.json.gz from a service that test/bots.cjs played on:  node demo/make.mjs DATA-FOLDER
 * Only matches between the bots' made-up names are taken, so nobody real can end up in it.
 */
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
const NAMES = new Set(['Maple Otter', 'Tin Lantern', 'Pocket Comet', 'Salt Marsh', 'Velvet Anvil', 'Copper Finch', 'Paper Glacier', 'Hazel Orbit', 'Quiet Harbour', 'Lemon Static']);
const db = new DatabaseSync(path.join(process.argv[2], 'fairplay.db'), { readOnly: true }), matches = [], left = [];
for (const m of db.prepare("SELECT * FROM matches WHERE state='done' ORDER BY turn").all()) {
  const games = db.prepare('SELECT * FROM games WHERE match=? ORDER BY played, id').all(m.id);
  if (!games.every(g => NAMES.has(g.p1) && NAMES.has(g.p2))) { left.push(m.id); continue; }
  const ids = new Map(games.map((g, i) => [g.id, `demo-${matches.length + 1}-${i + 1}`]));
  const people = db.prepare('SELECT r.*, a.name FROM results r JOIN accounts a ON a.id=r.account WHERE match=?').all(m.id).map(r => ({
    name: r.name, games: [{ opponent: r.opponent }], decisions: r.decisions, excess: r.excess, variance: r.variance, open: r.open, givenUp: r.given_up, picks: r.picks, skipped: JSON.parse(r.skipped), turns: JSON.parse(r.turns).map(t => ({ ...t, gameId: ids.get(t.gameId) })),
  }));
  matches.push({ games: games.map(g => ({ id: ids.get(g.id), log: g.log, format: g.format })), report: { people } });
}
const demo = { event: 'Made-up Winter Cup', matches, labels: { lemonstatic: 'Robin Example', mapleotter: 'Sam Sample', tinlantern: 'Kit Placeholder' } };
writeFileSync(new URL('demo.json.gz', import.meta.url), gzipSync(JSON.stringify(demo), { level: 9 }));
console.log(`${matches.length} matches in the demo, ${left.length} left out`);
