/** What a player needs to answer: everything the check used about them, how it works and how often it's wrong. One page that opens anywhere, or JSON with the battles themselves. */
import { STATUS, finding, limits } from '../web/words.js';
import type { Db } from './db.ts';
import { COUNTS, type Service } from './service.ts';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const day = (t: number | null) => t ? new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : '';

export function exportData(db: Db, service: Service, id: string) {
  const a = db.get('SELECT * FROM accounts WHERE id=?', id);
  if (!a) throw new Error('No such account.');
  const matches = db.all(`SELECT m.id, m.event, m.format, m.played, m.checked, m.version, r.* FROM results r JOIN matches m ON m.id=r.match WHERE r.account=? AND ${COUNTS} ORDER BY m.turn`, id, service.version).map(m => ({
    opponent: m.opponent, event: m.event, format: m.format, played: day(m.played), checked: day(m.checked), detector: m.version, turns_judged: m.decisions, turns_not_judged: JSON.parse(m.skipped),
    evidence_bits: m.excess, variance: m.variance,
    games: db.all('SELECT id, played, source, link, log FROM games WHERE match=? ORDER BY played, id', m.match).map(g => ({ id: g.id, played: day(g.played), source: g.source, link: g.link, log: g.log })),
    turns: JSON.parse(m.turns).map((t: any) => ({ game: t.gameId, turn: t.turn, played: t.played, engine_best: t.engine, win_chance_given_up: t.cost, people_play_it_percent: t.human, evidence_bits: t.bits })),
  }));
  // The decision and its reason, without who wrote what: reviewers' names and working notes stay inside.
  const steps = db.all("SELECT at, text FROM notes WHERE account=? AND kind='status' ORDER BY at", id).map(s => ({ at: day(s.at), text: s.text }));
  const f = finding(a, service.study);
  return { made: day(Date.now()), account: a.name, status: STATUS[a.status as keyof typeof STATUS], finding: f.head, meaning: f.text, score_now: a.z, score_corrected_for_repeated_checks: a.corrected, one_in: a.one_in, matches_checked: a.matches, turns_judged: a.decisions, people_checked_here: service.crowd(), what_the_check_can_and_cannot_do: limits(service.study), method: 'https://github.com/hanktwichell/stockvish/blob/main/app/docs/BENCHMARKS.md#fair-play', steps, matches };
}

export function exportPage(d: ReturnType<typeof exportData>): string {
  const plays = (l: string[]) => l.filter(x => !x.endsWith(': —')).map(esc).join('<br>');
  return `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Fair play record</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:900px;margin:32px auto;padding:0 16px;color:#15261f;background:#fff}h1,h2,h3{line-height:1.25}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border-bottom:1px solid #c6d2c8;padding:6px 8px;text-align:left;vertical-align:top}.n{text-align:right}.scroll{overflow-x:auto}</style>
<h1>Fair play record for ${esc(d.account)}</h1><p>Made ${d.made}. Status: ${esc(d.status)}.</p>
<h2>${esc(d.finding)}</h2><p>${esc(d.meaning)}</p>
<p>${d.matches_checked} matches checked, ${d.turns_judged} turns judged. Score ${d.score_now === null ? 'none yet' : Number(d.score_now).toFixed(2)}${d.score_corrected_for_repeated_checks === null ? '' : `, or ${Number(d.score_corrected_for_repeated_checks).toFixed(2)} after correcting for repeated checks`}. A usual strong player scores 0. ${d.people_checked_here.checked} accounts were checked by this organiser; ${d.people_checked_here.expected < 1 ? 'fewer than 1 honest one' : `about ${Math.round(d.people_checked_here.expected)} honest ones`} would be expected to come up for review.</p>
<h2>What the check can and can’t do</h2><ul>${d.what_the_check_can_and_cannot_do.map((l: string) => `<li>${esc(l)}</li>`).join('')}</ul><p><a href="${d.method}">The method and all results</a></p>
<h2>What happened</h2>${d.steps.length ? `<ul>${d.steps.map(s => `<li>${s.at}: ${esc(s.text)}</li>`).join('')}</ul>` : '<p>No case was opened.</p>'}
<h2>Every judged turn</h2><p>“Evidence” is how much this play speaks for an engine’s help, beyond what strong people give by chance in the same position. Plus speaks for help, minus against it. A human move says little, because somebody with help needn’t use it every turn.</p>
${d.matches.map(m => `<h3>Against ${esc(m.opponent)}${m.event ? `, ${esc(m.event)}` : ''}</h3><p>${esc(m.format)}, played ${m.played}. ${m.games.map(g => g.link ? `<a href="${esc(g.link)}">${esc(g.id)}</a>` : esc(g.id)).join(', ')}. Not judged: ${esc(Object.entries(m.turns_not_judged).map(([w, k]) => `${k} (${w})`).join(', ') || 'none')}.</p>
<div class="scroll"><table><tr><th>Game, turn</th><th>Played</th><th>Engine’s best</th><th class="n">Win chance given up</th><th class="n">People play it</th><th class="n">Evidence</th></tr>${m.turns.map((t: any) => `<tr><td>${m.games.findIndex(g => g.id === t.game) + 1}, ${t.turn}</td><td>${plays(t.played)}</td><td>${plays(t.engine_best)}</td><td class="n">${t.win_chance_given_up.toFixed(1)}</td><td class="n">${t.people_play_it_percent}%</td><td class="n">${t.evidence_bits > 0 ? '+' : ''}${t.evidence_bits.toFixed(2)}</td></tr>`).join('')}</table></div>`).join('')}</html>`;
}
