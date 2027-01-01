'use strict';
/* Stockvish front end: plain JS, talks to the local server's /api. */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toID = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

// The top bar covers whatever scrolls under it (it wraps on narrow windows, and is not sticky on a phone).
{
  const bar = $('.topbar');
  const measure = () => document.documentElement.style.setProperty('--bar', getComputedStyle(bar).position === 'sticky' ? `${bar.offsetHeight}px` : '0px');
  new ResizeObserver(measure).observe(bar);
  addEventListener('resize', measure);
}

const S = {
  formats: [],
  format: null,
  sheets: 'open',
  my: { team: [], summaries: [], problems: [] },
  opp: { team: [], summaries: [], species: ['', '', '', '', '', ''] },
  board: null,
};

/** The engines' names for people. The owner names the models; the ids are 'rust' (Dragonite), 'salamence' and 'ts'. In full in sentences: Dragonite and Salamence are also Pokémon on people's teams. */
const DRAGONITE = 'Stockvish Dragonite', SALAMENCE = 'Stockvish Salamence', BUILT_IN = 'built-in search';

const STATUSES = [['', 'Healthy'], ['brn', 'Burned'], ['par', 'Paralyzed'], ['slp', 'Asleep'], ['psn', 'Poisoned'], ['tox', 'Badly poisoned'], ['frz', 'Frozen']];
const WEATHERS = [['', 'None'], ['sunnyday', 'Sun'], ['raindance', 'Rain'], ['sandstorm', 'Sand'], ['snowscape', 'Snow'], ['desolateland', 'Harsh sun'], ['primordialsea', 'Heavy rain'], ['deltastream', 'Strong winds']];
const TERRAINS = [['', 'None'], ['electricterrain', 'Electric'], ['grassyterrain', 'Grassy'], ['psychicterrain', 'Psychic'], ['mistyterrain', 'Misty']];
const BOOSTS = ['atk', 'def', 'spa', 'spd', 'spe'];
const FX_DEFAULTS = { encoreMove: '', encoreTurns: 3, subHp: 0, perish: 0, taunt: 0, disabledMove: '', disabledTurns: 4, confused: false, leechSeeded: false, saltCured: false, drowsy: false, throatChopped: false, chargingMove: '', chargingTarget: 1, recharging: false };
const fxCount = fx => Object.entries(fx).filter(([k, v]) => !['encoreTurns', 'disabledTurns', 'chargingTarget'].includes(k) && v && v !== FX_DEFAULTS[k]).length;
const BOOST_LABEL = { atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' };

const sprite = id => id ? `<img class="sprite" src="https://play.pokemonshowdown.com/sprites/gen5/${esc(id)}.png" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'sprite missing'}))">` : '';
const spriteFor = name => sprite(toID(name).replace(/^(\w+?)(mega)(x|y|z)?$/, (m, a, b, c) => `${a}-mega${c ? '-' + c : ''}`));
const showdownSprite = name => {
  // Showdown sprite ids: base-forme (e.g. charizard-megay, basculegion-f).
  // A hyphen that is part of the name itself isn't a forme: Ho-Oh is hooh.
  const parts = String(name).toLowerCase().replace(/^(ho-oh|porygon-z|nidoran-[fm]|jangmo-o|hakamo-o|kommo-o|ting-lu|chien-pao|wo-chien|chi-yu)(?![a-z])/, m => m.replace('-', '')).split('-');
  const base = parts.shift().replace(/[^a-z0-9]/g, '');
  const forme = parts.join('').replace(/[^a-z0-9]/g, '');
  return sprite(forme ? `${base}-${forme}` : base);
};

async function api(path, body) {
  if (window.stockvishApi) {
    // Static web build: the engine runs in a worker in this tab (web-src/web-api.js).
    const { status, body: data } = await window.stockvishApi(path, body);
    if (status >= 400 || data?.error) throw new Error(data?.error || `Request failed (${status})`);
    return data;
  }
  const res = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

/** Start a server job and poll it, updating a progress bar. */
/** `gone()`: nobody waits for it any more. `what`: goes before what it says it's doing. */
async function runJob(path, body, progressEl, button, gone, what = '') {
  const bar = $('.bar', progressEl), label = $('.label', progressEl);
  progressEl.classList.remove('hidden');
  bar.style.width = '2%';
  label.textContent = 'Starting…';
  if (button) button.disabled = true;
  try {
    const { id } = await api(path, body);
    for (;;) {
      await new Promise(r => setTimeout(r, 400));
      if (gone?.()) { await api(`/api/jobs/${id}/cancel`, {}); throw new Error('Cancelled'); }
      const job = await api(`/api/jobs/${id}`);
      bar.style.width = `${Math.max(2, Math.round(job.progress * 100))}%`;
      label.textContent = job.status === 'queued' ? 'Waiting for the previous job…' : `${what}${job.message} (${Math.round(job.progress * 100)}%)`;
      if (job.status === 'done') { progressEl.classList.add('hidden'); return job.result; }
      if (job.status === 'error') throw new Error(job.error);
    }
  } catch (e) {
    label.innerHTML = `<span class="error">${esc(e.message)}</span>`;
    bar.style.width = '0';
    throw e;
  } finally {
    if (button) button.disabled = false;
  }
}

/* ---------------- setup ---------------- */

async function init() {
  S.formats = await api('/api/formats');
  const sel = $('#format');
  sel.innerHTML = S.formats.map(f => `<option value="${f.id}">${esc(f.name.replace(/^\[Gen 9( Champions)?\] /, ''))}${f.champions ? ' (Champions)' : ''}</option>`).join('');
  S.format = localStorage.getItem('vgc.format') || S.formats[0].id;
  if (!S.formats.some(f => f.id === S.format)) S.format = S.formats[0].id;
  sel.value = S.format;
  $('#quality').value = localStorage.getItem('vgc.quality') || 'normal';
  $('#my-paste').value = localStorage.getItem('vgc.myPaste') || '';
  $('#opp-paste').value = localStorage.getItem('vgc.oppPaste') || '';
  try { S.opp.species = JSON.parse(localStorage.getItem('vgc.oppSpecies')) || S.opp.species; } catch { /* ignore */ }
  try { S.opp.itemHints = JSON.parse(localStorage.getItem('vgc.oppHints')) || {}; } catch { /* ignore */ }
  S.sheets = localStorage.getItem('vgc.sheets') === 'closed' ? 'closed' : 'open';
  $$('input[name=sheets]').forEach(x => { x.checked = x.value === S.sheets; });
  localStorage.setItem('vgc.sheets', S.sheets);

  sel.addEventListener('change', () => { S.format = sel.value; localStorage.setItem('vgc.format', S.format); loadSpecies(); parseMine(); parseOpp(); renderSavedTeams($('#my-saved').value); });
  $('#quality').addEventListener('change', e => localStorage.setItem('vgc.quality', e.target.value));
  // The slider starts where the old Fast / Normal / Deep setting was.
  const think = THINK.indexOf(Number(localStorage.getItem('vgc.think')) || { fast: 1.5, deep: 10 }[$('#quality').value]);
  if (think >= 0) $('#think').value = think;
  $('#think').addEventListener('input', () => { localStorage.setItem('vgc.think', THINK[$('#think').value]); renderThink(); });
  $('#engine').addEventListener('change', renderThink);
  renderThink();
  $$('.tab').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  Fair.start();
  $$('input[name=sheets]').forEach(r => r.addEventListener('change', () => { S.sheets = r.value; localStorage.setItem('vgc.sheets', S.sheets); renderSheetsMode(); parseOpp(); }));
  Picture.init({
    api, format: () => S.format,
    areas: { mine: $('#my-paste'), opp: $('#opp-paste') },
    paste: { mine: () => $('#my-paste').value, opp: () => (S.sheets === 'open' ? $('#opp-paste').value : '') },
    noteAt: { mine: () => $('#my-read'), opp: () => $('#opp-read') },
    titles: { mine: 'Your team from a picture', opp: 'Opponent’s team from a picture' },
    use: {
      mine: paste => { $('#my-paste').value = paste; localStorage.setItem('vgc.myPaste', paste); parseMine(); },
      opp: paste => setOpponent({ paste }),
    },
  });
  Watch.init();
  Coach.init();
  Guide.init();
  Play.init();
  $('#my-paste').addEventListener('input', debounce(() => { localStorage.setItem('vgc.myPaste', $('#my-paste').value); parseMine(); }, 400));
  $('#my-saved').addEventListener('change', loadSavedTeam);
  $('#my-save').addEventListener('click', saveTeam);
  $('#my-delete').addEventListener('click', deleteSavedTeam);
  renderSavedTeams();
  $('#opp-paste').addEventListener('input', debounce(() => { localStorage.setItem('vgc.oppPaste', $('#opp-paste').value); parseOpp(); }, 400));
  $$('[data-picker]').forEach(wirePicker);
  $('#find-teams').addEventListener('click', () => findTeams());
  $('#beat-team').addEventListener('click', () => findTeams(true));
  $('#test-team').addEventListener('click', testMyTeam);
  $('#against').addEventListener('change', e => localStorage.setItem('vgc.against', e.target.value));
  $('#speed-wrap').addEventListener('toggle', () => { if ($('#speed-wrap').open) loadSpeedTiers(); });
  $$('[data-speed-mode]').forEach(b => b.addEventListener('click', () => { S.speedMode = b.dataset.speedMode; renderSpeedTiers(); }));
  $('#analyse-preview').addEventListener('click', analysePreview);
  $('#best-move').addEventListener('click', bestMove);
  $('#replay-load').addEventListener('click', loadReplay);
  $('#replay-browse').addEventListener('click', browseReplays);
  $('#puzzle-start').addEventListener('click', () => startPuzzle(false));
  $('#puzzle-daily').addEventListener('click', () => startPuzzle(false, true));
  $('#puzzle-mine').addEventListener('click', practiseMine);
  renderMineLabel();
  renderDailyLabel();
  $('#player-review').addEventListener('click', reviewPlayer);
  $('#player-name').addEventListener('keydown', e => { if (e.key === 'Enter') reviewPlayer(); });
  $('#player-name').value = localStorage.getItem('vgc.player') || '';
  $('#next-turn').addEventListener('click', nextTurn);
  $('#play-turn').addEventListener('click', openPlayPanel);
  $('#board-back').addEventListener('click', boardBack);
  $('#share-position').addEventListener('click', sharePosition);
  $$('[data-record]').forEach(b => b.addEventListener('click', () => recordBoardGame(b.dataset.record)));
  $('#compare-engines').addEventListener('click', compareEngines);
  $('#opp-notes').addEventListener('input', debounce(saveOppNotes, 400));
  $('#turn').addEventListener('change', e => { if (S.board) S.board.turn = Number(e.target.value) || 1; });
  $('#lead-turn').addEventListener('change', e => { if (S.board) S.board.leadTurn = e.target.checked; });

  // The Engine project's simulator, when this build ships it (the static web build does).
  // engine/features.json lists what the build answers; the desktop app sends 204 when there's no build.
  fetch('engine/features.json').then(r => r.status === 200 ? r.json() : null).then(f => {
    if (!f) return;
    S.rustAvailable = true;
    S.rustOps = f.ops || ['best'];
    S.salamence = !!f.salamence;
    if (!S.salamence) $('#engine option[value="salamence"]').remove();
    // Dragonite by default: its plays do better against people than Salamence's (docs/BENCHMARKS.md, "Salamence in the browser").
    $('#engine').value = localStorage.getItem('vgc.engine') || 'rust';
    if (!$('#engine').value) $('#engine').value = 'rust';
    $('#engine').addEventListener('change', e => localStorage.setItem('vgc.engine', e.target.value));
    renderEngineField();
  }).catch(() => {});
  sel.addEventListener('change', renderEngineField);

  S.coach = !!localStorage.getItem('vgc.coach');
  renderSheetsMode();
  await loadSpecies();
  // A shared position (#pos=...) replaces the teams and board; otherwise pick up where we left off.
  if (location.hash.startsWith('#pos=')) await openSharedPosition(location.hash.slice(5));
  else {
    parseMine(); parseOpp();
    // A shared replay turn (#game=<replay id>/<side>/<turn>) opens that game on the board at that turn.
    const g = location.hash.match(/^#game=([\w-]+)\/([01])\/(\d+)$/);
    if (g) {
      history.replaceState(null, '', location.pathname + location.search);
      showTab('battle');
      $('#replay-source').closest('details').open = true;
      await openReviewedTurn(g[1], Number(g[2]), Number(g[3]));
    }
  }
}

function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

function showTab(name) {
  $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  $$('.tab-panel').forEach(p => p.classList.toggle('hidden', p.id !== `tab-${name}`));
  $('#think-field').classList.toggle('hidden', name !== 'battle');
  if (name === 'meta') Meta.show();
  if (name === 'fair') Fair.show();
  if (name === 'coach') { Guide.stale(); Coach.render(); }
  if (name === 'play') Play.show();
}

async function loadSpecies() {
  renderSavedTeams($('#my-saved').value);
  try {
    const data = await api(`/api/species?format=${S.format}`);
    const names = [...new Set([...data.popular.map(p => p.name), ...data.all])];
    S.speciesNames = new Map(names.map(n => [toID(n), n]));
    $('#species-list').innerHTML = names.map(n => `<option value="${esc(n)}">`).join('');
    const src = S.source = data.source;
    const full = src ? usageText(src) : 'No usage stats found for this regulation';
    // Short in the top bar; the full sentence on hover.
    $('#source').textContent = !src ? full : src.lists ? `Sets of ${src.lists.teams.toLocaleString()} teams` : `Usage ${src.month} · ${src.rating}+${src.borrowedFrom ? ` · from ${src.borrowedFrom.replace(/^\[.*?\] /, '').replace(/^VGC \d{4} /, '').replace(/ \(.*\)$/, '')}` : ''}`;
    $('#source').title = full;
  } catch (e) {
    $('#source').textContent = `Could not load usage stats: ${e.message}`;
  }
  loadCurated();
}

function renderSheetsMode() {
  $('#opp-open').classList.toggle('hidden', S.sheets !== 'open');
  $('#opp-closed').classList.toggle('hidden', S.sheets !== 'closed');
  $('#opp-species').innerHTML = S.opp.species.map((s, i) => `<input list="species-list" data-i="${i}" value="${esc(s)}" placeholder="Pokémon ${i + 1}">`).join('');
  $$('#opp-species input').forEach(inp => inp.addEventListener('change', () => {
    S.opp.species[Number(inp.dataset.i)] = inp.value.trim();
    localStorage.setItem('vgc.oppSpecies', JSON.stringify(S.opp.species));
    parseOpp();
  }));
}

function teamStrip(el, summaries, problems = []) {
  el.innerHTML = summaries.map(s => `<span class="mon-chip" title="${esc([s.item, s.ability, ...s.moves].filter(Boolean).join(' • '))}">${showdownSprite(s.species)}${esc(s.species)}${s.item ? `<span class="muted"> @ ${esc(s.item)}</span>` : ''}</span>`).join('') +
    (problems.length ? `<div class="problems">⚠ ${problems.map(esc).join('<br>⚠ ')}</div>` : '');
}

/* ---------------- saved teams (this browser only) ---------------- */

const savedTeams = () => JSON.parse(localStorage.getItem('vgc.savedTeams') || '[]');
const storeSavedTeams = list => localStorage.setItem('vgc.savedTeams', JSON.stringify(list));
const formatLabel = id => (S.formats.find(f => f.id === id)?.name || id).replace(/^\[Gen 9( Champions)?\] /, '');

/** The dropdown lists this regulation's teams first, then the rest under their regulation's name. */
function renderSavedTeams(selected = '') {
  const list = savedTeams();
  const here = list.filter(t => t.format === S.format), other = list.filter(t => t.format !== S.format);
  const opt = t => `<option value="${esc(t.name)}"${t.name === selected ? ' selected' : ''}>${esc(t.name)}</option>`;
  $('#my-saved').innerHTML = `<option value="">${list.length ? 'Saved teams…' : 'No saved teams yet'}</option>${here.map(opt).join('')}` +
    (other.length ? `<optgroup label="Other regulations">${other.map(t => `<option value="${esc(t.name)}"${t.name === selected ? ' selected' : ''}>${esc(t.name)} (${esc(formatLabel(t.format))})</option>`).join('')}</optgroup>` : '');
  $('#my-delete').disabled = !selected;
  // Nothing saved: no empty menu, just the Save button.
  $('#my-saved').classList.toggle('hidden', !list.length);
  $('#my-delete').classList.toggle('hidden', !list.length);
  const cur = $('#compare-with').value;
  $('#compare-with').innerHTML = `<option value="">Compare with a saved team…</option>${here.map(t => `<option value="${esc(t.name)}"${t.name === cur ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}`;
  $('#compare-with').classList.toggle('hidden', !here.length);
}

function saveTeam() {
  const paste = $('#my-paste').value.trim();
  if (!paste) { $('#my-paste').focus(); return; }
  const species = S.my.team.map(t => t.species).join(' / ') || 'My team';
  const name = (prompt('Name this team', $('#my-saved').value || species) || '').trim();
  if (!name) return;
  const list = savedTeams().filter(t => t.name !== name);
  list.push({ name, paste, format: S.format, at: Date.now() });
  storeSavedTeams(list);
  renderSavedTeams(name);
}

function loadSavedTeam() {
  const t = savedTeams().find(x => x.name === $('#my-saved').value);
  $('#my-delete').disabled = !t;
  if (!t) return;
  $('#my-paste').value = t.paste;
  localStorage.setItem('vgc.myPaste', t.paste);
  parseMine();
}

function deleteSavedTeam() {
  const name = $('#my-saved').value;
  if (!name || !confirm(`Delete the saved team "${name}"?`)) return;
  storeSavedTeams(savedTeams().filter(t => t.name !== name));
  renderSavedTeams();
}

async function parseMine() {
  Picture.note('mine');
  const paste = $('#my-paste').value.trim();
  if (!paste) { S.my = { team: [], summaries: [], problems: [] }; teamStrip($('#my-team'), []); renderKeepRow(); return; }
  try {
    const r = await api('/api/parse-team', { format: S.format, paste });
    S.my = r;
    Points.learn();
    teamStrip($('#my-team'), r.summaries, r.problems);
    renderKeepRow();
    if ($('#speed-wrap').open) loadSpeedTiers();
  } catch (e) {
    $('#my-team').innerHTML = `<span class="error">${esc(e.message)}</span>`;
  }
}

async function parseOpp() {
  if (S.sheets !== 'open') Points.learn();
  Picture.note('opp');
  try {
    if (S.sheets === 'open') {
      const paste = $('#opp-paste').value.trim();
      if (!paste) { S.opp.team = S.opp.sheet = []; S.opp.summaries = []; teamStrip($('#opp-team'), []); return; }
      const r = await api('/api/parse-team', { format: S.format, paste });
      S.opp.team = S.opp.sheet = r.team; S.opp.summaries = r.summaries;
      teamStrip($('#opp-team'), r.summaries);
      renderOppNotes();
      await Points.learn();
      if ($('#speed-wrap').open) loadSpeedTiers();
    } else {
      const species = S.opp.species.filter(Boolean);
      if (!species.length) { S.opp.team = []; S.opp.summaries = []; teamStrip($('#opp-team'), []); return; }
      // Known Mega Stones from a tournament team sheet (setOpponent), if any.
      const hints = S.opp.itemHints || {};
      // What this team showed in your logged games (notes) narrows the guesses: game 2 of a Bo3 uses game 1.
      const seen = seenSets(allOppNotes()[`${S.format}:${species.map(baseId).sort().join(',')}`]?.games || []);
      const known = species.map(sp => {
        const x = seen[baseId(sp)];
        const k = x ? { ...(x.moves.length ? { moves: x.moves } : {}), ...(x.item ? { item: x.item } : {}), ...(x.ability ? { ability: x.ability } : {}) } : {};
        return hints[sp] ? { ...k, item: hints[sp] } : k;
      });
      const r = await api('/api/likely-sets', { format: S.format, species, known });
      S.opp.team = r.team; S.opp.summaries = r.summaries;
      const used = Object.keys(seen).length;
      $('#opp-team').innerHTML = `<details><summary>Most likely sets (from ${guessedFrom()}${used ? ', and what they showed in your logged games' : ''})</summary><pre class="paste">${esc(r.paste)}</pre></details>`;
      renderOppNotes();
      if ($('#speed-wrap').open) loadSpeedTiers();
    }
  } catch (e) {
    $('#opp-team').innerHTML = `<span class="error">${esc(e.message)}</span>`;
  }
}

/* ---------------- speed tiers ---------------- */

/** Speed tiers for both teams and the metagame's most-used Pokémon (calcs only, quick). */
async function loadSpeedTiers() {
  const box = $('#speed-tiers');
  box.innerHTML = '<p class="muted small">Working out speeds…</p>';
  try {
    S.speedRows = await api('/api/speed-tiers', { format: S.format, mine: S.my.team, opp: S.opp.team });
    renderSpeedTiers();
  } catch (e) {
    box.innerHTML = `<p class="error small">${esc(e.message)}</p>`;
  }
}
function renderSpeedTiers() {
  const mode = S.speedMode || 'normal';
  $$('[data-speed-mode]').forEach(b => b.classList.toggle('active', b.dataset.speedMode === mode));
  const rows = (S.speedRows || []).map(r => {
    const theirs = r.who !== 'mine';
    const x2 = (mode === 'tw-mine' && !theirs) || (mode === 'tw-opp' && theirs);
    return { ...r, eff: x2 ? r.speed * 2 : r.speed, effBefore: r.before != null ? (x2 ? r.before * 2 : r.before) : null };
  }).sort((a, b) => (mode === 'tr' ? a.eff - b.eff : b.eff - a.eff));
  const tag = { mine: '<span class="tag both">yours</span>', opp: '<span class="tag la">theirs</span>', meta: '' };
  $('#speed-tiers').innerHTML = rows.length ? `<table class="speed-table">
    <tr><th class="num">Speed</th><th>Pokémon</th><th></th><th class="num">Usage</th></tr>
    ${rows.map(r => `<tr class="${r.who === 'mine' ? 'mine-row' : ''}">
      <td class="num"><b>${r.eff}</b>${r.effBefore != null && r.effBefore !== r.eff ? `<div class="muted small">${r.effBefore} before Mega</div>` : ''}</td>
      <td>${showdownSprite(r.species)}${esc(r.species)}${r.scarf ? ' <span class="pill">Scarf</span>' : ''}</td>
      <td>${tag[r.who]}</td>
      <td class="num muted">${r.usage != null ? r.usage + '%' : ''}</td></tr>`).join('')}
    </table>
    <p class="muted small">Level 50 Speed with each set: your and their sheets, the most common spread for the rest. Megas show their Mega Speed, which counts from the turn they Mega Evolve. ${mode === 'tr' ? 'Trick Room: slowest moves first.' : mode === 'tw-mine' ? 'Tailwind doubles your side.' : mode === 'tw-opp' ? "Tailwind doubles their side (and the metagame's)." : ''} Ties are random.</p>` : '<p class="muted small">Paste a team to see speed tiers</p>';
}

/* ---------------- opponent notes ---------------- */

/**
 * Notes on an opponent's team (their leads, sets they revealed, habits), kept in this browser and
 * keyed by the team's six species, so they come back when the same team shows up again: game 2 of
 * a Bo3, or the same player later in a tournament.
 */
const oppNotesKey = () => {
  const names = S.opp.team.length ? S.opp.team.map(t => t.species) : S.opp.species.filter(Boolean);
  return names.length ? `${S.format}:${names.map(baseId).sort().join(',')}` : '';
};
const allOppNotes = () => { try { return JSON.parse(localStorage.getItem('vgc.oppNotes')) || {}; } catch { return {}; } };
function renderOppNotes() {
  const key = oppNotesKey();
  $('#opp-notes-wrap').classList.toggle('hidden', !key);
  if (!key) return;
  S.oppNotesKey = key;
  const n = allOppNotes()[key];
  $('#opp-notes').value = n?.text || '';
  const games = n?.games || [];
  $('#opp-notes-status').textContent = [games.length ? `${games.length} game${games.length > 1 ? 's' : ''} logged` : '', n?.text ? `saved ${new Date(n.at).toLocaleDateString()}` : ''].filter(Boolean).join(' · ');
  $('#opp-history').innerHTML = historyHtml(games);
  $$('[data-del-game]', $('#opp-history')).forEach(b => b.addEventListener('click', () => deleteOppGame(Number(b.dataset.delGame))));
  // Seen this team before: open the notes so they're not missed.
  if (n?.text || games.length) $('#opp-notes-wrap').open = true;
}
function saveOppNotes() {
  const key = S.oppNotesKey;
  if (!key) return;
  const all = allOppNotes();
  const text = $('#opp-notes').value;
  const games = all[key]?.games || [];
  if (text.trim() || games.length) all[key] = { text, at: Date.now(), games }; else delete all[key];
  localStorage.setItem('vgc.oppNotes', JSON.stringify(all));
  $('#opp-notes-status').textContent = text.trim() ? 'saved' : '';
}

/*
 * Opponent history: what this team brought and led in your past games against it, from the board
 * ("I won" / "I lost" under the board) or from an imported replay. Team preview shows their usual
 * lead and starts the board with it.
 */
/** `replaces`: when the same game was logged before (its `at`), as when the result is corrected. */
function addOppGame(key, game, replaces) {
  if (!key) return;
  const all = allOppNotes();
  const e = all[key] || { text: '', at: Date.now() };
  e.games = [...(e.games || []).filter(g => g.at !== replaces && !(game.replay && g.replay === game.replay)), game].sort((a, b) => a.at - b.at).slice(-30);
  e.at = Date.now();
  all[key] = e;
  localStorage.setItem('vgc.oppNotes', JSON.stringify(all));
  if (key === oppNotesKey()) renderOppNotes();
}
function deleteOppGame(i) {
  const key = S.oppNotesKey, all = allOppNotes();
  if (!all[key]?.games) return;
  const [gone] = all[key].games.splice(i, 1);
  if (!all[key].games.length && !all[key].text?.trim()) delete all[key];
  localStorage.setItem('vgc.oppNotes', JSON.stringify(all));
  renderOppNotes();
  Points.forget(key, gone?.at);
}
/** Their leads by how often they used them, and how often each Pokémon came, over the logged games. */
function oppTendencies(games) {
  const leads = new Map(), brought = new Map();
  for (const g of games) {
    if (g.theirLead?.length) {
      const k = [...g.theirLead].sort().join(' + ');
      leads.set(k, { lead: g.theirLead, n: (leads.get(k)?.n || 0) + 1 });
    }
    for (const sp of g.theirBrought || []) brought.set(sp, (brought.get(sp) || 0) + 1);
  }
  return { games: games.length, leads: [...leads.values()].sort((a, b) => b.n - a.n), brought: [...brought.entries()].sort((a, b) => b[1] - a[1]) };
}
function historyHtml(games) {
  if (!games.length) return '';
  const t = oppTendencies(games);
  const won = games.filter(g => g.result === 'W').length, lost = games.filter(g => g.result === 'L').length;
  const res = { W: 'won', L: 'lost' };
  return `<div class="opp-history small">
    <p><b>${games.length} game${games.length > 1 ? 's' : ''} against this team</b>${won + lost ? ` · you ${won}–${lost}` : ''}</p>
    ${t.leads.length ? `<p>Their leads: ${t.leads.map(l => `${l.lead.map(esc).join(' + ')} <span class="muted">×${l.n}</span>`).join(', ')}</p>` : ''}
    ${t.brought.length ? `<p>Brought: ${t.brought.map(([sp, n]) => `${esc(sp)} <span class="muted">${n}/${games.length}</span>`).join(', ')}</p>` : ''}
    ${(() => { const seen = Object.values(seenSets(games)); return seen.length ? `<p>Seen: ${seen.map(x => `${esc(x.species)}${x.item ? ` @ ${esc(x.item)}` : ''}${x.ability ? ` (${esc(x.ability)})` : ''}${x.moves.length ? `: ${x.moves.map(esc).join(', ')}` : ''}`).join(' · ')}</p>` : ''; })()}
    <details><summary>Each game</summary><ul class="game-log">${games.map((g, i) => `<li>${new Date(g.at).toLocaleDateString()}${g.vs ? ` vs ${esc(g.vs)}` : ''}: they led ${(g.theirLead || []).map(esc).join(' + ') || '?'}${g.theirBrought?.length ? `, brought ${g.theirBrought.map(esc).join(', ')}` : ''}; you led ${(g.myLead || []).map(esc).join(' + ') || '?'}${res[g.result] ? ` — you ${res[g.result]}` : ''} <button class="small link" data-del-game="${i}" title="Remove this game from the log">×</button></li>`).join('')}</ul></details>
  </div>`;
}
/** What each of their Pokémon showed (moves, item, ability), for the game log. */
const revealed = mons => mons.filter(m => m.known && (m.known.moves?.length || m.known.item || m.known.ability))
  .map(m => ({ species: m.species, moves: [...(m.known.moves || [])], item: m.known.item || '', ability: m.known.ability || '' }));
/** Everything seen across the logged games, by Pokémon (base id): moves (up to 4), last item and ability seen. */
function seenSets(games) {
  const out = {};
  for (const g of games) for (const x of g.theirSets || []) {
    const k = baseId(x.species);
    const e = out[k] ||= { species: x.species, moves: [], item: '', ability: '' };
    for (const mv of x.moves) if (!e.moves.some(m => toID(m) === toID(mv)) && e.moves.length < 4) e.moves.push(mv);
    if (x.item) e.item = x.item;
    if (x.ability) e.ability = x.ability;
  }
  return out;
}

/** Games this close together (ms) are taken as one sitting: a best-of-three. */
const SITTING = 3 * 3600e3;
/** The best-of-three going on in these games (oldest first), around `ref`: the score, and whether someone has two wins. */
function setScore(games, ref = Date.now()) {
  let s = { w: 0, l: 0, n: 0, over: false };
  for (const g of games.filter(x => Math.abs(ref - x.at) < SITTING)) {
    if (s.over) s = { w: 0, l: 0, n: 0, over: false };
    s.n++;
    if (g.result === 'W') s.w++;
    if (g.result === 'L') s.l++;
    s.over = s.w === 2 || s.l === 2;
  }
  return s;
}
const scoreText = s => (s.w === s.l ? `level at ${s.w}–${s.l}` : s.w > s.l ? `you lead ${s.w}–${s.l}` : `you trail ${s.w}–${s.l}`);
/** The time "now" stands for: after "Next game" on an old replay, when that game was played. */
const setTime = key => (S.nextGame?.key === key ? S.nextGame.at : Date.now());

/** After a game is logged: the score of the set, and a button on to the next preview. */
function afterLog(el, key, at, load) {
  const s = setScore(allOppNotes()[key]?.games || [], at);
  el.innerHTML = `Logged in your notes on this opponent. ${s.over ? `That's the set: you ${s.w > s.l ? 'won' : 'lost'} ${s.w}–${s.l}.` : s.w + s.l ? `In this set, ${scoreText(s)}.` : ''} <button class="small primary" data-next-game title="Team preview for your next game against this team, counting what they just did">${s.over ? 'Next set' : `Game ${s.n + 1}`} ▸</button>`;
  $('[data-next-game]', el).addEventListener('click', async () => {
    S.nextGame = { key, at };
    $('#preview-results').innerHTML = ''; // the last game's, which would look like the new one meanwhile
    if (load) await load();
    // Closed sheets: the likely sets start from what that game showed.
    else if (S.sheets === 'closed') await parseOpp();
    analysePreview();
  });
}

/** The preview cards' line on past games, and the lead the board should start them with. */
function historyForPreview() {
  const games = allOppNotes()[oppNotesKey()]?.games || [];
  if (!games.length) return { html: '', lead: null, seen: [], last: null };
  const now = setTime(oppNotesKey());
  const t = oppTendencies(games);
  const names = S.opp.team.map(x => x.species);
  const usual = t.leads.find(l => l.lead.every(sp => names.some(n => samePokemon(n, sp))));
  const lead = usual ? usual.lead.map(sp => names.find(n => samePokemon(n, sp))) : null;
  const onTeam = list => (list || []).map(sp => names.find(n => samePokemon(n, sp))).filter(Boolean);
  // For the likely picks: a game from the last few hours is taken as an earlier one of this set.
  const seen = games.map(g => ({ lead: onTeam(g.theirLead), brought: onTeam(g.theirBrought), won: g.result === 'L', sameSet: Math.abs(now - g.at) < SITTING }));
  // What the last game of the set says (measured: docs/BENCHMARKS.md, "What earlier games say").
  const last = games.map((g, i) => ({ g, now: seen[i].sameSet })).filter(x => x.now && x.g.result).sort((a, b) => a.g.at - b.g.at).pop()?.g;
  const habit = !last ? '' : last.result === 'L' ? ' They won the last one: people then bring and lead exactly the same about two times in five.' : ' They lost the last one: people then change something four times in five.';
  const score = setScore(games, now), before = games.filter((g, i) => seen[i].sameSet).pop();
  // Your own last pick, when all four are known and on this team.
  const mineNames = S.my.team.map(x => x.species), mine = list => (list || []).map(sp => mineNames.find(n => samePokemon(n, sp))).filter(Boolean);
  const myLead = mine(before?.myLead), myBack = mine(before?.myBrought).filter(n => !myLead.includes(n));
  const mineLast = myLead.length === 2 && myBack.length === 2 ? { lead: myLead, back: myBack } : null;
  const set = !score.n ? '' : score.over ? '<b>New set.</b> ' : `<b>Game ${score.n + 1}</b>${score.w + score.l ? `, ${scoreText(score)}` : ''}. `;
  return {
    lead, seen, last: mineLast,
    html: `<p class="notice small">${set}From your notes: ${games.length} game${games.length > 1 ? 's' : ''} against this team.${usual ? ` They led <b>${usual.lead.map(esc).join(' + ')}</b>${games.length > 1 ? ` in ${usual.n} of ${games.length}` : ''}.` : ''}${t.brought.length ? ` ${games.length > 1 ? 'Usually brought' : 'Brought'}: ${t.brought.filter(([, n]) => n * 2 >= games.length).map(([sp]) => esc(sp)).join(', ')}.` : ''}${habit}${Points.line()}</p>`,
  };
}
const actives = mons => [0, 1].map(slot => mons.find(m => m.slot === slot && !m.fainted)?.species).filter(Boolean);
/** Log the game on the board against this opponent team: both leads (from turn 1) and what they've shown. */
function recordBoardGame(result) {
  const b = S.board;
  if (!b) return;
  const leads = b.leads || { mine: actives(b.mine.mons), opp: actives(b.opp.mons) };
  const seen = m => m.brought === true || m.slot !== null || m.fainted || m.hp < 100;
  const key = oppNotesKey(), at = Date.now();
  addOppGame(key, {
    at, source: 'board', result,
    theirLead: leads.opp, theirBrought: b.opp.mons.filter(seen).map(m => m.species),
    myLead: leads.mine, myBrought: b.mine.mons.filter(m => m.brought).map(m => m.species),
    theirSets: revealed(b.opp.mons),
  }, S.logged?.key === key ? S.logged.at : undefined);
  Points.logged(key, at, S.logged?.key === key ? S.logged.at : undefined);
  S.logged = { key, at };
  afterLog($('#record-status'), key, at);
}
/** A new game on the board: nothing logged for it yet. */
function freshBoard() {
  S.boardHistory = [];
  S.logged = null;
  Points.fresh(S.nextGame);
  S.nextGame = null;
  $('#record-status').textContent = '';
}
/** Log an imported replay's game against the opponent's team (from the chosen player's side). */
function recordReplayGame() {
  const { key, at } = saveReplayGame(S.replay, S.replaySide);
  $('#replay-note').textContent = 'Saved to notes ✓';
  $('#replay-note').disabled = true;
  afterLog($('#replay-logged'), key, at, loadReplayTeams);
}
function saveReplayGame(r, me) {
  const opp = 1 - me;
  const first = r.turns[0], last = r.turns[r.turns.length - 1];
  const lead = side => first.sides[side].mons.filter(m => m.slot !== null).sort((a, b) => a.slot - b.slot).map(m => m.species);
  const brought = side => last.sides[side].mons.filter(m => m.brought).map(m => m.species);
  const key = `${r.formatId}:${r.teams[opp].map(baseId).sort().join(',')}`;
  const at = r.playedAt || Date.now();
  addOppGame(key, {
    at, source: 'replay', replay: r.id || r.playedAt, vs: r.players[opp], result: r.winner ? (r.winner === r.players[me] ? 'W' : 'L') : '',
    theirLead: lead(opp), theirBrought: brought(opp), myLead: lead(me), myBrought: brought(me),
    theirSets: revealed(last.sides[opp].mons),
  });
  Points.keep(key, at, { log: r.log, side: me });
  return { key, at };
}

/* ---------------- replay import ---------------- */

const baseId = name => toID(String(name).replace(/-(Mega(-[XYZ])?|Crowned|\*)$/i, ''));
/** Same Pokémon, allowing for formes (Floette vs Floette-Eternal, Charizard-Mega-Y vs Charizard). */
const samePokemon = (a, b) => { const x = baseId(a), y = baseId(b); return x === y || x.startsWith(y) || y.startsWith(x); };

async function browseReplays() {
  const el = $('#replay-list');
  el.innerHTML = '<p class="muted small">Loading…</p>';
  try {
    const list = await api(`/api/replays?format=${S.format}`);
    if (!list.length) { el.innerHTML = '<p class="muted small">No public replays found for this regulation yet.</p>'; return; }
    el.innerHTML = `<div class="replay-list">${list.map(x => `<button class="replay-item" data-replay="${esc(x.id)}">
      <span>${esc(x.players[0])} <span class="muted">vs</span> ${esc(x.players[1])}</span>
      <span class="muted small">${x.rating ? x.rating + ' · ' : ''}${new Date(x.uploadtime * 1000).toLocaleDateString()}</span></button>`).join('')}</div>`;
    $$('[data-replay]', el).forEach(b => b.addEventListener('click', () => {
      $('#replay-source').value = `https://replay.pokemonshowdown.com/${b.dataset.replay}`;
      el.innerHTML = '';
      loadReplay();
    }));
  } catch (e) {
    el.innerHTML = `<p class="error small">${esc(e.message)}</p>`;
  }
}

