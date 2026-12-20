// node scripts/build-showdown-teams.cjs   (SHOWDOWN_DIR: a built pokemon-showdown checkout)
// Builds teams/showdown-teams.txt: all our teams in Showdown's "Backup/Restore all teams" format, each checked by Showdown's validator.
const fs = require('fs'), path = require('path');
const {Teams, TeamValidator} = require(require('path').join(process.env.SHOWDOWN_DIR || '../pokemon-showdown', 'dist', 'sim'));
const FMT = 'gen9championsvgc2026regmd', R = require('path').join(__dirname, '..');
const teams = [];
for (const b of fs.readFileSync(`${R}/engine/teams/recommended.txt`, 'utf8').split(/^(?====)/m).filter(b => b.trim())) {
  const [head, ...rest] = b.split('\n');
  const name = head.replace(/^=+\s*(\[[^\]]*\]\s*)?|\s*=+\s*$/g, '').replace(/^Recommended (\S+) \((.*)\)$/, 'Stockvish $1 ($2)');
  teams.push({name, paste: rest.join('\n').trim()});
}
for (const f of fs.readdirSync(`${R}/teambuilder/teams`).filter(f => f.endsWith('.txt')).sort()) {
  const t = fs.readFileSync(`${R}/teambuilder/teams/${f}`, 'utf8');
  teams.push({name: t.match(/^# (.*)/)[1].trim(), paste: t.split('\n').filter(l => !l.startsWith('#')).join('\n').trim()});
}
// team S first: it's the one the bots play
teams.sort((a, b) => (b.name.startsWith('Stockvish S ') ? 1 : 0) - (a.name.startsWith('Stockvish S ') ? 1 : 0));
const v = TeamValidator.get(FMT); let bad = 0;
for (const t of teams) {
  const sets = Teams.import(t.paste);
  const p = v.validateTeam(sets);
  t.name = t.name.replace(/\s*\/\s*/g, ' + ').replace(/^Stockvish /, 'Team ');
  console.log(`${sets.length} mons  ${p ? 'INVALID: ' + p.join('; ') : 'valid'}  ${t.name}`);
  if (p) bad++;
}
fs.writeFileSync(`${R}/teams/showdown-teams.txt`, teams.map(t => `=== [${FMT}] Stockvish/${t.name} ===\n\n${t.paste}\n`).join('\n'));
console.log(teams.length, 'teams,', bad, 'invalid');
