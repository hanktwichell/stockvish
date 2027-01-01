#!/usr/bin/env node
'use strict';
// Turns the ladder client's game files (engine/harness/ladder.js --logs DIR: one ROOM.json per finished game) into
// the record kept in this folder:
//   ladder/RESULTS.md            record, rating, and every game with both teams and a link to its replay
//   ladder/logs/ROOM.log         the battle log, turn by turn (Showdown's protocol, what its replay viewer plays)
//   ladder/replays/ROOM.html     a replay file like Showdown's "Download replay": open it in a browser
//   ladder/bo3.json              the best-of-three ladder's matches, from GAMES_DIR/../bo3/games (record-bo3.js)
//   ladder/random.json           the random doubles ladder's games, from GAMES_DIR/../ditto/games (record-random.js)
//   ladder/random-singles.json   the same for random singles, from GAMES_DIR/../ditto/singles-games
//   ladder/games/ROOM.json       the game's facts as data (teams, what each side revealed, ratings, result)
// Opponents' user names are replaced with "Opponent": the repository is public. Everything else is as played.
//
//   node ladder/record.js GAMES_DIR [--team FILE --team-index N]
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {labels: teamLabels, own} = require('./labels.js');
const Grid = require('./grid.js');

const OUT = __dirname;
const args = process.argv.slice(2);
const dir = args[0];
if (!dir) { console.error('usage: node ladder/record.js GAMES_DIR [--team FILE --team-index N]'); process.exit(2); }
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const teamFile = opt('--team') || path.join(OUT, '..', 'engine', 'teams', 'recommended.txt');
const teamIndex = +(opt('--team-index') || 3);

