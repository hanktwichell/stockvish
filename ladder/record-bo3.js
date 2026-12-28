#!/usr/bin/env node
'use strict';
// The best-of-three ladder ([Gen 9 Champions] VGC 2026 Reg M-D (Bo3)): turns the ladder client's files into ladder/bo3.json, the
// data behind the ladder page's best-of-three part. A match is up to three games with the same teams and open team sheets, and one
// rating change. It has its own ratings, so its matches are kept apart from the other ladder's games (record.js, which runs this).
//
//   node ladder/record-bo3.js GAMES_DIR [OUT.json]      GAMES_DIR: game-bestof3-*.json (matches) and battle-*.json (their games)
// Opponents' names are left out: each is a scrambled label, as in opponents.json. The Showdown replays are as played.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const {clean, own} = require('./labels.js');
const [dir, out = path.join(__dirname, 'bo3.json')] = process.argv.slice(2);
if (!dir) { console.error('usage: node ladder/record-bo3.js GAMES_DIR [OUT.json]'); process.exit(2); }
const toID = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const read = f => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; } };
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')) : [];
let labels = null; for (const f of ['..', '../..']) try { labels ||= JSON.parse(fs.readFileSync(path.join(dir, f, 'opp-labels.json'), 'utf8')); } catch {}

/** Which version played: the folder of the program that ran, tyranitar-vX.Y/, salamence-vX.Y/, metagross-vX.Y/ or vX.Y/engine/. */
const version = p => { const m = /:path=[^:]*\/((?:tyranitar|salamence|metagross)-)?v(\d+\.\d+(?:\.\d+)?)\//.exec(p || ''); return m ? (m[1] || '') + m[2] : null; };
/** A room's name without the code that lets people into a private one; private games get no replay link either. */
const open = room => room.replace(/^((battle|game-bestof\d+)-[a-z0-9]+-\d+)-.*/, '$1');
/** What a side brought, leads first, by the names shown at preview. */
function brought(log, side) {
  const s = [], nick = {};
  for (const l of log) { const p = l.split('|'); if (!/^(switch|drag|replace)$/.test(p[1]) || !p[2].startsWith(side)) continue;
    const who = p[2].replace(/^p\d[a-d]?: /, ''); if (nick[who]) continue; nick[who] = p[3].split(',')[0]; if (!s.includes(nick[who])) s.push(nick[who]); }
  return s;
}
const ratings = raw => Object.fromEntries((raw || []).map(l => /^\|raw\|(.+?)'s rating: (\d+) &rarr; <strong>(\d+)</.exec(l)).filter(Boolean).map(m => [toID(m[1]), {before: +m[2], after: +m[3]}]));

const games = new Map(files.filter(f => f.startsWith('battle-')).map(f => [f.slice(0, -5), read(f)])), matches = [];
for (const f of files.filter(f => f.startsWith('game-bestof'))) {
  const m = read(f); if (!m || own(m.opponent)) continue;
  const gs = m.games.map(r => games.get(r)).filter(Boolean); if (!gs.length) continue;
  const name = ((gs[0].log || []).find(l => l.startsWith(`|player|${gs[0].side}|`)) || '').split('|')[3] || '', foe = gs[0].side === 'p1' ? 'p2' : 'p1', id = toID(m.opponent);
  const R = Object.assign({}, ...gs.map(g => ratings(g.raw))), us = R[toID(name)], them = R[id], t = (gs[0].raw || []).find(l => /^\|t:\|\d/.test(l));
  matches.push({room: open(m.room), date: t ? new Date(+t.slice(4) * 1000).toISOString() : m.ended, result: m.result, wins: m.wins, losses: m.losses, version: version(gs[0].player), arm: m.arm,
    bot: name.replace(/^[^A-Za-z0-9]+/, ''), team: clean(m.teamName), rating: us ? us.before : gs[0].ratings[gs[0].side] ?? null, ratingAfter: us ? us.after : null, oppRating: them ? them.before : gs[0].ratings[foe] ?? null,
    opp: labels && id ? crypto.createHash('sha256').update(labels.salt + id).digest('hex').slice(0, 10) : null, oppBot: labels ? labels.ranks[id] ?? null : null,
    oppTeam: (gs[0].log || []).filter(l => l.startsWith(`|poke|${foe}|`)).map(l => l.split('|')[3].split(',')[0]), note: m.note ? 'ended early' : null,
    games: gs.map(g => ({result: g.result, turns: g.turns, ourBrought: brought(g.log || [], g.side), oppBrought: brought(g.log || [], g.side === 'p1' ? 'p2' : 'p1'), openSheets: !!g.ots, replay: g.room === open(g.room) && g.replay || null}))});
}
matches.sort((a, b) => b.date.localeCompare(a.date));
(async () => {
// the opponent's archetype, matched as build-index.mjs does for the other ladder; without the event lists the matches are still recorded
try {
  const {loadEvents, assignArchetypes, matchArchetype} = await import('../teambuilder/src/forecast.mjs');
  const arch = assignArchetypes(loadEvents(path.join(__dirname, '..', 'teambuilder', 'meta', 'events'))), known = new Map();
  for (const m of matches) { const k = m.oppTeam.join('|'); if (!known.has(k)) known.set(k, m.oppTeam.length ? matchArchetype(arch, m.oppTeam) : null); m.archetype = known.get(k) ? known.get(k).name : null; }
} catch (e) { console.error('no archetypes: ' + e.message); }
fs.writeFileSync(out, JSON.stringify({about: 'Best-of-three ladder matches, newest first. Written by ladder/record-bo3.js.', updated: new Date().toISOString(), matches}, null, 1) + '\n');
console.log(`recorded ${matches.length} best-of-three matches`);
})();
