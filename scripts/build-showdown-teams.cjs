// node scripts/build-showdown-teams.cjs   (SHOWDOWN_DIR: a built pokemon-showdown checkout)
// Builds teams/showdown-teams.txt: all our teams in Showdown's "Backup/Restore all teams" format, each checked by Showdown's validator.
const fs = require('fs'), path = require('path');
const {Teams, TeamValidator} = require(require('path').join(process.env.SHOWDOWN_DIR || '../pokemon-showdown', 'dist', 'sim'));
const FMT = 'gen9championsvgc2026regmd', R = require('path').join(__dirname, '..');
const teams = [];
for (const b of fs.readFileSync(`${R}/engine/teams/recommended.txt`, 'utf8').split(/^(?====)/m).filter(b => b.trim())) {
  const [head, ...rest] = b.split('\n');
  const name = head.replace(/^=+\s*(\[[^\]]*\]\s*)?|\s*=+\s*$/g, '').replace(/^Recommended (\S+) \((.*)\)$/, 'Stockvish $1 ($2)');
  const orig = head.replace(/^=+\s*(\[[^\]]*\]\s*)?|\s*=+\s*$/g, '');
  teams.push({name, paste: rest.join('\n').trim(), id: 'engine/recommended/' + (orig.match(/^Recommended (\S+)/) || [, orig])[1], source: 'engine/teams/recommended.txt', orig});
}
// not in the ladder rotation (still in teambuilder/teams/). The rotation stays at these 11 teams while the pilot campaign (about 1,000 games per team) runs.
//   sun-psyterrain-tailwind: retired for Pereira's Raichu / Staraptor Tailwind (Engine 38.7% vs 66.2% on all 47 lists)
//   delphox-floette-balance, zard-aerodactyl-hybrid: added after the campaign started (Engine 58.9%, 57.7%)
const RETIRED = ['sun-psyterrain-tailwind', 'delphox-floette-balance', 'zard-aerodactyl-hybrid',
  // tournament files, not for the ladder's team list
  'forge-floette-kingambit', 'salamence-kingambit-arcanine-spreads'];
for (const f of fs.readdirSync(`${R}/teambuilder/teams`).filter(f => f.endsWith('.txt') && !RETIRED.includes(f.replace(/\.txt$/, ''))).sort()) {
  const t = fs.readFileSync(`${R}/teambuilder/teams/${f}`, 'utf8');
  teams.push({id: f.replace(/\.txt$/, ''), source: `teambuilder/teams/${f}`, orig: t.match(/^# (.*)/)[1].trim(), name: t.match(/^# (.*)/)[1].trim(), paste: t.split('\n').filter(l => !l.startsWith('#')).join('\n').trim()});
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
// the rotation's names (as the ladder records them) → stable team ids, for ladder/build-index.mjs and teambuilder's ladder-teams.mjs
fs.writeFileSync(`${R}/teams/showdown-teams.json`, JSON.stringify(teams.map(t => ({name: t.name, orig: t.orig, id: t.id, source: t.source})), null, 1) + '\n');
