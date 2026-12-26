// Builds ladder/games.json, the data behind the ladder page (ladder/index.html): every recorded game, newest first,
// with the opponent's team matched to a tournament archetype (teambuilder's forecast: 4+ Pokémon in common with an
// archetype found in the event lists, teambuilder/meta/events).
//
//   node ladder/build-index.mjs        (ladder/record.js runs it after each update)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEvents, assignArchetypes, matchArchetype } from '../teambuilder/src/forecast.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arch = assignArchetypes(loadEvents(path.join(HERE, '..', 'teambuilder', 'meta', 'events')));

// team ids (teams/showdown-teams.json): a game's team name → the team's file id (teambuilder) or engine/recommended/X
const ids = new Map();
try { for (const t of JSON.parse(fs.readFileSync(path.join(HERE, '..', 'teams', 'showdown-teams.json'), 'utf8'))) { ids.set(t.name, t.id); ids.set(t.orig, t.id); } } catch {}

// room → [scrambled label of the opponent's account, whether it has the bot rank] (ladder/record.js)
let met = {};
try { met = JSON.parse(fs.readFileSync(path.join(HERE, 'opponents.json'), 'utf8')).games; } catch {}

// the same team is met again and again: its archetype is looked up once
const known = new Map();
const archetype = team => { const k = team.join('|'); if (!known.has(k)) known.set(k, matchArchetype(arch, team)); return known.get(k); };

const dir = path.join(HERE, 'games');
const games = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(f => f.endsWith('.json')).map(f => {
  const g = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const a = g.them.preview.length ? archetype(g.them.preview) : null;
  const order = s => [...s.leads, ...s.brought.filter(x => !s.leads.includes(x))];
  return {
    room: g.room, date: g.date, result: g.result, turns: g.turns, version: g.version ?? null, arm: g.arm ?? null,
    bot: String(g.us.name || 'Stockvish 1.0').replace(/^[^A-Za-z0-9]+/, ''),
    team: g.us.team || 'Recommended S (ladder Snow)', teamId: ids.get(g.us.team || 'Recommended S (ladder Snow)') || null,
    rating: g.us.ratingBefore ?? null, ratingAfter: g.us.ratingAfter ?? null, oppRating: g.them.rating ?? null, opp: met[g.room]?.[0] ?? null, oppBot: met[g.room]?.[1] ?? null,
    ourBrought: order(g.us), oppTeam: g.them.preview, oppBrought: order(g.them),
    archetype: a ? a.name : 'Unlisted (no tournament archetype)',
    replay: g.showdownReplay || null, file: `replays/${g.room}.html`, log: `logs/${g.room}.log`,
  };
}).sort((x, y) => y.date.localeCompare(x.date));

const versions = JSON.parse(fs.readFileSync(path.join(HERE, 'versions.json'), 'utf8')).versions;
fs.writeFileSync(path.join(HERE, 'games.json'), JSON.stringify({updated: new Date().toISOString(), versions, games}, null, 1) + '\n');
console.log(`ladder/games.json: ${games.length} games, ${new Set(games.map(g => g.archetype)).size} archetypes`);
