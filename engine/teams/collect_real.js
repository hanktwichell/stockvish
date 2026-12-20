#!/usr/bin/env node
'use strict';
// Collects published tournament teams for the format into teams/real/: MetaVGC (metavgc.com) team listings embed
// each team's placement, record, event and PokéPaste link; the sets are taken from the PokéPaste (pokepast.es,
// `/raw`), normalised (Mega formes written as the species become the base forme, level 50) and validated with
// Showdown's TeamValidator. Needs network access to metavgc.com and pokepast.es.
//
//   node teams/collect_real.js --out teams/real/FILE.txt [--sources teams/real/SOURCES.md] [--min-wins N]
//        [--max N] [--cache DIR] [--skip-known] URL...
//   --skip-known leaves out teams whose paste another file's section of --sources already lists.
//   URL = a MetaVGC listing, e.g. https://metavgc.com/teams/tournaments, https://metavgc.com/teams/featured/regulation-md
//
// Pages and pastes are data: they are parsed (JSON / Showdown paste format), never run.
const fs = require('fs');
const path = require('path');
const https = require('https');
const {dex, toID, FORMAT, Teams} = require('../harness/lib/sd');
const {validate} = require('../harness/lib/teams');

function get(url, tries = 3) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {headers: {'user-agent': 'vgc-engine-team-collector'}, timeout: 60000}, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        resolve(get(new URL(res.headers.location, url).href, tries));
        return;
      }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => (res.statusCode === 200 ? resolve(Buffer.concat(chunks).toString('utf8'))
        : reject(new Error(`${url}: HTTP ${res.statusCode}`))));
    });
    req.on('timeout', () => req.destroy(new Error(`${url}: timeout`)));
    req.on('error', e => (tries > 1 ? setTimeout(() => resolve(get(url, tries - 1)), 3000) : reject(e)));
  });
}

async function cached(url, cache, name) {
  if (cache) {
    const f = path.join(cache, name);
    if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
    const text = await get(url);
    fs.mkdirSync(cache, {recursive: true});
    fs.writeFileSync(f, text);
    return text;
  }
  return get(url);
}

