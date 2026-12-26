/**
 * End-to-end smoke test: downloads usage stats, builds sets, analyses a team preview and searches
 * a lead turn under both open and closed team sheets. Run with `npm test`.
 */
import assert from 'node:assert/strict';
import { listVgcFormats, getFormat, isRestricted } from '../src/data/formats.ts';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory, exportTeam, validateTeam } from '../src/data/sets.ts';
import { analysePreview } from '../src/engine/preview.ts';
import { bestMove } from '../src/engine/search.ts';
import { boardReport } from '../src/engine/report.ts';
import { reviewGame } from '../src/engine/review.ts';
import { inferReplaySets, boardFromReplay } from '../src/engine/replay-board.ts';
import { positionLog } from '../src/engine/position-log.ts';
import { parseReplay } from '../src/data/replay.ts';
import { readFileSync } from 'node:fs';
import { getPool } from '../src/engine/pool.ts';
import type { Board } from '../src/engine/types.ts';

const formatId = process.argv[2] || listVgcFormats().find(f => f.id.includes('regmc'))?.id || listVgcFormats()[0].id;
console.log('Format:', formatId);

const usage = await loadUsage(formatId);
assert.ok(usage && usage.entries.length > 20, 'usage stats loaded');
const factory = new SetFactory(formatId, usage);
const top = usage!.entries.slice(0, 24).map(e => factory.likelySet(e.species));
const pickTeam = (offset: number) => {
  const team = [];
  const seen = new Set<string>(), items = new Set<string>();
  for (const s of top.slice(offset).concat(top)) {
    if (team.length === 6) break;
    if (seen.has(s.species) || (s.item && items.has(s.item))) continue;
    const limit = getFormat(formatId).restrictedLimit;
    if (limit !== null && isRestricted(factory.dex, s.species) && team.filter(x => isRestricted(factory.dex, x.species)).length >= limit) continue;
    seen.add(s.species); if (s.item) items.add(s.item);
    team.push(s);
  }
  return team;
};
const mine = pickTeam(0), theirs = pickTeam(6);
console.log('Your team:', mine.map(s => s.species).join(', '));
console.log('Their team:', theirs.map(s => s.species).join(', '));
const problems = validateTeam(formatId, mine);
assert.deepEqual(problems, [], 'generated team is legal: ' + problems.join('; '));
assert.ok(exportTeam(mine).includes(mine[0].species));

const preview = await analysePreview(formatId, mine, theirs, 'fast');
assert.ok(preview.mine.length > 0 && preview.mine[0].lead.length === 2, 'preview recommends a lead');
console.log(`Preview: lead ${preview.mine[0].lead.join(' + ')}, back ${preview.mine[0].back.join(', ')} (${preview.mine[0].winChance}%)`);

const pick = preview.mine[0], opp = preview.opponent[0];
const board = (sheets: 'open' | 'closed'): Board => ({
  formatId, sheets, leadTurn: true, turn: 1, field: {},
  mine: { mons: [...pick.lead, ...pick.back].map(n => mine.find(s => s.species === n)!).map((set, i) => ({ species: set.species, set, hp: 100, slot: i < 2 ? i as 0 | 1 : null, brought: true })) },
  opp: { mons: theirs.map(set => ({ species: set.species, set: sheets === 'open' ? set : undefined, hp: 100, slot: opp.lead.includes(set.species) ? opp.lead.indexOf(set.species) as 0 | 1 : null })) },
});
const report = boardReport(board('closed'), factory);
assert.equal(report.speed.length, 4, 'speed order lists all four actives');
assert.ok(report.calcs.length >= 8 && report.calcs.every(c => c.lines.every(l => l.max >= l.min)), 'damage calcs for every matchup');
assert.ok(report.switchIns.some(x => x.side === 0) && report.switchIns.some(x => x.side === 1), 'switch-in calcs for both benches');
assert.ok(report.switchIns.every(x => x.hits.length === 2 && x.hits.every(h => h.max >= h.min)), 'each benched Pokémon faces both attackers');
console.log(`Report: ${report.calcs.length} matchups, ${report.switchIns.length} switch-ins (${report.switchIns[0].species}: ${report.switchIns[0].hits.map(h => `${h.attacker} ${h.move} ${h.min}-${h.max}%`).join(', ')}), fastest ${report.speed[0].species} (${report.speed[0].speed})`);
for (const sheets of ['open', 'closed'] as const) {
  const r = await bestMove(board(sheets), 'fast');
  assert.ok(r.best.length > 0, 'search returns moves');
  console.log(`Best move (${sheets} sheets): ${r.best[0].labels.join(' / ')} — score ${r.best[0].score}, ${r.sims} sims, ${(r.ms / 1000).toFixed(1)}s`);
}
// Game review of the fixture replay's first turns, from the winner's side.
const replay = parseReplay(readFileSync(new URL('./fixtures/regmc-sample.log', import.meta.url), 'utf8'));
const review = await reviewGame(replay, 0, factory, 'fast', undefined, 3);
assert.equal(review.turns.length, 3);
assert.ok(review.turns.some(t => t.grade), 'review grades at least one turn');
console.log(`Review: ${review.turns.map(t => t.grade || 'skipped').join(', ')} — accuracy ${review.accuracy}`);
// With one Pokémon left the engine writes "move 4" where we write "move 4, pass": both have a name. And it's asked about the play that was made.
const last = replay.turns.flatMap(t => ([0, 1] as const).map(side => ({ t: t.turn, side, out: t.sides[side].mons.filter(m => m.slot !== null && !m.fainted).length }))).find(x => x.out === 1);
if (last) {
  const { labels } = positionLog(boardFromReplay(replay, last.t, last.side, inferReplaySets(replay, factory), 'open'), factory), lone = Object.keys(labels).filter(c => /^move \d/.test(c) && !c.includes(','));
  assert.ok(lone.length && lone.every(c => labels[c].length), 'a lone Pokémon’s choices are named');
}
assert.ok(last, 'the game has such a turn');
const asked: any[] = [], fake = { ask: async (m: any) => { asked.push(m); return m.op === 'policy' ? { op: 'policy', policy: [] } : { values: [[m.plays?.[0] || 'move 1', 0.5]], policy: [], value: 0.5 }; } };
const rusty = await reviewGame(replay, 0, factory, 'fast', undefined, 2, { engine: fake, ms: 1 });
assert.ok(asked.filter(m => m.op === 'best').every(m => m.plays?.length), 'the review asks about the plays that were made');
assert.ok(rusty.turns.every(t => t.grade === 'best'), 'and marks them');
// Open team sheets (|showteam|) carry no EVs / SP: inference fills spreads and keeps the nature.
const sheet = { ...replay, sets: [replay.teams[0].map(sp => ({ ...factory.likelySet(sp), evs: undefined as any, nature: 'Hasty' })), null] as any };
const filled = inferReplaySets(sheet, factory)[0];
assert.ok(filled.every(s => Object.values(s.evs).reduce((a, b) => a + b, 0) > 0), 'open-sheet sets get a spread');
assert.ok(filled.every(s => s.nature === 'Hasty'), "open-sheet sets keep the sheet's nature");
getPool().close();
console.log('Smoke test passed.');
process.exit(0);