/** Review a player's recent games: accuracy, record, repeated mistake kinds and the costliest turns. */
async function reviewPlayer() {
  const player = $('#player-name').value.trim();
  if (!player) { $('#player-name').focus(); return; }
  localStorage.setItem('vgc.player', player);
  const box = $('#player-box');
  box.innerHTML = '';
  let p;
  try {
    p = await runJob('/api/jobs/player-review', { player, format: S.format, count: Number($('#player-count').value), ...reviewTime(), engine: reviewEngine(S.format) }, $('#player-progress'), $('#player-review'));
  } catch { return; }
  // Past reviews of this player (this browser only), so progress shows over time.
  const histKey = `vgc.playerHistory.${baseId(p.player)}`;
  const history = JSON.parse(localStorage.getItem(histKey) || '[]');
  if (p.accuracy != null) {
    localStorage.setItem(histKey, JSON.stringify([...history, { at: Date.now(), format: S.format, accuracy: p.accuracy, games: p.games.length }].slice(-12)));
  }
  const past = history.filter(h => h.format === S.format);
  const historyLine = past.length ? `<p class="muted small">Earlier reviews here: ${past.map(h => `<b>${h.accuracy}</b> (${h.games} game${h.games === 1 ? '' : 's'}, ${new Date(h.at).toLocaleDateString()})`).join(' → ')} → <b>${p.accuracy ?? '—'}</b> now</p>` : '';
  const lines = ls => ls.map(l => `<span class="play-line">${esc(l)}</span>`).join('');
  const open = (id, side, turn, label = 'Open') => `<button class="small" data-open-game="${esc(id)}" data-side="${side}" data-turn="${turn}">${esc(label)}</button>`;
  const games = p.games.map(g => `<tr><td>${esc(g.opponent)}</td><td>${g.won == null ? '—' : g.won ? 'Won' : 'Lost'}</td>
    <td class="num">${g.accuracy ?? '—'}</td><td class="num">${g.graded}/${g.turns}</td><td>${open(g.id, g.side, 1)}</td></tr>`).join('');
  const mistakes = p.mistakes.map(m => `<tr><td>${esc(m.text)}</td><td class="num">${m.count}</td><td class="num">−${m.cost}</td>
    <td>${m.examples.map(x => open(x.gameId, x.side, x.turn, `vs ${x.opponent}, turn ${x.turn}`)).join(' ')}</td></tr>`).join('');
  const worst = p.worst.map(t => `<tr><td>${esc(t.opponent)}<div class="muted small">turn ${t.turn}</div></td><td>${lines(t.played)}</td><td>${lines(t.engine)}</td>
    <td>${gradeBadge(t.grade)}</td><td class="num">−${t.regret}</td><td>${open(t.gameId, t.side, t.turn)}</td></tr>`).join('');
  box.innerHTML = `<div class="review">
    <div class="review-head">
      <div><div class="muted small">Stockvish analysis · ${p.games.length} game${p.games.length === 1 ? '' : 's'}</div><b>${esc(p.player)}</b>
        <div class="muted small">${p.record.won}–${p.record.lost}</div></div>
      <div class="accuracy"><span class="big-num">${p.accuracy ?? '—'}</span><span class="muted small">accuracy</span></div>
      ${gradeCounts(p.counts)}
    </div>
    ${historyLine}
    ${mistakes ? `<h3>What to work on</h3>
    <table><tr><th>Pattern</th><th class="num">Times</th><th class="num">Cost</th><th>Examples</th></tr>${mistakes}</table>
    <p class="muted small">From the plays that cost more than a Good one, comparing each Pokémon's action with the engine's best. Cost = total position points given up. Sorted by cost.</p>` : '<p>No mistakes in these games</p>'}
    ${worst ? `<h3>Costliest turns</h3>
    <table><tr><th>Game</th><th>Played</th><th>Engine's best</th><th>Verdict</th><th class="num">Cost</th><th></th></tr>${worst}</table>` : ''}
    <h3>Games</h3>
    <table><tr><th>Opponent</th><th>Result</th><th class="num">Accuracy</th><th class="num">Graded turns</th><th></th></tr>${games}</table>
    ${p.failed.length ? `<p class="muted small">Skipped ${p.failed.length}: ${p.failed.map(f => esc(f.error)).join('; ')}</p>` : ''}
    <p class="muted small">${(p.ms / 1000).toFixed(0)}s.</p>
  </div>`;
  $$('[data-open-game]', box).forEach(b => b.addEventListener('click', () => openReviewedTurn(b.dataset.openGame, Number(b.dataset.side), Number(b.dataset.turn))));
}

/** Load a game from the player review onto the board at a turn, from the reviewed player's side. */
async function openReviewedTurn(id, side, turn) {
  $('#replay-source').value = `https://replay.pokemonshowdown.com/${id}`;
  $('#review-box').innerHTML = '';
  await loadReplay();
  if (!S.replay || S.replay.id !== id) return;
  S.replaySide = side;
  S.replayTurn = Math.min(turn, S.replay.turns.length);
  renderReplay();
  await applyReplayTurn();
  $('#replay-view').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function loadReplay() {
  const view = $('#replay-view');
  const source = $('#replay-source').value.trim();
  if (!source) return;
  view.innerHTML = '<p class="muted">Loading…</p>';
  Match.forget();
  try {
    S.replay = await api('/api/import-replay', { source });
  } catch (e) {
    view.innerHTML = `<p class="error">${esc(e.message)}</p>`;
    return;
  }
  const r = S.replay;
  // Default perspective: the side whose team matches the pasted team, else player 1.
  const mineIds = new Set(S.my.team.map(t => baseId(t.species)));
  const overlap = s => r.teams[s].filter(sp => mineIds.has(baseId(sp))).length;
  S.replaySide = overlap(1) > overlap(0) ? 1 : 0;
  S.replayTurn = 1;
  renderReplay();
  Match.look(source);
}

function renderReplay() {
  const r = S.replay, me = S.replaySide, k = S.replayTurn;
  const t = r.turns[k - 1];
  const name = s => esc(r.players[s] || `Player ${s + 1}`) + (r.ratings[s] ? ` <span class="muted small">(${r.ratings[s]})</span>` : '');
  const fmtOk = S.formats.find(f => f.id === r.formatId);
  const prev = r.turns[k - 2];
  const played = a => a.map(x => x.kind === 'switch' ? `${esc(x.species)} → switch to ${esc(x.switchTo)}`
    : `${esc(x.species)}: ${x.mega ? 'Mega Evolve + ' : ''}${x.tera ? 'Tera + ' : ''}${esc(x.move)}${x.targetSpecies ? ' → ' + esc(x.targetSpecies) : ''}`).join('<br>') || '<span class="muted">—</span>';
  $('#replay-view').innerHTML = `
    <p>${esc(fmtOk ? fmtOk.name : r.formatName)} · ${name(0)} vs ${name(1)}${r.winner ? ` · winner <b>${esc(r.winner)}</b>` : ''} · ${r.turns.length} turns
      ${r.inferred[1 - me] ? '<span class="muted small">· closed sheets: opponent sets guessed from what they revealed and teams like theirs</span>' : '<span class="muted small">· open team sheets</span>'}</p>
    <div class="row">
      <span>Play as:</span>
      ${[0, 1].map(s => `<label class="radio"><input type="radio" name="replay-side" value="${s}" ${s === me ? 'checked' : ''}> ${name(s)}</label>`).join('')}
    </div>
    <div class="row">
      <label class="field-inline">Turn <input id="replay-turn" type="range" min="1" max="${r.turns.length}" value="${k}"> <b>${k}</b> / ${r.turns.length}</label>
      <button id="replay-apply" class="primary">Put turn ${k} on the board</button>
      <button id="replay-review" title="Run the engine on every turn and grade each play, like a chess engine's game review">Review ${esc(r.players[me] || 'this player')}'s game</button>
      <button id="replay-guided" title="Play your costliest turns again before seeing the answer">Guided review</button>
      <button id="replay-puzzle" title="A random turn of this game as a puzzle: guess the play before you see it">Puzzle from this game</button>
      ${r.id ? '<button id="replay-share" class="small" title="A link that opens this game at this turn, from this side">Copy link to this turn</button> <span id="replay-share-status" class="muted small"></span>' : ''}
      <button id="replay-note" title="Log this game's leads and brought Pokémon in your notes on ${esc(r.players[1 - me] || 'the opponent')}'s team">Save to notes on ${esc(r.players[1 - me] || 'opponent')}'s team</button>
      <span id="replay-logged" class="muted small"></span>
    </div>
    <div class="two-col small">
      <div><h3>What happened on turn ${k - 1 || '—'}</h3>${prev ? prev.events.map(esc).join('<br>') || '<span class="muted">—</span>' : '<span class="muted">Leads came out</span>'}</div>
      <div><details><summary><b>What was played on turn ${k}</b> <span class="muted">(spoiler: compare with the engine)</span></summary>
        <p><b>${name(me)}</b><br>${played(t.actions[me])}</p><p><b>${name(1 - me)}</b><br>${played(t.actions[1 - me])}</p></details></div>
    </div>`;
  $$('input[name=replay-side]').forEach(x => x.addEventListener('change', () => { S.replaySide = Number(x.value); renderReplay(); Match.render(); }));
  $('#replay-turn').addEventListener('input', e => { S.replayTurn = Number(e.target.value); renderReplay(); });
  $('#replay-apply').addEventListener('click', applyReplayTurn);
  $('#replay-review').addEventListener('click', reviewReplay);
  $('#replay-guided').addEventListener('click', () => guidedReview());
  $('#replay-note').addEventListener('click', recordReplayGame);
  $('#replay-share')?.addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}#game=${r.id}/${me}/${k}`;
    const status = $('#replay-share-status');
    try { await navigator.clipboard.writeText(url); status.textContent = 'Link copied.'; } catch { status.innerHTML = `<input class="share-link" readonly value="${esc(url)}">`; }
  });
  $('#replay-puzzle').addEventListener('click', () => startPuzzle(true));
}

/** Chess.com's names for a play (src/engine/grades.ts says which gets which). What isn't here isn't marked. */
const GRADES = {
  brilliant: { label: 'Brilliant', many: 'Brilliant', sym: '!!', why: 'The best play, and one that at most 3 in 100 players would find' },
  great: { label: 'Great move', many: 'Great', sym: '!', why: 'The best play, and one that at most 10 in 100 players would find' },
  best: { label: 'Best move', many: 'Best', sym: '★', why: 'The engine’s play, or as good' },
  good: { label: 'Good move', many: 'Good', sym: '✓', why: 'Costs little against the best play' },
  book: { label: 'Book move', many: 'Book', sym: '≡', why: 'One of the usual first turns, and a sound one' },
  miss: { label: 'Miss', many: 'Miss', sym: '✕', why: 'A winning position let go to about even' },
  mistake: { label: 'Mistake', many: 'Mistake', sym: '?', why: 'Gives up 7 points or more' },
  blunder: { label: 'Blunder', many: 'Blunder', sym: '??', why: 'Gives up 15 points or more' },
};
/** The marks worth pointing out on a graph. */
const LOUD = ['brilliant', 'great', 'miss', 'mistake', 'blunder'];
const gradeBadge = g => (GRADES[g] ? `<span class="grade g-${g}" title="${GRADES[g].why}"><i aria-hidden="true">${GRADES[g].sym}</i>${GRADES[g].label}</span>` : '<span class="muted small">Not marked</span>');
const gradeCounts = (counts, all = true) => `<div class="grade-counts">${Object.keys(GRADES).filter(g => all || counts[g]).map(g => `<span class="grade g-${g}${counts[g] ? '' : ' none'}" title="${GRADES[g].why}"><i aria-hidden="true">${GRADES[g].sym}</i>${counts[g] || 0} ${GRADES[g].many}</span>`).join('')}</div>`;
const actionText = x => x.kind === 'switch' ? `${x.species}: switch to ${x.switchTo}`
  : `${x.species}: ${x.mega ? 'Mega Evolve + ' : ''}${x.tera ? 'Terastallize + ' : ''}${x.move}${x.targetSpecies && x.targetSpecies !== x.species ? ' → ' + x.targetSpecies : ''}`;

