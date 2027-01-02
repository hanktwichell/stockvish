#!/usr/bin/env node
'use strict';
// The random battle ladders, played by Stockvish Ditto: [Gen 9 Champions] Random Doubles Battle and, with --singles, [Gen 9] Random Battle.
// Turns the ladder client's files into ladder/random.json or ladder/random-singles.json, the data behind /ladder/random/ and /ladder/random-singles/. Showdown deals every team there, so there are no
// teams or play styles to compare, and it has its own ratings: these games are kept apart from the other ladders (record.js, which runs this).
//
//   node ladder/record-random.js GAMES_DIR [OUT.json] [--singles]
// Opponents' names are left out: each is a scrambled label, as in opponents.json. The Showdown replays are as played.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const {own} = require('./labels.js');
const singles = process.argv.includes('--singles'), format = singles ? 'gen9randombattle' : 'gen9championsrandomdoublesbattle', kind = singles ? 'singles' : 'doubles';
const [dir, out = path.join(__dirname, singles ? 'random-singles.json' : 'random.json')] = process.argv.slice(2).filter(a => a !== '--singles');
if (!dir) { console.error('usage: node ladder/record-random.js GAMES_DIR [OUT.json]'); process.exit(2); }
const toID = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const read = f => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; } };
let labels = null; for (const f of ['..', '../..']) try { labels ||= JSON.parse(fs.readFileSync(path.join(dir, f, 'opp-labels.json'), 'utf8')); } catch {}

/** Which version played: in doubles the folder of the program that ran, ditto-vX.Y/; in singles the player's name, ditto-singles-X.Y (v1.0, the first, was plain ditto-singles). */
const version = p => { const s = /^ditto-singles(?:-(\d+(?:\.\d+)+))?$/.exec(p || ''); if (s) return 'ditto-singles-' + (s[1] || '1.0');
  const m = /:path=[^:]*\/ditto-v(\d+\.\d+)\//.exec(p || ''); return m ? 'ditto-' + m[1] : null; };
/** A room's name without the code that lets people into a private one; private games get no replay link either. */
const open = room => room.replace(/^(battle-[a-z0-9]+-\d+)-.*/, '$1');
/** The Pokémon a side showed, leads first: with random teams nobody sees the rest. */
function shown(log, side) {
  const s = new Map();   // by nickname: a Mega or a busted Mimikyu is still the same one
  for (const l of log) { const p = l.split('|'); if (!/^(switch|drag|replace)$/.test(p[1]) || !p[2].startsWith(side)) continue;
    const who = p[2].replace(/^p\d[a-d]?: /, ''); if (!s.has(who)) s.set(who, p[3].split(',')[0]); }
  return [...s.values()];
}
const ratings = raw => Object.fromEntries((raw || []).map(l => /^\|raw\|(.+?)'s rating: (\d+) &rarr; <strong>(\d+)</.exec(l)).filter(Boolean).map(m => [toID(m[1]), {before: +m[2], after: +m[3]}]));

/** For the engines' builders, every choice of a game: TURN:VALUE:SHARE in singles, TURN:VALUE:HUMAN:SHARE in doubles. VALUE is the win chance (%) the engine
 *  gave itself, HUMAN the figure it calls "human", SHARE how often it wanted the play it chose (%); a dash where it said none. */
function values(g) {
  const hundred = m => m ? Math.round(m[1] * 100) : '-';
  return (g.thinking || []).map((t, i) => {
    const said = (t.info || []).join(' '), v = /value ([\d.]+)/.exec(said);
    if (!singles) { const p = (t.policy || []).find(x => x.choice === t.choice); return `${t.turn ?? '?'}:${hundred(v)}:${hundred(/human ([\d.]+)/.exec(said))}:${p ? Math.round(p.p * 100) : '-'}`; }
    const share = v && new RegExp((t.answer || '').replace(/[^a-z0-9 ]/g, '') + ' (\\d+)%').exec(said);
    return `${((g.choices || [])[i] || {}).turn ?? '?'}:${hundred(v)}:${share ? share[1] : '-'}`;
  }).join(' ');
}

const games = [], lines = [];
for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^battle-.*\.json$/.test(f)) : []) {
  const g = read(f); if (!g || g.format !== format || own(g.opponent)) continue;
  const foe = g.side === 'p1' ? 'p2' : 'p1', log = g.log || [], id = toID(g.opponent), t = log.find(l => /^\|t:\|\d/.test(l));
  const name = (log.find(l => l.startsWith(`|player|${g.side}|`)) || '').split('|')[3] || '', R = ratings(g.raw), us = R[toID(name)], them = R[id], think = (g.thinking || []).filter(x => !x.preview);
  games.push({room: open(g.room), date: t ? new Date(+t.slice(4) * 1000).toISOString().slice(0, 19) + 'Z' : fs.statSync(path.join(dir, f)).mtime.toISOString().slice(0, 19) + 'Z', result: g.result, turns: g.turns, version: version(g.player), bot: name.replace(/^[^A-Za-z0-9]+/, ''),
    rating: us ? us.before : g.ratings[g.side] ?? null, ratingAfter: us ? us.after : null, oppRating: them ? them.before : g.ratings[foe] ?? null,
    opp: labels && id ? crypto.createHash('sha256').update(labels.salt + id).digest('hex').slice(0, 10) : null, oppBot: labels ? labels.ranks[id] ?? null : null,
    ourTeam: shown(log, g.side), oppTeam: shown(log, foe), decisions: think.length, missed: think.filter(x => singles ? !x.answer || x.answer === 'default' : !x.engine).length, replay: g.room === open(g.room) && g.replay || null});
  const G = games.at(-1), room = /-(\d+)$/.exec(G.room)[1].slice(-7), won = g.result[0].toUpperCase();
  if ((g.thinking || []).length) lines.push(singles ? `${room} ${won} ${values(g)}` : `${G.oppRating ?? '-'} ${room} ${G.version} ${won} ${values(g)}`);
}
games.sort((a, b) => b.date.localeCompare(a.date));
fs.writeFileSync(out, JSON.stringify({about: `Random ${kind} ladder games, newest first. Written by ladder/record-random.js.`, updated: new Date().toISOString(), games}, null, 1) + '\n');
fs.writeFileSync(path.join(path.dirname(out), `random-${kind}-values.txt`), lines.sort().join('\n') + '\n');
console.log(`recorded ${games.length} random ${kind} games`);
