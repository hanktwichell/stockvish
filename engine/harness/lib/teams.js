'use strict';
// Team loading: Showdown pastes (one team per file, or several separated by "=== [format] name ===" headers),
// packed teams, or JSON arrays of PokemonSets.
const fs = require('fs');
const path = require('path');
const {Teams, TeamValidator, FORMAT} = require('./sd');

/** Parses a file's text into [{name, sets}] (one entry per team in the file). */
function parseTeamsText(text, fallbackName = 'team') {
  text = text.replace(/\r/g, '');
  if (text.trim().startsWith('[')) return [{name: fallbackName, sets: Teams.import(text.trim())}];
  if (/^=== /m.test(text)) {
    const out = [];
    const parts = text.split(/^=== (.*?) ===\s*$/m);
    for (let i = 1; i < parts.length; i += 2) {
      const header = parts[i].replace(/^\[[^\]]*\]\s*/, '');
      const sets = Teams.import(parts[i + 1]);
      if (sets && sets.length) out.push({name: header || `${fallbackName}#${out.length}`, sets});
    }
    return out;
  }
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (!trimmed.includes('\n') && trimmed.includes('|')) return [{name: fallbackName, sets: Teams.unpack(trimmed)}];
  return [{name: fallbackName, sets: Teams.import(text)}];
}

/** Loads every team from a file or directory (recursively: *.txt, *.paste, *.json). */
function loadTeams(p) {
  const st = fs.statSync(p);
  if (st.isDirectory()) {
    const out = [];
    for (const f of fs.readdirSync(p).sort()) {
      const full = path.join(p, f);
      if (fs.statSync(full).isDirectory()) out.push(...loadTeams(full));
      else if (/\.(txt|paste|json)$/.test(f)) out.push(...loadTeams(full));
    }
    return out;
  }
  const base = path.basename(p).replace(/\.(txt|paste|json)$/, '');
  return parseTeamsText(fs.readFileSync(p, 'utf8'), base).map(t => ({...t, file: p}));
}

/** Validates a team for the format; returns a list of problems (empty = legal). */
function validate(sets, format = FORMAT) {
  const v = TeamValidator.get(format);
  return v.validateTeam(JSON.parse(JSON.stringify(sets))) || [];
}

/** Gives every set an explicit gender, so Showdown draws nothing from the battle PRNG for it. */
function fixGenders(sets, dex) {
  return sets.map(s => {
    if (s.gender) return s;
    const sp = dex.species.get(s.species);
    return {...s, gender: sp.gender || 'M'};
  });
}

function exportTeam(sets) {
  return Teams.export(sets);
}

module.exports = {parseTeamsText, loadTeams, validate, fixGenders, exportTeam};