/** The eval graph: the position score (reviewed side's view, 50 = even) at the start of each turn. */
function evalGraph(r) {
  const pts = r.turns.filter(t => t.engineScore != null).map(t => ({ x: t.turn, y: t.engineScore, t }));
  if (pts.length < 2) return '';
  const n = r.turns.length, end = r.won == null ? null : { x: n + 1, y: r.won ? 100 : 0, end: true };
  const all = end ? [...pts, end] : pts;
  const W = 960, H = 190, L = 30, R = 44, T = 16, B = 22;
  const maxX = end ? n + 1 : n;
  const X = x => L + (maxX === 1 ? 0 : (x - 1) / (maxX - 1)) * (W - L - R);
  const Y = y => T + (1 - y / 100) * (H - T - B);
  const line = all.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
  const area = `${line}L${X(all[all.length - 1].x).toFixed(1)},${Y(50)}L${X(all[0].x).toFixed(1)},${Y(50)}Z`;
  const grid = [0, 25, 75, 100].map(v => `<line class="eg-grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="eg-axis" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('');
  const ticks = r.turns.filter(t => n <= 12 || t.turn % 2 === 1 || t.turn === n).map(t => `<text class="eg-axis" x="${X(t.turn)}" y="${H - 6}" text-anchor="middle">${t.turn}</text>`).join('');
  // A mark is written above the line; with two sides (Watch), the right side's goes below it.
  const marks = pts.flatMap(p => (p.t.marks || [{ grade: p.t.grade }]).filter(m => LOUD.includes(m.grade)).map(m =>
    `<circle class="eg-dot g-dot g-${m.grade}" cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5"/><text class="eg-sym" x="${X(p.x)}" y="${m.below ? Math.min(Y(p.y) + 20, H - B - 2) : Math.max(Y(p.y) - 9, 12)}" text-anchor="middle">${GRADES[m.grade].sym}</text>`)).join('');
  const endMark = end ? `<circle class="eg-end" cx="${X(end.x)}" cy="${Y(end.y)}" r="4"/><text class="eg-axis" x="${X(end.x) + 7}" y="${Y(end.y) + 4}">${r.won ? 'won' : 'lost'}</text>` : '';
  return `<div class="eval-graph" data-maxx="${maxX}">
    <svg viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="${esc(r.label || `Position score by turn for ${r.player}; the table below lists every value`)}">
      ${grid}
      <line class="eg-even" x1="${L}" x2="${W - R}" y1="${Y(50)}" y2="${Y(50)}"/><text class="eg-axis eg-even-label" x="${W - R + 6}" y="${Y(50) + 4}">even</text>
      <path class="eg-area" d="${area}"/><path class="eg-line" d="${line}"/>
      ${marks}${endMark}${ticks}
      <line class="eg-cross" y1="${T}" y2="${H - B}" x1="0" x2="0" visibility="hidden"/>
      <rect class="eg-hit" x="${L - 10}" y="0" width="${W - L - R + 20}" height="${H}"/>
    </svg>
    <div class="eg-tip" hidden></div>
  </div>`;

  // (wired up by wireEvalGraph after the HTML is in the page)
}

function wireEvalGraph(box, r, onPick) {
  const wrap = $('.eval-graph', box);
  if (!wrap) return;
  const svg = $('svg', wrap), tip = $('.eg-tip', wrap), cross = $('.eg-cross', svg);
  const pts = r.turns.filter(t => t.engineScore != null);
  const W = 960, L = 30, R = 44, maxX = Number(wrap.dataset.maxx);
  const X = x => L + (maxX === 1 ? 0 : (x - 1) / (maxX - 1)) * (W - L - R);
  let cur = null;
  const show = t => {
    cur = t;
    if (!t) { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); return; }
    cross.setAttribute('x1', X(t.turn)); cross.setAttribute('x2', X(t.turn)); cross.setAttribute('visibility', 'visible');
    tip.replaceChildren();
    const v = document.createElement('b'); v.textContent = String(Math.round(t.engineScore));
    const h = document.createElement('span'); h.className = 'muted'; h.textContent = ` · turn ${t.turn}`;
    tip.append(v, h);
    const g = document.createElement('div');
    g.textContent = r.tip ? r.tip(t) : t.grade ? `${GRADES[t.grade]?.label || 'Not marked'}${t.regret ? ` (−${t.regret})` : ''}` : 'not graded';
    g.className = 'small' + (t.grade ? '' : ' muted');
    tip.append(g);
    const rect = svg.getBoundingClientRect(), px = X(t.turn) / W * rect.width;
    tip.hidden = false;
    tip.style.left = `${Math.min(Math.max(px - tip.offsetWidth / 2, 0), rect.width - tip.offsetWidth)}px`;
  };
  const nearest = clientX => {
    const rect = svg.getBoundingClientRect(), vx = (clientX - rect.left) / rect.width * W;
    return pts.reduce((a, t) => Math.abs(X(t.turn) - vx) < Math.abs(X(a.turn) - vx) ? t : a, pts[0]);
  };
  svg.addEventListener('pointermove', e => show(nearest(e.clientX)));
  svg.addEventListener('pointerleave', () => show(null));
  svg.addEventListener('click', e => onPick(nearest(e.clientX).turn));
  svg.addEventListener('blur', () => show(null));
  svg.addEventListener('keydown', e => {
    const i = cur ? pts.indexOf(cur) : -1;
    if (e.key === 'ArrowRight') { show(pts[Math.min(i + 1, pts.length - 1)]); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { show(pts[Math.max(i - 1, 0)]); e.preventDefault(); }
    else if (e.key === 'Enter' && cur) onPick(cur.turn);
  });
}

/** Your pasted team, unless the box only holds what the app guessed from this game. The server checks that it's the team played. */
const ownTeam = (r, side) => (r.inferred[side] && $('#my-paste').value.trim() === r.pastes[side].trim() ? null : S.my.team);
/** What a review of a game asks for, the loaded one if none is given. */
const reviewAsk = (r = S.replay, side = S.replaySide) => ({ myTeam: ownTeam(r, side), source: r.source, side, ...reviewTime(), engine: reviewEngine(r.formatId) });
async function reviewReplay() {
  $('#review-box').innerHTML = '';
  let r;
  try { r = await runJob('/api/jobs/review', reviewAsk(), $('#review-progress'), $('#replay-review')); } catch { return; }
  showReview(r);
}
function showReview(r, box = $('#review-box')) {
  S.review = r;
  const rows = r.turns.map(t => t.grade ? `<tr>
      <td class="num">${t.turn}</td>
      <td>${(t.playedLabels || t.played.map(actionText)).map(l => `<span class="play-line">${esc(l)}</span>`).join('')}</td>
      <td>${t.rank === 0 ? '<span class="muted">same</span>' : (t.engine || []).map(l => `<span class="play-line">${esc(l)}</span>`).join('')}</td>
      <td>${gradeBadge(t.grade)}</td>
      <td class="num">${t.regret ? '−' + t.regret : '0'}</td>
      <td class="num">${Math.round(t.engineScore)}</td>
      <td><button class="small" data-review-turn="${t.turn}">Board</button></td></tr>`
    : `<tr class="muted"><td class="num">${t.turn}</td><td>${t.played.map(x => `<span class="play-line">${esc(actionText(x))}</span>`).join('') || '—'}</td><td colspan="3" class="small">${esc(t.skipped || '')}</td><td class="num">${t.engineScore != null ? Math.round(t.engineScore) : ''}</td>
      <td><button class="small" data-review-turn="${t.turn}">Board</button></td></tr>`).join('');
  box.innerHTML = `<div class="review">
    <div class="review-head">
      <div><div class="muted small">Stockvish analysis${r.engine === 'rust' ? ' · Dragonite' : ''}</div><b>${esc(r.player)}</b></div>
      <div class="accuracy"><span class="big-num">${r.accuracy ?? '—'}</span><span class="muted small">accuracy</span></div>
      ${gradeCounts(r.counts)}
    </div>
    ${evalGraph(r)}
    <table><tr><th class="num">Turn</th><th>Played</th><th>Engine's best</th><th>Verdict</th><th class="num">Cost</th><th class="num">Position</th><th></th></tr>${rows}</table>
    <p class="muted small">The graph and Position = how good the position was for ${esc(r.player)} at the start of each turn (50 = even), with the engine's best play; click it to load that turn. ${r.engine === 'rust'
      ? "Cost = win-chance points Stockvish Dragonite's search thinks the play gave up against its best. A play it leaves out of its own search, like not Mega Evolving, is searched too. A Mistake costs 7 points or more, a Blunder 15, and a Miss lets a winning position go to about even; between a Good move and a Mistake there is no mark. Great and Brilliant are best plays that at most 10 and 3 in 100 players would find."
      : 'Cost = position points the engine thinks the play gave up against its best, looking two turns ahead.'} In a decided position it counts half toward the verdict. Doubles turns are guessing games, so a play the engine's own mix uses is never marked below Good. ${(r.ms / 1000).toFixed(0)}s.</p>
  </div>`;
  const pick = turn => {
    S.replayTurn = turn;
    renderReplay();
    applyReplayTurn();
  };
  $$('[data-review-turn]', box).forEach(b => b.addEventListener('click', () => pick(Number(b.dataset.reviewTurn))));
  wireEvalGraph(box, r, pick);
}

/* ---------------- guided review ---------------- */

/** Turns searched again, and asked about, in a review of several games. */
const MATCH_KEY = 8, MATCH_STOPS = 5;
/**
 * The turns that gave up the most (src/engine/guided.ts), one at a time: you choose first, then see what was better.
 * The verdicts stay hidden until the end. Every turn shown is kept as one of your puzzles. `games`: {replay, side, no}
 * of a match to go through together (match.js); then its costliest turns come first, whichever game they're from.
 */
let guiding = 0;
async function guidedReview(games = [{ replay: S.replay, side: S.replaySide }], btn = $('#replay-guided')) {
  const box = $('#review-box'), progress = $('#review-progress'), many = games.length > 1, mine = ++guiding;
  // Another game was loaded meanwhile, or another review started.
  const gone = () => mine !== guiding || !games.some(g => g.replay === S.replay), name = g => (many ? `Game ${g.no}: ` : '');
  box.innerHTML = '';
  let runs;
  try {
    // First all the games, then a longer look at the turns that count most.
    runs = games.map(g => ({ ...g, ask: reviewAsk(g.replay, g.side) }));
    for (const r of runs) r.review = await runJob('/api/jobs/review', r.ask, progress, btn, gone, name(r));
    const worst = runs.flatMap(r => r.review.key.map(turn => ({ r, turn, cost: r.review.turns.find(t => t.turn === turn).regret || 0 }))).sort((a, b) => b.cost - a.cost).slice(0, many ? MATCH_KEY : Infinity);
    for (const r of runs) {
      const turns = worst.filter(w => w.r === r).map(w => w.turn);
      r.guided = turns.length || !many ? await runJob('/api/jobs/guided-review', { ...r.ask, turns }, progress, btn, gone, name(r)) : { stops: [], dropped: 0 };
    }
  } catch { if (gone()) progress.classList.add('hidden'); return; }
  if (gone()) return;
  let stops = runs.flatMap(r => r.guided.stops.map(stop => ({ r, stop }))), focus = runs[0].guided.focus;
  if (many) {
    stops = stops.sort((a, b) => b.stop.cost - a.stop.cost).slice(0, MATCH_STOPS);
    focus = await api('/api/focus', { stops: stops.map(({ r, stop }) => ({ turn: stop.turn, game: r.no, cost: stop.cost, themes: stop.themes })) });
    if (gone()) return;
  }
  const g = { stops: stops.map(s => s.stop), dropped: runs.reduce((a, r) => a + r.guided.dropped, 0), focus }, answers = [];
  const step = async i => {
    if (i >= stops.length) return finish();
    const { r, stop } = stops[i], { replay, side } = r;
    S.replay = replay; S.replaySide = side; S.replayTurn = stop.turn;
    renderReplay(); Match.render();
    await applyReplayTurn();
    if (gone()) return;
    box.innerHTML = `<div class="review guided"><div class="muted small">Guided review${many ? ' of the match' : ''} · ${i + 1} of ${stops.length}</div><div id="stop"></div></div>`;
    askStop($('#stop'), stop, { game: many ? r.no : 0, did: replay.turns[stop.turn - 1].actions[1 - side].map(actionText), guessed: r.guided.guessed, next: i + 1 < stops.length ? 'Next turn' : 'Finish', onAnswer: ok => {
      answers.push(ok);
      if (replay.id) keepPuzzle({ id: replay.id, side, stop, guessed: r.guided.guessed, opponent: replay.players[1 - side] }, ok);
    }, onNext: () => step(i + 1) });
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const finish = () => {
    box.innerHTML = `<div class="review guided">
      ${guidedEnd(g, answers, runs.every(r => r.replay.id) ? 'These turns are now in <b>Your puzzles</b>, and come back in a few days.' : "A pasted game can't be loaded again later, so its turns aren't kept as puzzles.", many)}
      <div class="row wrap">${runs.map((r, i) => `<button class="${many ? '' : 'primary'}" data-full="${i}" ${many ? '' : 'id="guided-full"'}>${many ? `Full review of game ${r.no}` : 'Show the full review'}</button>`).join('')}</div><div data-full-review></div></div>`;
    $$('[data-full]', box).forEach(b => b.addEventListener('click', () => {
      const r = runs[Number(b.dataset.full)];
      if (S.replay !== r.replay) { S.replay = r.replay; S.replaySide = r.side; S.replayTurn = 1; renderReplay(); Match.render(); }
      if (many) showReview(r.review, $('[data-full-review]', box)); else showReview(r.review);
    }));
    renderMineLabel();
  };
  for (const { replay, side, review, no } of runs) Coach.log({
    key: `${replay.id || `${replay.players.join(' v ')}, ${replay.turns.length} turns, ${replay.winner}`}:${side}`, accuracy: review.accuracy, won: review.won,
    slips: stops.filter(s => s.r.no === no).map(({ stop: s }) => ({ turn: s.turn, cost: s.cost, themes: s.themes.map(t => t.text) })),
  });
  if (stops.length) step(0); else finish();
}

/** How a guided review went. `kept`: what became of its turns; `many`: it was of several games. */
function guidedEnd(g, answers, kept, many = false) {
  const n = g.stops.length, right = answers.filter(Boolean).length, turns = g.focus?.turns || [], what = many ? 'match' : 'game';
  const where = many ? turns.map((t, i) => `game ${g.focus.games[i]}, turn ${t}`).join('; ') : `turn${turns.length === 1 ? '' : 's'} ${turns.join(' and ')}`;
  return `<h3>${n ? `You found a better play on ${right} of ${n} turn${n === 1 ? '' : 's'}` : `No clear mistakes in this ${what}`}</h3>
      ${n ? `<p>To work on, from this ${what}: <b>${esc(g.focus?.text || 'the turns above')}</b>${turns.length ? ` (${where})` : ''}. One ${what} doesn't make a habit; review a few of your games to see what repeats.</p>` : '<p>Nothing you played clearly gave up ground when the engine looked longer.</p>'}
      ${g.dropped ? `<p class="muted small">${g.dropped} turn${g.dropped === 1 ? '' : 's'} looked like a mistake at first and didn't hold up.</p>` : ''}
      ${n ? `<p class="muted small">${kept}</p>` : ''}`;
}

/**
 * One turn to answer, of game `game` of a match. `onAnswer(ok)` runs once; `onNext` when they move on. `watched`, for a turn from a video: whether
 * the opponent's sets are guesses (`foes`), and whether the video stands at the turn (`video`) or can't (`live`).
 */
function askStop(el, stop, { game = 0, did = [], guessed = false, watched = null, next, onAnswer, onNext }) {
  const lines = l => l.map(x => `<span class="play-line">${esc(x)}</span>`).join(''), key = l => [...l].sort().join('|');
  el.innerHTML = `<h3>${game ? `Game ${game}, turn` : 'Turn'} ${stop.turn}: what would you play?</h3>
    <p class="muted small">The ${watched?.video ? 'video stands at this turn' : watched?.live ? 'teams above show the position' : 'board shows the position'}. More than one answer can be right.${guessed ? ' <b>Your moves were guessed from the game</b>, so an answer may use one you don\u2019t run. Paste your team ' + (watched ? 'under Team sheets' : 'above') + ' for exact answers.' : ''}</p>
    <div class="puzzle-options">${stop.options.map((o, i) => `<button class="puzzle-option" data-stop="${i}">${lines(o.labels)}</button>`).join('')}</div>
    <div class="stop-reveal" aria-live="polite"></div>`;
  $$('[data-stop]', el).forEach(b => b.addEventListener('click', () => {
    const pick = stop.options[Number(b.dataset.stop)], best = Math.max(...stop.options.map(o => o.score));
    $$('[data-stop]', el).forEach((x, i) => { x.disabled = true; if (stop.options[i].ok) x.classList.add('right'); });
    b.classList.add('picked');
    onAnswer(pick.ok);
    const verdict = pick.ok ? (key(pick.labels) === key(stop.best) ? "Yes, that's the engine's play." : 'Yes, as good as the best, as far as the engine can tell.')
      : pick.played ? `That's what was played. It gave up about ${stop.cost} points.` : `Not this one: it gives up about ${Math.round((best - pick.score) * 10) / 10} points.`;
    const small = key(stop.fix) !== key(stop.best);
    $('.stop-reveal', el).innerHTML = `
      <p class="recommend">${verdict}</p>
      <table><tr><th>Play</th><th class="num">Win chance</th><th></th></tr>
      ${[...stop.options].sort((a, c) => c.score - a.score).map(o => `<tr class="${o.ok ? 'best' : ''}"><td>${lines(o.labels)}</td><td class="num">${o.score}</td>
        <td>${o.ok ? '<span class="tag">good</span> ' : ''}${o.played ? '<span class="tag la">played</span> ' : ''}${o === pick ? '<span class="tag both">your pick</span>' : ''}</td></tr>`).join('')}</table>
      <ul class="why">
        ${stop.unsure ? `<li>The video didn't show all of what was played. Most likely it was ${stop.played.map(esc).join(' and ')}.</li>` : ''}
        ${stop.themes.length ? `<li><b>${stop.themes.map(t => esc(t.text)).join('; ')}.</b>${small ? ` The smallest change that fixes it: ${stop.fix.map(esc).join(' and ')}.` : ''}</li>` : ''}
        ${stop.facts.map(f => `<li>${esc(f)}</li>`).join('')}
        ${stop.likely.length ? `<li>Likeliest from them: ${stop.likely.map(l => `${l.labels.map(esc).join(' and ')} (${l.share}%)`).join('; ')}.</li>` : ''}
        ${did.length ? `<li>What they did: ${did.map(esc).join(' and ')}.</li>` : ''}
      </ul>
      <p class="muted small">Win chances are the engine's, and it overstates what one play costs. ${!watched ? 'It also knows what their Pokémon showed later in the game.' : watched.foes ? 'It guesses what the opponent\u2019s Pokémon hadn\u2019t shown.' : ''} Damage is ${watched ? 'worked out for this position' : 'what the panel shows for this board'}.${watched?.video ? ' Play the video from here to see how the turn went.' : ''}</p>
      <div class="row"><button class="primary" data-next>${next}</button></div>`;
    $('[data-next]', el).addEventListener('click', onNext);
  }));
}

/* Your puzzles: turns from your guided reviews. They come back after 1, 3, 7 and 21 days; a miss starts again. */
const PUZZLE_DAYS = [1, 3, 7, 21], DAY = 864e5, MAX_PUZZLES = 200;
const myPuzzles = () => { try { const l = JSON.parse(localStorage.getItem('vgc.myPuzzles')); return Array.isArray(l) ? l : []; } catch { return []; } };
const saveMine = list => { try { localStorage.setItem('vgc.myPuzzles', JSON.stringify(list.slice(-MAX_PUZZLES))); } catch { /* storage full or blocked: this one isn't kept */ } renderMineLabel(); };
const duePuzzles = () => myPuzzles().filter(p => p.due <= Date.now()).sort((a, b) => a.due - b.due);
/** Adds a turn, or moves one on: found, it waits longer and after the last wait it's done; missed, it starts again. */
function keepPuzzle(p, ok) {
  const list = myPuzzles(), same = x => x.id === p.id && x.side === p.side && x.stop.turn === p.stop.turn, old = list.find(same), rest = list.filter(x => !same(x));
  if (ok && old && old.due > Date.now()) return old.step; // answered again before it was due: it still waits
  const step = ok ? (old ? old.step + 1 : 1) : 0;
  saveMine(step >= PUZZLE_DAYS.length ? rest : [...rest, { ...p, step, due: Date.now() + PUZZLE_DAYS[step] * DAY }]);
  return step;
}
function renderMineLabel() {
  const all = myPuzzles(), due = duePuzzles().length, btn = $('#puzzle-mine');
  btn.classList.toggle('hidden', !all.length);
  btn.textContent = `Your puzzles (${due ? `${due} due` : 'none due'})`;
  btn.disabled = !due;
  btn.title = due ? 'Turns from your guided reviews, to play again' : all.length ? `Next one: ${new Date(Math.min(...all.map(p => p.due))).toLocaleDateString()}` : '';
}
async function practiseMine() {
  const [p] = duePuzzles(), box = $('#review-box'), btn = $('#puzzle-mine');
  if (!p) return renderMineLabel();
  btn.disabled = true;
  const pose = did => {
    box.innerHTML = `<div class="review guided"><div class="muted small">Your puzzles · against ${esc(p.opponent || 'an opponent')}</div><div id="stop"></div></div>`;
    askStop($('#stop'), p.stop, { did, guessed: p.guessed, watched: p.watched ? {} : null, next: 'Next puzzle', onAnswer: ok => {
      const step = keepPuzzle(p, ok);
      $('#stop').insertAdjacentHTML('beforeend', `<p class="muted small">${step >= PUZZLE_DAYS.length ? 'Solved four times: done with this one.' : `Back in ${PUZZLE_DAYS[step]} day${PUZZLE_DAYS[step] === 1 ? '' : 's'}.`}</p>`);
    }, onNext: () => { if (duePuzzles().length) practiseMine(); else box.innerHTML = '<div class="review guided"><p>No more puzzles due today.</p></div>'; } });
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  // A turn from a video keeps its position, as there's no replay to load.
  if (p.position) {
    Match.forget();
    S.replay = null; $('#replay-view').innerHTML = '';
    await showPosition(structuredClone(p.position), `Turn ${p.stop.turn} of a match you watched.`);
    return pose(p.did || []);
  }
  try {
    $('#replay-source').value = `https://replay.pokemonshowdown.com/${p.id}`;
    Match.forget();
    S.replay = await api('/api/import-replay', { source: $('#replay-source').value });
    S.replaySide = p.side; S.replayTurn = p.stop.turn;
    renderReplay();
    await applyReplayTurn();
  } catch (e) {
    box.innerHTML = `<p class="error">Couldn't load that game: ${esc(e.message)} <button class="small" id="mine-drop">Remove this puzzle</button></p>`;
    $('#mine-drop').addEventListener('click', () => { saveMine(myPuzzles().filter(x => !(x.id === p.id && x.side === p.side && x.stop.turn === p.stop.turn))); box.innerHTML = ''; });
    return renderMineLabel();
  }
  pose(S.replay.turns[p.stop.turn - 1].actions[1 - p.side].map(actionText));
}

/** The replay's teams in the two team boxes, from the chosen side. */
async function loadReplayTeams() {
  const r = S.replay, me = S.replaySide, opp = 1 - me;
  if (S.formats.some(f => f.id === r.formatId) && S.format !== r.formatId) {
    S.format = r.formatId;
    $('#format').value = S.format;
    localStorage.setItem('vgc.format', S.format);
    await loadSpecies();
  }
  // Your team: keep the pasted one if it has every Pokémon that played, else use the replay's.
  const seenMine = r.turns[r.turns.length - 1].sides[me].mons.filter(m => m.brought).map(m => baseId(m.species));
  const pasted = new Set(S.my.team.map(t => baseId(t.species)));
  if (!seenMine.length || !seenMine.every(id => pasted.has(id)) || pasted.size < r.teams[me].length) {
    if (!r.teams[me].every(sp => pasted.has(baseId(sp)))) {
      $('#my-paste').value = r.pastes[me];
      localStorage.setItem('vgc.myPaste', r.pastes[me]);
    }
  }
  await parseMine();
  if (!r.inferred[opp]) {
    S.sheets = 'open';
    $('#opp-paste').value = r.pastes[opp];
    localStorage.setItem('vgc.oppPaste', r.pastes[opp]);
  } else {
    S.sheets = 'closed';
    S.opp.species = [...r.teams[opp], '', '', '', '', '', ''].slice(0, 6);
    localStorage.setItem('vgc.oppSpecies', JSON.stringify(S.opp.species));
  }
  $$('input[name=sheets]').forEach(x => { x.checked = x.value === S.sheets; });
  localStorage.setItem('vgc.sheets', S.sheets);
  renderSheetsMode();
  await parseOpp();
}
async function applyReplayTurn() {
  const r = S.replay, me = S.replaySide, opp = 1 - me;
  const snap = r.turns[S.replayTurn - 1];
  await loadReplayTeams();

  // You know which 4 you brought: your side's "brought" comes from the whole game.
  const everMine = new Set(r.turns[r.turns.length - 1].sides[me].mons.filter(m => m.brought).map(m => baseId(m.species)));
  const sideBoard = (ss, team, mine) => {
    const seen = mine ? new Set([...ss.mons.filter(m => m.brought).map(m => baseId(m.species)), ...everMine]).size : ss.mons.filter(m => m.brought).length;
    return {
      tailwind: ss.tailwind, reflect: ss.reflect, lightScreen: ss.lightScreen, auroraVeil: ss.auroraVeil,
      mons: team.map((set, i) => {
        const m = ss.mons.find(x => baseId(x.species) === baseId(set.species));
        if (!m || !m.brought) return newMon(set.species, i, { brought: mine && everMine.has(baseId(set.species)) ? true : seen >= (fmt().pickedTeamSize || 4) ? false : undefined, known: m ? { ...m.known } : { moves: [], item: '', ability: '' } });
        return newMon(set.species, i, {
          slot: m.slot, hp: m.hp, status: m.status, boosts: Object.fromEntries(Object.entries(m.boosts).filter(([, v]) => v)), fainted: m.fainted,
          brought: true, mega: m.mega, tera: m.tera, itemConsumed: m.itemConsumed, revivalUsed: !!m.revivalUsed, protectedLastTurn: m.protectedLastTurn,
          notFirstTurn: m.notFirstTurn, fx: { ...FX_DEFAULTS, ...m.fx }, showFx: Object.keys(m.fx).some(key => m.fx[key] && m.fx[key] !== FX_DEFAULTS[key]),
          known: { moves: m.known.moves, item: m.known.item, ability: m.known.ability },
        });
      }),
    };
  };
  S.board = { turn: snap.turn, leadTurn: false, field: snap.field, mine: sideBoard(snap.sides[me], S.my.team, true), opp: sideBoard(snap.sides[opp], S.opp.team, false) };
  freshBoard();
  $('#board-back').classList.add('hidden');
  $('#play-panel').classList.add('hidden');
  S.board.fromReplay = { turn: snap.turn, actions: snap.actions[me], player: r.players[me] };
  const lead = side => r.turns[0].sides[side].mons.filter(m => m.slot !== null).sort((a, b) => a.slot - b.slot).map(m => m.species);
  S.board.leads = { mine: lead(me), opp: lead(opp) };
  const notes = [];
  if (everMine.size < 4) notes.push(`Only ${everMine.size} of your Pokémon came out in this game. Set the others you brought to “Bench (brought)”.`);
  $('#board-card').classList.remove('hidden');
  renderBoard();
  if (notes.length) $('#board').insertAdjacentHTML('afterbegin', notes.map(n => `<p class="muted small">ℹ ${esc(n)}</p>`).join(''));
  $('#board-card').scrollIntoView({ behavior: 'smooth' });
}

/* ---------------- team finder ---------------- */

/** The names picked in "Build around" and "Leave out", and your own sets to keep (by species). */
const picks = { include: [], exclude: [] };
const kept = new Set();

/** Take what's typed in a picker as names (commas separate several). Returns the names it doesn't know. */
function commitPicker(k) {
  const input = $(`#${k}`), unknown = [];
  for (const part of input.value.split(',').map(x => x.trim()).filter(Boolean)) {
    const name = S.speciesNames ? S.speciesNames.get(toID(part)) : part;
    if (!name) unknown.push(part);
    else if (!picks[k].includes(name)) picks[k].push(name);
  }
  input.value = unknown.join(', ');
  input.setAttribute('aria-invalid', unknown.length ? 'true' : 'false');
  input.title = unknown.length ? `Not a Pokémon in this regulation: ${unknown.join(', ')}` : '';
  renderPicker(k);
  return unknown;
}

function renderPicker(k) {
  const box = $(`[data-picker=${k}]`);
  $$('.token', box).forEach(t => t.remove());
  $('input', box).insertAdjacentHTML('beforebegin', picks[k].map(n =>
    `<span class="token">${showdownSprite(n)}${esc(n)}<button type="button" data-drop="${esc(n)}" aria-label="Remove ${esc(n)}">×</button></span>`).join(''));
  $$('[data-drop]', box).forEach(b => b.addEventListener('click', () => {
    picks[k] = picks[k].filter(n => n !== b.dataset.drop);
    renderPicker(k);
    $('input', box).focus();
  }));
}

/** A name joins the list on Enter, a comma, leaving the field or a click on a suggestion; Backspace in the empty field takes the last one off. */
function wirePicker(box) {
  const k = box.dataset.picker, input = $('input', box);
  input.addEventListener('change', () => commitPicker(k));
  input.addEventListener('input', e => {
    input.setAttribute('aria-invalid', 'false');
    const suggestion = (!e.inputType || e.inputType === 'insertReplacementText') && S.speciesNames?.has(toID(input.value));
    if (suggestion || input.value.includes(',')) commitPicker(k);
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); if (input.value.trim()) commitPicker(k); else $('#find-teams').click(); }
    if (e.key === 'Backspace' && !input.value && picks[k].length) { picks[k].pop(); renderPicker(k); }
  });
  box.addEventListener('click', e => { if (e.target === box) input.focus(); });
}

/** "Keep from your team": your pasted Pokémon as on/off chips. The finder keeps those exact sets and fills the rest. */
function renderKeepRow() {
  const row = $('#keep-row'), team = S.my.team;
  for (const n of [...kept]) if (!team.some(t => t.species === n)) kept.delete(n);
  if (!team.length) {
    row.innerHTML = '<span class="muted small">To keep Pokémon with your own sets, <button type="button" class="link" data-go-paste>paste them in the Battle Assistant</button> (one is enough) and pick them here.</span>';
    $('[data-go-paste]', row).addEventListener('click', () => { showTab('battle'); $('#my-paste').focus(); });
    return;
  }
  row.innerHTML = `<span>Keep from your team <span class="muted small">your exact sets; the finder fills the other places</span></span>
    <div class="team-strip">${team.map(t => `<button type="button" class="mon-chip keep" data-keep="${esc(t.species)}" aria-pressed="${kept.has(t.species)}">${showdownSprite(t.species)}${esc(t.species)}</button>`).join('')}</div>`;
  $$('[data-keep]', row).forEach(b => b.addEventListener('click', () => {
    const n = b.dataset.keep;
    if (!kept.delete(n)) kept.add(n);
    b.setAttribute('aria-pressed', kept.has(n));
  }));
}

/** A team's headline: what to expect in real matches when tournament records are known, and what that comes from. */
const rateHtml = (t, vs) => (t.expected === undefined
  ? `<span class="big-num">${Math.round(t.winRate)}%</span> <span class="muted">±${t.margin}</span> <span class="muted small">${vs}, ${t.games} games</span>`
  : `<span class="big-num">${Math.round(t.expected)}%</span> <span class="muted small">expected against tournament teams<br>${t.winRate}% ±${t.margin} in ${t.games} simulated games · its Pokémon's tournament records: ${t.records > 0 ? '+' : ''}${t.records} points</span>`);
const recordsNote = x => `“Expected” is for two equally good players: it weighs the simulated games and how teams with each Pokémon really did in ${x.events ? `${x.events} online tournaments (${x.matches.toLocaleString()} matches)` : 'the last regulation'}, the way real results say they should count. Even the best real teams come out around 55–58%; the rest is how you play.`;