/** The team list a MetaVGC (Next.js) page embeds as `"initialTeams":[...]` in its flight data. */
function metavgcTeams(html) {
  const s = html.replace(/\\\\/g, '\u0000').replace(/\\"/g, '"').replace(/\u0000/g, '\\');
  const key = '"initialTeams":[';
  const i = s.indexOf(key);
  if (i < 0) return [];
  let depth = 0;
  let inStr = false;
  let j = i + key.length - 1;
  for (; j < s.length; j++) {
    const c = s[j];
    if (inStr) { if (c === '\\') j++; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') { depth--; if (depth === 0) break; }
  }
  return JSON.parse(s.slice(i + key.length - 1, j + 1));
}

const REGIONAL = {hisuian: 'Hisui', alolan: 'Alola', galarian: 'Galar', paldean: 'Paldea', female: 'F', male: ''};
const FILLER = new Set(['form', 'forme', 'style', 'breed', 'pattern', 'plumage', 'size', 'mask', 'mode', 'of']);

/**
 * The game's export names formes in brackets ("Arcanine [Hisuian Form]", "Indeedee [Female]", "Tauros [Combat
 * Breed]", "Maushold [Family of Four]", "Sinistcha [Unremarkable Form]") or with -Male/-Female; Showdown wants
 * Arcanine-Hisui, Indeedee-F, Tauros-Paldea-Combat, Maushold-Four, Sinistcha. Returns a Showdown species name.
 */
function showdownSpecies(base, extra) {
  const has = n => dex.species.get(n).exists;
  base = base.trim();
  let m = /^(.*?)-(male|female)$/i.exec(base);
  if (m && !has(base)) { base = m[1]; extra = (extra || '') + ' ' + m[2]; }
  if (!extra) return has(base) ? dex.species.get(base).name : base;
  const words = extra.trim().split(/[\s-]+/).map(w => w.toLowerCase()).filter(w => !FILLER.has(w));
  const mapped = words.map(w => (w in REGIONAL ? REGIONAL[w] : w[0].toUpperCase() + w.slice(1))).filter(Boolean);
  const cands = [];
  if (mapped.length) cands.push(`${base}-${mapped.join('-')}`);
  if (/^tauros$/i.test(base) && mapped.length) cands.push(`Tauros-Paldea-${mapped[mapped.length - 1]}`);
  for (const w of [...mapped].reverse()) cands.push(`${base}-${w}`);
  for (const c of cands) if (has(c)) return dex.species.get(c).name;
  return has(base) ? dex.species.get(base).name : base;   // the base forme (Unremarkable, Curly, Male, ...)
}

/** A listing's species slug ("maushold-family-of-four", "indeedee-female") as a Showdown species name. */
function listingSpecies(slug) {
  const parts = String(slug).split(/[-\s]+/);
  for (let k = parts.length; k >= 1; k--) {
    const sp = showdownSpecies(parts.slice(0, k).join('-'), parts.slice(k).join(' '));
    if (dex.species.get(sp).exists) return sp;
  }
  return slug;
}

/** Rewrites the species of each set's first line ("Species [Form] @ Item", "Nick (Species [Form]) @ Item"). */
function fixPasteSpecies(text) {
  return text.split('\n').map((line, i, all) => {
    const first = i === 0 || !all[i - 1].trim();
    if (!first || !line.trim() || /^(-|Ability:|EVs:|IVs:|Level:|Tera Type:)/.test(line.trim())) return line;
    const [head, ...rest] = line.split(' @ ');
    const tail = rest.length ? ' @ ' + rest.join(' @ ') : '';
    let h = head.trim();
    let gender = '';
    const g = /\s\((M|F)\)$/.exec(h);
    if (g) { gender = g[0]; h = h.slice(0, -g[0].length); }
    const nick = /^(.*?)\s\((.+)\)$/.exec(h);
    const sp = nick ? nick[2] : h;
    const br = /^(.*?)\s*\[([^\]]+)\]\s*$/.exec(sp);
    const fixed = br ? showdownSpecies(br[1], br[2]) : showdownSpecies(sp, '');
    return (nick ? `${nick[1]} (${fixed})` : fixed) + gender + tail;
  }).join('\n');
}

/** Paste sets → legal format sets: Mega formes become the base forme holding the stone; level 50. */
function normalise(sets) {
  return sets.map(s => {
    const sp = dex.species.get(s.species);
    let species = sp.exists ? sp.name : s.species;
    if (sp.exists && sp.isMega) species = Array.isArray(sp.battleOnly) ? sp.battleOnly[0] : sp.battleOnly || sp.baseSpecies;
    return {...s, species, name: s.name && toID(s.name) !== toID(s.species) ? s.name : '', level: 50};
  });
}

function args() {
  const a = {urls: [], minWins: 0, max: Infinity, sources: null, cache: null, out: null, skipKnown: false};
  const v = process.argv.slice(2);
  for (let i = 0; i < v.length; i++) {
    if (v[i] === '--out') a.out = v[++i];
    else if (v[i] === '--sources') a.sources = v[++i];
    else if (v[i] === '--min-wins') a.minWins = +v[++i];
    else if (v[i] === '--max') a.max = +v[++i];
    else if (v[i] === '--cache') a.cache = v[++i];
    else if (v[i] === '--skip-known') a.skipKnown = true;
    else a.urls.push(v[i]);
  }
  if (!a.out || !a.urls.length) {
    console.error('usage: node teams/collect_real.js --out FILE [--sources MD] [--min-wins N] [--max N] [--cache DIR] URL...');
    process.exit(2);
  }
  return a;
}

async function main() {
  const a = args();
  const listed = [];
  const seen = new Set();
  if (a.skipKnown && a.sources && fs.existsSync(a.sources)) {
    // pastes listed in the other files' sections (this file's own section is rewritten)
    const own = `## ${path.relative(path.dirname(a.sources), a.out)}`;
    for (const sec of fs.readFileSync(a.sources, 'utf8').split(/\n(?=## )/)) {
      if (sec.startsWith(own + '\n')) continue;
      for (const m of sec.matchAll(/https:\/\/pokepast\.es\/[A-Za-z0-9]+/g)) seen.add(m[0]);
    }
  }
  for (const url of a.urls) {
    const html = await cached(url, a.cache, 'page-' + toID(url) + '.html');
    for (const t of metavgcTeams(html)) {
      if (!t.pokepaste || seen.has(t.pokepaste)) continue;
      if (t.regulation && !/regd$/.test(t.regulation)) continue;   // Reg M-D only
      seen.add(t.pokepaste);
      listed.push({...t, page: url});
    }
  }
  const teams = [];
  const rejected = [];
  for (const t of listed) {
    if (teams.length >= a.max) break;
    if ((t.wins || 0) < a.minWins) continue;
    const id = t.pokepaste.replace(/\/+$/, '').split('/').pop();
    if (!/^[A-Za-z0-9]+$/.test(id)) { rejected.push({t, why: 'odd paste link'}); continue; }
    let text;
    try {
      text = await cached(`https://pokepast.es/${id}/raw`, a.cache, `paste-${id}.txt`);
    } catch (e) { rejected.push({t, why: e.message}); continue; }
    const sets = normalise(Teams.import(fixPasteSpecies(text.replace(/\r/g, ''))) || []);
    if (sets.length !== 6) { rejected.push({t, why: `${sets.length} sets in the paste`}); continue; }
    // the paste must be the team the listing describes
    const want = (t.pokemon || []).map(p => toID(dex.species.get(listingSpecies(p.slug || p.name)).baseSpecies));
    const got = sets.map(s => toID(dex.species.get(s.species).baseSpecies));
    if (want.length && want.some(w => !got.includes(w))) { rejected.push({t, why: 'paste differs from the listing'}); continue; }
    const problems = validate(sets);
    if (problems.length) { rejected.push({t, why: 'invalid: ' + problems.slice(0, 2).join('; ')}); continue; }
    teams.push({t, sets, id});
  }
  let out = '';
  for (const {t, sets} of teams) {
    out += `=== [${FORMAT}] ${t.player} - ${t.placement} ${t.tournament} (${t.record || `${t.wins}-${t.losses}`}) ===\n\n`;
    out += Teams.export(sets).trim() + '\n\n';
  }
  fs.mkdirSync(path.dirname(a.out), {recursive: true});
  fs.writeFileSync(a.out, out);
  if (a.sources) {
    let md = fs.existsSync(a.sources) ? fs.readFileSync(a.sources, 'utf8') : '';
    const file = path.relative(path.dirname(a.sources), a.out);
    const section = `## ${file}\n\n| # | Player | Event | Date | Place | Record | Team | Paste | Listing |\n|---|---|---|---|---|---|---|---|---|\n` +
      teams.map(({t, sets}, i) => `| ${i + 1} | ${t.player} | ${t.tournament} | ${(t.tournamentDate || '').slice(0, 10)} | ` +
        `${t.placement} | ${t.record || `${t.wins}-${t.losses}`} | ${sets.map(s => s.species).join(', ')} | ` +
        `${t.pokepaste} | https://metavgc.com/teams/${t.publicId} |`).join('\n') + '\n';
    const re = new RegExp(`## ${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\n[\\s\\S]*?(?=\\n## |$)`);
    md = re.test(md) ? md.replace(re, section) : md + (md && !md.endsWith('\n\n') ? '\n' : '') + section;
    fs.writeFileSync(a.sources, md);
  }
  console.log(`${teams.length} teams -> ${a.out} (${listed.length} listed, ${rejected.length} rejected)`);
  for (const r of rejected) console.log(`  rejected ${r.t.player} (${r.t.tournament}): ${r.why}`);
}

if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });

module.exports = {metavgcTeams, normalise, showdownSpecies, fixPasteSpecies};
