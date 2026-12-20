#!/usr/bin/env node
'use strict';
// Makes a closed-team-sheet game reviewable: adds |showteam| lines to its log, so that tools/logs/ingest.js (and
// the review after it) can read it.
//
//   node tools/logs/fill_closed.js OUT.jsonl --name PLAYER --team TEAMS.txt[:TEAM NAME] LOG...
//
// PLAYER is the side whose team is known (the reviewed player; its sheet comes from TEAMS.txt, the team whose
// header contains TEAM NAME, or the file's only team). The other side's sets are inferred from the whole game
// (harness/infer.js, in hindsight: every move, item and ability it revealed, damage and speed included), each
// Pokémon getting its most likely set. Unrevealed details are usage's best guess, so the review of such a game is
// approximate where the opponent's hidden sets matter.
// OUT: one line per game, {id, t, log}, ingest.js's input.

const fs = require('fs');
const path = require('path');
const {Inference} = require('../../harness/infer');
const {Teams, toID} = require('../../harness/lib/sd');
const {parseTeamFile} = (() => {
  // "=== [format] name ===" headers; a file without headers is one team
  return {
    parseTeamFile(text) {
      const out = [];
      let cur = null;
      for (const l of text.split('\n')) {
        const m = /^===\s*(?:\[[^\]]*\])?\s*(.*?)\s*===\s*$/.exec(l);
        if (m) { cur = {name: m[1], text: ''}; out.push(cur); continue; }
        if (!cur) { cur = {name: '', text: ''}; out.push(cur); }
        cur.text += l + '\n';
      }
      return out.filter(t => t.text.trim());
    },
  };
})();

function main() {
  const args = process.argv.slice(2);
  const outp = args.shift();
  const opt = k => { const i = args.indexOf(k); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
  const name = opt('--name');
  const teamArg = opt('--team');
  if (!outp || !name || !teamArg || !args.length) {
    console.error('usage: fill_closed.js OUT.jsonl --name PLAYER --team TEAMS.txt[:TEAM NAME] LOG...');
    process.exit(2);
  }
  const [teamFile, teamName] = teamArg.split(/:(.*)/s);
  const teams = parseTeamFile(fs.readFileSync(teamFile, 'utf8'));
  const pick = teamName ? teams.find(t => t.name.includes(teamName)) : teams.length === 1 ? teams[0] : null;
  if (!pick) { console.error(`no team ${teamName || '(file has several: name one)'} in ${teamFile}`); process.exit(2); }
  const ours = Teams.import(pick.text);
  const ws = fs.createWriteStream(outp);
  for (const f of args) {
    const log = fs.readFileSync(f, 'utf8');
    const lines = log.split('\n');
    const pl = lines.map(l => /^\|player\|(p[12])\|([^|]+)/.exec(l)).find(m => m && m[2] === name);
    if (!pl) { console.error(`${f}: no player ${name}`); continue; }
    const side = pl[1];
    const foe = side === 'p1' ? 'p2' : 'p1';
    const inf = new Inference({side, team: ours});
    for (const l of lines) inf.feed(l);
    const states = inf.forState();
    const roster = inf.tracker.sideRoster(foe);
    const theirs = [];
    roster.forEach((r, i) => {
      const o = states[i];
      const set = o && o.sets && o.sets[0];
      if (!set) return;
      const species = (r.preview && r.preview.species) || r.mon.species;
      const base = set.species && !/mega|primal/.test(set.species) ? set.species : species;
      theirs.push({
        name: '', species: base, item: set.item || '', ability: set.ability || '', moves: set.moves,
        nature: set.nature || 'serious', evs: set.sp || {}, ivs: {}, level: 50, gender: '',
      });
    });
    const sheet = {[side]: Teams.pack(ours), [foe]: Teams.pack(theirs)};
    const head = lines.findIndex(l => l.startsWith('|teampreview') || l.startsWith('|start'));
    const ins = ['p1', 'p2'].map(s => `|showteam|${s}|${sheet[s]}`);
    const filled = [...lines.slice(0, head), ...ins, ...lines.slice(head)].join('\n');
    const id = path.basename(f).replace(/\.log$/, '');
    ws.write(JSON.stringify({id, t: 0, log: filled, reviewed: side === 'p1' ? 0 : 1}) + '\n');
    console.error(`${id}: ${name} is ${side}; theirs: ${theirs.map(t => `${t.species} @ ${t.item} [${t.moves.join(', ')}]`).join(' | ')}`);
  }
  ws.end();
}

main();