/** Find teams for the regulation, or (target) teams built to beat the Battle Assistant's opponent. */
async function findTeams(target = false) {
  const out = $('#finder-results');
  const unknown = [...commitPicker('include'), ...commitPicker('exclude')];
  if (unknown.length) {
    out.innerHTML = `<div class="card error">Not a Pokémon in this regulation: ${unknown.map(esc).join(', ')}. Pick names from the suggestions.</div>`;
    return;
  }
  const keep = S.my.team.filter(t => kept.has(t.species));
  if (target && !S.opp.team.length) {
    out.innerHTML = `<div class="card error">Enter the opponent's team in the Battle Assistant first (their sheet, or their six Pokémon on closed sheets); this finds teams that beat it.</div>`;
    return;
  }
  out.innerHTML = '';
  let r;
  try {
    r = await runJob('/api/jobs/teams', { format: S.format, quality: $('#quality').value, against: against(), include: picks.include, keep, exclude: picks.exclude, target: target ? S.opp.team : undefined }, $('#finder-progress'), target ? $('#beat-team') : $('#find-teams'));
  } catch { return; }
  const src = r.source;
  const vs = r.target ? 'win rate vs their team' : 'win rate vs metagame teams';
  out.innerHTML = (r.target ? `<p class="notice">Teams built to beat <b>${r.target.map(esc).join(', ')}</b> (the opponent in the Battle Assistant${S.sheets === 'closed' ? ', with their likeliest sets' : ''}): chosen by ${r.games} simulated games against it.</p>` : '') +
    `<p class="muted small">${esc(r.format)} · ${esc(usageText(src))} · ${r.games} simulated games · ${(r.ms / 1000).toFixed(1)}s<br>Starts from tournament teams and teams built from usage, then keeps changing one Pokémon of the best and playing again. The top teams play the most games. ± is how far luck alone could move a win rate.${r.results ? ` ${recordsNote(r.results)}` : ' These are simulated games: a guide to what to try, not a ladder forecast.'}</p>` +
    r.teams.map((t, i) => `
    <div class="team-card">
      <div class="head">
        <div><span class="muted">#${i + 1}</span> ${rateHtml(t, vs)}</div>
        <div class="row">
          <button class="small" data-copy="${i}">Copy team</button>
          <button class="small" data-use="${i}">Use as my team</button>
        </div>
      </div>
      <div class="team-strip">${t.species.map((s, k) => `<span class="mon-chip${k < (r.locked || 0) ? ' fixed" title="You fixed this one' : ''}">${showdownSprite(s)}${esc(s)}</span>`).join('')}</div>
      <div style="margin-top:8px">${t.source ? `<span class="pill good" title="The same six Pokémon; the sets here are the finder’s">Same six as ${esc(t.source)}</span>` : ''}${t.highlights.map(h => `<span class="pill">${esc(h)}</span>`).join('')}</div>
      ${tunedHtml(t)}
      ${pointsHtml(t)}
      ${t.bestVs ? `<div class="vs-grid">
        <div><div class="vs-head">Best into</div>${t.bestVs.map(v => vsChip(v, 'good')).join('')}</div>
        <div><div class="vs-head">Struggles into</div>${t.worstVs.map(v => vsChip(v, 'bad')).join('')}</div>
      </div>` : `<div class="small" style="margin-top:6px">
        <div>Best into: ${t.bestMatchups.map(m => `<span class="pill good">${esc(m)}</span>`).join('')}</div>
        <div>Struggles into: ${t.worstMatchups.map(m => `<span class="pill bad">${esc(m)}</span>`).join('')}</div>
      </div>`}
      <details><summary>Team (Showdown export)</summary><pre class="paste">${esc(t.paste)}</pre></details>
    </div>`).join('') +
    `<details class="card"><summary>Metagame teams used for testing${(r.metaSource || []).some(Boolean) ? ` (${r.metaSource.filter(Boolean).length} from recent tournaments)` : ''}</summary>${r.meta.map((t, i) => `<div class="small">${t.map(esc).join(', ')}${r.metaSource?.[i] ? ` <span class="muted">— ${esc(r.metaSource[i])}</span>` : ' <span class="muted">— sampled from usage</span>'}</div>`).join('')}</details>`;
  $$('[data-copy]', out).forEach(b => b.addEventListener('click', () => { navigator.clipboard?.writeText(r.teams[Number(b.dataset.copy)].paste); b.textContent = 'Copied'; }));
  $$('[data-use]', out).forEach(b => b.addEventListener('click', () => {
    $('#my-paste').value = r.teams[Number(b.dataset.use)].paste;
    localStorage.setItem('vgc.myPaste', $('#my-paste').value);
    parseMine();
    showTab('battle');
  }));
}

/* ---------------- tournament teams (from teambuilder/) ---------------- */

/**
 * Two tested teams side by side: the same metagame teams (the draw doesn't depend on the tested
 * team), so each matchup compares directly.
 */
function compareTeamsHtml(a, b, nameB) {
  const ta = a.teams[0], tb = b.teams[0];
  const key = x => x.species.join(',');
  const bBy = new Map(tb.matchups.map(x => [key(x), x]));
  const rows = ta.matchups.map(x => ({ x, y: bBy.get(key(x)) })).filter(r => r.y)
    .map(r => ({ ...r, d: Math.round((r.y.win - r.x.win) * 10) / 10 })).sort((p, q) => q.d - p.d);
  const rate = t => t.expected ?? t.winRate, d = Math.round((rate(tb) - rate(ta)) * 10) / 10;
  const sign = v => `<span class="${v > 0 ? 'good-text' : v < 0 ? 'bad-text' : 'muted'}">${v > 0 ? '+' : ''}${v}</span>`;
  const threats = r => (r.threats || []).slice(0, 5).map(x => esc(x.species)).join(', ') || 'none';
  return `<div class="card compare-teams">
    <h2>Your team vs “${esc(nameB)}”</h2>
    <p class="recommend">Your team <b>${rate(ta)}%</b> · ${esc(nameB)} <b>${rate(tb)}%</b> (${sign(d)} points${ta.expected === undefined ? '' : ' expected'})</p>
    <div class="result-grid">
      <div><h3>Your team</h3><div class="small">${ta.species.map(esc).join(', ')}</div><p class="small">Top threats: ${threats(a)}</p></div>
      <div><h3>${esc(nameB)}</h3><div class="small">${tb.species.map(esc).join(', ')}</div><p class="small">Top threats: ${threats(b)}</p></div>
    </div>
    <table><tr><th>Metagame team</th><th class="num">Yours</th><th class="num">${esc(nameB)}</th><th class="num">Change</th></tr>
    ${rows.map(r => `<tr><td class="small">${r.x.species.map(esc).join(', ')}${r.x.source ? `<div class="muted">${esc(r.x.source)}</div>` : ''}</td><td class="num">${r.x.win}%</td><td class="num">${r.y.win}%</td><td class="num">${sign(r.d)}</td></tr>`).join('')}
    </table>
    <p class="muted small">Both teams played the same metagame teams. Change = ${esc(nameB)} minus yours, biggest gains first. Each matchup is a handful of games, so read the overall rate and the clear swings, not single points.</p>
  </div>`;
}

/** What closed sheets' sets are guessed from, in words. */
const guessedFrom = () => { const t = S.source?.teams; return t ? `the teams most like theirs, of ${(t.lists + t.ladder).toLocaleString()} played in this regulation` : 'usage stats'; };

/** Where usage and sets come from, in words. */
const usageText = src => (src.lists
  ? `Usage and sets from ${src.lists.teams.toLocaleString()} teams in ${src.lists.events} online tournaments up to ${src.lists.latest}`
  : `Usage stats: ${src.month}, ${src.rating}+ rating${src.borrowedFrom ? ` (borrowed from ${src.borrowedFrom.replace(/^\[.*?\] /, '')})` : ''}`);

/** Where a found team's sets differ from the usual ones, and what that was worth in games. */
const tunedHtml = t => (!t.tuned?.length ? '' : `<div class="tuned small"><div class="vs-head" title="Each version people run was measured over thousands of quick games in real tournament teams">Tuned sets</div>
  ${t.tuned.map(x => `<div>${showdownSprite(x.species)}<span><b>${esc(x.species)}</b>: ${esc(x.what)} <span class="${x.gain > x.margin ? 'good-text' : 'muted'}" title="Win rate over its most common set in the same games, in points">+${x.gain}</span> <span class="muted" title="How far luck alone could move it">±${x.margin}</span></span></div>`).join('')}</div>`);

/** Stat points that differ from the usual ones, and what that was worth. Folded: the export has them already. */
const pointsHtml = t => (!t.points?.length ? '' : `<details class="tuned small"><summary title="Measured over thousands of quick games in real tournament teams. Lists don't show stat points, so the usual ones are for the set's nature">Tuned stat points (${t.points.length})</summary>
  ${t.points.map(x => `<div>${showdownSprite(x.species)}<span><b>${esc(x.species)}</b>: ${esc(x.now)} <span class="muted">instead of ${esc(x.was)}</span> <span class="${x.gain > x.margin ? 'good-text' : 'muted'}" title="Win rate over the usual points in the games it's brought to, in points">+${x.gain}</span> <span class="muted" title="How far luck alone could move it">±${x.margin}</span></span></div>`).join('')}</details>`);

/** The swaps or set tweaks that beat your team as it is, with a button to use each. */
function changesTable(kind, changes, name) {
  const better = changes.map((x, i) => ({ x, i })).filter(({ x }) => (x.gain ?? x.delta) > 0), records = changes.some(x => x.gain !== undefined);
  if (!better.length) return '<p class="muted">None of the ones tried did better than your team as it is.</p>';
  return `<table><tr><th>${kind === 'swap' ? 'Swap' : 'Change'}</th>${records ? '<th class="num" title="Weighs the simulated games and tournament records">Expected</th>' : ''}<th class="num">${records ? 'Simulated games' : 'Change in win rate'}</th><th></th></tr>
    ${better.map(({ x, i }) => `<tr><td>${name(x)}</td>
      ${records ? `<td class="num"><b>+${x.gain}</b></td>` : ''}<td class="num"><span class="${x.delta > x.margin ? 'good-text' : ''}">${x.delta > 0 ? '+' : ''}${x.delta}</span> <span class="muted" title="How far luck alone could move it">±${x.margin}</span></td>
      <td><button class="small" data-${kind}="${i}" title="Put this version of the team under “Your team”">Use this version</button></td></tr>`).join('')}
    </table>`;
}

/**
 * Test the team in "Your team" (Battle Assistant) against this regulation's metagame: its win rate
 * against every metagame team (recent tournament teams included), worst first, and the metagame
 * Pokémon it handles worst.
 */
async function testMyTeam() {
  const out = $('#finder-results');
  if (!S.my.team.length) {
    out.innerHTML = `<div class="card error">Paste your team under <b>Your team</b> in the Battle Assistant first; this tests that team.</div>`;
    return;
  }
  out.innerHTML = '';
  const otherName = $('#compare-with').value;
  const saved = otherName ? savedTeams().find(x => x.name === otherName) : null;
  let r, other = null;
  try {
    r = await runJob('/api/jobs/test-team', { format: S.format, quality: $('#quality').value, against: against(), team: S.my.team }, $('#finder-progress'), $('#test-team'));
    if (saved) {
      const parsed = await api('/api/parse-team', { format: S.format, paste: saved.paste });
      other = await runJob('/api/jobs/test-team', { format: S.format, quality: $('#quality').value, against: against(), team: parsed.team }, $('#finder-progress'), $('#test-team'));
    }
  } catch { return; }
  const t = r.teams[0];
  const pctClass = w => w >= 60 ? 'good' : w <= 40 ? 'bad' : '';
  out.innerHTML = (other ? compareTeamsHtml(r, other, otherName) : '') + `<div class="card test-team">
    <h2>Your team against ${r.field?.forecast ? `the field forecast for ${esc(r.field.forecast)}${vrText(r.field.setting)}` : `the ${esc(r.format.replace(/^\[Gen 9( Champions)?\] /, ''))} metagame`}</h2>
    <div class="row">${t.expected === undefined ? `<span class="big-num">${t.winRate}%</span><span class="muted">±${t.margin} · simulated win rate over ${t.games} games against ${t.matchups.length} metagame teams</span>` : `<div>${rateHtml(t)}</div>`}</div>
    ${r.results ? `<p class="muted small">${recordsNote(r.results)}</p>` : ''}
    <div class="team-strip">${t.species.map(sp => `<span class="mon-chip">${showdownSprite(sp)}${esc(sp)}</span>`).join('')}</div>
    <div style="margin-top:8px">${t.highlights.map(h => `<span class="pill">${esc(h)}</span>`).join('')}</div>
    <div class="result-grid">
      <div>
        <h3>Biggest threats</h3>
        ${r.threats.length ? `<table><tr><th>Their Pokémon</th><th>Beats</th><th>Your answers</th><th class="num">Teams</th></tr>
        ${r.threats.map(x => `<tr><td><span class="pk">${showdownSprite(x.species)}${esc(x.species)}</span></td><td class="small">${x.beats.map(esc).join(', ')}</td><td class="small">${x.answers.map(esc).join(', ') || '<span class="bad-text">none</span>'}</td><td class="num">${x.share}%</td></tr>`).join('')}
        </table>
        <p class="muted small">From one-on-one damage and speed: “Beats” = your Pokémon that lose to it, “answers” = yours that win. Teams = share of the metagame teams that bring it.</p>` : '<p class="muted">Nothing in this metagame beats more of your team than it answers.</p>'}
        ${r.swaps ? `<h3>Swaps worth trying</h3>
        ${changesTable('swap', r.swaps, x => `<span class="pk">${esc(x.out)} →&nbsp;${showdownSprite(x.in)}<b>${esc(x.in)}</b></span>${x.answers.length ? `<div class="muted small">answers ${x.answers.map(esc).join(', ')}</div>` : ''}`)}
        <p class="muted small">${r.swapsTried} swaps for Pokémon often seen with the rest of your team played a short round. The best three then played new games against the same teams with the same luck as yours, in the set people run that did best for it. Only ones that did better are listed.</p>` : ''}
        ${r.tweaks?.length || (r.quick && r.tweaks) ? `<h3>Set tweaks worth trying</h3>
        ${changesTable('tweak', r.tweaks, x => `<span class="pk">${showdownSprite(x.species)}<b>${esc(x.species)}</b>:&nbsp;</span>${esc(x.what)}`)}
        <p class="muted small">${r.quick ? 'Other sets, items and moves people run: each played a short round, on top of what it was worth in other teams. Up to three then played new games with the same luck as your team.' : 'Other common items, or one attack for another common one: the damage and speed table picks up to three, which play the same games as your team. Status moves aren’t tried, because the table can’t judge them.'}</p>` : ''}
      </div>
      <div>
        <h3>Every matchup <span class="muted small">worst first</span></h3>
        <table><tr><th>Team</th><th class="num">You win</th></tr>
        ${t.matchups.map(x => `<tr><td><span class="vs-mons" title="${esc(x.species.join(', '))}">${x.species.map(sp => showdownSprite(sp)).join('')}</span><div class="muted small">${x.source ? esc(x.source) : 'sampled from usage'}</div></td><td class="num"><span class="pill ${pctClass(x.win)}">${x.win}%</span></td></tr>`).join('')}
        </table>
        <p class="muted small">Win rates come from simulated games ${r.quick ? 'between quick players, each side bringing any four of its six' : 'with both sides picking their bring and lead by the preview model'}; ${t.matchups.length ? Math.round(t.games / t.matchups.length) : 0} games per matchup, so treat single matchups as rough. Deeper search depth plays more.</p>
      </div>
    </div>
  </div>`;
  const useVersion = (b, out, paste) => {
    // Replace that Pokémon's block in the pasted team with the new set.
    const blocks = $('#my-paste').value.trim().split(/\n\s*\n/);
    const speciesOf = block => {
      const head = block.split('\n')[0].replace(/\s*@.*$/, '').replace(/\s*\([MF]\)\s*$/, '').trim();
      const nick = head.match(/\(([^)]+)\)\s*$/);
      return nick ? nick[1] : head;
    };
    const k = blocks.findIndex(bl => samePokemon(speciesOf(bl), out));
    if (k < 0) { b.textContent = 'Not found in your paste'; return; }
    // Keep the nickname line if there was one.
    const nick = blocks[k].split('\n')[0].match(/^(.+?) \(([^)]+)\)/);
    blocks[k] = nick && samePokemon(nick[2], out) && samePokemon(paste.split('\n')[0].replace(/\s*@.*$/, ''), out)
      ? paste.trim().replace(/^[^@\n]+/, `${nick[1]} (${nick[2]}) `) : paste.trim();
    $('#my-paste').value = blocks.join('\n\n') + '\n';
    localStorage.setItem('vgc.myPaste', $('#my-paste').value);
    parseMine();
    b.textContent = 'Now your team ✓';
    b.disabled = true;
  };
  $$('[data-swap]', out).forEach(b => b.addEventListener('click', () => { const x = r.swaps[Number(b.dataset.swap)]; useVersion(b, x.out, x.paste); }));
  $$('[data-tweak]', out).forEach(b => b.addEventListener('click', () => { const x = r.tweaks[Number(b.dataset.tweak)]; useVersion(b, x.species, x.paste); }));
}

/** Whom the finder's games are against, for the server: the forecast's field as the Meta tab's switches have it. */
function against() { const v = $('#against').value; return v === 'field' ? Meta.field() : v || undefined; }
/** How the forecast counts the Victory Road teams, in words. */
const vrText = s => (!s ? '' : s.teams === 'off' ? ', without Victory Road' : `, Victory Road ${s.teams === 'day2' ? 'Day 2 only' : 'all teams'} ×${s.weight}`);
/** The choice of field in the finder, and the opening book, say which one it is. */
function sayField() {
  const f = S.curated?.field, o = $('#against option[value=field]');
  $('#coach-field').textContent = f?.views ? `The teams come from the field forecast for ${f.forecast}${vrText(Meta.setting() || f.setting)}. The switches on the Meta tab change it.` : '';
  if (o && f) o.textContent = f.forecast ? `the field forecast for ${f.forecast}${f.views ? vrText(Meta.setting() || f.setting) : ''} (${f.teams.length} real teams)` : `the top cuts of its majors (${f.teams.length} real teams)`;
}