/** The player's settings as published: today's version numbers (they changed on Dec 23, 2026) and no folders of the ladder machine. */
const named = p => p && String(p).replace(/path=[^:|]*\/(garchomp-(?:test|g\d+))\/[^:|]*/g, 'path=$1').replace(/mem=[^:|]*\/(mem-g3\.json)/g, 'mem=$1').replace(/path=[^:|]*\/((salamence|metagross)-v[\d.]+)\/[^:|]*/g, 'path=$1/$2-engine').replace(/tp=[^:|]*\/(teams_md\.json)/g, 'tp=$1').replace(/path=[^:|]*\/tyranitar-v([\d.]+)\//g, (_, v) => `path=tyranitar-v${v === '0.1' ? '1.2' : v}/`)
  .replace(/(path|rh|rp|w|h)=[^:|]*\/(v[\d.]+)\/engine\/([^:|]*)/g, (_, k, v, f) => k === 'path' ? `path=${v}/engine` : `${k}=${f}`)
  .replace(/mem=[^:|]*\/(mem-(?:(?:tyranitar|salamence|metagross)-)?v[\d.]+\.json)/g, 'mem=$1').replace(/mem-v1\.3\.1\.json/g, 'mem-v1.4.json').replace(/mem-v1\.3\.2\.json/g, 'mem-v1.5.json').replace(/(vnet|human_policy)_v131\.json/g, '$1_v14.json')
  .replace(/\/tmp\/[^:|@]*?\/ladder\//g, '');
const toID = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const species = details => details.split(',')[0].trim();

/** Stockvish's versions (ladder/versions.json): a game belongs to the latest version started at or before it. */
const VERSIONS = JSON.parse(fs.readFileSync(path.join(OUT, 'versions.json'), 'utf8')).versions;
function versionAt(date) {
  let v = null;
  for (const x of VERSIONS) if (!x.kind && x.start && x.start <= date && (!v || x.start > v.start)) v = x;
  return v ? v.version : null;
}

/** The team paste we played (a "=== [format] name ===" block of the team file). */
function ourPaste() {
  const text = fs.readFileSync(teamFile, 'utf8');
  const blocks = text.split(/^(?====)/m).filter(b => b.trim());
  const b = blocks[teamIndex] || '';
  const [head, ...rest] = b.split('\n');
  return {name: head.replace(/^=+\s*(\[[^\]]*\]\s*)?|\s*=+\s*$/g, ''), paste: rest.join('\n').trim()};
}

/** Reads a battle log: both teams at preview, who was brought and led, what each side revealed, turns, timestamps. */
function parse(lines) {
  const sides = {p1: {}, p2: {}};
  for (const s of Object.values(sides)) Object.assign(s, {name: '', rating: null, preview: [], brought: [], leads: [], mons: {}});
  const nick = {};   // "p1a: Nick" -> species
  let turn = 0, start = null, end = null;
  const mon = (side, sp) => (sides[side].mons[sp] ||= {species: sp, moves: [], item: null, ability: null, mega: null, tera: null, fainted: false});
  for (const line of lines) {
    const p = line.split('|');
    const cmd = p[1];
    if (cmd === 't:') { const t = +p[2]; if (t) { start ??= t; end = t; } continue; }
    if (cmd === 'player' && p[3]) { sides[p[2]].name = p[3]; if (p[5]) sides[p[2]].rating = +p[5]; }
    else if (cmd === 'poke') sides[p[2]].preview.push(species(p[3]));
    else if (cmd === 'turn') turn = +p[2];
    else if (cmd === 'switch' || cmd === 'drag' || cmd === 'replace') {
      const side = p[2].slice(0, 2);
      const sp = species(p[3]);
      const key = p[2].split(':')[0].slice(0, 2) + ':' + p[2].split(':').slice(1).join(':').trim();
      // a Mega or forme change keeps the base name it entered with
      if (!nick[key]) nick[key] = sp;
      const base = nick[key];
      mon(side, base);
      if (!sides[side].brought.includes(base)) sides[side].brought.push(base);
      if (turn === 0 && sides[side].leads.length < 2 && !sides[side].leads.includes(base)) sides[side].leads.push(base);
    } else if (p[2] && /^p[12][a-d]?:/.test(p[2])) {
      const side = p[2].slice(0, 2);
      const key = side + ':' + p[2].split(':').slice(1).join(':').trim();
      const base = nick[key];
      if (!base) continue;
      const m = mon(side, base);
      if (cmd === 'move' && p[3] && !m.moves.includes(p[3])) m.moves.push(p[3]);
      else if ((cmd === '-item' || cmd === '-enditem') && p[3] && !m.item) m.item = p[3];
      else if (cmd === '-ability' && p[3] && !m.ability) m.ability = p[3];
      else if (cmd === 'detailschange' && /-Mega/.test(p[3] || '')) m.mega = species(p[3]);
      else if (cmd === '-mega' && p[4]) m.item = m.item || p[4];
      else if (cmd === '-terastallize') m.tera = p[3];
      else if (cmd === 'faint') m.fainted = true;
    }
  }
  return {sides, turns: turn, start, end};
}

/** Our rating after the game, from the server's "NAME's rating: A → B" line. */
function ratingAfter(raw, name) {
  for (const l of raw || []) {
    const m = l.match(/^\|raw\|(.+?)'s rating: (\d+) &rarr; <strong>(\d+)<\/strong>/);
    if (m && toID(m[1]) === toID(name)) return {before: +m[2], after: +m[3]};
  }
  return null;
}

function anonymize(lines, oppName) {
  if (!oppName) return lines;
  const re = new RegExp(oppName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
  return lines.map(l => l.replace(re, 'Opponent'));
}

/** A replay page like the one Showdown's "Download replay" saves (it loads Showdown's replay player). */
function replayHtml(r, log) {
  const title = `${r.format}: ${r.p1} vs. ${r.p2}`;
  return `<!DOCTYPE html>
<meta charset="utf-8" />
<!-- version 1 -->
<title>${esc(title)}</title>
<style>
html,body {font-family:Verdana, sans-serif;font-size:10pt;margin:0;padding:0;}body{padding:12px 0;} .battle-log {font-family:Verdana, sans-serif;font-size:10pt;} .battle-log-inline {border:1px solid #AAAAAA;background:#EEF2F5;color:black;max-width:640px;margin:0 auto 80px;padding-bottom:5px;} .battle-log .inner {padding:4px 8px 0px 8px;} .battle-log .inner-preempt {padding:0 8px 4px 8px;} .battle-log .inner-after {margin-top:0.5em;} .battle-log h2 {margin:0.5em -8px;padding:4px 8px;border:1px solid #AAAAAA;background:#E0E7EA;border-left:0;border-right:0;font-family:Verdana, sans-serif;font-size:13pt;} .battle-log .chat {vertical-align:middle;padding:3px 0 3px 0;font-size:8pt;} .battle-log .chat strong {color:#40576A;} .battle-log .chat em {padding:1px 4px 1px 3px;color:#000000;font-style:normal;} .chat.mine {background:rgba(0,0,0,0.05);margin-left:-8px;margin-right:-8px;padding-left:8px;padding-right:8px;} .spoiler {color:#BBBBBB;background:#BBBBBB;padding:0px 3px;} .spoiler:hover, .spoiler:active, .spoiler-shown {color:#000000;background:#E2E2E2;padding:0px 3px;} .spoiler a {color:#BBBBBB;} .spoiler:hover a, .spoiler:active a, .spoiler-shown a {color:#2288CC;} .chat code, .chat .spoiler:hover code, .chat .spoiler:active code, .chat .spoiler-shown code {border:1px solid #C0C0C0;background:#EEEEEE;color:black;padding:0 2px;} .chat .spoiler code {border:1px solid #CCCCCC;background:#CCCCCC;color:#CCCCCC;} .battle-log .rated {padding:3px 4px;} .battle-log .rated strong {color:white;background:#89A;padding:1px 4px;border-radius:4px;} .spacer {margin-top:0.5em;} .message-announce {background:#6688AA;color:white;padding:1px 4px 2px;} .message-announce a, .broadcast-green a, .broadcast-blue a, .broadcast-red a {color:#DDEEFF;} .broadcast-green {background-color:#559955;color:white;padding:2px 4px;} .broadcast-blue {background-color:#6688AA;color:white;padding:2px 4px;} .infobox {border:1px solid #6688AA;padding:2px 4px;} .infobox-limited {max-height:200px;overflow:auto;overflow-x:hidden;} .broadcast-red {background-color:#AA5544;color:white;padding:2px 4px;} .message-learn-canlearn {font-weight:bold;color:#228822;text-decoration:underline;} .message-learn-cannotlearn {font-weight:bold;color:#CC2222;text-decoration:underline;} .message-effect-weak {font-weight:bold;color:#CC2222;} .message-effect-resist {font-weight:bold;color:#6688AA;} .message-effect-immune {font-weight:bold;color:#666666;} .message-learn-list {margin-top:0;margin-bottom:0;} .message-throttle-notice, .message-error {color:#992222;} .message-overflow, .chat small.message-overflow {font-size:0pt;} .message-overflow::before {font-size:9pt;content:'...';} .subtle {color:#3A4A66;}
</style>
<div class="wrapper replay-wrapper" style="max-width:1180px;margin:0 auto">
<input type="hidden" name="replayid" value="${esc(r.room)}" />
<div class="battle"></div><div class="battle-log"></div><div class="replay-controls"></div><div class="replay-controls-2"></div>
<h1 style="font-weight:normal;text-align:center"><strong>${esc(r.format)}</strong><br />${esc(r.p1)} vs. ${esc(r.p2)}</h1>
<script type="text/plain" class="battle-log-data">${log.join('\n').replace(/\//g, '\\/')}</script>
</div>
<script>
let daily = Math.floor(Date.now()/1000/60/60/24);document.write('<script src="https://play.pokemonshowdown.com/js/replay-embed.js?version'+daily+'"></'+'script>');
</script>
`;
}

function setLine(m) {
  const bits = [];
  if (m.item) bits.push('@ ' + m.item);
  if (m.ability) bits.push(m.ability);
  if (m.mega) bits.push('→ ' + m.mega);
  if (m.tera) bits.push('Tera ' + m.tera);
  if (m.moves.length) bits.push(m.moves.join(', '));
  return `${m.species}${m.fainted ? ' (fainted)' : ''}${bits.length ? ': ' + bits.join(' · ') : ''}`;
}

/** Writes a file only when its text changed: thousands of games are already there. */
function put(file, text) {
  try { if (fs.readFileSync(file, 'utf8') === text) return; } catch {}
  fs.writeFileSync(file, text);
}

function main() {
  for (const d of ['logs', 'replays', 'games']) fs.mkdirSync(path.join(OUT, d), {recursive: true});
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')) : [];
  const games = [];
  // who we met, without names: opponents.json gets a scrambled label per account (salted, the salt stays on the ladder machine) and whether the account has Showdown's bot rank
  const oppFile = path.join(OUT, 'opponents.json'), labelFile = path.join(dir, '..', 'opp-labels.json');
  const labels = fs.existsSync(labelFile) ? JSON.parse(fs.readFileSync(labelFile, 'utf8')) : null;
  const met = fs.existsSync(oppFile) ? JSON.parse(fs.readFileSync(oppFile, 'utf8')).games : {};
  let ownGames = 0;
  const dealt = teamLabels(), seen = new Map();   // the team each game was really played with (labels.js)
  for (const f of files) { const i = dealt.info(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))); dealt.add(i); seen.set(f, i); }
  for (const f of files) {
    const g = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (own(g.opponent)) {   // two of our accounts met (Dec 23, 2026, before they took turns searching): left out everywhere
      ownGames++; delete met[g.room];
      for (const p of [`games/${g.room}.json`, `logs/${g.room}.log`, `replays/${g.room}.html`]) fs.rmSync(path.join(OUT, p), {force: true});
      continue;
    }
    const played = dealt.of(seen.get(f));
    const us = g.side, them = us === 'p1' ? 'p2' : 'p1';
    const first = parse(g.log || []);
    const ourName = first.sides[us].name;
    const oppName = first.sides[them].name || g.opponent;
    const log = anonymize(g.log || [], oppName);
    const info = parse(log);
    const rating = ratingAfter(g.raw, ourName);
    const rec = {
      room: g.room, format: (log.find(l => l.startsWith('|tier|')) || '|tier|' + g.format).slice(6),
      date: info.start ? new Date(info.start * 1000).toISOString() : fs.statSync(path.join(dir, f)).mtime.toISOString(),
      version: null, arm: g.arm || null,
      result: g.result, turns: info.turns || g.turns, openSheets: !!g.ots, showdownReplay: g.replay || null,
      us: {name: ourName, side: us, team: played.team || ourPaste().name, ratingBefore: rating ? rating.before : info.sides[us].rating,
        ratingAfter: rating ? rating.after : null, preview: info.sides[us].preview, brought: info.sides[us].brought,
        leads: info.sides[us].leads, revealed: Object.values(info.sides[us].mons)},
      them: {name: 'Opponent', side: them, rating: info.sides[them].rating, preview: info.sides[them].preview,
        brought: info.sides[them].brought, leads: info.sides[them].leads, revealed: Object.values(info.sides[them].mons)},
      engine: {player: named(g.player), decisions: (g.choices || []).length, rejected: (g.errors || []).length},
      thinking: g.thinking || null,   // each decision: turn, choice, the engine's info line and policy (or why it fell back)
      p1: info.sides.p1.name || 'p1', p2: info.sides.p2.name || 'p2',
    };
    put(path.join(OUT, 'logs', `${g.room}.log`), log.join('\n') + '\n');
    put(path.join(OUT, 'replays', `${g.room}.html`), replayHtml(rec, log));
    // v1.3 and later by the player that played it (its value net, and `tp` for v1.5, which has v1.4's nets; the files were named v131 until Dec 23), so a game running at a switch keeps its own version; earlier ones by start time
    // Salamence and Metagross by the program that ran (`path=`): from v1.13 on Dragonite names Salamence's program as its `mv=`
    const sal = /path=[^:|]*\/((?:salamence|metagross)-)v([\d.]+)\//.exec(String(g.player || ''));
    const ty = /tyranitar-v([\d.]+)\//.exec(String(g.player || ''));   // Tyranitar plays from a folder named after its version (v1.2 from tyranitar-v0.1, its name until Dec 23)
    rec.version = /path=[^:|]*\/garchomp-test\//.test(String(g.player || '')) ? 'garchomp-test' : /path=[^:|]*\/garchomp-g\d+\//.test(String(g.player || '')) ? /\/(garchomp-g\d+)\//.exec(String(g.player).split('path=')[1])[1] : sal ? sal[1] + sal[2] : ty ? 'tyranitar-' + (ty[1] === '0.1' ? '1.2' : ty[1]) : /\/v1\.(?:[89]|1\d(?:\.\d+)?)\/engine\//.test(String(g.player || '')) ? /\/v(1\.\d+(?:\.\d+)?)\/engine\//.exec(g.player)[1] : /reply_v17\.json/.test(String(g.player || '')) ? '1.7' : /vnet_v16\.json/.test(String(g.player || '')) ? '1.6' : /vnet_v(131|14)\.json.*:tp(:|=|$)/.test(String(g.player || '')) ? '1.5' : /vnet_v(131|14)\.json/.test(String(g.player || '')) ? '1.4' : /vnet_v13\.json/.test(String(g.player || '')) ? '1.3' : versionAt(rec.date);
    if (String(g.player || '').startsWith('pilot:')) { rec.version = 'pilots'; rec.arm = g.arm || String(g.player).slice(6); }   // the pilot campaign: a play style, not an engine
    // teams and styles shuffled together: a game rejoined after its preview may have changed style, so it counts for its team but for no style
    if (!played.sure && (VERSIONS.find(v => v.version === rec.version) || {}).combos) rec.arm = null;
    const oppId = String(oppName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (labels && oppId) met[g.room] = [crypto.createHash('sha256').update(labels.salt + oppId).digest('hex').slice(0, 10), labels.ranks[oppId] ?? null];
    const {p1, p2, ...data} = rec;
    put(path.join(OUT, 'games', `${g.room}.json`), JSON.stringify(data, null, 1) + '\n');
    games.push(rec);
  }
  games.sort((a, b) => a.date.localeCompare(b.date));
  const rooms = Object.keys(met).sort();
  if (rooms.length) fs.writeFileSync(oppFile, '{"about": "Each game\'s opponent: a scrambled label for the account, and whether it has Showdown\'s bot rank (true, false, or null when not known). Written by ladder/record.js.",\n"games": {\n' + rooms.map(r => JSON.stringify(r) + ': ' + JSON.stringify(met[r])).join(',\n') + '\n}}\n');
  fs.writeFileSync(path.join(OUT, 'RESULTS.md'), results(games, ownGames));
  require('child_process').execFileSync(process.execPath, [path.join(OUT, 'build-index.mjs')], {stdio: 'ignore'});   // the page's data
  const bo3 = path.join(dir, '..', 'bo3', 'games');   // the best-of-three ladder's matches, if there are any
  if (fs.existsSync(bo3)) require('child_process').execFileSync(process.execPath, [path.join(OUT, 'record-bo3.js'), bo3], {stdio: 'ignore'});
  const random = path.join(dir, '..', 'ditto', 'games');
  if (fs.existsSync(random)) require('child_process').execFileSync(process.execPath, [path.join(OUT, 'record-random.js'), random], {stdio: 'ignore'});
  const singles = path.join(dir, '..', 'ditto', 'singles-games');
  if (fs.existsSync(singles)) require('child_process').execFileSync(process.execPath, [path.join(OUT, 'record-random.js'), singles, '--singles'], {stdio: 'ignore'});
  console.log(`recorded ${games.length} games`);
}

function results(games, ownGames = 0) {
  const team = ourPaste();
  const bot = g => String(g.us.name || 'Stockvish 1.0').replace(/^[^A-Za-z0-9]+/, '');
  const record = gs => {
    const w = gs.filter(g => g.result === 'win').length, l = gs.filter(g => g.result === 'loss').length, t = gs.length - w - l;
    const rated = gs.filter(g => g.us.ratingAfter != null);
    const now = rated.length ? rated[rated.length - 1].us.ratingAfter : null;
    return `**${w}-${l}${t ? '-' + t : ''}** in ${gs.length} game${gs.length === 1 ? '' : 's'}` + (now != null ? ` · ladder rating ${now}` : '');
  };
  const bots = [...new Set(['Stockvish 1.0', 'Stockvishy', ...games.map(bot)])];
  const out = [];
  out.push('# Ladder results', '');
  out.push(`Stockvish plays the Pokémon Showdown ladder with these accounts: ${bots.map(b => `**${b}**`).join(' and ')}: ` +
    `${games[0] ? games[0].format : '[Gen 9 Champions] VGC 2026 Reg M-D'}, playing team S, the best team we have, or (from Stockvishy's second 1.1 run on) a rotation of all 11 of our teams, one dealt per game. ` +
    'Each plays up to three games at a time with closed team sheets (it declines open team sheets), the battle timer on, ' +
    'and each move sent 1-3 s after the request, or as soon as the engine decides when the move is obvious (the Version history says which engine played and when). Our accounts take turns searching, so they don\'t meet each other' +
    `${ownGames ? `; ${ownGames} games in which they did, on December 23, are left out` : ''}. ` + 'Written by `ladder/record.js` from the ladder client\'s game files.', '');
  { const w = games.filter(g => g.result === 'win').length, l = games.filter(g => g.result === 'loss').length, t = games.length - w - l;
    out.push(`**Record: ${w}-${l}${t ? '-' + t : ''}** in ${games.length} game${games.length === 1 ? '' : 's'} (all accounts).`, ''); }
  for (const b of bots) out.push(`- ${b}: ${record(games.filter(g => bot(g) === b))}`);
  out.push('');
  out.push('## Version history', '');
  out.push('Stockvish is the engine. It has three models, and all play here: Dragonite, which played nearly all of these games, and Tyranitar and Salamence, two rebuilds from scratch. Each has its own version numbers. Each version is the engine build and settings that played; `ladder/versions.json` lists them.', '');
  out.push('| Version | Played (UTC) | Accounts | Engine | Record | What it was |');
  out.push('|---|---|---|---|---|---|');
  for (const v of [...VERSIONS].reverse()) {
    const gs = games.filter(g => g.version === v.version);
    const when = v.start ? `${v.start.slice(0, 16).replace('T', ' ')} – ${v.end ? v.end.slice(11, 16) : 'now'}` : 'not started';
    out.push(`| **${v.label || 'Stockvish Dragonite v' + v.version}** | ${when} | ${v.accounts.join(', ') || '–'} | ${v.engine ? '`' + v.engine + '`' : '–'} | ` +
      `${gs.length ? record(gs) : '–'}${v.arms ? Object.keys(v.arms).map(a => { const x = gs.filter(g => g.arm === a);
        return `<br>${v.kind === 'pilots' ? '' : 'arm '}${a}: ${x.filter(g => g.result === 'win').length}-${x.filter(g => g.result === 'loss').length}`; }).join('') : ''} | ${v.player}; ${v.team}; ${v.settings}. ${v.notes} |`);
  }
  out.push('');
  out.push('Each game links to its replay on Showdown (uploaded at the end of the game), a replay file (download it and open ' +
    'it in a browser: Showdown\'s replay player, turn by turn) and its log (the battle protocol, every action in order). ' +
    'In the files here opponents\' names are replaced with "Opponent"; the Showdown replays are as played.', '');
  out.push('## Games', '');
  if (!games.length) out.push('No games yet.', '');
  else {
    out.push('| # | Date (UTC) | Version (arm) | Bot | Result | Turns | Rating | Opp. rating | We brought (leads first) | They brought (leads first) | Replay |');
    out.push('|---|---|---|---|---|---|---|---|---|---|---|');
    games.forEach((g, i) => {
      const order = s => [...s.leads, ...s.brought.filter(x => !s.leads.includes(x))].join(', ');
      const r = g.us.ratingAfter != null ? `${g.us.ratingBefore ?? '?'} → ${g.us.ratingAfter}` : (g.us.ratingBefore ?? '');
      out.push(`| ${i + 1} | ${g.date.slice(0, 16).replace('T', ' ')} | ${g.version ?? ''}${g.arm ? ' ' + g.arm : ''} | ${bot(g)} | ${g.result === 'win' ? '**Win**' : g.result === 'loss' ? 'Loss' : 'Tie'} | ` +
        `${g.turns} | ${r} | ${g.them.rating ?? ''} | ${order(g.us)} | ${order(g.them)} | ` +
        `${g.showdownReplay ? `[Showdown](${g.showdownReplay}) · ` : ''}[file](replays/${g.room}.html) · [log](logs/${g.room}.log) |`);
    });
    out.push('');
    out.push('## Opponents\' teams', '');
    games.forEach((g, i) => {
      out.push(`### ${i + 1}. ${g.result === 'win' ? 'Win' : g.result === 'loss' ? 'Loss' : 'Tie'} in ${g.turns} turns (${g.date.slice(0, 10)})`, '');
      out.push(`Team preview: ${g.them.preview.join(', ')}${g.openSheets ? ' (open team sheets)' : ''}`, '');
      for (const m of g.them.revealed) out.push(`- ${setLine(m)}`);
      out.push('');
    });
  }
  // one hand-picked team and play style at a time, on the version's own account
  for (const [v, x] of VERSIONS.flatMap(v => [v.aces, v.side].filter(Boolean).map(x => [v, x]))) {
    out.push(`## ${x.account}: ${v.label || 'Stockvish Dragonite v' + v.version}'s picks`, '', x === v.side ? `${x.rounds.length} teams shuffled together, ${x.per} games each.` : x.noLimit ? 'One team, with no limit on games, until a newer build takes over.' : `One team and play style at a time, ${x.per} games each, then the next pick.${x.standIn ? ` ${x.standIn} plays them until ${x.account} has Showdown's bot rank.` : ''}`, '', '| Round | Team | Style | Record | Why |', '|---|---|---|---|---|');
    x.rounds.forEach((r, i) => { const gs = games.filter(g => g.version === v.version && g.arm === r.arm); out.push(`| ${i + 1} | ${r.team} | ${r.style} | ${gs.filter(g => g.result === 'win').length}-${gs.filter(g => g.result === 'loss').length} | ${r.why} |`); });
    out.push(''); }
  // every team in every play style, the weaker pairs dropped after each round
  for (const v of VERSIONS.filter(v => v.grid && v.grid.start)) {
    const x = v.grid, gs = Grid.played(games.map(g => ({version: g.version, date: g.date, arm: g.arm, team: g.us.team, result: g.result, oppRating: g.them.rating})), v), R = Grid.rank(gs, Grid.combos(v));
    out.push(`## Best team and play style: Stockvish Dragonite v${v.version}`, '', `All ${x.teams.length} teams in all ${x.arms.length} play styles, shuffled together: ${gs.length} games so far, ${x.end ? 'finished' : `round ${x.round} of ${x.rounds.length}, to ${x.rounds[x.round - 1].target} games per pair still in`}. The rating also leans on the team's other styles and the style's other teams (\`ladder/grid.js\`); ± is one standard error.`, '', '| # | Team | Style | Rating | Record | Still in |', '|---|---|---|---|---|---|');
    if (gs.length >= x.teams.length * x.arms.length) R.forEach((c, i) => out.push(`| ${i + 1} | ${c.team} | ${c.arm} | ${Math.round(c.rating)} ±${Math.round(c.se)} | ${c.w}-${c.l} | ${x.active.includes(c.team + '|' + c.arm) ? 'yes' : 'no'} |`));
    out.push(''); }
  // two models on the same teams, dealt together
  for (const v of VERSIONS.filter(v => v.trial && v.trial.start)) {
    const x = v.trial, wl = (s, t) => { const gs = games.filter(g => g.version === s.version && (s.arm ? g.arm === s.arm : x.arms.includes(g.arm)) && g.date >= x.start && (!t || g.us.team === t)); return `${gs.filter(g => g.result === 'win').length}-${gs.filter(g => g.result === 'loss').length}`; };
    out.push(`## ${x.sides.map(s => s.name).join(' against ')}, on the ladder`, '', `The same teams, played by each in one shuffled run against the ladder's opponents (not each other): ${x.per} games each.`, '', `| Team | ${x.sides.map(s => s.name).join(' | ')} |`, `|---|${x.sides.map(() => '---|').join('')}`, ...x.teams.map(t => `| ${t} | ${x.sides.map(s => wl(s, t)).join(' | ')} |`), `| **All** | ${x.sides.map(s => wl(s)).join(' | ')} |`, ''); }
  // the same teams with their original and with tuned spreads
  for (const v of VERSIONS.filter(v => v.spreads)) {
    const x = v.spreads, wl = t => { const gs = games.filter(g => g.version === v.version && g.date >= x.start && !Grid.inGrid(v, g.date) && g.arm === x.arm && g.us.team === t); return `${gs.filter(g => g.result === 'win').length}-${gs.filter(g => g.result === 'loss').length}`; };
    out.push(`## Stockvish Dragonite v${v.version}: old spreads against new`, '', `The same teams with their original spreads and with spreads tuned by Stockvish Tyranitar, shuffled together, ${x.per} games each, all ${x.arm}.`, '', '| Team | Original | Tuned |', '|---|---|---|', ...x.pairs.map(p => `| ${p.team} | ${wl(p.team)} | ${wl(p.tuned)} |`), ''); }
  // a shuffled set of combos (the qualifier): ranked by performance rating, the rating at which the expected wins equal the actual ones
  for (const v of VERSIONS.filter(v => v.combos)) {
    const rows = v.combos.map(c => { const xs = games.filter(g => g.version === v.version && (!v.comboEnd || g.date < v.comboEnd) && g.us.team === c.team && g.arm === c.arm), r = xs.filter(g => g.them.rating != null && (g.result === 'win' || g.result === 'loss'));
      const w = r.filter(g => g.result === 'win').length, p = x => r.map(g => 1 / (1 + 10 ** ((g.them.rating - x) / 400)));
      let lo = 0, hi = 4000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (p(m).reduce((a, x) => a + x, 0) < w) lo = m; else hi = m; }
      const perf = w && w < r.length ? {r: Math.round(lo), se: Math.round(400 / Math.LN10 / Math.sqrt(p(lo).reduce((a, x) => a + x * (1 - x), 0)))} : null;
      return {...c, perf, n: xs.length, w: xs.filter(g => g.result === 'win').length, l: xs.filter(g => g.result === 'loss').length}; }).sort((a, b) => !!a.trial - !!b.trial || (b.perf ? b.perf.r : -1) - (a.perf ? a.perf.r : -1));
    out.push(`## ${v.label || 'Stockvish Dragonite v' + v.version}`, '', `${v.combos.filter(c => !c.trial).length} team and play style pairs, shuffled together, ${v.target.perCell} games each.${v.keep ? ` The best ${v.keep} go on.` : ''} Performance is the rating at which a pair's expected wins against the opponents it met equal its actual wins; ± is one standard error.${v.combos.some(c => c.trial) ? ' The trial team plays on its own after the qualifier, so it is not ranked with the others.' : ''}`, '');
    out.push('| # | Team | Style | Version | Performance | Record | Games |', '|---|---|---|---|---|---|---|');
    rows.forEach((c, i) => out.push(`| ${c.trial ? 'trial' : i + 1} | ${c.team} | ${c.arm} | v${v.version} | ${c.perf ? `${c.perf.r} ±${c.perf.se}` : '–'} | ${c.w}-${c.l} | ${c.n}/${v.target.perCell} |`));
    out.push(''); }
  for (const pv of VERSIONS.filter(v => (v.kind === 'pilots' || v.pilots) && !v.combos && v.target)) { const pg = games.filter(g => g.version === pv.version);
    if (pg.length || pv.circuit) {
      const played = [...new Set(pg.map(g => g.us.team))].sort();
      const styles = Object.keys(pv.arms), teams = pv.circuit ? [...pv.circuit, ...played.filter(t => !pv.circuit.includes(t))] : played;
      const own = pv.target.teams || {}, wl = (gs, goal, cap = pv.target.unviableLosses) => { const l = gs.filter(g => g.result === 'loss').length;
        return `${gs.filter(g => g.result === 'win').length}-${l}${goal && cap && l >= cap && gs.length < goal ? ' (unviable)' : ''}`; };
      out.push(`## ${pv.kind === 'pilots' ? 'Pilot campaign' : 'Stockvish Dragonite v' + pv.version + ': play styles'}`, '', `${pv.kind === 'pilots' ? 'The teambuilder\'s six play styles' : 'The engine-backed play styles'} on the ladder with each of our teams: ${pg.length} games so far, aiming for about ` +
        `${pv.target.perCell} per team × style pair (${pv.target.perTeam} per team). Each cell is wins-losses.` +
        (pv.target.unviableLosses ? ` A pair that loses ${pv.target.unviableLosses} games before ${pv.target.perCell} is marked unviable and stops being played.` : '') +
        Object.entries(own).map(([t, x]) => ` ${t} plays ${x.perCell} per pair instead, unviable at ${x.unviableLosses} losses.`).join(''), '');
      const also = (pv.also || []).map(n => ({n, gs: games.filter(g => g.version === n)})).filter(x => x.gs.length), tag = pv.kind === 'pilots' ? 'pilots' : 'v' + pv.version;   // later versions, on rows of their own
      out.push(`| Team | Version | ${styles.join(' | ')} | All |`, `|---|---|${styles.map(() => '---|').join('')}---|`);
      for (const t of teams) { const tg = pg.filter(g => g.us.team === t); out.push(`| ${t} | ${tag} | ${styles.map(s => own[t] ? wl(tg.filter(g => g.arm === s), own[t].perCell, own[t].unviableLosses) : wl(tg.filter(g => g.arm === s), pv.target.perCell)).join(' | ')} | ${wl(tg)} |`);
        for (const x of also) { const y = x.gs.filter(g => g.us.team === t); if (y.length) out.push(`| ${t} | **v${x.n}** | ${styles.map(s => wl(y.filter(g => g.arm === s))).join(' | ')} | ${wl(y)} |`); } }
      for (const x of also) out.push(`| **All** | **v${x.n}** | ${styles.map(s => wl(x.gs.filter(g => g.arm === s))).join(' | ')} | **${wl(x.gs)}** |`);
      out.push(`| **All** | ${tag} | ${styles.map(s => wl(pg.filter(g => g.arm === s))).join(' | ')} | **${wl(pg)}** |`, ''); } }
  out.push(`## Our teams`, '', 'The engine\'s games with each team (the pilot campaign has its own table above).', '');
  { const by = new Map();
    for (const g of games.filter(g => g.version !== 'pilots')) { const t = g.us.team || team.name, x = by.get(t) || {w: 0, l: 0}; if (g.result === 'win') x.w++; else if (g.result === 'loss') x.l++; by.set(t, x); }
    out.push('| Team | Record | Win rate |', '|---|---|---|');
    for (const [t, x] of [...by].sort((a, b) => (b[1].w + b[1].l) - (a[1].w + a[1].l)))
      out.push(`| ${t} | ${x.w}-${x.l} | ${x.w + x.l ? Math.round(100 * x.w / (x.w + x.l)) + '%' : '–'} |`);
    out.push(''); }
  out.push('The rotation\'s pastes are in [`teams/showdown-teams.txt`](../teams/showdown-teams.txt). Team S:', '', '```', team.paste, '```', '');
  return out.join('\n');
}

main();
