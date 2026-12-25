#!/usr/bin/env node
'use strict';
// For logged local games (engine/harness/battle.js --logs DIR): one line per decision of each side with the closed-sheet
// state the engine would get (the harness's own set guesses of infer.js inside it) and the truth about the other side.
//   SHOWDOWN_DIR=... node dump.js GAMES_DIR OUT.jsonl [--book BOOK.json] [--every] [--part I/N]
// Every entry of the other side also carries `evidence` (evidence.js): what play has shown, as likelihood ratios.
// --part I/N: only every Nth game, starting at the Ith (to run N at once; join the outputs in order of I).
// Without --every: the team preview and the first request of each turn only. Lines hold our own simulated games, no people.
const fs = require('fs'), path = require('path');
const H = path.join(__dirname, '..', '..', '..', 'engine', 'harness');
const {replay, parseInputLog} = require(path.join(H, 'lib', 'replay'));
const {Teams, toID} = require(path.join(H, 'lib', 'sd'));
const {buildState, makeTracker} = require(path.join(H, 'state'));
const {Inference} = require(path.join(H, 'infer'));
const {teamBook} = require(path.join(H, 'team_prior'));
const {install, evidenceFor} = require('./evidence');
const {oppDid} = require(path.join(H, 'engine_player'));
install(require(path.join(H, 'infer')));

const args = process.argv.slice(2);
const [dir, outFile] = args;
const bookAt = args.indexOf('--book');
const book = bookAt > 0 ? teamBook(args[bookAt + 1]) : null;
const every = args.includes('--every');
const partAt = args.indexOf('--part');
const [partI, partN] = partAt > 0 ? args[partAt + 1].split('/').map(Number) : [0, 1];
if (!outFile) { console.error('usage: node dump.js GAMES_DIR OUT.jsonl [--book BOOK.json] [--every]'); process.exit(2); }

const out = fs.createWriteStream(outFile);
let n = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().filter((_, i) => i % partN === partI)) {
  const game = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const {players, choices} = parseInputLog(game.inputLog);
  for (const side of ['p1', 'p2']) {
    const foe = side === 'p1' ? 'p2' : 'p1';
    const team = Teams.unpack(players[side].team);
    const oppTeam = Teams.unpack(players[foe].team);
    const pick = choices.find(c => c.side === foe && c.choice.startsWith('team '));
    const brought = pick ? pick.choice.slice(5).split(/[, ]+/).filter(Boolean).map(x => +x - 1) : [];
    const truth = oppTeam.map((s, i) => ({species: toID(s.species), item: toID(s.item), ability: toID(s.ability),
      nature: toID(s.nature), sp: ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(k => (s.evs && s.evs[k]) || 0),
      moves: s.moves.map(toID), brought: brought.includes(i)}));
    const tracker = makeTracker(side, {team, oppSheet: [], mode: 'cts'});
    const inf = new Inference({side, team, book});
    let fed = 0, last = null, final = null;
    const rows = [];
    try {
      replay(game.inputLog, (battle, s, request, logs) => {
        const lines = logs.get(side);
        final = lines;
        for (; fed < lines.length; fed++) { tracker.feed(lines[fed]); inf.feed(lines[fed]); }
        if (s !== side) return;
        const key = request.teamPreview ? 'preview' : `t${tracker.turn}`;
        if (!every && key === last) return;
        last = key;
        const st = buildState({request, tracker, side, mode: 'cts', team, oppSheet: [], inference: inf.forState(tracker)});
        if (!st) return;
        const ev = evidenceFor(inf);
        if (ev) st.sides[1 - st.side].pokemon.forEach((p, i) => { if (ev[i]) p.evidence = ev[i]; });
        rows.push({game: f, side, turn: tracker.turn, state: st, truth});
        n++;
      });
      // what the other side did on the turn of each move request, as the harness tells an engine afterwards (`oppdid`)
      const lines = final || [];
      for (const r of rows) {
        const did = r.state.request === 'move' ? oppDid(lines, foe, r.turn) : null;
        if (did) r.oppdid = did;
        out.write(JSON.stringify(r) + '\n');
      }
    } catch (e) { console.error(f, side, String(e).slice(0, 200)); }
  }
}
out.end(() => console.error(`${n} decisions`));