async function loadCurated() {
  const out = $('#curated');
  const format = S.format;
  let c;
  try { c = await api(`/api/curated?format=${format}`); } catch { c = null; }
  if (format !== S.format) return;
  S.curated = c;
  // Who the finder's games are against: real teams that together look like the next major's field, where there is a forecast.
  const field = c?.field, was = $('#against').value || localStorage.getItem('vgc.against') || 'field';
  $('#against-row').classList.toggle('hidden', !field);
  $('#against').innerHTML = field ? `<option value="field"></option><option value="recent">recent top cuts and teams drawn from usage</option>` : '';
  if (field) $('#against').value = was === 'recent' ? 'recent' : 'field';
  sayField();
  if (!c) { out.innerHTML = ''; return; }
  const strip = (species, megas = []) => species.map(sp => {
    const mega = megas.some(f => toID(f).startsWith(toID(sp)));
    return `<span class="mon-chip${mega ? ' mega' : ''}" title="${mega ? 'Mega Evolves' : ''}">${showdownSprite(sp)}${esc(sp)}</span>`;
  }).join('');
  const teams = c.teams.map((t, i) => `
    <div class="team-card">
      <div class="head">
        <div>${t.rank ? `<span class="muted">#${t.rank}</span> ` : ''}<b>${esc(t.name)}</b></div>
        <div class="row">
          <button class="small" data-cur-copy="${i}">Copy team</button>
          <button class="small" data-cur-mine="${i}">Use as my team</button>
          <button class="small" data-cur-opp="${i}">Use as opponent</button>
        </div>
      </div>
      ${t.blurb ? `<p class="muted small">${esc(t.blurb)}</p>` : ''}
      <div class="team-strip">${strip(t.species)}</div>
      <details><summary>Team (Showdown export)</summary><pre class="paste">${esc(t.paste)}</pre></details>
    </div>`).join('');
  const events = c.events.map((e, ei) => `
    <details class="event"${ei === 0 ? ' open' : ''}>
      <summary><b>${esc(e.name)}</b> <span class="muted small">${esc(e.date)} · ${esc(e.kind)}${e.players ? ` · ${e.players} players` : ''}</span></summary>
      <table class="event-table">${e.teams.map((t, ti) => `<tr>
        <td class="num">${t.place}</td><td class="nowrap">${esc(t.player)}<br><span class="muted small">${esc(t.record)}</span></td>
        <td class="team-strip">${strip(t.pokemon, t.megaForms)}</td>
        <td><button class="small" data-ev-opp="${ei}:${ti}" title="${t.paste ? 'Their exact list, as an open sheet (stat points are the usual ones)' : 'Closed sheet: the likeliest sets, with this player’s Mega Stones'}">Use as opponent</button>${t.paste ? ` <button class="small" data-ev-mine="${ei}:${ti}" title="Their exact list (stat points are the usual ones)">Use as my team</button>` : ''}</td></tr>`).join('')}
      </table>
      ${/^https?:/.test(e.source) ? `<p class="small"><a href="${esc(e.source)}" target="_blank" rel="noopener">Full standings</a></p>` : ''}
    </details>`).join('');
  // Who wins: the Pokémon whose teams did best and worst, from every player's record.
  const rated = Object.values(c.results?.ratings || {}).filter(x => x.teams >= 8).sort((a, b) => b.rating - a.rating);
  const row = x => `<tr><td><span class="pk">${showdownSprite(x.name)}${esc(x.name)}</span></td><td class="num ${x.rating > 0 ? 'good-text' : 'bad-text'}">${x.rating > 0 ? '+' : ''}${(x.rating * 17.5).toFixed(1)}</td><td class="num">${Math.round(x.won * 100)}%</td><td class="num">${x.teams}</td></tr>`;
  const head = '<tr><th>Pokémon</th><th class="num">Worth</th><th class="num">Teams won</th><th class="num">Teams</th></tr>';
  const records = rated.length < 20 ? '' : `<h3>Who really wins</h3>
    <p class="muted small">From every player's record in ${c.results.events} online tournaments (${c.results.matches.toLocaleString()} matches), not just the top cuts. Worth: how many points it adds to a team's chance in a match next to the same team with an average Pokémon, allowing for its teammates; ones seen less are pulled toward their rating in the last regulation, or zero. An average team wins a little under half, as players who drop out leave on a loss. Good players' favourites look a little better than they are.</p>
    <div class="vs-grid records"><table>${head}${rated.slice(0, 10).map(row).join('')}</table><table>${head}${rated.slice(-10).reverse().map(row).join('')}</table></div>`;
  out.innerHTML = `<div class="card curated">
    <h2>Tournament teams <span class="muted small">Reg ${esc(c.regulation)}</span></h2>
    ${records}
    ${teams ? `<h3>Tested teams</h3><p class="muted small">Built from archetypes that won events and tested in simulated tournaments by the project's team builder (<code>teambuilder/docs/TEAMS.md</code>), ranked by real results first.</p>${teams}` : ''}
    ${events ? `<h3>Recent event top cuts</h3>${events}` : ''}
  </div>`;
  $$('[data-cur-copy]', out).forEach(b => b.addEventListener('click', () => { navigator.clipboard?.writeText(c.teams[Number(b.dataset.curCopy)].paste); b.textContent = 'Copied'; }));
  $$('[data-cur-mine]', out).forEach(b => b.addEventListener('click', () => {
    $('#my-paste').value = c.teams[Number(b.dataset.curMine)].paste;
    localStorage.setItem('vgc.myPaste', $('#my-paste').value);
    parseMine();
    showTab('battle');
  }));
  $$('[data-cur-opp]', out).forEach(b => b.addEventListener('click', () => {
    setOpponent({ paste: c.teams[Number(b.dataset.curOpp)].paste });
  }));
  $$('[data-ev-opp]', out).forEach(b => b.addEventListener('click', () => {
    const [ei, ti] = b.dataset.evOpp.split(':').map(Number);
    const t = c.events[ei].teams[ti];
    setOpponent(t.paste ? { paste: t.paste } : { species: t.pokemon, items: t.items });
  }));
  $$('[data-ev-mine]', out).forEach(b => b.addEventListener('click', () => {
    const [ei, ti] = b.dataset.evMine.split(':').map(Number);
    $('#my-paste').value = c.events[ei].teams[ti].paste;
    localStorage.setItem('vgc.myPaste', $('#my-paste').value);
    parseMine();
    showTab('battle');
  }));
}

/** Fill the opponent from a full paste (open sheets) or a species list (closed sheets). */
function setOpponent({ paste, species, items }) {
  if (paste) {
    S.sheets = 'open';
    $('#opp-paste').value = paste;
    localStorage.setItem('vgc.oppPaste', paste);
  } else {
    S.sheets = 'closed';
    S.opp.species = [...species, '', '', '', '', '', ''].slice(0, 6);
    S.opp.itemHints = Object.fromEntries(species.map((sp, i) => [sp, items?.[i] || '']).filter(([, it]) => it));
    localStorage.setItem('vgc.oppSpecies', JSON.stringify(S.opp.species));
    localStorage.setItem('vgc.oppHints', JSON.stringify(S.opp.itemHints));
  }
  $$('input[name=sheets]').forEach(x => { x.checked = x.value === S.sheets; });
  localStorage.setItem('vgc.sheets', S.sheets);
  renderSheetsMode();
  parseOpp();
  showTab('battle');
}

/* ---------------- team preview ---------------- */

function ensureTeams() {
  if (!S.my.team.length) throw new Error('Paste your team first.');
  if (!S.opp.team.length) throw new Error(S.sheets === 'open' ? "Paste the opponent's team sheet first." : "Enter the opponent's Pokémon first.");
}

/** One opposing team in a finder card: the win rate, its six as small sprites (names on hover), and its event label if it has one. */
const vsChip = (v, cls) => `<div class="vs ${cls}" title="${esc(v.species.join(', '))}"><b class="vs-win">${v.win}%</b><span class="vs-mons">${v.species.map(s => showdownSprite(s)).join('')}</span><span class="vs-label">${esc(v.label || 'sampled from usage')}</span></div>`;

/** A lead as chips (sprite + name, kept on one line each); the back two as plain names. */
const leadCell = lead => `<span class="pick">${lead.map(n => `<span class="pk">${showdownSprite(n)}${esc(n)}</span>`).join('<span class="plus">+</span>')}</span>`;
const backCell = back => `<span class="back">${back.map(n => `<span class="pk">${showdownSprite(n)}${esc(n)}</span>`).join('')}</span>`;
/** Marks the pick you made last game. */
const lastTag = (p, last) => (last && samePick(p, last) ? '<span class="tag last-pick" title="What you brought and led in your last game against them">last game</span>' : '');
/** The recommendation at the top of a preview card, with the actions that follow from it. */
const previewCallout = (best, win, why = false) => `<div class="callout">
      <div class="callout-main">
        <div class="callout-label">Bring</div>
        <div class="callout-pick">${leadCell(best.lead)}<span class="callout-sep">lead</span>${backCell(best.back)}<span class="callout-sep">back</span></div>
        <div class="muted small">Win chance <b class="win">${win}</b></div>
      </div>
      <div class="callout-actions"><button class="primary" data-lead-best title="Put this bring and lead on the battle board">Start with this</button>${why ? '<button id="why-lead" title="How this lead does against each lead they are likely to open with, its weak spot, and what it depends on">Why this lead</button>' : ''}${planBtn()}</div>
    </div>`;

/** The one-on-one matchup heat table (both engines' preview cards). */
function matchupDetails(t) {
  const heat = v => `background: color-mix(in srgb, var(${v >= 0 ? '--good' : '--bad'}) ${Math.round(6 + Math.min(1, Math.abs(v)) * 44)}%, var(--panel))`;
  return `<details open><summary>One-on-one matchups (your damage → their HP / their damage → your HP)</summary>
      <div class="scroll-x"><table class="heat"><tr><th class="corner"></th>${t.theirs.map(n => `<th>${showdownSprite(n)}<span>${esc(n)}</span></th>`).join('')}</tr>
      ${t.mine.map((n, i) => `<tr><th class="row-head" title="${esc(n)}"><span class="pk">${showdownSprite(n)}<span>${esc(n)}</span></span></th>${t.theirs.map((_, j) => `<td style="${heat(t.m[i][j])}" title="${esc(t.myBest[i][j])} / ${esc(t.theirBest[j][i])}">${t.myDmg[i][j]}%<span class="sep">/</span>${t.theirDmg[j][i]}%</td>`).join('')}</tr>`).join('')}
      </table></div>
      <p class="muted small">Green = you win the 1-on-1 (KO first, counting speed); red = they do. Hover a cell for the moves used.</p>
    </details>`;
}

/* ---------------- why this lead ---------------- */

/** "Why this lead" (src/engine/lead-coach.ts): opens under the recommendation. `ask` is what the preview asked with. */
function wireWhyLead(out, ask, pick) {
  $('#why-lead', out)?.addEventListener('click', async e => {
    const box = $('#lead-coach', out), btn = e.currentTarget;
    btn.disabled = true;
    box.innerHTML = '<p class="muted small">Playing this lead against each of theirs…</p>';
    try {
      const r = await api('/api/lead-coach', { ...ask, pick });
      box.innerHTML = r ? leadCoachHtml(r) : '<p class="muted">The quick games can\u2019t play one of these teams, so there is nothing to explain it with.</p>';
    } catch (err) { box.innerHTML = `<p class="error">${esc(err.message)}</p>`; }
    btn.disabled = false;
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

/** Every sentence states a number from the games or the damage table; a cause only when taking it away cost games. */
function leadCoachHtml(r) {
  const pair = l => l.map(esc).join(' + '), weak = r.leads[r.weak], several = r.leads.length > 1;
  const hit = h => (h ? `${esc(h.from)}'s ${esc(h.move)} → ${esc(h.to)} <b>${h.dmg}%</b>` : '<span class="muted">none</span>');
  const answer = b => `<div>${leadCell(b.lead)} <span class="nowrap"><b>${b.win}%</b> <span class="muted small">±${b.margin}</span></span></div>`;
  const helps = r.reasons.filter(x => x.clear && x.worth > 0), hurts = r.reasons.filter(x => x.clear && x.worth < 0), unsure = r.reasons.filter(x => !x.clear);
  const part = x => `<b>${esc(x.who)}'s ${esc(x.what)}</b>`;
  const o = r.order;
  return `<div class="lead-coach">
    <h3>Why ${pair(r.pick.lead)}</h3>
    <p>${several ? `Its hardest matchup is <b>${pair(weak.lead)}</b>: ${weak.win}% there, ${r.pick.win}% over the leads below.` : `They nearly always lead <b>${pair(weak.lead)}</b>, and it wins ${weak.win}% there.`}
      ${weak.better.length ? `If you expect that lead, <b>${pair(weak.better[0].lead)}</b> does better (${weak.better[0].win}%).` : 'No other lead of yours clearly does better there.'}</p>
    <div class="scroll-x"><table><tr class="head"><th>If they lead</th><th class="num">Likely</th><th class="num">You win</th><th>Biggest hits</th><th>Clearly better</th></tr>
    ${r.leads.map((l, k) => `<tr class="${several && k === r.weak ? 'weak' : ''}"><td>${leadCell(l.lead)}${several && k === r.weak ? ' <span class="tag bad-tag">weak spot</span>' : ''}</td>
      <td class="num" data-label="Likely">${l.share}%</td><td class="num nowrap" data-label="You win"><b>${l.win}%</b> <span class="muted small">±${l.margin}</span></td>
      <td class="small"><span class="muted">Yours</span> ${hit(l.yourHit)}<br><span class="muted">Theirs</span> ${hit(l.theirHit)}</td>
      <td data-label="Clearly better">${l.better.map(answer).join('') || '<span class="muted">nothing</span>'}</td></tr>`).join('')}
    </table></div>
    <ul class="why">
      ${helps.map(x => `<li>${part(x)} is a reason: with ${esc(x.instead)} instead, you win ${x.worth} points less often in these games (±${x.margin}).</li>`).join('')}
      ${o?.clear ? (o.gain > 0 ? `<li>The same four led any other way does worse. The next best, ${pair(o.lead)}, wins ${o.gain} points less often (±${o.margin}).</li>` : `<li>The same four does better led by <b>${pair(o.lead)}</b>: ${-o.gain} points more (±${o.margin}).</li>`) : o ? `<li>Leading the same four with ${pair(o.lead)} is about as good.</li>` : ''}
      ${hurts.map(x => `<li>${part(x)} isn't helping here: with ${esc(x.instead)} instead, you win ${-x.worth} points more often (±${x.margin}).</li>`).join('')}
      ${r.points ? `<li>These games count on the stat points your set so far has given away for ${r.points.who.map(esc).join(', ')}. ${r.points.clear ? `They make this lead ${r.points.gain > 0 ? 'better' : 'worse'}: you win ${Math.abs(r.points.gain)} points ${r.points.gain > 0 ? 'more' : 'less'} often than against the usual ones (±${r.points.margin}).` : 'Against the usual ones this lead does about as well.'}</li>` : ''}
      ${unsure.length ? `<li class="muted">No clear difference without ${unsure.map(x => `${esc(x.who)}'s ${esc(x.what)}`).join(', ')}.</li>` : ''}
    </ul>
    <p class="muted small">From ${r.games.toLocaleString()} quick games in ${(r.ms / 1000).toFixed(1)}s, scaled to real battles. The leads shown are ${r.covered}% of what they're likely to open with. The quick games' players look one turn ahead, so they can undervalue plans that pay off later. Damage is each Pokémon's best attack at full HP${S.sheets === 'closed' ? ', against their likeliest sets' : r.points ? ', against the middle of their likely stat points' : ''}.</p>
  </div>`;
}

/* ---------------- game plan ---------------- */

/** The Game plan button sits in the recommendation callout; the plan itself opens at the foot of the card. */
const planBtn = () => `<button id="plan-btn" title="A one-page plan for this matchup: bring and lead, plan B, their likely leads, the speed order, and how each of their Pokémon is handled">Game plan</button>`;
const planButton = () => `<div id="game-plan"></div>`;
const samePick = (a, b) => [...a.lead].sort().join() === [...b.lead].sort().join() && [...a.back].sort().join() === [...b.back].sort().join();
function wirePlan(out, info) {
  $('#plan-btn', out).addEventListener('click', async () => {
    const box = $('#game-plan', out);
    await showGamePlan(box, info);
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

/**
 * The plan for this matchup, from what the preview already worked out: the pick and a different
 * lead as plan B, their likeliest leads, every brought Pokémon and their six in speed order, and per
 * Pokémon of theirs: your best answers (1-on-1 table), what it hits hardest, and who it outspeeds.
 */
async function showGamePlan(box, { picks, oppPicks, table, engine, win }) {
  box.innerHTML = '<p class="muted small">Writing the plan…</p>';
  let speeds = [];
  try { speeds = (await api('/api/speed-tiers', { format: S.format, mine: S.my.team, opp: S.opp.team })).filter(x => x.who !== 'meta'); } catch { /* the plan works without speeds */ }
  const best = picks[0];
  const planB = picks.find(p => [...p.lead].sort().join() !== [...best.lead].sort().join());
  const brought = [...best.lead, ...best.back];
  const mi = name => table.mine.findIndex(n => samePokemon(n, name));
  const spd = (name, who) => speeds.find(x => x.who === who && samePokemon(x.species, name));
  const spText = x => x ? `${x.speed}${x.scarf ? ' Scarf' : ''}${x.before != null && x.before !== x.speed ? `, ${x.before} before Mega` : ''}` : '?';
  const names = list => list.map(esc).join(', ');
  const theirs = table.theirs.map((their, j) => {
    const mine = brought.map(n => ({ n, i: mi(n) })).filter(x => x.i >= 0);
    const answers = mine.map(x => ({ ...x, m: table.m[x.i][j], move: table.myBest[x.i][j], dmg: table.myDmg[x.i][j] }))
      .sort((a, b) => b.m - a.m).filter(a => a.m > 0.3).slice(0, 2);
    const hits = mine.map(x => ({ ...x, move: table.theirBest[j][x.i], dmg: table.theirDmg[j][x.i] }))
      .filter(h => h.dmg >= 50).sort((a, b) => b.dmg - a.dmg).slice(0, 3);
    const sp = spd(their, 'opp');
    const faster = sp ? mine.filter(x => { const y = spd(x.n, 'mine'); return y && y.speed < sp.speed; }).map(x => x.n) : [];
    const ties = sp ? mine.filter(x => spd(x.n, 'mine')?.speed === sp.speed).map(x => x.n) : [];
    const danger = hits.length - answers.length;
    return { their, sp, answers, hits, faster, ties, danger };
  }).sort((a, b) => b.danger - a.danger);
  const order = speeds.filter(x => x.who === 'opp' || brought.some(n => samePokemon(n, x.species))).sort((a, b) => b.speed - a.speed);
  const notes = allOppNotes()[oppNotesKey()];
  const tend = notes?.games?.length ? oppTendencies(notes.games) : null;
  const lead = list => list.map(esc).join(' + ');
  const pickLine = p => `lead <b>${lead(p.lead)}</b>, back ${names(p.back)}${p.mix != null ? ` <span class="muted">(${p.mix}% of the mix)</span>` : ''}`;
  box.innerHTML = `<div class="game-plan">
    <div class="plan-head"><h2>Game plan</h2><span class="muted small">${esc(fmt().name || S.format)} · ${S.sheets} sheets · ${engine}</span>
      <span class="plan-actions"><button class="small" id="plan-print">Print</button> <button class="small" id="plan-copy">Copy as text</button> <span id="plan-status" class="muted small"></span></span></div>
    <p><b>Bring</b> ${names(brought)}: ${pickLine(best)}${win != null ? ` · win chance ${win}%` : ''}.</p>
    ${planB ? `<p><b>Plan B</b> (if their lead beats yours): ${pickLine(planB)}.</p>` : ''}
    ${oppPicks?.length ? `<p><b>They likely lead</b> ${oppPicks.slice(0, 3).map(p => `${lead(p.lead)} <span class="muted">(${p.mix}%)</span>`).join(' · ')}${tend?.leads?.length ? `; <b>in your games</b> ${tend.leads.slice(0, 2).map(l => `${lead(l.lead)} ×${l.n}`).join(' · ')}` : ''}.</p>` : ''}
    ${order.length ? `<p><b>Speed order</b> <span class="muted small">(<b class="good-text">yours</b>; Trick Room reverses it, Tailwind doubles a side)</span><br>${order.map(x => x.who === 'mine' ? `<b class="good-text">${esc(x.species)} ${spText(x)}</b>` : `<span>${esc(x.species)} ${spText(x)}</span>`).join(' › ')}</p>` : ''}
    <table class="plan-table"><tr><th>Their Pokémon</th><th>Your answers</th><th>Watch out</th><th>Outspeeds</th></tr>
    ${theirs.map(t => `<tr><td>${showdownSprite(t.their)}<b>${esc(t.their)}</b>${t.sp ? `<div class="muted small">${spText(t.sp)}</div>` : ''}</td>
      <td>${t.answers.length ? t.answers.map(a => `${esc(a.n)} <span class="muted">(${esc(a.move)} ${a.dmg}%)</span>`).join('<br>') : '<span class="bad-text">no clean answer</span>'}</td>
      <td>${t.hits.length ? t.hits.map(h => `${esc(h.move)} → ${esc(h.n)} ${h.dmg}%`).join('<br>') : '<span class="muted">—</span>'}</td>
      <td>${t.faster.length ? names(t.faster) : t.ties.length ? '' : '<span class="muted">none of yours</span>'}${t.ties.length ? `${t.faster.length ? '<br>' : ''}<span class="muted">speed tie:</span> ${names(t.ties)}` : ''}</td></tr>`).join('')}
    </table>
    ${notes?.text ? `<p><b>Your notes</b><br>${esc(notes.text).replace(/\n/g, '<br>')}</p>` : ''}
    <p class="muted small">Answers win the one-on-one (KO first, counting speed); damage is the expected roll against their likeliest set${S.sheets === 'closed' ? ' (closed sheets: guessed from usage)' : ''}. "Watch out" lists hits of 50% or more on what you bring.</p>
  </div>`;
  $('#plan-print', box).addEventListener('click', () => {
    document.body.classList.add('print-plan');
    box.classList.add('printing');
    const done = () => { document.body.classList.remove('print-plan'); box.classList.remove('printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  });
  $('#plan-copy', box).addEventListener('click', async () => {
    const actions = $('.plan-actions', box);
    actions.style.display = 'none';
    const text = $('.game-plan', box).innerText;
    actions.style.display = '';
    try { await navigator.clipboard.writeText(text); $('#plan-status', box).textContent = 'Copied.'; } catch { $('#plan-status', box).textContent = 'No clipboard access here.'; }
  });
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function analysePreview() {
  const out = $('#preview-results');
  try { ensureTeams(); } catch (e) { out.innerHTML = `<div class="card error">${esc(e.message)}</div>`; return; }
  if (useRust()) return rustPreview();
  out.innerHTML = '';
  let r;
  try {
    r = await runJob('/api/jobs/preview', { format: S.format, sheets: S.sheets, myTeam: S.my.team, oppTeam: S.opp.team, quality: thinkQuality() }, $('#preview-progress'), $('#analyse-preview'));
  } catch { return; }
  const best = r.mine[0];
  const hist = historyForPreview();
  const pickRow = (p, i, mine) => `<tr class="${i === 0 ? 'best' : ''}"><td>${leadCell(p.lead)}${mine ? lastTag(p, hist.last) : ''}</td><td>${backCell(p.back)}</td><td class="num">${p.winChance}%</td>${shareCell(p.mix)}${mine ? `<td class="act"><button class="small" data-lead="${i}">Start</button></td>` : ''}</tr>`;
  out.innerHTML = `
  <div class="card">
    <h2>Team preview</h2>
    ${previewCallout(best, `${best.winChance}%`)}
    ${hist.html}
    <div class="result-grid">
      <div>
        <h3>Your options</h3>
        <table><tr><th>Lead</th><th>Back</th><th class="num">Win chance</th><th class="num">Mix</th><th></th></tr>${r.mine.map((p, i) => pickRow(p, i, true)).join('')}</table>
        <p class="muted small">“Mix” is how often to use each pick in the game-theory optimal mix. Win chances come from ${r.games} simulated games between the strongest picks (${(r.ms / 1000).toFixed(1)}s).</p>
      </div>
      <div>
        <h3>Opponent's likely picks</h3>
        <table><tr><th>Lead</th><th>Back</th><th class="num">Their win</th><th class="num">Likelihood</th></tr>${r.opponent.map((p, i) => pickRow(p, i, false)).join('')}</table>
      </div>
    </div>
    ${matchupDetails(r.table)}
    ${planButton()}
  </div>`;
  $$('[data-lead]', out).forEach(b => b.addEventListener('click', () => startBoard(r.mine[Number(b.dataset.lead)], hist.lead ? { lead: hist.lead, back: [] } : r.opponent[0])));
  $('[data-lead-best]', out).addEventListener('click', () => startBoard(best, hist.lead ? { lead: hist.lead, back: [] } : r.opponent[0]));
  out.scrollIntoView({ behavior: 'smooth' });
  wirePlan(out, { picks: r.mine, oppPicks: r.opponent, table: r.table, engine: BUILT_IN, win: best.winChance });
}

/** A table cell with a share (0-100) and a bar for it, so a mix reads at a glance. */
const shareCell = p => `<td class="num bar-cell">${p}%<span class="bar-track"><span style="width:${Math.max(0, Math.min(100, p))}%"></span></span></td>`;
/** Win chance, with what the play gives up against the best one under it. The bar is full at 15 points, a review's Blunder. */
const winCell = (win, best) => {
  const cost = Math.max(0, Math.round((best - win) * 10) / 10);
  return `<td class="num bar-cell cost">${cost ? `<span class="muted small">−${cost}</span> ` : ''}${win}%<span class="bar-track"><span style="width:${Math.min(100, cost / 15 * 100)}%"></span></span></td>`;
};

/* ---------------- battle board ---------------- */

function newMon(species, idx, extra = {}) {
  return { idx, species, hp: 100, status: '', boosts: {}, fainted: false, slot: null, brought: undefined, itemConsumed: false, mega: false, tera: false, protectedLastTurn: false, notFirstTurn: false, known: { moves: [], item: '', ability: '' }, fx: { ...FX_DEFAULTS }, ...extra };
}

function startBoard(pick, oppPick) {
  try { ensureTeams(); } catch (e) { alert(e.message); return; }
  const myNames = S.my.team.map(s => s.species);
  const brought = [...pick.lead, ...pick.back];
  const mine = myNames.map((n, i) => newMon(n, i, {
    brought: brought.includes(n),
    slot: pick.lead.indexOf(n) >= 0 ? pick.lead.indexOf(n) : null,
  }));
  const oppNames = S.opp.team.map(s => s.species);
  const opp = oppNames.map((n, i) => newMon(n, i, { slot: oppPick && oppPick.lead.indexOf(n) >= 0 ? oppPick.lead.indexOf(n) : null }));
  S.board = { turn: 1, leadTurn: true, field: { weather: '', weatherTurns: 5, terrain: '', terrainTurns: 5, trickRoom: 0, gravity: 0 },
    mine: { mons: mine, tailwind: 0, reflect: 0, lightScreen: 0, auroraVeil: 0 },
    opp: { mons: opp, tailwind: 0, reflect: 0, lightScreen: 0, auroraVeil: 0 } };
  S.board.leads = { mine: actives(mine), opp: actives(opp) };
  freshBoard();
  S.coachTally = [];
  $('#board-back')?.classList.add('hidden');
  $('#play-panel')?.classList.add('hidden');
  $('#board-card').classList.remove('hidden');
  renderBoard();
  $('#board-card').scrollIntoView({ behavior: 'smooth' });
}

const fmt = () => S.formats.find(f => f.id === S.format) || {};

/** HP slider colour, as in the games: green above half, yellow above a fifth, red below. */
const hpColor = hp => hp > 50 ? 'var(--good)' : hp > 20 ? 'var(--warn)' : 'var(--bad)';

function monCard(side, m, i) {
  const summ = (side === 'mine' ? S.my.summaries : S.opp.summaries)[m.idx] || {};
  const pos = m.slot === 0 ? 'L' : m.slot === 1 ? 'R' : m.brought === false ? 'X' : 'B';
  const posOpts = side === 'mine'
    ? [['L', 'Active (left)'], ['R', 'Active (right)'], ['B', 'Bench (brought)'], ['X', 'Not brought']]
    : [['L', 'Active (left)'], ['R', 'Active (right)'], ['B', 'Back / unknown'], ['X', 'Not brought']];
  const closed = side === 'opp' && S.sheets === 'closed';
  // Boosts, Protect and "out 1+ turns" reset on switching out, so bench cards leave them off.
  const onField = m.slot === 0 || m.slot === 1;
  const statusSel = `<select data-k="status">${STATUSES.map(([v, l]) => `<option value="${v}" ${m.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  return `<div class="mon ${onField ? 'active' : 'compact'} ${m.fainted ? 'fainted' : ''}" data-side="${side}" data-i="${i}">
    <div class="mhead"><span>${showdownSprite(m.mega && summ.megaForme ? summ.megaForme : m.species)}<span class="name">${esc(m.mega && summ.megaForme ? summ.megaForme : m.species)}</span></span>
      <select data-k="pos">${posOpts.map(([v, l]) => `<option value="${v}" ${v === pos ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="line"><span class="hp-input">HP <input type="range" min="0" max="100" value="${m.hp}" data-k="hp" style="accent-color: ${hpColor(m.hp)}"><input type="number" class="tiny" min="0" max="100" value="${m.hp}" data-k="hpn">%</span>
      ${onField ? statusSel : ''}</div>
    ${onField ? `<div class="line boosts">${BOOSTS.map(b => `<label>${BOOST_LABEL[b]}<input type="number" class="mini" min="-6" max="6" value="${m.boosts[b] || 0}" data-k="boost" data-b="${b}"></label>`).join('')}</div>` : ''}
    <div class="line">
      ${onField ? '' : statusSel}
      <label class="checkbox"><input type="checkbox" data-k="fainted" ${m.fainted ? 'checked' : ''}>Fainted</label>
      ${summ.canMega || (closed && fmt().mega) ? `<label class="checkbox"><input type="checkbox" data-k="mega" ${m.mega ? 'checked' : ''}>Mega Evolved</label>` : ''}
      ${fmt().tera ? `<label class="checkbox"><input type="checkbox" data-k="tera" ${m.tera ? 'checked' : ''}>Terastallized</label>` : ''}
      ${onField ? `<label class="checkbox" title="Protect / Detect used last turn"><input type="checkbox" data-k="protectedLastTurn" ${m.protectedLastTurn ? 'checked' : ''}>Protected last turn</label>`
        : monFlag(m, 'itemConsumed', 'Item used', ITEM_USED) + revivalFlag(side, m, summ)}
    </div>
    ${m.slot === 0 || m.slot === 1 ? fxEditor(side, m, summ) : ""}
    ${closed ? `<div class="line"><span class="muted">Revealed:</span>
      <input placeholder="item" value="${esc(m.known.item)}" data-k="kitem" style="width:110px">
      <input placeholder="ability" value="${esc(m.known.ability)}" data-k="kability" style="width:110px">
      <input placeholder="moves, comma separated" value="${esc(m.known.moves.join(', '))}" data-k="kmoves" style="flex:1;min-width:150px"></div>` : ''}
  </div>`;
}

const ITEM_USED = 'Its held item was used up, knocked off or stolen';
const monFlag = (m, k, label, title) => `<label class="checkbox" title="${title}"><input type="checkbox" data-k="${k}" ${m[k] ? 'checked' : ''}>${label}</label>`;
/** Revival Blessing works once a game, so the Pokémon that has it gets a box for "already used". */
const revivalFlag = (side, m, summ) => (m.revivalUsed || [...(summ.moves || []), ...(side === 'opp' && S.sheets === 'closed' ? m.known.moves || [] : [])].includes('Revival Blessing')
  ? monFlag(m, 'revivalUsed', 'Revival Blessing used', 'It works once a game') : '');
/** What the closed Effects drawer says is set inside it. */
function fxSummary(m) {
  const n = fxCount(m.fx);
  const on = [m.itemConsumed && 'item used up', m.notFirstTurn && 'out 1+ turns', m.revivalUsed && 'revival used', n && `${n} active`].filter(Boolean);
  return `Effects${on.map(x => `<span class="fx-badge">${x}</span>`).join('')}`;
}

function fxEditor(side, m, summ) {
  const fx = m.fx || (m.fx = { ...FX_DEFAULTS });
  const known = side === 'opp' && S.sheets === 'closed' ? [...new Set([...(m.known.moves || []), ...(summ.moves || [])])] : (summ.moves || []);
  const moveSel = (k, v) => `<select data-fx="${k}"><option value="">—</option>${known.map(mv => `<option ${mv === v ? 'selected' : ''}>${esc(mv)}</option>`).join('')}</select>`;
  const num = (k, v, min, max) => `<input type="number" class="mini" min="${min}" max="${max}" value="${v}" data-fx="${k}">`;
  const chk = (k, label, title = '') => `<label class="checkbox" title="${esc(title)}"><input type="checkbox" data-fx="${k}" ${fx[k] ? 'checked' : ''}>${label}</label>`;
  return `<details class="fx" ${m.showFx ? 'open' : ''} data-fxtoggle><summary>${fxSummary(m)}</summary><div class="fx-grid">
    ${monFlag(m, 'itemConsumed', 'Item used up', ITEM_USED)}${monFlag(m, 'notFirstTurn', 'Out 1+ turns', 'Fake Out / First Impression no longer work')}${revivalFlag(side, m, summ)}
    <label title="Locked into this move">Encore ${moveSel('encoreMove', fx.encoreMove)} ${num('encoreTurns', fx.encoreTurns, 1, 4)} turns</label>
    <label title="Substitute HP as % of max HP; a fresh one is 25">Substitute ${num('subHp', fx.subHp, 0, 25)}% HP</label>
    <label title="Perish count last shown; 1 = faints at the end of this turn">Perish count <select data-fx="perish">${[0, 3, 2, 1].map(v => `<option value="${v}" ${fx.perish === v ? 'selected' : ''}>${v || '—'}</option>`).join('')}</select></label>
    <label>Taunt ${num('taunt', fx.taunt, 0, 4)} turns left</label>
    <label>Disabled ${moveSel('disabledMove', fx.disabledMove)} ${num('disabledTurns', fx.disabledTurns, 1, 4)} turns</label>
    <label title="Halfway through a two-turn move (Solar Beam, Meteor Beam, Electro Shot...)">Charging ${moveSel('chargingMove', fx.chargingMove)} at <select data-fx="chargingTarget"><option value="1" ${fx.chargingTarget == 1 ? 'selected' : ''}>foe left</option><option value="2" ${fx.chargingTarget == 2 ? 'selected' : ''}>foe right</option></select></label>
    ${chk('confused', 'Confused')}${chk('leechSeeded', 'Leech Seeded')}${chk('saltCured', 'Salt Cured')}
    ${chk('drowsy', 'Drowsy (Yawn)', 'Falls asleep at the end of this turn')}${chk('throatChopped', 'Throat Chopped', "Can't use sound moves this turn")}${chk('recharging', 'Must recharge')}
  </div></details>`;
}

function sideConds(side, s) {
  const c = (k, l) => `<label>${l} <input type="number" class="mini" min="0" max="8" value="${s[k] || 0}" data-cond="${k}" data-side="${side}"></label>`;
  return `<div class="conds">${c('tailwind', 'Tailwind')}${c('reflect', 'Reflect')}${c('lightScreen', 'Light Screen')}${c('auroraVeil', 'Aurora Veil')}<span>(turns left)</span></div>`;
}

function renderSide(side) {
  const s = S.board[side];
  const actives = [0, 1].map(slot => s.mons.findIndex(m => m.slot === slot));
  const benchIdx = s.mons.map((m, i) => i).filter(i => !actives.includes(i) && (side === 'opp' || s.mons[i].brought !== false));
  const hidden = s.mons.map((m, i) => i).filter(i => side === 'mine' && s.mons[i].brought === false && !actives.includes(i));
  return `<div class="side ${side === 'mine' ? 'me' : 'opp'}">
    <div class="side-head"><span class="title">${side === 'mine' ? 'Your side' : "Opponent's side"}</span>${sideConds(side, s)}</div>
    <div class="actives">${actives.map((i, slot) => i >= 0 ? monCard(side, s.mons[i], i) : `<div class="mon muted">Empty ${slot ? 'right' : 'left'} slot — set a Pokémon's position to fill it.</div>`).join('')}</div>
    <div class="bench">${benchIdx.map(i => monCard(side, s.mons[i], i)).join('')}</div>
    ${hidden.length ? `<details><summary>Not brought (${hidden.length})</summary><div class="bench">${hidden.map(i => monCard(side, s.mons[i], i)).join('')}</div></details>` : ''}
  </div>`;
}

function renderBoard() {
  const b = S.board;
  $('#turn').value = b.turn;
  $('#lead-turn').checked = b.leadTurn;
  const sel = (k, opts, v) => `<select data-field="${k}">${opts.map(([x, l]) => `<option value="${x}" ${x === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const num = (k, v) => `<input type="number" class="mini" min="0" max="8" value="${v || 0}" data-field="${k}">`;
  $('#board').innerHTML = `<div class="board">
    ${renderSide('opp')}
    <div class="field-panel">
      <span>Weather ${sel('weather', WEATHERS, b.field.weather)} ${num('weatherTurns', b.field.weatherTurns)} turns</span>
      <span>Terrain ${sel('terrain', TERRAINS, b.field.terrain)} ${num('terrainTurns', b.field.terrainTurns)} turns</span>
      <span>Trick Room ${num('trickRoom', b.field.trickRoom)} turns left</span>
      <span>Gravity ${num('gravity', b.field.gravity)}</span>
    </div>
    ${renderSide('mine')}
  </div>`;
  bindBoard();
  refreshReport();
  Points.render();
}

function bindBoard() {
  const root = $('#board');
  if (!root.dataset.reportBound) {
    root.dataset.reportBound = '1';
    root.addEventListener('change', () => refreshReport());
    root.addEventListener('input', e => { if (e.target.type === 'range') refreshReport(); });
    $('#report-wrap').addEventListener('toggle', () => refreshReport());
    $('#lead-turn').addEventListener('change', () => refreshReport());
  }
  $$('.mon', root).forEach(card => {
    const side = card.dataset.side, i = Number(card.dataset.i);
    const m = S.board[side].mons[i];
    $$('[data-k]', card).forEach(inp => {
      const k = inp.dataset.k;
      inp.addEventListener(inp.type === 'range' ? 'input' : 'change', () => {
        if (k === 'pos') return setPosition(side, i, inp.value);
        if (k === 'hp' || k === 'hpn') {
          m.hp = Math.max(0, Math.min(100, Number(inp.value) || 0));
          $$('[data-k=hp],[data-k=hpn]', card).forEach(x => { if (x !== inp) x.value = m.hp; });
          $('[data-k=hp]', card).style.accentColor = hpColor(m.hp);
          if (m.hp === 0) { m.fainted = true; renderBoard(); }
          return;
        }
        if (k === 'status') m.status = inp.value;
        else if (k === 'boost') m.boosts[inp.dataset.b] = Math.max(-6, Math.min(6, Number(inp.value) || 0));
        else if (k === 'kitem') m.known.item = inp.value.trim();
        else if (k === 'kability') m.known.ability = inp.value.trim();
        else if (k === 'kmoves') m.known.moves = inp.value.split(',').map(x => x.trim()).filter(Boolean);
        else {
          m[k] = inp.checked;
          if (k === 'fainted') { if (m.fainted) m.hp = 0; else if (!m.hp) m.hp = 100; renderBoard(); }
          if (k === 'mega') renderBoard();
          const summary = $('.fx summary', card);
          if (summary) summary.innerHTML = fxSummary(m);
        }
      });
    });
  });
  $$('.mon', root).forEach(card => {
    const m = S.board[card.dataset.side].mons[Number(card.dataset.i)];
    const det = $('[data-fxtoggle]', card);
    if (det) det.addEventListener('toggle', () => { m.showFx = det.open; });
    $$('[data-fx]', card).forEach(inp => inp.addEventListener('change', () => {
      const k = inp.dataset.fx;
      m.fx[k] = inp.type === 'checkbox' ? inp.checked : (inp.type === 'number' || ['perish', 'chargingTarget'].includes(k)) ? Number(inp.value) || 0 : inp.value;
      const summary = $('.fx summary', card);
      if (summary) summary.innerHTML = fxSummary(m);
    }));
  });
  $$('[data-cond]', root).forEach(inp => inp.addEventListener('change', () => { S.board[inp.dataset.side][inp.dataset.cond] = Number(inp.value) || 0; }));
  $$('[data-field]', root).forEach(inp => inp.addEventListener('change', () => {
    const k = inp.dataset.field;
    S.board.field[k] = inp.tagName === 'SELECT' ? inp.value : Number(inp.value) || 0;
  }));
}

/** What switching out resets: stat changes, Protect's counter, a choice lock. */
function switchedOut(m) {
  m.boosts = {};
  m.protectedLastTurn = false;
  delete m.lockedMove;
}

function setPosition(side, i, pos) {
  const mons = S.board[side].mons;
  const m = mons[i];
  if (pos === 'L' || pos === 'R') {
    const slot = pos === 'L' ? 0 : 1;
    const prev = mons.find(x => x.slot === slot && x !== m);
    if (prev) { prev.slot = m.slot ?? null; if (prev.slot === null) switchedOut(prev); }
    m.slot = slot;
    m.brought = true;
    m.notFirstTurn = false;
  } else if (pos === 'B') {
    if (m.slot !== null && m.slot !== undefined) switchedOut(m);
    m.slot = null;
    delete m.lockedMove;
    m.brought = side === 'mine' ? true : undefined;
  } else {
    m.slot = null;
    m.brought = false;
  }
  if (S.board.turn === 1) S.board.leads = { mine: actives(S.board.mine.mons), opp: actives(S.board.opp.mons) };
  renderBoard();
}

/* Board shortcuts: B best move, P play a turn, N next turn, Z back. Not while typing. */
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target.closest && e.target.closest('input, select, textarea, [contenteditable]')) return;
  if ($('#board-card').classList.contains('hidden') || $('#tab-battle').classList.contains('hidden')) return;
  const id = { b: 'best-move', p: 'play-turn', n: 'next-turn', z: 'board-back' }[e.key.toLowerCase()];
  const btn = id && $('#' + id);
  if (!btn || btn.disabled || btn.classList.contains('hidden')) return;
  e.preventDefault();
  btn.click();
});

/* ---------------- analysis board: play a turn ---------------- */

const boardKey = () => JSON.stringify(engineBoard());
const optLabel = o => o.labels.join(' / ');

/** Open the play-a-turn panel: both sides' legal plays, with the engine's pick and predicted reply first. */
async function openPlayPanel() {
  const box = $('#play-panel');
  box.classList.remove('hidden');
  box.innerHTML = '<p class="muted small">Listing the plays…</p>';
  let opts;
  try { opts = await api('/api/turn-options', { board: engineBoard() }); } catch (e) { box.innerHTML = `<p class="error small">${esc(e.message)}</p>`; return; }
  const last = S.lastPlays && S.lastPlays.key === boardKey() ? S.lastPlays : null;
  const pickIdx = (list, labels) => (labels ? Math.max(0, list.findIndex(o => optLabel(o) === labels.join(' / '))) : 0);
  const select = (id, list, sel) => `<select id="${id}" class="play-select">${list.map((o, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${esc(optLabel(o))}</option>`).join('')}</select>`;
  S.play = { opts, seed: 1, switches: [], oppPick: null, grading: null };
  box.innerHTML = `<div class="play-grid">
      <label>Your play ${select('play-mine', opts.mine, pickIdx(opts.mine, last?.mine))}</label>
      <label>Their reply ${select('play-opp', opts.opp, pickIdx(opts.opp, last?.opp)).replace('>', `><option value="engine" ${S.practice ? 'selected' : ''}>Engine picks (hidden until played)</option>`)}</label>
    </div>
    <div class="row"><button class="primary" id="play-go">Play this turn</button>
      <label class="checkbox" title="The engine ranks this board as you play and grades your play, like the game review"><input type="checkbox" id="play-coach" ${S.coach ? 'checked' : ''}> Grade my play</label>
      <span class="muted small">${last ? 'Preselected: the engine’s pick and its likeliest reply. ' : 'Run “Find best move” first to preselect the engine’s pick. '}${S.sheets === 'closed' ? 'Their sets are the likeliest from usage stats.' : ''}</span></div>
    <div id="play-out"></div>`;
  $('#play-opp').addEventListener('change', e => { S.practice = e.target.value === 'engine'; });
  $('#play-coach').addEventListener('change', e => { S.coach = e.target.checked; localStorage.setItem('vgc.coach', S.coach ? '1' : ''); });
  $('#play-go').addEventListener('click', () => { S.play.seed = 1; S.play.switches = []; S.play.oppPick = null; S.play.grading = null; runPlay(); });
}

/**
 * Practice mode: the opponent's reply, drawn from a model of their play. The Rust build's model of how
 * people play when it's there (fast, human-like), else Stockvish's search (its mix of replies).
 */
async function engineReply(P) {
  const plays = [];
  let source = '';
  if (useRust() && (S.rustOps || []).includes('policy')) {
    try {
      const pos = await api('/api/engine-position', { board: engineBoard() });
      const res = await askRust({ log: pos.log, request: pos.request, sheets: pos.sheets, teams: pos.teams, op: 'policy', who: 'opp', id: Date.now(), top: 30 }, 1);
      for (const [, p, words] of res.policy || []) {
        const labels = pos.wordsOpp[actionWords(words || '')];
        if (labels) plays.push({ labels, p });
      }
      source = 'Stockvish Dragonite’s model of how people play';
    } catch { /* fall back to the search */ }
  }
  if (!plays.length) {
    const r = await runJob('/api/jobs/move', { board: engineBoard(), quality: 'fast', policy: await humanPolicy() }, $('#move-progress'), $('#play-go'));
    for (const o of r.opponent || []) plays.push({ labels: o.labels, p: o.prob });
    source = 'the built-in search (its mix of replies)';
  }
  const options = plays.map(x => ({ ...x, i: P.opts.opp.findIndex(o => optLabel(o) === x.labels.join(' / ')) })).filter(x => x.i >= 0);
  if (!options.length) return { i: 0, p: null, source: 'the first legal play (the model had none that matched)' };
  const total = options.reduce((a, x) => a + x.p, 0);
  let roll = Math.random() * total;
  const pick = options.find(x => (roll -= x.p) <= 0) || options[options.length - 1];
  return { i: pick.i, p: Math.round(pick.p / total * 1000) / 10, source };
}

async function runPlay() {
  const P = S.play;
  const hidden = $('#play-opp').value === 'engine';
  const out = $('#play-out');
  // Coach: rank this board (before the turn) while the turn is played; the grade comes after.
  const mine = P.opts.mine[Number($('#play-mine').value)];
  if ($('#play-coach')?.checked && !P.grading) P.grading = rankBoard($('#play-go'), l => l.join(' / ') === optLabel(mine)).catch(() => null);
  if (hidden && !P.oppPick) {
    out.innerHTML = '<p class="muted small">The engine is choosing its reply…</p>';
    try { P.oppPick = await engineReply(P); } catch (e) { out.innerHTML = `<p class="error small">${esc(e.message)}</p>`; return; }
  }
  const opp = P.opts.opp[hidden ? P.oppPick.i : Number($('#play-opp').value)];
  out.innerHTML = '<p class="muted small">Playing…</p>';
  let r;
  try { r = await api('/api/play-turn', { board: engineBoard(), mine: mine.choice, opp: opp.choice, seed: P.seed, switches: P.switches }); } catch (e) { out.innerHTML = `<p class="error small">${esc(e.message)}</p>`; return; }
  const events = `<ul class="play-log">${r.events.map(e => `<li class="${/^\s/.test(e) ? 'sub' : ''}">${esc(e.trim())}</li>`).join('')}</ul>`;
  if (r.pending) {
    const sug = r.pending.suggested || {};
    if (hidden && r.pending.opp && !r.pending.mine) {
      // Practice: only they have to pick, and the engine does it.
      P.switches = [...P.switches.slice(0, r.pending.stage), { opp: sug.opp }];
      return runPlay();
    }
    const pk = (side, list) => !list ? '' : hidden && side === 'opp'
      ? `<input type="hidden" data-switch="opp" value="${esc(sug.opp || list[0].choice)}"><span class="muted">they choose theirs in secret</span>`
      : `<label>${side === 'mine' ? 'You' : 'They'} ${r.pending.revive?.[side] ? 'bring back' : 'send in'} <select data-switch="${side}">${list.map(o => `<option value="${esc(o.choice)}" ${o.choice === sug[side] ? 'selected' : ''}>${esc(o.labels.join(', ') || 'nothing')}</option>`).join('')}</select></label>`;
    out.innerHTML = `${events}<div class="notice small"><b>${r.pending.endOfTurn ? 'Replace the fainted Pokémon' : r.pending.revive ? 'Revival Blessing' : 'Switch in the middle of the turn'}:</b>
      ${pk('mine', r.pending.mine)} ${pk('opp', r.pending.opp)} <button class="small primary" id="play-switch">Continue</button></div>`;
    $('#play-switch').addEventListener('click', () => {
      P.switches = [...P.switches.slice(0, r.pending.stage), { mine: $('[data-switch=mine]', out)?.value, opp: $('[data-switch=opp]', out)?.value }];
      runPlay();
    });
    return;
  }
  // The turn is complete: the board moves on (the old one is kept for Back).
  const grade = P.grading ? await coachGrade(await P.grading, mine, (S.board.turn || 1) === 1).catch(() => null) : null;
  (S.boardHistory ||= []).push(JSON.stringify(S.board));
  applyEngineBoard(r.board);
  const result = r.winner ? `<p class="recommend">${r.winner === 'mine' ? 'You win.' : r.winner === 'opp' ? 'They win.' : 'Draw.'}</p>` : '';
  const reveal = hidden ? `<p class="muted small">The engine played ${esc(optLabel(opp))}${P.oppPick.p != null ? ` (${P.oppPick.p}% likely)` : ''}, drawn from ${P.oppPick.source}.</p>` : '';
  $('#play-panel').innerHTML = `<h3>Turn ${r.board.turn - 1}: ${esc(optLabel(mine))} <span class="muted">vs</span> ${esc(optLabel(opp))}${hidden ? ' <span class="tag la">engine</span>' : ''}</h3>${grade || ''}${reveal}${result}${events}
    <div class="row"><button class="small" id="play-reroll" title="Undo this turn and play it again with other random rolls (damage, accuracy, speed ties, crits)">Same plays, other luck</button>
      <button class="small" id="play-next">Play the next turn</button>
      <span class="muted small">The board above is now after turn ${r.board.turn - 1}. Back undoes it.</span></div>`;
  $('#play-reroll').addEventListener('click', async () => {
    boardBack();
    const seed = P.seed + 1;
    await openPlayPanel();
    $('#play-mine').value = String(P.opts.mine.indexOf(mine));
    $('#play-opp').value = hidden ? 'engine' : String(P.opts.opp.indexOf(opp));
    S.play.seed = seed;
    if (hidden) S.play.oppPick = P.oppPick;
    S.play.grading = P.grading;
    runPlay();
  });
  $('#play-next').addEventListener('click', openPlayPanel);
}

/** Grade the play just made against the engine's ranking of the board before it, and keep a running accuracy. */
async function coachGrade(ranking, mine, opening) {
  if (!ranking?.rows?.length) return '<p class="muted small">No grade: the engine couldn\'t rank this board.</p>';
  const rows = ranking.rows;
  const rank = rows.findIndex(x => x.labels.join(' / ') === optLabel(mine));
  if (rank < 0) return `<p class="muted small">No grade: ${ranking.engine === DRAGONITE ? DRAGONITE : `the ${BUILT_IN}`} didn't rank this play. Its pick: ${esc(rows[0].labels.join(' / '))}.</p>`;
  const { grade, cost, credit } = await api('/api/grade', { engine: ranking.engine === DRAGONITE ? 'rust' : 'ts', plays: rows.map(x => ({ labels: x.labels, score: x.value, mix: x.mix, human: x.human })), mine: rank, opening });
  (S.coachTally ||= []).push(credit);
  const acc = Math.round(S.coachTally.reduce((a, b) => a + b, 0) / S.coachTally.length * 100);
  return `<p class="coach">${gradeBadge(grade)}
    ${rank === 0 ? 'The engine’s pick.' : `−${cost} ${esc(ranking.unit)} against the engine’s pick, <b>${esc(rows[0].labels.join(' / '))}</b> (#${rank + 1} of ${rows.length}).`}
    <span class="muted small">Accuracy so far: ${acc}% over ${S.coachTally.length} turn${S.coachTally.length > 1 ? 's' : ''} (${esc(ranking.engine)}).</span></p>`;
}

/** A Pokémon as an engine's board has it (`x`), as one of the page's. */
function pageMon(old, x) {
  const fx = { ...FX_DEFAULTS };
  if (x.encore) { fx.encoreMove = x.encore.move; fx.encoreTurns = x.encore.turns; }
  if (x.substituteHp) fx.subHp = x.substituteHp;
  if (x.perishCount) fx.perish = x.perishCount;
  if (x.taunted) fx.taunt = typeof x.taunted === 'number' ? x.taunted : 3;
  if (x.disabled) { fx.disabledMove = x.disabled.move; fx.disabledTurns = x.disabled.turns; }
  if (x.charging) { fx.chargingMove = x.charging.move; fx.chargingTarget = x.charging.target || 1; }
  for (const k of ['confused', 'leechSeeded', 'saltCured', 'drowsy', 'throatChopped', 'recharging']) fx[k] = !!x[k];
  const m = {
    ...old, hp: x.hp, status: x.status || '', boosts: x.boosts || {}, fainted: !!x.fainted, slot: x.slot ?? null, brought: x.brought,
    itemConsumed: !!x.itemConsumed, revivalUsed: !!x.revivalUsed, mega: !!x.mega, tera: !!x.tera, protectedLastTurn: !!x.protectedLastTurn, notFirstTurn: !!x.notFirstTurn,
    fx, showFx: fxCount(fx) > 0,
    known: x.known ? { moves: x.known.moves || [], item: x.known.item || '', ability: x.known.ability || '' } : old.known,
  };
  if (x.lockedMove) m.lockedMove = x.lockedMove; else delete m.lockedMove;
  return m;
}
/** Put a board from the engine (play-turn) onto the page. */
function applyEngineBoard(e) {
  const b = S.board;
  const side = key => {
    const s = b[key], es = e[key];
    for (const k of ['tailwind', 'reflect', 'lightScreen', 'auroraVeil']) s[k] = es[k] || 0;
    s.mons = s.mons.map((old, i) => pageMon(old, es.mons[i]));
  };
  side('mine');
  side('opp');
  b.field = { ...b.field, ...e.field };
  b.turn = e.turn;
  b.leadTurn = false;
  delete b.fromReplay;
  renderBoard();
  $('#board-back').classList.remove('hidden');
}

function boardBack() {
  const prev = S.boardHistory?.pop();
  if (!prev) return;
  S.coachTally?.pop();
  S.board = JSON.parse(prev);
  renderBoard();
  $('#board-back').classList.toggle('hidden', !S.boardHistory.length);
  $('#play-panel').classList.add('hidden');
}

function nextTurn() {
  const b = S.board;
  if (!b) return;
  b.turn += 1;
  b.leadTurn = false;
  const dec = v => Math.max(0, (v || 0) - 1);
  for (const side of ['mine', 'opp']) {
    const s = b[side];
    for (const k of ['tailwind', 'reflect', 'lightScreen', 'auroraVeil']) s[k] = dec(s[k]);
    for (const m of s.mons) {
      const active = m.slot !== null && m.slot !== undefined;
      if (active) m.notFirstTurn = true;
      m.protectedLastTurn = false;
      const fx = m.fx || (m.fx = { ...FX_DEFAULTS });
      if (!active) { Object.assign(fx, { ...FX_DEFAULTS }); continue; } // effects end on switching out
      if (fx.encoreMove) { fx.encoreTurns -= 1; if (fx.encoreTurns <= 0) { fx.encoreMove = ''; fx.encoreTurns = 3; } }
      if (fx.taunt) fx.taunt -= 1;
      if (fx.disabledMove) { fx.disabledTurns -= 1; if (fx.disabledTurns <= 0) { fx.disabledMove = ''; fx.disabledTurns = 4; } }
      if (fx.perish) { fx.perish -= 1; if (fx.perish <= 0) { fx.perish = 0; m.fainted = true; m.hp = 0; } }
      if (fx.drowsy) { fx.drowsy = false; if (!m.status) m.status = 'slp'; }
      fx.throatChopped = false; fx.chargingMove = ''; fx.recharging = false;
    }
  }
  for (const k of ['trickRoom', 'gravity']) b.field[k] = dec(b.field[k]);
  if (b.field.weather) { b.field.weatherTurns = dec(b.field.weatherTurns); if (!b.field.weatherTurns && !['desolateland', 'primordialsea', 'deltastream'].includes(b.field.weather)) b.field.weather = ''; }
  if (b.field.terrain) { b.field.terrainTurns = dec(b.field.terrainTurns); if (!b.field.terrainTurns) b.field.terrain = ''; }
  renderBoard();
}

function engineBoard() {
  const b = S.board;
  const side = (key, team) => ({
    tailwind: b[key].tailwind, reflect: b[key].reflect, lightScreen: b[key].lightScreen, auroraVeil: b[key].auroraVeil,
    mons: b[key].mons.map(m => {
      const out = {
        species: m.species, hp: m.fainted ? 0 : m.hp, status: m.status, boosts: m.boosts, fainted: m.fainted || m.hp <= 0,
        slot: m.slot, brought: m.brought, itemConsumed: m.itemConsumed, ...(m.revivalUsed ? { revivalUsed: true } : {}), mega: m.mega, tera: m.tera,
        protectedLastTurn: m.protectedLastTurn, notFirstTurn: m.notFirstTurn,
      };
      const fx = m.fx || {};
      if (fx.encoreMove) out.encore = { move: fx.encoreMove, turns: fx.encoreTurns || 3 };
      if (fx.subHp > 0) out.substituteHp = fx.subHp;
      if (fx.perish > 0) out.perishCount = fx.perish;
      if (fx.taunt > 0) out.taunted = fx.taunt;
      if (fx.disabledMove) out.disabled = { move: fx.disabledMove, turns: fx.disabledTurns || 4 };
      if (fx.chargingMove) out.charging = { move: fx.chargingMove, target: fx.chargingTarget || 1 };
      for (const k of ['confused', 'leechSeeded', 'saltCured', 'drowsy', 'throatChopped', 'recharging']) if (fx[k]) out[k] = true;
      if (m.lockedMove) out.lockedMove = m.lockedMove;
      if (key === 'mine' || S.sheets === 'open') out.set = team[m.idx];
      else out.known = { item: m.known.item || undefined, ability: m.known.ability || undefined, moves: m.known.moves };
      return out;
    }),
  });
  return { formatId: S.format, sheets: S.sheets, leadTurn: b.leadTurn, turn: b.turn, field: b.field, mine: side('mine', S.my.team), opp: side('opp', S.opp.team) };
}

// ---- Live damage & speed panel ----
let reportSeq = 0;
const refreshReport = debounce(async () => {
  if (!S.board || !$('#report-wrap').open) return;
  const seq = ++reportSeq;
  $('#report-status').textContent = 'updating…';
  try {
    const r = await api('/api/report', { board: engineBoard(), crit: !!S.reportCrit });
    if (seq !== reportSeq) return;
    S.lastReport = { board: JSON.stringify(engineBoard()), crit: !!S.reportCrit, report: r };
    $('#board-report').innerHTML = renderReport(r);
    $('#report-crit')?.addEventListener('change', e => { S.reportCrit = e.target.checked; refreshReport(); });
    $('#report-status').textContent = '';
  } catch (e) {
    if (seq !== reportSeq) return;
    $('#report-status').textContent = '— ' + e.message;
  }
}, 300);

function renderReport(r) {
  const sideName = s => s === 0 ? 'me' : 'opp';
  const speedRows = r.speed.map((e, i) => `<tr class="${sideName(e.side)}"><td class="num">${i + 1}</td><td class="nowrap"><span class="dot ${sideName(e.side)}"></span>${esc(e.species)}</td>
    <td class="num">${e.speed}</td>
    <td class="small">${[e.megaSpeed ? `Mega: ${e.megaSpeed}` : '', e.maxSpeed ? `up to ${e.maxSpeed}` : '', ...e.priority.map(p => `${esc(p.move)} ${p.priority > 0 ? '+' : ''}${p.priority}`)].filter(Boolean).join(' · ')}</td></tr>`).join('');
  const groups = new Map();
  for (const c of r.calcs) {
    const key = `${c.attackerSide}|${c.attacker}|${c.variant}`;
    if (!groups.has(key)) groups.set(key, { side: c.attackerSide, attacker: c.attacker, variant: c.variant, defs: [] });
    groups.get(key).defs.push(c);
  }
  const cell = (l, hp) => {
    if (!l) return '<td class="muted">—</td>';
    if (!l.effectiveness && !l.max) return '<td class="muted">immune</td>';
    const ko = l.ko >= 100 ? '<span class="ko sure">KO</span>' : l.ko > 0 ? `<span class="ko">${l.ko}% KO</span>` : '';
    const eff = l.effectiveness >= 2 ? `<span class="eff se">×${l.effectiveness}</span>` : l.effectiveness > 0 && l.effectiveness < 1 ? `<span class="eff nve">×${l.effectiveness}</span>` : '';
    return `<td class="dmg ${l.ko >= 100 ? 'kill' : l.ko > 0 ? 'maybe' : ''}"><span class="range" style="--w:${Math.min(100, (l.max / Math.max(1, hp)) * 100)}%" title="${l.min}–${l.max}% of max HP; the bar is against current HP">${l.min}–${l.max}%</span> ${ko}${eff}${l.note ? `<span class="muted small"> ${esc(l.note)}</span>` : ''}</td>`;
  };
  const blocks = [...groups.values()].map(g => {
    const moves = [...new Set(g.defs.flatMap(d => d.lines.map(l => l.move)))];
    const tag = g.variant === 'mega' ? '<span class="tag">if Mega</span>' : g.variant === 'tera' ? '<span class="tag">if Tera</span>' : '';
    return `<div class="calc-block ${sideName(g.side)}"><div class="calc-head"><span class="dot ${sideName(g.side)}"></span><b>${esc(g.attacker)}</b> ${tag}</div>
      <table><tr><th></th>${g.defs.map(d => `<th>→ ${esc(d.defender)} <span class="muted small">${d.defenderHp}%</span></th>`).join('')}</tr>
      ${moves.map(mv => `<tr><td class="small">${esc(mv)}${g.defs[0].lines.find(l => l.move === mv)?.spread ? ' <span class="muted">(spread)</span>' : ''}</td>${g.defs.map(d => cell(d.lines.find(l => l.move === mv), d.defenderHp)).join('')}</tr>`).join('')}
      </table></div>`;
  });
  const hitCell = h => {
    if (!h) return '<td class="muted">—</td>';
    if (!h.effectiveness && !h.max) return '<td class="muted">immune</td>';
    const ko = h.ko >= 100 ? '<span class="ko sure">KO</span>' : h.ko > 0 ? `<span class="ko">${h.ko}% KO</span>` : '';
    return `<td class="dmg ${h.ko >= 100 ? 'kill' : h.ko > 0 ? 'maybe' : ''}"><div class="muted small">${esc(h.move)}</div>${h.min}–${h.max}% ${ko}</td>`;
  };
  const switchBlock = side => {
    const rows = (r.switchIns || []).filter(x => x.side === side);
    if (!rows.length) return '';
    const attackers = [...new Set(rows.flatMap(x => x.hits.map(h => h.attacker)))];
    const title = side === 0 ? 'If you switch in…' : `If they switch in…${S.sheets === 'closed' ? ' <span class="muted small">(their likely back Pokémon)</span>' : ''}`;
    return `<div class="calc-block ${sideName(side)}"><div class="calc-head"><span class="dot ${sideName(side)}"></span><b>${title}</b></div>
      <table><tr><th></th>${attackers.map(a => `<th>${esc(a)}'s best hit</th>`).join('')}</tr>
      ${rows.map(x => `<tr><td class="small nowrap">${esc(x.species)}${x.hp < 100 ? ` <span class="muted">${x.hp}%</span>` : ''}${x.intimidate ? '<div class="muted">after its Intimidate</div>' : ''}</td>${attackers.map(a => hitCell(x.hits.find(h => h.attacker === a))).join('')}</tr>`).join('')}
      </table></div>`;
  };
  const switches = switchBlock(0) + switchBlock(1);
  return `<div class="report-grid">
    <div><h3>Speed order${r.trickRoom ? ' <span class="tag">Trick Room: slowest first</span>' : ''}</h3>
      <table class="speed">${speedRows}</table>
      ${r.notes.map(n => `<p class="muted small">ℹ ${esc(n)}</p>`).join('')}
      ${r.assumed.length ? `<p class="muted small">Assumed: ${r.assumed.map(a => `${esc(a.species)} @ ${esc(a.item || 'no item')} (${esc(a.nature)}, ${a.spe} Spe)`).join('; ')}</p>` : ''}
    </div>
    <div><h3>Damage <span class="muted small">(after current boosts, field and effects; ${S.reportCrit ? 'every hit a critical hit' : 'no crits'})</span>
      <label class="small crit-toggle"><input type="checkbox" id="report-crit"${S.reportCrit ? ' checked' : ''}> Crits</label></h3>
      <div class="calc-blocks">${blocks.join('') || '<p class="muted">No damaging moves on the field</p>'}</div>
      ${switches ? `<h3>Switch-ins <span class="muted small">(the strongest hit each benched Pokémon would take from each attacker on the field)</span></h3><div class="calc-blocks">${switches}</div>` : ''}
    </div>
  </div>`;
}

/** If the board came from a replay turn, show what was actually played and where it ranks. */
/** Does an engine label ("Charizard-Mega-Y: Mega Evolve + Heat Wave (spread)") describe a replay action? */
function labelMatchesAction(label, x) {
  const [who, ...rest] = label.split(': ');
  if (!samePokemon(who, x.species)) return false;
  const what = rest.join(': ');
  if (x.kind === 'switch') return what.startsWith('switch to ') && samePokemon(what.slice(10), x.switchTo);
  const m = /^(Mega Evolve \+ )?(Terastallize \+ )?(.+?)(?: → (?:ally )?(.+)| \(spread\))?$/.exec(what);
  if (!m || toID(m[3]) !== toID(x.move) || !!m[1] !== !!x.mega || !!m[2] !== !!x.tera) return false;
  return !m[4] || !x.targetSpecies || x.unsure || samePokemon(m[4], x.targetSpecies);
}
const playedBy = (labels, actions) => actions.every(x => labels.some(l => labelMatchesAction(l, x)));

function replayCompare(r) {
  const rp = S.board && S.board.fromReplay;
  if (!rp || rp.turn !== S.board.turn || !rp.actions.length) return '';
  const text = rp.actions.map(actionText);
  const rank = r.best.findIndex(a => playedBy(a.labels, rp.actions));
  return `<p class="replay-compare">In the replay, ${esc(rp.player)} played: <b>${text.map(esc).join(' / ')}</b> — ${rank === 0 ? 'the engine agrees ✔' : rank > 0 ? `the engine ranks it #${rank + 1}` : 'not in the engine\'s top list'}</p>`;
}

/**
 * "Why this play": for each action of a recommended play, the numbers behind it, taken from the
 * damage & speed report (no crits). Attacks show damage, KO chance and who moves first; switches show
 * the most the incoming Pokémon takes from the attackers on the field. Returns HTML strings.
 */
async function whyLines(labels) {
  const key = JSON.stringify(engineBoard());
  let rep = S.lastReport && S.lastReport.board === key && !S.lastReport.crit ? S.lastReport.report : null;
  if (!rep) {
    try { rep = await api('/api/report', { board: engineBoard() }); } catch { return []; }
  }
  const sp = (side, species) => rep.speed.find(e => e.side === side && samePokemon(e.species, species));
  const out = [];
  for (const label of labels) {
    const i = label.indexOf(': ');
    const who = label.slice(0, i), what = label.slice(i + 2);
    if (what.startsWith('switch to ')) {
      const into = what.slice(10);
      const s = (rep.switchIns || []).find(x => x.side === 0 && samePokemon(x.species, into));
      if (!s || !s.hits.length) continue;
      const worst = s.hits.reduce((a, h) => (h.max > a.max ? h : a));
      out.push(`<b>${esc(into)}</b> comes in taking at most ${worst.min}–${worst.max}% (${esc(worst.attacker)}'s ${esc(worst.move)})${worst.ko >= 100 ? ' — <span class="ko sure">it can be KOd</span>' : worst.ko > 0 ? ` — ${worst.ko}% KO risk` : ''}${s.intimidate ? ', after its Intimidate' : ''}.`);
      continue;
    }
    const m = /^(Mega Evolve \+ )?(Terastallize \+ )?(.+?)(?: → (ally )?(.+)| \(spread\))?$/.exec(what);
    if (!m || m[4]) continue;
    const [, mega, tera, move, , target] = m;
    const variant = mega ? 'mega' : tera ? 'tera' : '';
    const calcs = rep.calcs.filter(c => c.attackerSide === 0 && c.variant === variant && (variant === 'mega' ? samePokemon(c.attacker, who) || c.attacker.startsWith(who.split('-')[0]) : samePokemon(c.attacker, who)));
    const hits = calcs.filter(c => !target || samePokemon(c.defender, target)).map(c => ({ c, l: c.lines.find(l => l.move === move) })).filter(x => x.l);
    if (!hits.length) continue;
    const me = sp(0, who);
    const parts = hits.map(({ c, l }) => {
      if (!l.effectiveness && !l.max) return `${esc(c.defender)} is immune`;
      const ko = l.ko >= 100 ? ' — <span class="ko sure">KO</span>' : l.ko > 0 ? ` — ${l.ko}% to KO` : '';
      return `${l.min}–${l.max}% to ${esc(c.defender)}${c.defenderHp < 100 ? ` (at ${c.defenderHp}%)` : ''}${ko}`;
    });
    let order = '';
    const pr = me?.priority.find(x => x.move === move);
    if (pr && pr.priority > 0) order = `priority +${pr.priority}`;
    else if (me && target) {
      const them = sp(1, target);
      if (them) {
        const faster = rep.trickRoom ? me.speed < them.speed : me.speed > them.speed;
        order = me.speed === them.speed ? `speed tie with ${esc(target)}` : faster ? `moves before ${esc(target)} (${me.speed} vs ${them.speed}${rep.trickRoom ? ', Trick Room' : ''})` : `moves after ${esc(target)} (${me.speed} vs ${them.speed}${rep.trickRoom ? ', Trick Room' : ''})`;
        if (faster && them.maxSpeed && them.maxSpeed >= me.speed && !rep.trickRoom) order += `, but it could be up to ${them.maxSpeed}`;
      }
    }
    out.push(`<b>${esc(move)}</b>: ${parts.join('; ')}${order ? ` · ${order}` : ''}.`);
  }
  return out;
}

/* ---------------- thinking time ---------------- */

/** The slider's stops, in seconds. */
const THINK = [1, 1.5, 2, 3, 4, 6, 8, 10, 15, 20, 30];
const thinkMs = () => THINK[Number($('#think').value)] * 1000;
/** The built-in search has three depths instead of a clock; the same cutoffs as src/engine/choose.ts. */
const thinkQuality = () => (thinkMs() < 2500 ? 'fast' : thinkMs() < 8000 ? 'normal' : 'deep');
/** A review asks about every turn, so it stops at 10 seconds each. */
const reviewTime = () => ({ quality: thinkQuality(), ms: Math.min(thinkMs(), 10000) });
function renderThink() {
  const text = useRust() ? `${thinkMs() / 1000} s` : { fast: 'Fast', normal: 'Normal', deep: 'Deep' }[thinkQuality()];
  $('#think-out').textContent = text;
  $('#think').setAttribute('aria-valuetext', text.replace(/ s$/, thinkMs() === 1000 ? ' second' : ' seconds'));
  $('#think-field').title = useRust() ? 'How long the engine thinks about each question. Reviews take this long a turn, 10 seconds at most.' : 'How deep the built-in search looks';
}

/* ---------------- the Engine project's simulator (Rust → WebAssembly) ---------------- */

function renderEngineField() {
  $('#engine-field').classList.toggle('hidden', !S.rustAvailable || !fmt()?.champions);
  $('#compare-engines').classList.toggle('hidden', !S.rustAvailable || !fmt()?.champions);
  renderThink();
}
const useRust = () => S.rustAvailable && fmt()?.champions && $('#engine').value !== 'ts';
/** Which Rust engine looks for the best move. All else is Dragonite's: the marks and the fair play check are fitted to its win chances. */
const moveEngine = () => (S.salamence && $('#engine').value === 'salamence' ? 'salamence' : 'rust');
const engineName = id => (id === 'salamence' ? SALAMENCE : DRAGONITE);
/** The engine a game or player review asks for: the engine picker's choice, when it applies to that regulation. */
const reviewEngine = formatId => S.rustAvailable && S.formats.find(f => f.id === formatId)?.champions && $('#engine').value !== 'ts' ? 'rust' : 'ts';

/** Same spelling for "move 1 mega, move 1 2" and "move 1 2 mega" (src/engine/position-log.ts). */
function canonicalChoice(choice, withTargets = true) {
  return choice.split(',').map(part => {
    const t = part.trim().split(/\s+/);
    if (t[0] !== 'move') return t.join(' ');
    const rest = t.slice(2);
    const target = withTargets ? rest.find(x => /^-?\d+$/.test(x)) || '' : '';
    const flags = rest.filter(x => !/^-?\d+$/.test(x)).sort().join('+');
    return ['move', t[1], target, flags].filter(Boolean).join(' ');
  }).join(', ');
}

/** What a joint choice does, in one spelling for both engines (src/engine/position-log.ts actionWords). */
function actionWords(engineLabel) {
  return engineLabel.split(',').map(part => {
    const t = part.trim().split(/\s+/);
    if (t[0] === 'switch') return 'switch ' + toID(t.slice(1).join(''));
    const flags = [];
    let target = '';
    while (t.length > 1 && /^(-?\d+|mega|tera|terastallize)$/i.test(t[t.length - 1])) {
      const x = t.pop().toLowerCase();
      if (/^-?\d+$/.test(x)) target = x; else flags.push(x.startsWith('tera') ? 'tera' : x);
    }
    return [toID(t.join('')), target, ...flags.sort()].filter(Boolean).join(' ');
  }).join(' | ');
}

/** Rust workers by slot: slot 0 answers the main question, slot 1 a second one in parallel (e.g. the opponent's preview); slot 'salamence' is Salamence's. */
const rustSlots = {};
/** One question to a Rust worker; a new question to a busy slot restarts that worker. */
function askRust(msg, slot = 0) {
  let w = rustSlots[slot];
  if (w?.busy) { w.worker.terminate(); w.reject(new Error('Cancelled')); w = rustSlots[slot] = null; }
  if (!w) {
    const worker = new Worker(new URL(slot === 'salamence' ? 'salamence/worker.js' : 'engine/worker.js', document.baseURI));
    w = rustSlots[slot] = { worker, busy: false };
    worker.onmessage = e => { const r = rustSlots[slot]; if (!r || r.worker !== worker || !r.busy) return; r.busy = false; r.resolve(e.data); };
    worker.onerror = e => { const r = rustSlots[slot]; if (r?.worker === worker) rustSlots[slot] = null; worker.terminate(); r?.reject(new Error(e.message || `${engineName(slot)} failed to load.`)); };
  }
  return new Promise((resolve, reject) => {
    Object.assign(w, { busy: true, resolve, reject });
    w.worker.postMessage(msg);
  });
}
/** Stop a slot's worker (a question that ran too long). */
function killRust(slot = 0) {
  const w = rustSlots[slot];
  rustSlots[slot] = null;
  w?.worker.terminate();
  w?.reject?.(new Error('Stopped'));
}

/** The choices whose labels fit, for the engine to rank in any case; none if this build of it can't be asked. */
const playsLike = (pos, fits) => fits && (S.rustOps || []).includes('plays') ? Object.keys(pos.labels).filter(c => fits(pos.labels[c])) : [];
/** What the player of the loaded replay turn did, as a test for a play's labels. */
function replayPlay() {
  const rp = S.board?.fromReplay;
  return rp && rp.turn === S.board.turn && rp.actions.length ? labels => playedBy(labels, rp.actions) : null;
}

/** What answered, for the line under a result: the desktop app's replies name the engine; the browser's don't. */
const rustWhere = r => r.engine === 'native' ? `Rust, native on ${r.threads} thread${r.threads === 1 ? '' : 's'}`
  : r.engine === 'wasm' ? 'Rust, as WebAssembly' : 'Rust, running in this tab as WebAssembly';

const LOOK_MS = 2000;
/**
 * The engine's best move for a position from /api/engine-position, looked at again and again while `left()` ms remain:
 * yields every answer so far. It can't be read in the middle of a search and can't carry one on, so the time goes into
 * looks of about LOOK_MS. Averaged (mergeLooks), they give steadier win chances than one long search
 * (docs/BENCHMARKS.md, "Thinking time"), if each has its own seed; with one seed they would mostly repeat each other.
 * On closed sheets the looks take turns at several guesses at the opponent's sets, and every guess gets its turn, even
 * past the time. A question takes the engine half a second or more, however little it's given. The plays whose labels
 * `fits` says yes to get a value even if its search would leave them out. `who.id` is the engine asked. If Salamence
 * can't be loaded (say, offline before its first use), it becomes Dragonite, and `who.instead` says so.
 */
async function* looksAt(pos, fits, left, who = { id: 'rust' }) {
  const plays = playsLike(pos, fits), looks = [];
  const asks = pos.guesses?.length ? pos.guesses : [{ log: pos.log, request: pos.request, sheets: pos.sheets, teams: pos.teams, spreads: pos.spreads }];
  for (let i = 0, ms = 0; ; i++) {
    if (i % asks.length === 0) {
      const t = left();
      if (i && t < 500) return;
      ms = Math.round(Math.max(500, t / Math.max(1, Math.round(t / LOOK_MS / asks.length)) / asks.length));
    }
    // A quick one first on open sheets, to have something to show.
    const given = i || asks.length > 1 ? ms : 500;
    const ask = () => askRust({ op: 'best', id: Date.now() + i, ...asks[i % asks.length], ms: given, top: 300, seed: i + 1, ...(plays.length ? { plays } : {}) }, who.id === 'salamence' ? 'salamence' : 0);
    let r = await ask().catch(e => { if (['Stopped', 'Cancelled'].includes(e.message)) throw e; return { error: e.message }; });
    if (r.error && !i && who.id === 'salamence') { console.warn(`Salamence gave way to Dragonite: ${r.error}`); killRust('salamence'); Object.assign(who, { id: 'rust', instead: true }); r = await ask(); }
    if (r.error) throw new Error(r.error);
    looks.push({ r, ms: given });
    yield looks;
    if (r.forced) return;
  }
}
/** Several looks as one answer, averaged by the time each was given. */
const mergeLooks = async looks => (looks.length < 2 ? looks[0].r : api('/api/engine-merge', { answers: looks.map(l => l.r), weights: looks.map(l => l.ms) }));
/** The answer after all the thinking time, for what is shown once. */
async function askBest(pos, fits, who) {
  const end = performance.now() + thinkMs();
  let all;
  for await (const looks of looksAt(pos, fits, () => end - performance.now(), who)) all = looks;
  return mergeLooks(all);
}
const guessNote = (pos, looks = Infinity) => pos.guesses?.length ? `Closed sheets: the average over ${looks < pos.guesses.length ? `${looks} of ` : ''}${pos.guesses.length} guesses at their sets, from ${guessedFrom()}.` : pos.sheets === 'closed' ? "Closed sheets: the opponent's unseen sets are filled from usage stats." : '';

/**
 * The Engine project's model of human play for both sides of this board (its `policy` op: no
 * search, so quick), for Stockvish's own search to use as a prior. Undefined when the Rust engine
 * isn't available or its build has no policy op yet.
 */
async function humanPolicy() {
  if (!S.rustAvailable || !fmt()?.champions || !(S.rustOps || []).includes('policy') || S.noPolicyOp) return undefined;
  try {
    const pos = await api('/api/engine-position', { board: engineBoard() });
    // Builds without the op treat it as something else (a review of the log), so give up after a
    // few seconds, and for the rest of the session if the answer isn't a policy.
    const ask = async who => {
      let timer;
      const timeout = new Promise(res => { timer = setTimeout(() => { killRust(0); res(null); }, 4000); });
      const r = await Promise.race([askRust({ op: 'policy', who, id: Date.now(), log: pos.log, request: pos.request, sheets: pos.sheets, teams: pos.teams, top: 30 }).catch(() => null), timeout]);
      clearTimeout(timer);
      if (!r || r.op !== 'policy' || r.error || !Array.isArray(r.policy)) { S.noPolicyOp = true; throw new Error('no policy op'); }
      return r.policy;
    };
    const self = await ask('self'), opp = await ask('opp');
    return self || opp ? { self, opp } : undefined;
  } catch { return undefined; }
}

/** How likely a person is to make each play (0-100), by its labels, from the Engine project's model; empty where the build can't say. */
async function humanChances(pos, slot) {
  if (!(S.rustOps || []).includes('policy') || S.noPolicyOp) return {};
  const r = await askRust({ op: 'policy', who: 'self', id: Date.now(), log: pos.log, request: pos.request, sheets: pos.sheets, teams: pos.teams, top: 300 }, slot).catch(e => { if (e.message === 'Cancelled') throw e; return null; });
  const out = {};
  if (r?.op === 'policy') for (const [c, p] of r.policy || []) { const l = pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)]; if (l) out[l.join(' / ')] = (out[l.join(' / ')] || 0) + 100 * p; }
  return out;
}

/** Runs fn (which asks the Rust worker) behind a time-based progress bar; null (error shown) on failure. */
async function withRustProgress(progress, button, ms, fn, searches = 1, name = 'Dragonite') {
  const bar = $('.bar', progress), label = $('.label', progress);
  progress.classList.remove('hidden');
  button.disabled = true;
  const t0 = performance.now();
  const tick = setInterval(() => {
    const frac = Math.min(0.97, (performance.now() - t0) / ((ms + 800) * searches));
    bar.style.width = `${Math.round(frac * 100)}%`;
    label.textContent = `${name} searching (${Math.round(frac * 100)}%)`;
  }, 150);
  try {
    const r = await fn();
    if (r.error) throw new Error(r.error);
    progress.classList.add('hidden');
    return r;
  } catch (e) {
    label.innerHTML = `<span class="error">${esc(e.message)}</span>`;
    bar.style.width = '0';
    return null;
  } finally {
    clearInterval(tick);
    button.disabled = false;
  }
}

/** "team 3426" or "team 3, 4, 2, 6": lead #3 + #4, then #2 and #6 in the back (1-based, the request's order). */
function teamPick(choice, team) {
  const rest = choice.replace(/^team\s*/, '');
  const idx = (rest.includes(',') || rest.includes(' ') ? rest.split(/[\s,]+/) : [...rest]).filter(Boolean).map(Number);
  const names = idx.map(i => team[i - 1]).filter(Boolean);
  return { lead: names.slice(0, 2), back: names.slice(2, 4) };
}

/**
 * Team preview for the Rust engines: your picks from quick games (/api/quick-preview) against what people tend to bring
 * with their team, by Dragonite's model of human play. Dragonite's own preview search answers when those games can't
 * play a team, or when its build has no such model.
 */
async function rustPreview() {
  const out = $('#preview-results');
  out.innerHTML = '';
  const ms = thinkMs();
  const hist = historyForPreview();
  let pos, theirs, quick;
  const r = await withRustProgress($('#preview-progress'), $('#analyse-preview'), ms * 0.7, async () => {
    const teams = { format: S.format, sheets: S.sheets, myTeam: S.my.team, oppTeam: S.opp.team };
    pos = await api('/api/engine-preview', teams);
    const t = pos.theirs;
    if ((S.rustOps || []).includes('policy')) {
      // They're asked with both teams known, as if they had guessed your sets.
      theirs = await askRust({ op: 'policy', who: 'self', id: Date.now(), log: t.log, request: t.request, sheets: 'open', teams: [t.teams[0], pos.teams[0]], top: 90 }, 1).catch(() => null);
      if (theirs?.policy?.length) quick = await api('/api/quick-preview', { ...teams, policy: theirs.policy, seen: hist.seen, last: hist.last, ms });
      if (quick) return quick;
    }
    // The same preview from the opponent's chair, in a second worker at the same time: their likely
    // picks, and the lead the board starts with.
    const [mine, opp] = await Promise.all([
      askRust({ op: 'best', id: Date.now(), log: pos.log, request: pos.request, ms, sheets: pos.sheets, teams: pos.teams, top: 10 }, 0),
      askRust({ op: 'best', id: Date.now() + 1, log: t.log, request: t.request, ms, sheets: t.sheets, teams: t.teams, top: 10 }, 1).catch(e => ({ error: e.message })),
    ]);
    theirs = opp;
    return mine;
  });
  if (!r) return;
  const pickList = (res, team) => (res.policy && res.policy.length ? res.policy : [[res.choice, 1]])
    .map(([c, p]) => ({ ...teamPick(c, team), mix: Math.round(p * 1000) / 10 }))
    .sort((a, b) => b.mix - a.mix).slice(0, 10);
  const picks = quick ? [...quick.picks] : pickList(r, pos.team);
  // Last game's pick is always there to compare with, even when it isn't among the best.
  if (quick?.last && !picks.some(p => samePick(p, quick.last))) picks.push(quick.last);
  const oppPicks = quick ? quick.theirs : theirs && !theirs.error ? pickList(theirs, pos.theirs.team).slice(0, 10) : [];
  const best = quick ? picks[0] : teamPick(r.choice, pos.team);
  const win = quick ? best.winChance : Math.round((r.value ?? r.p1_win) * 1000) / 10;
  const closed = pos.sheets === 'closed';
  // The board starts with what they're likeliest to do; without quick games, a lead you've seen beats the search's guess.
  const start = quick ? quick.theirs[0] : hist.lead ? { lead: hist.lead, back: [] } : oppPicks[0];
  out.innerHTML = `
  <div class="card">
    <h2>Team preview <span class="tag la">${DRAGONITE}</span></h2>
    ${previewCallout(best, `${win}%`, !!quick)}
    <div id="lead-coach"></div>
    ${hist.html}
    <div class="result-grid">
      <div>
        <h3>Your options</h3>
        <table><tr><th>Lead</th><th>Back</th><th class="num">${quick ? 'Win chance' : 'Mix'}</th><th></th></tr>
        ${picks.map((p, i) => `<tr class="${i === 0 ? 'best' : ''}"><td>${leadCell(p.lead)}${lastTag(p, hist.last)}</td><td>${backCell(p.back)}</td>${quick ? winCell(p.winChance, win) : shareCell(p.mix)}<td class="act"><button class="small" data-lead="${i}">Start</button></td></tr>`).join('')}
        </table>
        <p class="muted small">${quick
          ? `From ${quick.games.toLocaleString()} quick games in ${(quick.ms / 1000).toFixed(1)}s: all 90 ways to bring and lead your team, against what people tend to bring with theirs. Win chance = scaled to how such games compared with 893 real battles; picks a point or two apart are about level. ${closed ? `Closed sheets: played against ${quick.guesses} guesses at their sets, from ${guessedFrom()}.` : ''}`
          : `From ${DRAGONITE} (${rustWhere(r)}): ${(r.playouts || r.sims || 0).toLocaleString()} playouts in ${((r.ms || ms) / 1000).toFixed(1)}s. Mix = how often its search's strategy picks each bring-and-lead; the recommendation is the likeliest. ${closed ? "Closed sheets: it sees only the opponent's six species, as in a real preview." : ''}`}</p>
      </div>
      <div>
        <h3>Opponent's likely picks</h3>
        ${oppPicks.length ? `<table><tr><th>Lead</th><th>Back</th><th class="num">Likelihood</th></tr>
        ${oppPicks.map((p, i) => `<tr class="${i === 0 ? 'best' : ''}"><td>${leadCell(p.lead)}</td><td>${backCell(p.back)}</td>${shareCell(p.mix)}</tr>`).join('')}
        </table>
        <p class="muted small">${quick ? `How people tend to pick here, from ${DRAGONITE}'s model of human play${closed ? ', with their likeliest sets' : ''}${hist.seen.length ? ', and from what this team did in your logged games' : ''}.` : `The same search from their side of the table${closed ? ', with their likeliest sets' : ''}.`} The board starts with their likeliest lead.</p>` : '<p class="muted">Not available</p>'}
      </div>
    </div>
    ${matchupDetails(pos.table)}
    ${planButton()}
  </div>`;
  $$('[data-lead]', out).forEach(b => b.addEventListener('click', () => startBoard(picks[Number(b.dataset.lead)], start)));
  $('[data-lead-best]', out).addEventListener('click', () => startBoard(best, start));
  out.scrollIntoView({ behavior: 'smooth' });
  if (quick) wireWhyLead(out, { format: S.format, sheets: S.sheets, myTeam: S.my.team, oppTeam: S.opp.team, policy: theirs.policy, seen: hist.seen, quality: thinkQuality() }, best);
  wirePlan(out, { picks: [best, ...picks.filter(p => !samePick(p, best))], oppPicks, table: pos.table, engine: DRAGONITE, win });
}

/**
 * Best move, shown early and kept up to date while the engine thinks. The slider can be moved meanwhile. Stop, a changed
 * board or another question ends it, and what it has by then stays.
 */
async function rustBestMove() {
  const out = $('#move-results'), run = S.search = {}, key = boardKey(), turn = S.board.turn, who = { id: moveEngine() };
  out.innerHTML = '';
  let pos, oppPolicy, search, looks, t0;
  const spent = () => performance.now() - t0, seconds = ms => (ms / 1000).toFixed(1);
  const first = await withRustProgress($('#move-progress'), $('#best-move'), 700, async () => {
    pos = await api('/api/engine-position', { board: engineBoard() });
    const msg = { log: pos.log, request: pos.request, sheets: pos.sheets, teams: pos.teams };
    // The opponent's likely plays from the Engine's model of human play, in a second worker meanwhile.
    const opp = (S.rustOps || []).includes('policy')
      ? askRust({ ...msg, op: 'policy', who: 'opp', id: Date.now() + 1, top: 30 }, 1).catch(() => null) : null;
    t0 = performance.now();
    search = looksAt(pos, replayPlay(), () => thinkMs() - spent(), who);
    looks = (await search.next()).value;
    oppPolicy = await opp;
    return {};
  }, 1, who.id === 'salamence' ? 'Salamence' : 'Dragonite');
  if (!first || S.search !== run) return;
  // Merge the model's choices by our labels (several Showdown choices can read the same, e.g. targets).
  const oppPlays = new Map();
  for (const [, p, words] of (oppPolicy && !oppPolicy.error && oppPolicy.policy) || []) {
    const labels = pos.wordsOpp[actionWords(words || '')];
    if (!labels) continue;
    const k = labels.join(' / ');
    oppPlays.set(k, { labels, p: (oppPlays.get(k)?.p || 0) + p });
  }
  const oppTotal = [...oppPlays.values()].reduce((a, x) => a + x.p, 0);
  const oppTop = [...oppPlays.values()].sort((a, b) => b.p - a.p).slice(0, 6);
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<div class="thinking"><span class="track" aria-hidden="true"><i></i></span><span class="clock" aria-hidden="true"></span><button class="small" type="button">Stop</button><span role="status"></span></div><div class="answer"></div>`;
  const [bar, clock, stop, status] = ['.track i', '.clock', 'button', '[role=status]'].map(x => $(x, card));
  let thought = spent(), error = '';
  const show = async () => { $('.answer', card).innerHTML = await moveAnswer({ r: await mergeLooks(looks), pos, looks: looks.length, oppTop, oppTotal, key, turn, ms: thought, who }); };
  const tick = () => {
    bar.style.width = `${Math.min(100, 100 * spent() / thinkMs())}%`;
    clock.textContent = spent() < thinkMs() ? `Thinking: ${seconds(spent())} of ${thinkMs() / 1000} s` : `Thinking: ${seconds(spent())} s`;
  };
  stop.addEventListener('click', () => { run.stopped = true; killRust(who.id === 'salamence' ? 'salamence' : 0); });
  await show();
  if (S.search !== run) return;
  tick();
  out.replaceChildren(card);
  out.scrollIntoView({ behavior: 'smooth' });
  const timer = setInterval(tick, 200), live = () => !run.stopped && S.search === run && card.isConnected && boardKey() === key;
  try {
    while (live() && !(await search.next()).done && live()) {
      thought = spent();
      await show();
    }
  } catch (e) { run.stopped = true; if (!['Stopped', 'Cancelled'].includes(e.message)) error = `: ${e.message}`; }
  clearInterval(timer);
  const changed = boardKey() !== key;
  for (const x of [bar.parentElement, clock, stop]) x.hidden = true;
  status.textContent = `${run.stopped || changed || S.search !== run ? 'Stopped after' : 'Thought for'} ${seconds(thought)} s${error || (changed ? ': the board changed' : '')}.`;
}

/** The inside of the Best move card, for the engine's answer `r` so far. */
async function moveAnswer({ r, pos, looks, oppTop, oppTotal, key, turn, ms, who }) {
  const labelsOf = c => pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)] || [c];
  const mix = new Map((r.policy || []).map(([c, p]) => [canonicalChoice(c), p]));
  const chosen = canonicalChoice(r.choice);
  // The recommendation first, then by win chance (all of them rank the replay's play; the table shows ten).
  const rows = (r.values || []).map(([c, v]) => ({ c, labels: labelsOf(c), win: Math.round(v * 1000) / 10, mix: Math.round((mix.get(canonicalChoice(c)) || 0) * 1000) / 10 }))
    .sort((a, b) => (canonicalChoice(b.c) === chosen) - (canonicalChoice(a.c) === chosen) || b.win - a.win);
  const bestWin = Math.max(...rows.map(a => a.win));
  const top = labelsOf(r.choice);
  S.lastPlays = { key, mine: top, opp: oppTop[0]?.labels };
  const why = await whyLines(top);
  const pct = v => `${Math.round(v * 1000) / 10}%`;
  return `<h2>Best move — turn ${turn} <span class="tag la">${engineName(who.id)}</span></h2>
    <div class="callout callout-move">
      <div class="callout-main">
        <div class="callout-label">Play</div>
        <p class="recommend">${top.map(l => `<b>${esc(l)}</b>`).join('<br>')}</p>
        ${why.length ? `<ul class="why">${why.map(w => `<li>${w}</li>`).join('')}</ul>` : ''}
      </div>
      <div class="callout-stat"><div class="callout-label">Win chance</div><div class="big-num">${pct(r.value)}</div></div>
    </div>
    ${replayCompare({ best: rows })}
    <div class="result-grid">
      <div>
        <h3>Your options</h3>
        <table><tr><th>Play</th><th class="num">Win chance</th><th class="num">Mix</th></tr>
        ${rows.slice(0, 10).map((a, i) => `<tr class="${canonicalChoice(a.c) === chosen ? 'best' : ''}"><td>${a.labels.map(l => `<span class="play-line">${esc(l)}</span>`).join('')}</td>${winCell(a.win, bestWin)}${shareCell(a.mix)}</tr>`).join('')}
        </table>
        <p class="muted small">From ${engineName(who.id)} (${rustWhere(r)}${who.instead ? '; Salamence couldn’t be loaded' : ''}): ${(r.sims || 0).toLocaleString()} simulations in ${(ms / 1000).toFixed(1)}s. Win chance = against the opponent's predicted play. The small number and red bar = points below the best play here (a review calls 7 a Mistake, 15 a Blunder). Mix = how often its search's strategy picks the play; the recommendation is the likeliest play in that mix. ${guessNote(pos, looks)}</p>
      </div>
      ${oppTop.length ? `<div>
        <h3>Opponent's likely plays</h3>
        <table><tr><th>Play</th><th class="num">Likelihood</th></tr>
        ${oppTop.map(o => `<tr><td>${o.labels.map(l => `<span class="play-line">${esc(l)}</span>`).join('')}</td>${shareCell(Math.round(o.p / oppTotal * 1000) / 10)}</tr>`).join('')}
        </table>
        <p class="muted small">How people tend to play here, from Stockvish Dragonite's model of human play (no search).</p>
      </div>` : ''}
    </div>`;
}

/* ---------------- puzzles ---------------- */

/**
 * Puzzles: a turn from a top-rated game (or the loaded one), from the winner's side. You pick
 * among the engine's best plays and the play the player really made, shuffled; then every option's
 * engine value is shown. Score: 2 for the engine's pick, 1 for the player's (3 when they're the same).
 */
const puzzleStats = () => { try { return JSON.parse(localStorage.getItem('vgc.puzzles')) || { n: 0, points: 0, engine: 0, player: 0 }; } catch { return { n: 0, points: 0, engine: 0, player: 0 }; } };

/** The engine's ranking of the board's plays (Rust or TS, whichever is picked), best first; with those `fits` says yes to, whatever they're worth. */
async function rankBoard(button, fits = null) {
  if (useRust()) {
    const ms = thinkMs();
    let pos;
    const r = await withRustProgress($('#move-progress'), button, ms, async () => {
      pos = await api('/api/engine-position', { board: engineBoard() });
      return askBest(pos, fits);
    });
    if (!r) return null;
    const human = await humanChances(pos, 0), mix = new Map((r.policy || []).map(([c, p]) => [canonicalChoice(c), 100 * p]));
    const labelsOf = c => pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)] || [c];
    const rows = [];
    for (const [c, v] of [...(r.values || [])].sort((a, b) => b[1] - a[1])) {
      const labels = labelsOf(c);
      if (!rows.some(x => x.labels.join(' / ') === labels.join(' / '))) rows.push({ labels, value: Math.round(v * 1000) / 10, mix: mix.get(canonicalChoice(c)) || 0, human: human[labels.join(' / ')] || 0 });
    }
    return { rows, unit: '% to win', engine: DRAGONITE };
  }
  const r = await runJob('/api/jobs/move', { board: engineBoard(), quality: thinkQuality() }, $('#move-progress'), button);
  return { rows: r.best.map(a => ({ labels: a.labels, value: a.score })), unit: 'position', engine: BUILT_IN };
}

/* The daily puzzle: a game and turn picked from the UTC date and the regulation, so everyone who
   opens it that day gets the same one (as long as Showdown's top-rated list hasn't changed). */
const utcDay = () => new Date().toISOString().slice(0, 10);
function seededRandom(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const dailyLog = () => { try { return JSON.parse(localStorage.getItem('vgc.dailyPuzzles')) || {}; } catch { return {}; } };
/** Days in a row with a daily puzzle answered, ending today (or yesterday, if today's isn't done yet). */
function dailyStreak(log) {
  let n = 0;
  const d = new Date(`${utcDay()}T00:00:00Z`);
  if (!(utcDay() in log)) d.setUTCDate(d.getUTCDate() - 1);
  while (d.toISOString().slice(0, 10) in log) { n++; d.setUTCDate(d.getUTCDate() - 1); }
  return n;
}
function renderDailyLabel() {
  const log = dailyLog(), done = log[utcDay()], streak = dailyStreak(log);
  $('#puzzle-daily').textContent = done ? `Daily puzzle ✓ (+${done.points})` : 'Daily puzzle';
  $('#puzzle-daily').title = `Today's puzzle (UTC date): the same game and turn for everyone.${streak ? ` Streak: ${streak} day${streak > 1 ? 's' : ''}.` : ''}`;
}

async function startPuzzle(fromLoaded, daily = false) {
  const out = $('#move-results');
  const button = fromLoaded ? $('#replay-puzzle') : daily ? $('#puzzle-daily') : $('#puzzle-start');
  const rand = daily ? seededRandom(`${utcDay()}:${S.format}`) : Math.random;
  out.innerHTML = '';
  try {
    if (!fromLoaded) {
      out.innerHTML = `<div class="card muted">Picking ${daily ? "today's" : 'a top-rated'} game…</div>`;
      let list = await api(`/api/replays?format=${S.format}`);
      if (!list.length) throw new Error('No public replays for this regulation yet.');
      // Daily: games uploaded before today (UTC) only, by id, so today's new games and rating ties
      // don't move the pick during the day.
      if (daily) {
        const start = Date.parse(`${utcDay()}T00:00:00Z`) / 1000;
        const older = list.filter(x => x.uploadtime && x.uploadtime < start);
        list = (older.length ? older : list).sort((a, b) => a.id.localeCompare(b.id));
      }
      const pick = list[Math.floor(rand() * list.length)];
      $('#replay-source').value = `https://replay.pokemonshowdown.com/${pick.id}`;
      Match.forget();
      S.replay = await api('/api/import-replay', { source: $('#replay-source').value });
      // No spoilers: the replay view (with what was played) stays closed for a random game.
      $('#replay-view').innerHTML = `<p class="muted small">Puzzle game loaded: ${esc(S.replay.players.join(' vs '))}. <button class="small" id="replay-show">Show the replay controls</button></p>`;
      $('#replay-show').addEventListener('click', renderReplay);
    }
    const r = S.replay;
    if (!r) throw new Error('Load a replay first.');
    // The winner's side when known (the stronger play to learn from), else the chosen side.
    const side = r.winner ? Math.max(0, r.players.indexOf(r.winner)) : S.replaySide;
    const turns = r.turns.map((t, i) => ({ t, n: i + 1 })).filter(({ t }) => {
      const actors = t.sides[side].mons.filter(m => m.slot !== null && !m.fainted).length;
      return actors && t.actions[side].length >= actors;
    });
    if (!turns.length) throw new Error('This game has no turn with a full recorded choice to guess.');
    const { n } = turns[Math.floor(rand() * turns.length)];
    S.replaySide = side;
    S.replayTurn = n;
    await applyReplayTurn();
    out.innerHTML = '';
    const ranking = await rankBoard(button, replayPlay());
    if (!ranking) return;
    renderPuzzle(ranking, r, side, n, fromLoaded, daily ? rand : null);
  } catch (e) {
    out.innerHTML = `<div class="card error">${esc(e.message)}</div>`;
  }
}

function renderPuzzle({ rows, unit, engine }, r, side, turn, fromLoaded, dailyRand = null) {
  const shuffle = dailyRand || Math.random;
  const today = dailyRand ? dailyLog()[utcDay()] : null;
  const out = $('#move-results');
  const played = r.turns[turn - 1].actions[side];
  const playedIdx = rows.findIndex(x => playedBy(x.labels, played));
  // Up to five options: the engine's pick, the real play, then the strongest plays that differ most
  // from those already chosen (so the choice isn't four versions of one Pokémon's move).
  const pickIdx = [...new Set([0, playedIdx].filter(i => i >= 0))];
  const differs = (i, j) => rows[i].labels.filter(l => !rows[j].labels.includes(l)).length;
  while (pickIdx.length < 5) {
    let bestI = -1, bestD = -1;
    for (let i = 1; i < Math.min(rows.length, 15); i++) {
      if (pickIdx.includes(i)) continue;
      const d = Math.min(...pickIdx.map(j => differs(i, j)));
      if (d > bestD) { bestD = d; bestI = i; }
    }
    if (bestI < 0) break;
    pickIdx.push(bestI);
  }
  const options = pickIdx.map(i => ({ ...rows[i], rank: i, played: i === playedIdx }));
  if (playedIdx < 0) options.push({ labels: played.map(actionText), value: null, rank: -1, played: true });
  for (let i = options.length - 1; i > 0; i--) { const j = Math.floor(shuffle() * (i + 1)); [options[i], options[j]] = [options[j], options[i]]; }
  const who = esc(r.players[side]);
  const rating = r.ratings[side] ? ` (${r.ratings[side]})` : '';
  out.innerHTML = `<div class="card puzzle">
    <h2>${dailyRand ? `Daily puzzle — ${utcDay()}` : 'Puzzle'} — turn ${turn}</h2>
    ${today ? `<p class="notice">You've answered today's puzzle (+${today.points}). Another go doesn't change your score or streak.</p>` : ''}
    <p>You're <b>${who}</b>${rating}${r.winner === r.players[side] ? ', who went on to win' : ''}. The board above is the position. What do you click?</p>
    <div class="puzzle-options">${options.map((o, i) => `<button class="puzzle-option" data-opt="${i}">${o.labels.map(l => `<span class="play-line">${esc(l)}</span>`).join('')}</button>`).join('')}</div>
    <div id="puzzle-reveal"></div>
  </div>`;
  $$('[data-opt]', out).forEach(b => b.addEventListener('click', () => {
    const pick = options[Number(b.dataset.opt)];
    const engineBest = pick.rank === 0, playerPick = pick.played;
    const points = (engineBest ? 2 : 0) + (playerPick ? 1 : 0);
    const st = puzzleStats();
    if (!today) {
      st.n++; st.points += points; st.engine += engineBest ? 1 : 0; st.player += playerPick ? 1 : 0;
      localStorage.setItem('vgc.puzzles', JSON.stringify(st));
    }
    let streakLine = '';
    if (dailyRand) {
      const log = dailyLog();
      if (!today) { log[utcDay()] = { points, replay: r.id, turn }; localStorage.setItem('vgc.dailyPuzzles', JSON.stringify(log)); }
      const streak = dailyStreak(log);
      streakLine = ` Daily streak: ${streak} day${streak === 1 ? '' : 's'}.`;
      renderDailyLabel();
    }
    const best = rows[0].value;
    const verdict = engineBest && playerPick ? `Perfect: the engine's pick, and what ${who} played.`
      : engineBest ? `The engine's pick. ${who} played something else.`
      : playerPick ? `What ${who} played. The engine prefers another play.`
      : pick.value != null && best - pick.value <= 2 ? 'Close: within 2 points of the engine\'s best.' : 'Not this time.';
    $$('[data-opt]', out).forEach(x => { x.disabled = true; });
    b.classList.add('picked');
    const sorted = [...options].sort((a, c) => (c.value ?? -1) - (a.value ?? -1));
    $('#puzzle-reveal').innerHTML = `
      <p class="recommend">${verdict} <span class="muted">+${points}</span></p>
      <table><tr><th>Play</th><th class="num">${engine}: ${unit}</th><th></th></tr>
      ${sorted.map(o => `<tr class="${o === pick ? 'best' : ''}"><td>${o.labels.map(l => `<span class="play-line">${esc(l)}</span>`).join('')}</td>
        <td class="num">${o.value ?? '—'}</td>
        <td>${o.rank === 0 ? '<span class="tag">engine\'s pick</span> ' : ''}${o.played ? `<span class="tag la">${who} played</span> ` : ''}${o === pick ? '<span class="tag both">your pick</span>' : ''}</td></tr>`).join('')}
      </table>
      <p class="muted small">Your puzzles: ${st.points} points from ${st.n} (engine's pick ${st.engine}, player's pick ${st.player}).${streakLine} 2 points for the engine's pick, 1 for the player's. Strong players and the engine disagree often; both can be right in a guessing game.</p>
      <div class="row"><button class="primary" id="puzzle-next">Next puzzle</button>${fromLoaded ? '' : ' <button id="puzzle-same">Another turn of this game</button>'}</div>`;
    $('#puzzle-next').addEventListener('click', () => startPuzzle(fromLoaded));
    $('#puzzle-same')?.addEventListener('click', () => startPuzzle(true));
  }));
  out.scrollIntoView({ behavior: 'smooth' });
}

/* ---------------- share a position ---------------- */

const b64url = bytes => { let t = ''; for (const x of bytes) t += String.fromCharCode(x); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fromB64url = str => Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function deflate(text) {
  return new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
}
async function inflate(bytes) {
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}

/** The teams, sheets and board as a link (#pos=...): everything travels in the link, nothing is uploaded. */
async function sharePosition() {
  if (!S.board) return;
  const pos = {
    v: 1, format: S.format, sheets: S.sheets, my: $('#my-paste').value,
    ...(S.sheets === 'open' ? { opp: $('#opp-paste').value } : { species: S.opp.species, hints: S.opp.itemHints || {} }),
    board: S.board,
  };
  const url = `${location.origin}${location.pathname}#pos=${b64url(await deflate(JSON.stringify(pos)))}`;
  const status = $('#share-status');
  try {
    await navigator.clipboard.writeText(url);
    status.textContent = 'Link copied.';
  } catch {
    // No clipboard access (an insecure origin, or the browser said no): show the link to copy by hand.
    status.innerHTML = `<input class="share-link" readonly value="${esc(url)}">`;
    $('.share-link', status).select();
  }
  status.title = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname)
    ? 'This link opens this computer\'s Stockvish, so it works for others only on the same network. Links from the web version work anywhere.' : '';
  setTimeout(() => { if (status.textContent === 'Link copied.') status.textContent = ''; }, 4000);
}

/** Open a position from a link: its teams and board replace the current ones. */
async function openSharedPosition(packed) {
  let pos;
  try {
    pos = JSON.parse(await inflate(fromB64url(packed)));
    if (pos.v !== 1 || !pos.board) throw new Error('unknown link version');
  } catch (e) {
    document.querySelector('main').insertAdjacentHTML('afterbegin', `<div class="card error">That position link is damaged or from a newer Stockvish (${esc(e.message)}).</div>`);
    parseMine(); parseOpp();
    return;
  }
  await showPosition(pos);
}

/** Put a position on the board: its regulation, teams and board replace the current ones. */
async function showPosition(pos, notice) {
  if (S.formats.some(f => f.id === pos.format) && pos.format !== S.format) {
    S.format = pos.format;
    $('#format').value = S.format;
    localStorage.setItem('vgc.format', S.format);
    renderEngineField();
    await loadSpecies();
  }
  S.sheets = pos.sheets === 'closed' ? 'closed' : 'open';
  $$('input[name=sheets]').forEach(x => { x.checked = x.value === S.sheets; });
  localStorage.setItem('vgc.sheets', S.sheets);
  $('#my-paste').value = pos.my || '';
  localStorage.setItem('vgc.myPaste', $('#my-paste').value);
  if (S.sheets === 'open') {
    $('#opp-paste').value = pos.opp || '';
    localStorage.setItem('vgc.oppPaste', $('#opp-paste').value);
  } else {
    S.opp.species = [...(pos.species || []), '', '', '', '', '', ''].slice(0, 6);
    S.opp.itemHints = pos.hints || {};
    localStorage.setItem('vgc.oppSpecies', JSON.stringify(S.opp.species));
    localStorage.setItem('vgc.oppHints', JSON.stringify(S.opp.itemHints));
  }
  renderSheetsMode();
  await parseMine();
  await parseOpp();
  S.board = pos.board;
  freshBoard();
  $('#board-back').classList.add('hidden');
  $('#play-panel').classList.add('hidden');
  $('#board-card').classList.remove('hidden');
  showTab('battle');
  renderBoard();
  // The link has done its job: a reload shouldn't bring it back over later changes.
  history.replaceState(null, '', location.pathname + location.search);
  $('#board-card').insertAdjacentHTML('afterbegin', `<p class="notice small">${esc(notice || `Opened a shared position (turn ${Number(S.board.turn) || 1}).`)} Teams saved in this browser are unchanged.</p>`);
  $('#board-card').scrollIntoView();
}

/* ---------------- compare engines ---------------- */

/**
 * Every engine on the same board, side by side: Dragonite, Salamence where this build has it, and the built-in search,
 * with where they agree. A disagreement is a position worth a closer look.
 */
async function compareEngines() {
  const out = $('#move-results');
  out.innerHTML = '';
  const button = $('#compare-engines');
  button.disabled = true;
  const ms = thinkMs(), key = labels => labels.join(' / ');
  const engines = [];
  try {
    const board = engineBoard();
    const policy = await humanPolicy();
    const pos = await api('/api/engine-position', { board });
    const labelsOf = c => pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)] || [c];
    const ask = async id => {
      const who = { id }, r = await askBest(pos, null, who);
      if (who.instead) return null;
      // Its recommendation first, then by win chance; merged by label (targets can read the same).
      const chosen = canonicalChoice(r.choice), rows = [];
      for (const [c, v] of [...(r.values || [])].sort((a, b) => (canonicalChoice(b[0]) === chosen) - (canonicalChoice(a[0]) === chosen) || b[1] - a[1])) {
        const labels = labelsOf(c);
        if (!rows.some(x => key(x.labels) === key(labels))) rows.push({ labels, cells: [`${Math.round(v * 1000) / 10}%`] });
      }
      if (!rows.length) rows.push({ labels: labelsOf(r.choice), cells: ['only play'] });
      return { name: engineName(id), short: engineName(id), tag: id === 'salamence' ? 'Salamence' : 'Dragonite', heads: ['Win chance'], says: `win chance ${Math.round(r.value * 1000) / 10}%`, rows, sims: r.sims || 0, ms };
    };
    const builtIn = async () => {
      const r = await runJob('/api/jobs/move', { board, quality: thinkQuality(), policy }, $('#move-progress'), null);
      return { name: 'Built-in search', short: `the ${BUILT_IN}`, tag: 'Built-in', heads: ['Position', 'Mix'], says: `position ${r.best[0].score}`, rows: r.best.map(x => ({ labels: x.labels, cells: [x.score, `${x.mix}%`] })), sims: r.sims, ms: r.ms };
    };
    engines.push(...(await Promise.all([ask('rust'), ...(S.salamence ? [ask('salamence')] : []), builtIn()])).filter(Boolean));
  } catch (e) {
    out.innerHTML = `<div class="card error">${esc(e.message)}</div>`;
    return;
  } finally {
    button.disabled = false;
  }
  for (const e of engines) e.rank = new Map(e.rows.map((x, i) => [key(x.labels), i]));
  const lines = labels => labels.map(l => `<span class="play-line">${esc(l)}</span>`).join('');
  const bold = labels => labels.map(l => `<b>${esc(l)}</b>`).join(' + ');
  const list = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
  // Who picks what, the pick with the most votes first.
  const picks = new Map();
  for (const e of engines) { const k = key(e.rows[0].labels); picks.set(k, [...(picks.get(k) || []), e]); }
  const votes = [...picks.values()].sort((a, b) => b.length - a.length);
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const verdict = votes.length === 1
    ? `${engines.length === 2 ? 'Both' : `All ${engines.length}`} engines pick ${bold(engines[0].rows[0].labels)}`
    : votes.map(v => `${cap(list(v.map(e => e.short)))} pick${v.length > 1 ? '' : 's'} ${bold(v[0].rows[0].labels)}.`).join('<br>');
  const also = (e, labels) => {
    const o = engines.filter(x => x !== e && x.rank.has(key(labels)) && x.rank.get(key(labels)) < 6);
    return o.map(x => ` <span class="tag both" title="Also in ${esc(x.short)}'s list, at #${x.rank.get(key(labels)) + 1}">${x.tag} #${x.rank.get(key(labels)) + 1}</span>`).join('');
  };
  out.innerHTML = `<div class="card">
    <h2>Engines compared — turn ${S.board.turn}</h2>
    <p class="recommend">${verdict}</p>
    <div class="result-grid compare">
      ${engines.map(e => `<div>
        <h3>${e.name} <span class="muted small">${e.says}</span></h3>
        <table><tr><th>Play</th>${e.heads.map(h => `<th class="num">${h}</th>`).join('')}</tr>
        ${e.rows.slice(0, 6).map((a, i) => `<tr class="${i === 0 ? 'best' : ''}"><td>${lines(a.labels)}${also(e, a.labels)}</td>${a.cells.map(c => `<td class="num">${c}</td>`).join('')}</tr>`).join('')}
        </table>
        <p class="muted small">${e.sims.toLocaleString()} simulations, ${(e.ms / 1000).toFixed(1)}s</p>
      </div>`).join('')}
    </div>
    <p class="muted small">Win chance is against the opponent's predicted play. Position, from the app's original engine, is the expected board score after the turn (50 = even). The scales differ from engine to engine, so compare the orderings, not the numbers. ${S.salamence ? 'Dragonite plays to how people play and does better against them; Salamence expects the best reply, and beats Dragonite when the two meet on open sheets. ' : ''}Where they disagree, it's a close or tricky turn. “Find best move” gives one engine's full card.</p>
  </div>`;
  out.scrollIntoView({ behavior: 'smooth' });
}

async function bestMove() {
  if (useRust()) return rustBestMove();
  const out = $('#move-results');
  out.innerHTML = '';
  let r;
  try {
    r = await runJob('/api/jobs/move', { board: engineBoard(), quality: thinkQuality(), policy: await humanPolicy() }, $('#move-progress'), $('#best-move'));
  } catch { return; }
  const top = r.best[0];
  S.lastPlays = { key: boardKey(), mine: top.labels, opp: r.opponent?.[0]?.labels };
  const bar = v => `<span class="score-bar" style="width:${Math.max(2, v * 0.6)}px"></span>`;
  const why = await whyLines(top.labels);
  out.innerHTML = `<div class="card">
    <h2>Best move — turn ${S.board.turn}</h2>
    <div class="callout callout-move">
      <div class="callout-main">
        <div class="callout-label">Play</div>
        <p class="recommend">${top.labels.map(l => `<b>${esc(l)}</b>`).join('<br>')}</p>
        ${why.length ? `<ul class="why">${why.map(w => `<li>${w}</li>`).join('')}</ul>` : ''}
      </div>
      ${top.winChance != null ? `<div class="callout-stat"><div class="callout-label">Win chance</div><div class="big-num">${top.winChance}%</div></div>` : ''}
    </div>
    ${top.worstReply && top.score - top.worst >= 3 ? `<p class="small risk">Watch out for: <b>${top.worstReply.map(esc).join(' / ')}</b>. Against that reply this play drops to ${top.worst} (from ${top.score} on average).</p>` : ''}
    ${r.notes.map(n => `<p class="muted small">ℹ ${esc(n)}</p>`).join('')}
    ${replayCompare(r)}
    <div class="result-grid">
      <div>
        <h3>Your options</h3>
        <table><tr><th>Play</th><th class="num">Position</th><th class="num">Worst case</th><th class="num">Win chance</th><th class="num">Mix</th></tr>
        ${r.best.map((a, i) => `<tr class="${i === 0 ? 'best' : ''}"><td>${a.labels.map(l => `<span class="play-line">${esc(l)}</span>`).join('')}${a.lookahead ? '<span class="tag la" title="Scored two turns deep: this turn plus the best replies on the next">2 turns</span>' : ''}</td>
          <td class="num">${bar(a.score)}${a.score}</td><td class="num"${a.worstReply ? ` title="If they play ${esc(a.worstReply.join(' / '))}"` : ''}>${a.worst}</td><td class="num">${a.winChance !== undefined ? a.winChance + '%' : '—'}</td>${shareCell(a.mix)}</tr>`).join('')}
        </table>
        <p class="muted small">Position = expected board score after the turn (50 = even) against the opponent's best mix of replies. Worst case = the score against their most punishing likely reply (hover it to see which). Win chance = games played out from there by the engine's own players. Mix = how often the game-theory optimal strategy picks this play. Plays tagged “2 turns” were also scored on the turn after, against both sides' best follow-ups. ${r.sims.toLocaleString()} simulations, ${(r.ms / 1000).toFixed(1)}s.</p>
      </div>
      <div>
        <h3>Opponent's likely plays</h3>
        <table><tr><th>Play</th><th class="num">Likelihood</th></tr>
        ${r.opponent.map(o => `<tr><td>${o.labels.map(l => `<span class="play-line">${esc(l)}</span>`).join('')}</td>${shareCell(o.prob)}</tr>`).join('')}
        </table>
        <details><summary>Opponent sets assumed (${r.worlds.length} scenario${r.worlds.length > 1 ? 's' : ''})</summary>
          ${r.worlds.map((w, i) => `<div class="small muted">Scenario ${i + 1}</div><pre class="paste">${esc(w.opponentSets.join('\n\n'))}</pre>`).join('')}
        </details>
      </div>
    </div>
  </div>`;
  out.scrollIntoView({ behavior: 'smooth' });
}

init().catch(e => { document.body.insertAdjacentHTML('afterbegin', `<div class="card error">Could not start: ${esc(e.message)}</div>`); });
