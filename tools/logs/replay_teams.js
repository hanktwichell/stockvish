#!/usr/bin/env node
'use strict';
// The teams in open-team-sheet replays (`|showteam|` lines, the Bo3 formats), as a team file.
//
//   node tools/logs/replay_teams.js IN.jsonl OUT.txt [--min-rating R] [--anon]
//
// IN: tools/logs/fetch_replays.py's JSONL. Each distinct team once (a Bo3 match shows the same sheets up to three
// times; a player's team counts once however often it was seen), with the player's rating where the log has it.
// Open sheets show no stat points: the sets carry none (blend_real.py counts such sets for everything but the
// spread; real_pool.py leaves them out). Teams with a species, move, item or ability the dex lacks are left out.
// Logs are data: parsed, never run.
const fs = require('fs');
const path = require('path');
const H = path.join(__dirname, '../../harness');
const {Teams, toID, FORMAT} = require(path.join(H, 'lib/sd'));

const dexData = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/dex.json'), 'utf8'));
const known = {
  species: new Set(dexData.species.map(s => toID(s.name))),
  moves: new Set(dexData.moves.map(s => toID(s.name))),
  items: new Set(dexData.items.map(s => toID(s.name))),
  abilities: new Set(dexData.abilities.map(s => toID(s.name))),
};

function ok(team) {
  if (!team || team.length !== 6) return false;
  return team.every(s => known.species.has(toID(s.species)) && (!s.item || known.items.has(toID(s.item))) &&
    (!s.ability || known.abilities.has(toID(s.ability))) && s.moves.every(m => known.moves.has(toID(m))));
}

function main() {
  const args = process.argv.slice(2);
  let minRating = 0;
  const i = args.indexOf('--min-rating');
  if (i >= 0) { minRating = +args[i + 1]; args.splice(i, 2); }
  const anon = args.includes('--anon');   // number the players instead of naming them (what the repo keeps)
  if (anon) args.splice(args.indexOf('--anon'), 1);
  const [inp, out] = args;
  const teams = new Map();   // key -> {team, player, rating}
  let battles = 0, bad = 0;
  for (const line of fs.readFileSync(inp, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const rec = JSON.parse(line);
    battles++;
    const lines = rec.log.split('\n');
    const names = {};
    const rating = {};
    for (const l of lines) {
      let m = /^\|player\|(p[12])\|([^|]*)\|[^|]*\|?(\d*)/.exec(l);
      if (m && m[2]) { names[m[1]] = m[2]; if (m[3]) rating[m[1]] = +m[3]; }
      m = /^\|raw\|(.+?)'s rating: (\d+)/.exec(l);
      if (m) for (const s of ['p1', 'p2']) if (names[s] === m[1]) rating[s] = +m[2];
    }
    for (const l of lines) {
      if (!l.startsWith('|showteam|')) continue;
      const j = l.indexOf('|', 10);
      const side = l.slice(10, j);
      const team = Teams.unpack(l.slice(j + 1));
      if (!ok(team)) { bad++; continue; }
      const r = rating[side] || rec.rating || 0;   // else the replay's own rating (the battle's)
      if (r < minRating) continue;
      for (const s of team) { s.level = 50; s.evs = undefined; s.ivs = undefined; s.name = ''; s.gender = ''; }
      const key = team.map(s => [toID(s.species), toID(s.item), toID(s.ability), toID(s.nature),
        s.moves.map(toID).sort().join(',')].join(':')).sort().join('|');
      const prev = teams.get(key);
      if (!prev || r > prev.rating) teams.set(key, {team, player: names[side] || side, rating: r});
    }
  }
  let txt = '';
  const list = [...teams.values()].sort((a, b) => b.rating - a.rating);
  list.forEach(({team, player, rating}, n) => {
    if (anon) txt += `=== [${FORMAT}] ladder#${n}${rating ? ` (${rating})` : ''} ===\n\n`;
    else txt += `=== [${FORMAT}] ${player.replace(/[=\n]/g, '')} (${rating || 'unrated'}) ===\n\n`;
    txt += Teams.export(team).trim() + '\n\n';
  });
  fs.writeFileSync(out, txt);
  console.error(`${battles} battles: ${list.length} distinct teams -> ${out} (${bad} sheets with unknown names)`);
}

main();
