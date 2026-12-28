'use strict';
/*
 * The Play tab: whole battles against the bots, and against every version of the engines. The battle itself is the
 * API's (src/play/types.ts says who does what); a game is its record, kept in this browser, so a closed tab loses nothing.
 * The bot decides from the record alone, while you think. Your choice is never sent before its own is in.
 */
const Play = (() => {
  const KEYS = { game: 'vgc.play.game', record: 'vgc.play.record', set: 'vgc.play.set' };
  const GROUPS = [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced'], ['expert', 'Expert']];
  const TYPE_COLOURS = { Normal: '#8a8a72', Fire: '#d8622a', Water: '#4a7fd6', Electric: '#c79a00', Grass: '#4f9a3a', Ice: '#4aa3a3', Fighting: '#b5342c', Poison: '#93409a', Ground: '#b08a3a', Flying: '#7d74cf', Psychic: '#d8476f', Bug: '#84911c', Rock: '#9a8530', Ghost: '#655088', Dragon: '#5b35d8', Dark: '#64503f', Steel: '#7a7a94', Fairy: '#c9648a', Stellar: '#4a8a8a' };
  const STATUS = { brn: 'Burned', par: 'Paralyzed', slp: 'Asleep', psn: 'Poisoned', tox: 'Badly poisoned', frz: 'Frozen' };
  const STAT = { atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe', accuracy: 'Acc', evasion: 'Eva' };
  /** How long each kind of event stays before the next, in ms. */
  const PACE = { turn: 250, move: 750, damage: 600, heal: 500, faint: 750, switch: 750, status: 550, field: 550, end: 300, other: 480 };

  const read = (key, ok, or) => { try { const x = JSON.parse(localStorage.getItem(key)); return x && typeof x === 'object' && ok(x) ? x : or; } catch { return or; } };
  const write = (key, x) => { try { if (x) localStorage.setItem(key, JSON.stringify(x)); else localStorage.removeItem(key); } catch { /* storage full or blocked: it isn't kept */ } };
  const el = () => $('#play');
  const bots = () => cast || [];
  const botOf = id => bots().find(b => b.id === id);
  const elo = b => (Number.isFinite(b?.rating?.elo) ? Math.round(b.rating.elo) : null);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const hex = c => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : 'var(--accent)');
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = () => matchMedia('(max-width: 980px)').matches;
  const mb = bytes => `${(bytes / 1e6).toFixed(bytes < 1e7 ? 1 : 0)} MB`;

  let cast = null, engines = [], game = null, curated = null, format = null, chosen = null, mine = null, taking = 0, resumed = false;
  const set = { team: '', sheets: 'open', bo3: false, bot: '', botTeam: {}, paste: '', quick: false };

  const face = (b, size) => `<img class="pl-face" src="${esc(b.avatar)}" alt="" onerror="this.src='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; this.onerror=null" width="${size}" height="${size}" style="--bot:${hex(b.color)}">`;
  const rated = b => (elo(b) == null ? '<span class="muted">not rated yet</span>' : `<b class="pl-elo" title="${b.rating.estimate ? 'Estimated from the engines’ own ladder' : `Measured over ${esc(b.rating.games)} games, give or take ${esc(Math.round(b.rating.margin))}`}">${elo(b)}</b>`);
  const typeTag = t => `<span class="pl-type" style="--t:${TYPE_COLOURS[t] || '#777'}">${esc(t)}</span>`;
  const chip = name => showdownSprite(name).replace('class="sprite"', `class="sprite" alt="${esc(name)}" title="${esc(name)}"`);
  /** Your side is seen from behind; those without such a sprite face the front. */
  const big = (name, back) => {
    const img = showdownSprite(name).replace('class="sprite"', 'class="sprite pl-sprite" alt=""');
    return back ? img.replace('/gen5/', '/gen5-back/').replace('onerror="', 'onerror="if(this.src.includes(\'gen5-back\')){this.src=this.src.replace(\'gen5-back\',\'gen5\');this.classList.add(\'front\');return}') : img;
  };

  /* ---- what you did against whom ---- */

  const resultOf = id => { const r = read(KEYS.record, x => !Array.isArray(x), {})[id]; return { w: Number(r?.w) || 0, l: Number(r?.l) || 0, t: Number(r?.t) || 0 }; };
  function addResult(id, winner) {
    const r = resultOf(id);
    r[winner === 'you' ? 'w' : winner === 'bot' ? 'l' : 't']++;
    write(KEYS.record, { ...read(KEYS.record, x => !Array.isArray(x), {}), [id]: r });
  }
  const beaten = id => resultOf(id).w > 0;
  const trophy = id => (beaten(id) ? '<span class="pl-won" title="You’ve beaten them"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M4 1h8v1h3v2.5A3.5 3.5 0 0 1 11.6 8 4 4 0 0 1 9 9.9V12h2.5v2h-7v-2H7V9.9A4 4 0 0 1 4.4 8 3.5 3.5 0 0 1 1 4.5V2h3zM2.5 3.5v1A2 2 0 0 0 4 6.4V3.5zm9.5 0v2.9a2 2 0 0 0 1.5-1.9v-1z"/></svg><span class="pl-sr">Beaten</span></span>' : '');
  const score = r => `${r.w} won, ${r.l} lost${r.t ? `, ${r.t} tied` : ''}`;

  /* ---- choosing an opponent ---- */

  async function loadCast() {
    if (cast) return;
    const [c, e] = await Promise.all([api('/api/play/cast'), fetch('engines/index.json').then(r => (r.status === 200 ? r.json() : [])).catch(() => [])]);
    cast = Array.isArray(c.bots) ? c.bots : [];
    engines = Array.isArray(e) ? e : e.engines || [];
  }
  const engineOf = b => engines.find(e => e.id === b.mind?.engine);
  const familyOf = b => b.name.replace(/\s+v?\d.*$/, '');
  const versionOf = b => b.name.replace(familyOf(b), '').trim() || b.title;
  /** The bots on the slider, weakest first: by rating, or null while hardly any have one (then it's the cast's own order). */
  const scale = () => { const r = bots().filter(b => elo(b) != null).sort((a, b) => elo(a) - elo(b)); return r.length > 1 ? r : null; };
  const nearest = (at, n) => (scale() || []).slice().sort((a, b) => Math.abs(elo(a) - at) - Math.abs(elo(b) - at)).slice(0, n).sort((a, b) => elo(a) - elo(b));
  /** Who comes after this one, and is a little stronger. */
  const nextUp = b => { const s = scale() || bots(), i = s.indexOf(b); return i < 0 ? null : s.slice(i + 1).find(x => elo(b) == null || elo(x) >= elo(b) + 15) || null; };
  const range = of => { const r = of.map(elo).filter(x => x != null), lo = Math.min(...r), hi = Math.max(...r); return !r.length ? '' : lo === hi ? `${lo}` : `${lo}–${hi}`; };

  function home() {
    game = null;
    const s = scale(), list = bots(), running = saved(), wins = list.filter(b => beaten(b.id)).length;
    const first = botOf(chosen?.id) || botOf(set.bot) || list.find(b => !beaten(b.id)) || list[0];
    chosen = null;
    const lo = s && Math.floor(elo(s[0]) / 50) * 50, hi = s && Math.ceil(elo(s.at(-1)) / 50) * 50;
    const card = b => `<button type="button" class="pl-card" data-bot="${esc(b.id)}" style="--bot:${hex(b.color)}">${face(b, 84)}<span class="pl-card-text"><span><b>${esc(b.name)}</b> ${trophy(b.id)}</span><span class="small muted">${esc(b.title)}</span><span class="small">${rated(b)}</span></span></button>`;
    const groups = GROUPS.map(([id, label]) => [label, list.filter(b => b.group === id)]).filter(g => g[1].length);
    const families = new Map();
    for (const b of list.filter(x => !GROUPS.some(g => g[0] === x.group))) families.set(familyOf(b), [...(families.get(familyOf(b)) || []), b]);
    const other = running && botOf(running.record.bot);
    el().innerHTML = `
      ${running ? `<div class="card pl-resume">${face(other, 84)}<div class="grow"><b>Your game against ${esc(other.name)} is waiting.</b><span class="muted small">Starting another one drops it, and it won’t count.</span></div><button type="button" class="primary" id="pl-continue">Continue</button></div>` : ''}
      <div class="pl-home">
        <div class="card pl-slider">
          <h2>Choose your opponent</h2>
          <p class="muted">Slide to your level, or pick anyone below.${wins ? ` You’ve beaten ${wins} of ${list.length}.` : ''}</p>
          <div class="pl-scale"><span class="small muted">Easier</span><div class="pl-track">
            <input type="range" id="pl-level" min="${s ? lo : 0}" max="${s ? hi : list.length - 1}" step="${s ? 5 : 1}" aria-label="Difficulty">
            <div class="pl-ticks" aria-hidden="true">${(s || []).map(b => `<i style="left:${(100 * (elo(b) - lo)) / (hi - lo || 1)}%;--bot:${hex(b.color)}"></i>`).join('')}</div></div><span class="small muted">Harder</span>
            <output id="pl-level-out" for="pl-level"></output></div>
          <div class="pl-near" id="pl-near"></div>
        </div>
        <div class="card pl-chosen" id="pl-chosen"></div>
        <div class="pl-gallery">
          ${groups.map(([label, of]) => `<section class="card"><h2>${label} <span class="muted small">${range(of)}</span></h2><div class="pl-cards">${of.map(card).join('')}</div></section>`).join('')}
          ${families.size ? `<section class="card"><h2>Engines <span class="muted small">every version of ours, thinking on this device</span></h2><div class="pl-families">${[...families].map(([name, of]) => `<div class="pl-family">${face(of.at(-1), 48)}<div><b>Stockvish ${esc(name)}</b> <span class="muted small">${range(of)}</span>
            <div class="pl-versions">${of.map(b => `<button type="button" class="small" data-bot="${esc(b.id)}" title="${esc(b.name)}">${esc(versionOf(b))}${elo(b) == null ? '' : ` <span class="muted">${elo(b)}</span>`}${trophy(b.id)}</button>`).join('')}</div></div></div>`).join('')}</div></section>` : ''}
        </div>
      </div>`;
    $('#pl-continue')?.addEventListener('click', () => resume(running));
    $('#pl-level').addEventListener('input', e => { const at = Number(e.target.value); choose(s ? nearest(at, 1)[0] : list[at], 'slider', at); });
    $$('.pl-gallery [data-bot]').forEach(b => b.addEventListener('click', () => choose(botOf(b.dataset.bot), 'gallery')));
    choose(first);
  }

  function choose(b, from, at) {
    if (!b) return;
    const s = scale(), level = $('#pl-level'), here = at ?? (s ? elo(b) : null), changed = b !== chosen;
    chosen = b;
    set.bot = b.id;
    write(KEYS.set, set);
    if (!s) level.value = bots().indexOf(b); else if (from !== 'slider' && here != null) level.value = here;
    $('#pl-level-out').textContent = s ? here ?? '—' : '';
    level.setAttribute('aria-valuetext', `${s && here != null ? `${here}: ` : ''}${b.name}`);
    const near = s && here != null ? nearest(here, 5) : bots().slice(Math.max(0, Math.min(bots().length - 5, bots().indexOf(b) - 2))).slice(0, 5);
    if (!near.includes(b)) near.splice(-1, 1, b);
    $('#pl-near').innerHTML = near.map(x => `<button type="button" data-near="${esc(x.id)}" aria-pressed="${x === b}" title="${esc(x.title)}">${face(x, 44)}<span>${esc(x.name)}</span><span class="small muted">${elo(x) ?? ''}</span></button>`).join('');
    $$('[data-near]').forEach(n => n.addEventListener('click', () => { const id = n.dataset.near; choose(botOf(id), 'near'); $(`[data-near="${CSS.escape(id)}"]`)?.focus(); }));
    $$('.pl-gallery [data-bot]').forEach(x => x.setAttribute('aria-pressed', x.dataset.bot === b.id));
    if (changed) panel(b);
    if (from === 'gallery' && narrow()) $('#pl-chosen').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  }

  /** Their own teams are for the newest regulation. In the others they take one that did well there. */
  const teamsOf = b => (S.format === S.formats[0].id ? b.teams || [] : []);
  /** The species of a paste: "Nickname (Species) (F) @ Item". */
  const sixOf = paste => paste.trim().split(/\n\s*\n/).map(t => t.trim().split('\n')[0].replace(/\s*@.*$/, '').replace(/\s*\([MF]\)\s*$/, '').trim()).filter(Boolean).map(l => l.match(/\(([^)]+)\)$/)?.[1] || l);

  /** The teams you can take. */
  function myTeams() {
    const out = [];
    if (S.my.team.length) out.push({ id: 'mine', label: 'Yours, from the Battle Assistant', paste: $('#my-paste').value });
    let kept = [];
    try { kept = savedTeams(); } catch { /* broken storage */ }
    for (const t of Array.isArray(kept) ? kept : []) if (t?.format === S.format && t.paste) out.push({ id: `saved:${t.name}`, label: t.name, group: 'Your saved teams', paste: t.paste });
    for (const t of curated?.teams || []) if (t.paste) out.push({ id: `tested:${t.name}`, label: t.name, group: 'Tested teams', paste: t.paste });
    for (const e of (curated?.events || []).slice(0, 4)) for (const t of e.teams.slice(0, 8)) if (t.paste) out.push({ id: `event:${e.name}:${t.player}`, label: `${t.player} (${t.place}), ${t.pokemon.slice(0, 2).join(' + ')}…`, group: e.name, paste: t.paste });
    return [...out, { id: 'paste', label: 'Paste a team…', paste: set.paste || '' }];
  }

  function panel(b) {
    const e = engineOf(b), r = resultOf(b.id), closedOk = !e?.sheets || e.sheets.includes('closed'), own = teamsOf(b);
    $('#pl-chosen').innerHTML = `
      <div class="pl-who" style="--bot:${hex(b.color)}">${face(b, 164)}<div><h2>${esc(b.name)}</h2><p>${esc(b.title)}</p><p>${rated(b)} ${trophy(b.id)}</p></div></div>
      <p class="pl-bubble">${esc(lineFor(b, 'hello') || 'Ready when you are.')}</p>
      <p>${esc(b.bio)}</p>
      ${r.w + r.l + r.t ? `<p class="muted small">You against ${esc(b.name)}: ${score(r)}.</p>` : ''}
      <label class="pl-label" for="pl-my-team">Your team</label>
      <select id="pl-my-team"></select>
      <textarea id="pl-paste" rows="6" class="hidden" aria-label="Your team, as a Showdown export" placeholder="Paste a team in Showdown export format"></textarea>
      <div id="pl-my-six" class="pl-six" role="status"></div>
      <label class="pl-label" for="pl-their-team">Their team</label>
      <select id="pl-their-team"><option value="">Surprise me</option>${own.map((t, i) => `<option value="${i}">${esc(t.name)}</option>`).join('')}</select>
      <div id="pl-their-six" class="pl-six"></div>
      <div class="pl-options">
        <label class="radio"><input type="radio" name="pl-sheets" value="open"> Open sheets</label>
        <label class="radio"><input type="radio" name="pl-sheets" value="closed" ${closedOk ? '' : 'disabled'}> Closed${closedOk ? '' : ' (not this engine)'}</label>
        <label class="checkbox"><input type="checkbox" id="pl-bo3"> Best of three</label>
      </div>
      <button type="button" class="primary pl-go" id="pl-go">Play</button>
      ${e?.bytes ? `<p class="muted small">Downloads ${mb(e.bytes)} the first time, and thinks on this device.</p>` : ''}
      <div id="pl-load" class="progress hidden" role="status"><div class="bar"></div><span class="label"></span></div>
      <p id="pl-says" class="error" role="alert"></p>
      ${e?.note && b.group === 'engine' ? `<p class="muted small">${esc(e.note)}</p>` : ''}`;
    const theirs = $('#pl-their-team'), was = set.botTeam[b.id];
    if (own[was]) theirs.value = String(was);
    const showTheirs = () => { $('#pl-their-six').innerHTML = theirs.value !== '' ? sixOf(own[theirs.value].paste).map(chip).join('') : `<span class="muted small">${own.length > 1 ? `One of ${own.length} teams, drawn when you start.` : own.length ? 'You’ll see it at team preview.' : 'A tournament team, drawn when you start.'}</span>`; };
    theirs.addEventListener('change', () => { if (theirs.value === '') delete set.botTeam[b.id]; else set.botTeam[b.id] = Number(theirs.value); write(KEYS.set, set); showTheirs(); });
    showTheirs();
    fillMine();
    $('#pl-my-team').addEventListener('change', x => { set.team = x.target.value; write(KEYS.set, set); takeTeam(); if (set.team === 'paste') $('#pl-paste').focus(); });
    $('#pl-paste').addEventListener('input', debounce(() => { if (!$('#pl-paste')) return; set.paste = $('#pl-paste').value; write(KEYS.set, set); takeTeam(); }, 400));
    $$('input[name=pl-sheets]').forEach(x => { x.checked = x.value === (closedOk && set.sheets === 'closed' ? 'closed' : 'open'); x.addEventListener('change', () => { set.sheets = x.value; write(KEYS.set, set); }); });
    $('#pl-bo3').checked = !!set.bo3;
    $('#pl-bo3').addEventListener('change', x => { set.bo3 = x.target.checked; write(KEYS.set, set); });
    $('#pl-go').addEventListener('click', start);
  }

  function fillMine() {
    const sel = $('#pl-my-team');
    if (!sel) return;
    const list = myTeams();
    const opt = t => `<option value="${esc(t.id)}">${esc(t.label)}</option>`;
    sel.innerHTML = [...new Set(list.map(t => t.group))].map(g => { const of = list.filter(t => t.group === g).map(opt).join(''); return g ? `<optgroup label="${esc(g)}">${of}</optgroup>` : of; }).join('');
    sel.value = (list.find(t => t.id === set.team) || list[0]).id;
    takeTeam();
  }
  async function takeTeam() {
    const n = ++taking, t = myTeams().find(x => x.id === $('#pl-my-team').value), box = $('#pl-my-six'), area = $('#pl-paste');
    area.classList.toggle('hidden', t?.id !== 'paste');
    if (t?.id === 'paste' && document.activeElement !== area) area.value = set.paste || '';
    mine = null;
    if (!t?.paste.trim()) { box.innerHTML = '<span class="muted small">Four Pokémon or more, please.</span>'; return; }
    try {
      const r = await api('/api/parse-team', { format: S.format, paste: t.paste });
      if (n !== taking || !box.isConnected) return;
      mine = r;
      box.innerHTML = r.team.map(x => chip(x.species)).join('') + (r.problems?.length ? `<div class="problems">⚠ ${r.problems.map(esc).join('<br>⚠ ')}</div>` : '');
    } catch (e) { if (n === taking && box.isConnected) box.innerHTML = `<span class="error small">${esc(e.message)}</span>`; }
  }

  /** The bot's engine, with a bar while it downloads. */
  async function loadEngine(b) {
    const box = $('#pl-load');
    if (!engineOf(b)) return;
    const said = p => { if (!box?.isConnected) return; $('.bar', box).style.width = `${Math.round(100 * p)}%`; $('.label', box).textContent = p >= 1 ? 'Starting the engine…' : `Loading ${b.name}: ${Math.round(100 * p)}%`; };
    box?.classList.remove('hidden');
    said(0);
    try { await PlayEngines.load(b.mind.engine, (done, total) => said(total ? Math.min(1, done / total) : Math.min(1, done))); } finally { box?.classList.add('hidden'); }
  }

  async function start() {
    const b = chosen, go = $('#pl-go'), says = $('#pl-says');
    says.textContent = '';
    go.disabled = true;
    try {
      if (!mine) await takeTeam();
      if (!mine || mine.team.length < 4) throw new Error('Choose a team of at least four Pokémon first.');
      const own = teamsOf(b), i = $('#pl-their-team').value;
      const theirs = own.length ? (i !== '' ? own[i] : pick(own)) : pick(myTeams().filter(t => /^(event|tested):/.test(t.id)));
      if (!theirs) throw new Error('There are no teams for the opponent in this regulation. Choose a newer one at the top.');
      const sheets = $('input[name=pl-sheets]:checked').value, best = $('#pl-bo3').checked ? 3 : 1, team = mine.team;
      const [their] = await Promise.all([api('/api/parse-team', { format: S.format, paste: theirs.paste }), loadEngine(b)]);
      if (chosen !== b || !go.isConnected) return;
      await begin({ bot: b.id, format: S.format, teams: [team, their.team], sheets }, { best, you: 0, bot: 0, no: 1 });
    } catch (e) { says.textContent = e.message; } finally { go.disabled = false; }
  }

  /* ---- the game ---- */

  const saved = () => { const g = read(KEYS.game, x => x.record && ['choices', 'teams', 'seed'].every(k => Array.isArray(x.record[k])), null); return g && botOf(g.record.bot) ? g : null; };
  const keep = g => write(KEYS.game, { record: g.record, series: g.series, unrated: g.unrated });

  async function begin({ bot, format, teams, sheets }, series) {
    const g = { record: { format, seed: [...crypto.getRandomValues(new Uint16Array(4))], bot, teams, sheets, choices: [] }, series, unrated: false };
    await open(g);
    keep(g);
    say(g, 'preview', {}, true);
  }
  async function resume(g) {
    try {
      const n = x => Number(x) || 0, s = g.series || {};
      await open({ record: g.record, unrated: !!g.unrated, series: { best: s.best === 3 ? 3 : 1, you: n(s.you), bot: n(s.bot), no: n(s.no) || 1 } });
    } catch (e) {
      // Broken, or made by another version of the app: it can't go on.
      write(KEYS.game, null);
      home();
      $('#pl-says').textContent = `Your last game can’t be continued: ${e.message}`;
    }
  }
  async function open(g) {
    g.view = await api('/api/play/view', { record: g.record });
    if (g.view.error) throw new Error(g.view.error);
    g.bot = botOf(g.record.bot);
    game = g;
    layout(g);
    settle(g);
    $('.pl-game').scrollIntoView({ block: 'start' });
  }
  function leave(g) {
    g.skip?.();
    g.step = null;
    game = null;
    if (engineOf(g.bot)) PlayEngines.stop();
    home();
  }

  function layout(g) {
    const b = g.bot;
    el().innerHTML = `<div class="pl-game" style="--bot:${hex(b.color)}">
      <div class="card pl-stage">
        <div class="pl-bar">${face(b, 84)}<div class="pl-name"><b>${esc(b.name)}</b> <span class="small">${rated(b)}</span><div class="pl-left" id="pl-left-bot"></div></div>
          <div class="pl-talk"><p class="pl-bubble hidden" id="pl-bubble"></p></div></div>
        <div id="pl-field"></div>
        <div class="pl-bar mine"><div class="pl-name"><b>You</b> <span id="pl-score" class="small muted"></span><div class="pl-left" id="pl-left-you"></div></div>
          <div class="pl-tools"><button type="button" class="small" id="pl-hint" title="What Stockvish Dragonite would do in your place. The game won’t count then">Hint</button><button type="button" class="small" id="pl-back"title="Play your last turn again. The game won’t count then">Take back</button><button type="button" class="small" id="pl-resign">Resign</button><button type="button" class="small" id="pl-leave" title="Your game waits for you">Leave</button></div></div>
        <p id="pl-tip" class="pl-tip hidden" role="status"></p>
        <div id="pl-ask" class="pl-ask" tabindex="-1" role="group" aria-label="Your choice"></div>
        <p id="pl-error" class="error" role="alert"></p>
      </div>
      <div class="pl-aside">
        <div class="card pl-log-card"><h3 id="pl-log-title">What happened</h3><div id="pl-log" class="pl-log" role="log" aria-live="polite" aria-labelledby="pl-log-title" tabindex="0"></div>
          <label class="checkbox small"><input type="checkbox" id="pl-quick" ${set.quick ? 'checked' : ''}> Go straight to the end of each turn</label></div>
        <details class="card pl-sheets" id="pl-sheets"><summary><b>Both teams</b></summary><div></div></details>
      </div></div>`;
    $('#pl-leave').addEventListener('click', () => leave(g));
    $('#pl-hint').addEventListener('click', () => hint(g));
    $('#pl-back').addEventListener('click', () => takeBack(g));
    $('#pl-resign').addEventListener('click', () => resignAsk(g));
    $('#pl-quick').addEventListener('change', e => { set.quick = e.target.checked; write(KEYS.set, set); g.skip?.(); });
  }

  /** The page as the view has it, and the next question. */
  function settle(g) {
    const v = g.view, at = side => [0, 1].map(i => v[side].mons.find(m => m.slot === i) || null);
    g.stage = { you: at('you'), bot: at('bot') };
    drawField(g);
    drawLog(g, v.events.length);
    drawSheets(g);
    $('#pl-score').textContent = [g.series.best > 1 ? `game ${g.series.no}, ${g.series.you}–${g.series.bot}` : '', g.unrated ? 'not counted' : ''].filter(Boolean).join(' · ');
    g.busy = false;
    g.pick = fresh();
    tools(g);
    if (v.winner) return end(g);
    g.thinking = v.needs.bot ? think(g) : null;
    if (v.needs.you) return ask(g);
    $('#pl-ask').innerHTML = `<p class="muted">${esc(g.bot.name)} is choosing who comes in…</p>`;
    advance(g);
  }
  const fresh = () => ({ parts: [], flag: '', move: null });
  function tools(g) {
    const over = !!g.view.winner;
    $('#pl-back').disabled = g.busy || !g.record.choices.some(c => c.you);
    $('#pl-resign').disabled = !!g.busy;
    $('#pl-hint').disabled = !!g.busy || !g.view.needs.you || g.hinting === g.view;
    if (g.busy || g.hinting !== g.view) $('#pl-tip').classList.add('hidden');
    $('#pl-hint').classList.toggle('hidden', over || !S.rustAvailable || !fmt()?.champions);
    for (const id of ['#pl-back', '#pl-resign']) $(id).classList.toggle('hidden', over);
  }

  /** The bot's choice for this decision point. It gets the record as it is before yours. */
  function think(g) {
    const record = g.record, t = { ready: false };
    t.job = (async () => {
      const q = await api('/api/play/ask', { record });
      let reply;
      if (q.msg) try { reply = await PlayEngines.ask(q.engine, q.msg); } catch (e) { reply = { error: e.message || 'it stopped' }; }
      if (g.thinking !== t) return null; // left, or taken back
      return api('/api/play/decide', reply ? { record, reply } : { record });
    })();
    t.job.catch(() => { /* told when the turn needs it */ }).finally(() => { t.ready = true; });
    return t;
  }

  /** What the app's own engine would do in your place: it sees what you see. */
  async function hint(g) {
    const v = g.hinting = g.view, tip = $('#pl-tip'), here = () => game === g && g.view === v && !g.busy;
    tools(g);
    tip.textContent = 'Dragonite is looking…';
    tip.classList.remove('hidden');
    try {
      const r = await askRust(await api('/api/play/hint', { record: g.record }), 0);
      if (!here()) return;
      if (r.error || !r.choice) throw new Error(r.error || 'no answer');
      g.unrated = true;
      keep(g);
      const team = /^team\s*(.+)$/.exec(r.choice), name = i => v.preview.you[i - 1]?.species;
      const said = team ? (n => `Lead ${n.slice(0, 2).join(' and ')}, with ${n.slice(2).join(' and ')} in the back`)((/[\s,]/.test(team[1]) ? team[1].split(/[\s,]+/) : [...team[1]]).map(Number).map(name).slice(0, 4))
        : r.choice.split(',').map((c, i) => { const o = optionFor(v.options[i] || [], c); return o && o.kind !== 'pass' ? `${o.kind === 'move' ? `${inSlot(v, 'you', i)?.species || 'It'}: ` : ''}${o.label}` : ''; }).filter(Boolean).join(' · ');
      if (!said) throw new Error('no answer');
      const win = r.value ?? r.p1_win;
      tip.innerHTML = `<b>Dragonite would play</b> ${esc(said)}.${typeof win === 'number' && !team ? ` <span class="muted">It gives you ${Math.round(win * 100)}%.</span>` : ''}`;
    } catch (e) {
      if (!here()) return;
      g.hinting = null;
      tools(g);
      tip.textContent = `There is no hint this time: ${e.message}`;
      tip.classList.remove('hidden');
    }
  }
  /** An engine's writing of a choice may leave out a target there is only one of, or put Mega first. */
  function optionFor(list, choice) {
    const read = c => { const [kind, n, ...more] = c.trim().split(/\s+/); return { what: `${kind} ${n || ''}`, flag: more.filter(x => !/^-?\d$/.test(x)).join(), target: more.find(x => /^-?\d$/.test(x)) || '' }; };
    const want = read(choice), fits = list.filter(o => { const h = read(o.choice); return h.what === want.what && h.flag === want.flag; });
    return fits.find(o => read(o.choice).target === want.target) || (fits.length === 1 ? fits[0] : undefined);
  }

  /** Your choice is made, if there was one: with the bot's, the turn happens. */
  async function advance(g, you) {
    const step = g.step = {}, t = g.thinking, gone = () => game !== g || g.step !== step;
    g.busy = true;
    tools(g);
    aim(g);
    $('#pl-error').textContent = '';
    try {
      if (t && !t.ready) {
        if (you) waiting(g);
        const slow = setTimeout(() => { if (!gone()) say(g, 'thinking'); }, 2500);
        try { await t.job; } finally { clearTimeout(slow); }
        if (gone()) return;
      }
      const d = t && await t.job;
      if (d?.fallback) g.fallback = d.fallback;
      const record = { ...g.record, choices: [...g.record.choices, { ...(you ? { you } : {}), ...(d ? { bot: d.choice } : {}) }] };
      if (you) $('#pl-change')?.remove();
      const v = await api('/api/play/view', { record });
      if (gone()) return;
      if (v.error) throw new Error(v.error);
      const from = v.from?.[record.choices.length - 1] ?? g.view.events.length;
      Object.assign(g, { record, view: v });
      keep(g);
      await playOut(g, from);
      if (gone()) return;
      react(g, from);
      settle(g);
    } catch (e) {
      if (gone()) return;
      g.busy = false;
      g.pick = fresh();
      tools(g);
      if (g.view.needs.bot) g.thinking = think(g);
      if (g.view.needs.you) ask(g);
      else { $('#pl-ask').innerHTML = '<button type="button" class="primary" id="pl-retry">Try again</button>'; $('#pl-retry').addEventListener('click', () => advance(g)); }
      $('#pl-error').textContent = e.message;
    }
  }
  function waiting(g) {
    $('#pl-ask').innerHTML = `<div class="pl-waiting"><p role="status"><span class="pl-dots" aria-hidden="true"><i></i><i></i><i></i></span>${esc(g.bot.name)} is thinking</p><button type="button" class="small" id="pl-change">Change my choice</button></div>`;
    $('#pl-change').addEventListener('click', () => { g.step = null; g.busy = false; g.pick = fresh(); tools(g); ask(g); });
  }

  /* ---- the field ---- */

  const hpText = (m, side) => (side === 'you' && m.max ? `${m.now ?? Math.round((m.max * m.hp) / 100)}/${m.max}` : `${m.hp}%`);
  const statusOf = m => STATUS[m.status] || m.status;
  function spot(m, side, slot) {
    if (!m || m.fainted) return `<div class="pl-spot ${side} empty" data-spot="${side}${slot}"><span class="muted small">${m ? `${esc(m.species)} fainted` : ''}</span></div>`;
    const boosts = Object.entries(m.boosts || {}).filter(([, n]) => n), about = [m.itemLost ? `${m.item || 'item'} gone` : m.item, m.ability].filter(Boolean).join(' · ');
    return `<div class="pl-spot ${side}" data-spot="${side}${slot}">
      <div class="pl-pic">${big(m.species, side === 'you')}</div>
      <div class="pl-plate"><div class="pl-mon"><b>${esc(m.species)}</b><span class="pl-types">${(m.types || []).map(typeTag).join('')}</span></div>
        <div class="pl-hp"><i style="width:${Math.max(0, Math.min(100, m.hp))}%;background:${hpColor(m.hp)}"></i></div>
        <div class="pl-tags"><span class="pl-num"><span class="pl-sr">HP </span><span>${esc(hpText(m, side))}</span></span>${m.status ? `<span class="pl-tag bad">${esc(statusOf(m))}</span>` : ''}${m.tera ? `<span class="pl-tag">Tera ${esc(m.tera)}</span>` : ''}${boosts.map(([k, n]) => `<span class="pl-tag ${n > 0 ? 'up' : 'down'}">${n > 0 ? '+' : '−'}${Math.abs(n)} ${STAT[k] || esc(k)}</span>`).join('')}${(m.effects || []).map(x => `<span class="pl-tag">${esc(x)}</span>`).join('')}</div>
        ${about ? `<div class="pl-about">${esc(about)}</div>` : ''}</div></div>`;
  }
  const conds = list => (list || []).map(c => `<span class="pl-cond">${esc(c)}</span>`).join('');

  function drawField(g) {
    const v = g.view, row = side => `<div class="pl-row">${[0, 1].map(i => spot(g.stage[side][i], side, i)).join('')}</div>`;
    const out = v.needs.you !== 'preview' && (v.you.mons.length || v.bot.mons.length);
    $('.pl-game').classList.toggle('before', !out);
    $('#pl-field').innerHTML = !out ? '' : `<div class="pl-field">
      <div class="pl-conds">${conds(v.bot.conditions)}</div>${row('bot')}
      <div class="pl-mid"><b>${v.turn ? `Turn ${v.turn}` : ''}</b><span class="pl-caption" id="pl-caption"></span><span class="pl-weather">${conds(v.field)}</span><button type="button" class="small hidden" id="pl-skip" title="Space or Enter">Skip ▸</button></div>
      ${row('you')}<div class="pl-conds">${conds(v.you.conditions)}</div></div>`;
    for (const side of ['bot', 'you']) {
      const n = v[side].left;
      $(`#pl-left-${side}`).innerHTML = out ? `<span class="pl-balls" aria-hidden="true">${[0, 1, 2, 3].map(i => `<i class="${i < n ? '' : 'out'}"></i>`).join('')}</span><span class="small muted">${n} left</span>` : '';
    }
  }

  function drawLog(g, upTo) {
    const box = $('#pl-log'), list = g.view.events, end = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    let n = Number(box.dataset.n) || 0;
    if (n > upTo) { box.innerHTML = ''; n = 0; }
    for (; n < upTo; n++) { const e = list[n]; box.insertAdjacentHTML('beforeend', e.kind === 'turn' ? `<h4>${esc(e.text)}</h4>` : `<p class="${esc(e.kind)}${e.side == null ? '' : e.side ? ' them' : ' me'}">${esc(e.text)}</p>`); }
    box.dataset.n = n;
    if (end) box.scrollTop = box.scrollHeight;
  }

  /** Everything you may know about both teams: the sheets, and what has been shown. */
  function drawSheets(g) {
    const v = g.view, line = m => `<li class="${m.fainted ? 'gone' : ''}">${showdownSprite(m.species)}<div><b>${esc(m.species)}</b> <span class="small muted">${esc(m.note)}</span><div class="small">${[m.itemLost ? `${m.item || 'item'} gone` : m.item, m.ability].filter(Boolean).map(esc).join(' · ')}</div><div class="small muted">${(m.moves || []).map(x => esc(x.name || x)).join(', ')}</div></div></li>`;
    const known = side => {
      const out = v[side].mons.map(m => ({ ...m, note: m.fainted ? 'fainted' : `${hpText(m, side)}${m.status ? `, ${statusOf(m)}` : ''}` }));
      for (const p of side === 'you' ? v.preview.you.map(s => ({ species: s.species, set: s })) : v.preview.bot)
        if (!out.some(m => samePokemon(m.species, p.species))) out.push({ species: p.species, note: v.needs.you === 'preview' ? '' : side === 'you' ? 'not brought' : 'not seen yet', item: p.set?.item, ability: p.set?.ability, moves: p.set?.moves });
      return `<ul class="pl-list">${out.map(line).join('')}</ul>`;
    };
    $('#pl-sheets > div').innerHTML = `<h4>${esc(g.bot.name)}</h4>${known('bot')}<h4>You</h4>${known('you')}`;
  }

  /** On a small screen the field is above the choices: each is brought into view when it's its turn, if it isn't there. */
  function lookAt(box) {
    const at = box.getBoundingClientRect(), top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 0);
    if (at.top >= top - 4 && at.top < (narrow() ? 40 : innerHeight / 3)) return;
    box.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---- a turn, event by event ---- */

  async function playOut(g, from) {
    const list = g.view.events.slice(from);
    $('#pl-ask').innerHTML = '';
    lookAt($('.pl-game'));
    if (set.quick || calm() || document.hidden || !$('.pl-field')) return;
    let skipped = false, wake = () => {};
    const button = $('#pl-skip');
    g.skip = () => { skipped = true; wake(); };
    button.classList.remove('hidden');
    button.addEventListener('click', g.skip);
    for (let i = 0; i < list.length && !skipped; i++) {
      const e = list[i];
      drawLog(g, from + i + 1);
      if (e.kind !== 'turn') $('#pl-caption').textContent = e.text;
      enact(g, e);
      await new Promise(r => { wake = r; setTimeout(r, PACE[e.kind] || 450); });
    }
    g.skip = null;
  }
  const again = (box, cls) => { box.classList.remove(cls); void box.offsetWidth; box.classList.add(cls); };
  /** One event on the field. */
  function enact(g, e) {
    if (e.side == null || e.slot == null) return;
    const side = e.side ? 'bot' : 'you', was = g.stage[side][e.slot], box = $(`[data-spot="${side}${e.slot}"]`);
    if (e.kind === 'switch' && e.hp == null) { // two partners swapped places
      g.stage[side].reverse();
      for (const i of [0, 1]) $(`[data-spot="${side}${i}"]`).outerHTML = spot(g.stage[side][i], side, i);
      return;
    }
    if (e.kind === 'switch') {
      const now = g.view[side].mons.find(m => samePokemon(m.species, e.species));
      const m = g.stage[side][e.slot] = { ...now, species: e.species, fainted: false, hp: e.hp ?? 100, now: undefined, boosts: {}, effects: [] };
      box.outerHTML = spot(m, side, e.slot);
      $(`[data-spot="${side}${e.slot}"]`).classList.add('enter');
      return;
    }
    if (!was || was.fainted) return;
    if (e.kind === 'faint') return void box.classList.add('faint');
    if (e.kind === 'move') again(box, 'act');
    if (e.species && e.species !== was.species && samePokemon(e.species, was.species)) {
      was.species = e.species;
      $('.pl-pic', box).innerHTML = big(e.species, side === 'you');
      $('.pl-mon b', box).textContent = e.species;
    }
    if (e.hp == null) return;
    if (e.hp < was.hp) again(box, 'hurt');
    Object.assign(was, { hp: e.hp, now: undefined });
    Object.assign($('.pl-hp > i', box).style, { width: `${e.hp}%`, background: hpColor(e.hp) });
    $('.pl-num > :last-child', box).textContent = hpText(was, side);
  }

  /* ---- what the bot says ---- */

  function lineFor(b, mood, facts = {}) {
    const list = (b.lines?.[mood] || []).filter(l => [...l.matchAll(/\{(\w+)\}/g)].every(m => facts[m[1]]));
    return list.length ? pick(list).replace(/\{(\w+)\}/g, (_, k) => facts[k]) : '';
  }
  /** Not every turn, unless it's worth it. */
  function say(g, mood, facts, always) {
    const n = g.record.choices.length, box = $('#pl-bubble');
    if (!always && n - (g.spoke ?? -9) < 2) return false;
    const line = lineFor(g.bot, mood, facts);
    if (!line) return false;
    g.spoke = n;
    box.textContent = line;
    box.classList.remove('hidden');
    return true;
  }
  /** At most one line for what just happened, the most telling first. */
  function react(g, from) {
    const v = g.view, found = [], hp = {}, name = s => String(s || '').replace(/-Mega.*$/, '');
    if (v.winner) return;
    let by = null;
    v.events.forEach((e, i) => {
      const key = `${e.side}${name(e.species)}`, was = hp[key] ?? 100;
      if (e.hp != null) hp[key] = e.hp;
      if (e.kind === 'move' || e.kind === 'turn') by = e;
      if (i < from) return;
      if (e.kind === 'faint') found.push(e.side ? [4, 'lostmon', { mon: name(e.species) }] : [5, 'ko', { foe: name(e.species) }]);
      if (/ Mega Evolved$/.test(e.text) && e.side === 1) found.push([3.5, 'mega', { mon: name(e.species) }]);
      if (/^Critical hit/.test(e.text) && e.side === 0 && by?.side === 1) found.push([3, 'crit']);
      if (/ missed/.test(e.text) && e.side === 1) found.push([3, 'miss']);
      if (/ was protected/.test(e.text) && e.side === 1) found.push([1, 'protect']);
      if (e.kind === 'damage' && e.side === 0 && by?.side === 1 && was - e.hp >= 45) found.push([1.5, 'hit', { foe: name(e.species) }]);
    });
    const lead = v.bot.left - v.you.left;
    if (Math.abs(lead) > 1) found.push([2, lead > 0 ? 'ahead' : 'behind']);
    for (const [weight, mood, facts] of found.sort((a, b) => b[0] - a[0])) {
      if (weight < 2 && Math.random() < 0.5) continue;
      if (say(g, mood, facts, weight >= 5)) return;
    }
    $('#pl-bubble').classList.toggle('hidden', g.record.choices.length - (g.spoke ?? -9) > 1);
  }

  /* ---- your choice ---- */

  function ask(g) {
    const box = $('#pl-ask'), held = document.activeElement === document.body || box.contains(document.activeElement);
    if (g.view.needs.you === 'preview') askPreview(g, box); else askTurn(g, box);
    if (held && !g.busy) box.focus({ preventScroll: true });
    if (!g.busy && g.view.needs.you !== 'preview' && box.getBoundingClientRect().bottom > innerHeight) box.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'nearest' });
  }

  function askPreview(g, box) {
    const v = g.view, many = Math.min(4, v.preview.you.length), order = g.pick.parts;
    box.innerHTML = `<div class="pl-preview">
      <div><h3>${esc(g.bot.name)}’s team</h3><ul class="pl-list">${v.preview.bot.map(m => `<li>${showdownSprite(m.species)}<div><b>${esc(m.species)}</b>${m.set ? `<div class="small">${esc([m.set.item, m.set.ability].filter(Boolean).join(' · '))}</div><div class="small muted">${(m.set.moves || []).map(esc).join(', ')}</div>` : ''}</div></li>`).join('')}</ul></div>
      <div><h3>Bring ${many}. The first two lead</h3>
        <div class="pl-bring">${v.preview.you.map((s, i) => { const k = order.indexOf(i); return `<button type="button" data-bring="${i}" aria-pressed="${k >= 0}"><span class="pl-place">${k < 0 ? '' : `<b>${k + 1}</b>${k < 2 ? 'Lead' : 'Back'}`}</span>${showdownSprite(s.species)}<span><b>${esc(s.species)}</b><br><span class="small muted">${esc(s.item || '')}</span></span></button>`; }).join('')}</div>
        <div class="row"><button type="button" class="primary" id="pl-bring-go" ${order.length === many ? '' : 'disabled'}>${order.length === many ? 'Start the battle' : `Choose ${many - order.length} more`}</button>${order.length ? '<button type="button" id="pl-bring-clear">Clear</button>' : ''}</div>
        <p class="muted small pl-keys"><kbd>1</kbd> to <kbd>${v.preview.you.length}</kbd> picks, <kbd>Enter</kbd> starts.</p></div></div>`;
    const redo = i => { askPreview(g, box); $(`[data-bring="${i}"]`).focus({ preventScroll: true }); };
    $$('[data-bring]', box).forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.bring), k = order.indexOf(i);
      if (k >= 0) order.splice(k, 1); else if (order.length < many) order.push(i);
      redo(i);
    }));
    $('#pl-bring-clear')?.addEventListener('click', () => { order.length = 0; redo(0); });
    $('#pl-bring-go').addEventListener('click', () => { if (!g.busy) advance(g, `team ${order.map(i => i + 1).join('')}`); });
  }

  /** What the next Pokémon can do, after the parts chosen before it: not every pair goes together. */
  function allowed(g) {
    const v = g.view, { parts } = g.pick, i = parts.length;
    if (g.pairsOf !== v) { g.pairsOf = v; g.pairs = (v.legal || []).map(l => l.split(', ')); }
    const ok = new Set(g.pairs.filter(l => parts.every((p, k) => l[k] === p)).map(l => l[i]));
    return (v.options[i] || []).filter(o => ok.has(o.choice));
  }
  const inSlot = (v, side, i) => v[side].mons.find(m => m.slot === i);
  const targetOf = (v, o) => (o.target ? inSlot(v, o.target > 0 ? 'bot' : 'you', Math.abs(o.target) - 1) : null);

  function askTurn(g, box) {
    const v = g.view, p = g.pick, n = v.options.length;
    // A Pokémon with nothing to decide passes by itself.
    for (let o; p.parts.length < n && (o = allowed(g)).length === 1 && o[0].kind === 'pass';) p.parts.push(o[0].choice);
    if (p.parts.length >= n) { advance(g, p.parts.join(', ')); return; }
    const i = p.parts.length, all = allowed(g), mon = inSlot(v, 'you', i), coming = v.needs.you === 'switch', name = mon?.species || '';
    const flags = ['mega', 'tera'].filter(f => all.some(o => o[f])), moves = [];
    for (const o of all.filter(x => x.kind === 'move' && (p.flag ? x[p.flag] : !x.mega && !x.tera))) {
      const id = o.choice.split(' ')[1], m = moves.find(x => x.id === id);
      if (m) m.opts.push(o); else moves.push({ id, info: mon?.moves?.find(x => x.id === o.move), name: o.label.replace(/ [→(].*$/, ''), opts: [o] });
    }
    // Moves it can't use stay in their place, greyed out.
    const known = coming ? [] : (mon?.moves || []).map(info => moves.find(m => m.info === info) || { info, name: info.name, opts: [] });
    const shown = [...(moves.some(m => m.info) ? known : []), ...moves.filter(m => !m.info)];
    const aimed = p.move && moves.find(m => m.id === p.move), switches = all.filter(o => o.kind === 'switch'), rest = all.filter(o => o.kind === 'pass');
    const did = p.parts.map((c, k) => [inSlot(v, 'you', k)?.species, v.options[k].find(o => o.choice === c)]).filter(x => x[1]?.kind !== 'pass');
    const moveButton = ({ info: d, name: called, opts, id }, k) => `<button type="button" class="pl-move" data-move="${esc(id)}" ${opts.length ? '' : 'disabled'} style="--t:${TYPE_COLOURS[d?.type] || 'var(--line)'}" title="${esc(d?.desc || '')}"><b>${esc(called)}</b>
      <span class="small">${d ? `${typeTag(d.type)} ${d.category === 'Status' ? 'Status' : `${d.power || '—'} ${d.category}`}` : ''}</span><span class="small muted">${opts.length ? '' : 'Can’t be used · '}${d ? `PP ${d.pp}/${d.maxpp}${d.accuracy < 100 && d.accuracy !== true ? ` · hits ${d.accuracy}%` : ''}` : ''}</span><kbd aria-hidden="true">${k + 1}</kbd></button>`;
    const monButton = (o, m, note, key) => `<button type="button" class="pl-switch" data-choice="${esc(o.choice)}">${m ? showdownSprite(m.species) : ''}<span><b>${esc(m?.species || o.label)}</b><br><span class="small">${esc(note)}</span></span><kbd aria-hidden="true">${key}</kbd></button>`;
    const switchButton = (o, k) => { const m = v.you.mons[o.switchTo - 1]; return monButton(o, m, m.fainted ? 'Bring it back' : `${hpText(m, 'you')}${m.status ? ` · ${statusOf(m)}` : ''}`, coming ? k + 1 : k + 5); };
    const targets = aimed && aimed.opts.slice().sort((a, b) => (b.target > 0) - (a.target > 0));
    box.innerHTML = `
      ${did.length ? `<div class="pl-done"><span>${did.map(([who, o]) => `<b>${esc(who || 'It')}</b>: ${esc(o.label)}`).join('<br>')}</span><button type="button" class="small" id="pl-undo">Undo</button></div>` : ''}
      <div class="pl-q"><h3>${aimed ? `${esc(aimed.name)}: at which one?` : coming ? (name ? `Who comes in for ${esc(name)}?` : 'Who comes in?') : `What should ${esc(name)} do?`}</h3>
        ${aimed ? '<button type="button" class="small" id="pl-other">Another move</button>' : flags.map(f => `<label class="checkbox pl-mega"><input type="checkbox" data-flag="${f}" ${p.flag === f ? 'checked' : ''}> ${f === 'mega' ? 'Mega Evolve' : 'Terastallize'}</label>`).join('')}</div>
      ${aimed ? `<div class="pl-switches">${targets.map((o, k) => { const m = targetOf(v, o); return monButton(o, m, m ? `${o.target > 0 ? '' : 'Your own · '}${m.hp}%` : '', k + 1); }).join('')}</div>` : `
      ${shown.length ? `<div class="pl-moves">${shown.map(moveButton).join('')}</div>` : ''}
      ${switches.length ? `${coming ? '' : '<p class="pl-or small muted">or switch to</p>'}<div class="pl-switches">${switches.map(switchButton).join('')}</div>` : ''}
      ${rest.map(o => `<p><button type="button" data-choice="${esc(o.choice)}">${coming ? 'Nobody in this place' : 'Do nothing'}</button></p>`).join('')}`}`;
    const redo = () => { askTurn(g, box); if (!g.busy) ($('.pl-move:not(:disabled), .pl-switch', box) || box).focus({ preventScroll: true }); };
    g.take = choice => { p.parts.push(choice); p.move = null; p.flag = ''; redo(); };
    $$('[data-choice]', box).forEach(b => b.addEventListener('click', () => g.take(b.dataset.choice)));
    $$('[data-move]', box).forEach(b => b.addEventListener('click', () => { const m = moves.find(x => x.id === b.dataset.move); if (m.opts.length === 1) g.take(m.opts[0].choice); else { p.move = m.id; redo(); } }));
    $$('[data-flag]', box).forEach(b => b.addEventListener('change', () => { p.flag = b.checked ? b.dataset.flag : ''; askTurn(g, box); $(`[data-flag="${b.dataset.flag}"]`).focus(); }));
    $('#pl-other')?.addEventListener('click', () => { p.move = null; redo(); });
    $('#pl-undo')?.addEventListener('click', () => { g.pick = fresh(); redo(); });
    aim(g, targets);
  }

  /** On the field: who is choosing, and whom it can aim at (a tap there does it too). */
  function aim(g, targets) {
    $$('.pl-spot').forEach(s => { s.classList.remove('turn', 'aim'); s.onclick = null; });
    if (g.busy) return;
    $(`[data-spot="you${g.pick.parts.length}"]`)?.classList.add('turn');
    for (const o of targets || []) {
      const s = o.target && $(`[data-spot="${o.target > 0 ? 'bot' : 'you'}${Math.abs(o.target) - 1}"]`);
      if (s) { s.classList.add('aim'); s.onclick = () => g.take(o.choice); }
    }
  }

  function keys(e) {
    const g = game;
    if (!g || e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('#tab-play').classList.contains('hidden') || e.target.closest?.('input:not([type=checkbox]), select, textarea')) return;
    const on = e.target.closest?.('button, summary, a, input'), box = $('#pl-ask'), n = Number(e.key);
    let b = null;
    if (g.skip) b = !on && [' ', 'Enter', 'Escape'].includes(e.key) ? $('#pl-skip') : null;
    else if (g.view.needs.you === 'preview' && !g.busy) b = n ? $$('[data-bring]', box)[n - 1] : e.key === 'Enter' && (!on || on.dataset.bring) ? $('#pl-bring-go') : null;
    else if (n) { const own = $$('.pl-move', box); b = own.length ? (n < 5 ? own[n - 1] : $$('.pl-switch', box)[n - 5]) : $$('.pl-switch', box)[n - 1]; }
    else if (e.key === 'm') b = $('[data-flag]', box);
    else if (['Escape', 'Backspace', 'z'].includes(e.key)) b = $('#pl-other') || $('#pl-undo') || $('#pl-change') || $('#pl-no');
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  }

  /* ---- taking back, giving up, the end ---- */

  async function takeBack(g) {
    if (g.busy) return;
    const choices = g.record.choices.slice();
    while (choices.length && !choices.at(-1).you) choices.pop();
    choices.pop();
    const record = { ...g.record, choices };
    g.busy = true;
    tools(g);
    try {
      const v = await api('/api/play/view', { record });
      if (game !== g) return;
      if (engineOf(g.bot) && g.thinking && !g.thinking.ready) PlayEngines.stop();
      Object.assign(g, { record, view: v, unrated: true, spoke: null });
      $('#pl-bubble').classList.add('hidden');
      keep(g);
      settle(g);
    } catch (e) { g.busy = false; tools(g); $('#pl-error').textContent = e.message; }
  }

  function resignAsk(g) {
    $('#pl-ask').innerHTML = `<div class="pl-sure"><p><b>Give up this game?</b> ${g.unrated ? 'It isn’t counted.' : 'It counts as a loss.'}</p><div class="row"><button type="button" class="primary" id="pl-yes">Resign</button><button type="button" id="pl-no">Keep playing</button></div></div>`;
    $('#pl-no').focus({ preventScroll: true });
    $('#pl-no').addEventListener('click', () => ask(g));
    $('#pl-yes').addEventListener('click', async () => {
      if (g.busy) return;
      g.busy = true;
      try {
        const record = { ...g.record, forfeit: true }, v = await api('/api/play/view', { record });
        if (game !== g) return;
        if (engineOf(g.bot) && g.thinking && !g.thinking.ready) PlayEngines.stop();
        Object.assign(g, { record, view: v, thinking: null });
        settle(g);
      } catch (e) { g.busy = false; $('#pl-error').textContent = e.message; }
    });
  }

  function end(g) {
    const { winner: w } = g.view, b = g.bot, s = g.series, first = w === 'you' && !g.unrated && !beaten(b.id), up = nextUp(b);
    g.thinking = null;
    if (w !== 'tie') s[w]++;
    if (!g.unrated) addResult(b.id, w);
    write(KEYS.game, null);
    const line = w === 'tie' ? '' : lineFor(b, g.record.forfeit ? 'forfeit' : w === 'bot' ? 'win' : 'lose');
    $('#pl-bubble').textContent = line;
    $('#pl-bubble').classList.toggle('hidden', !line);
    const over = s.best === 1 || Math.max(s.you, s.bot) > s.best / 2;
    $('#pl-score').textContent = '';
    $('#pl-ask').innerHTML = `<div class="pl-end ${esc(w)}">
      <h2 tabindex="-1" id="pl-end-title">${w === 'tie' ? 'A tie' : w === 'you' ? 'You won' : `${esc(b.name)} won`}${s.best > 1 ? ` <span class="muted small">${over ? 'Best of three' : 'So far'}: ${s.you}–${s.bot}</span>` : ''}</h2>
      <p>${first ? `${trophy(b.id)} <b>Your first win against ${esc(b.name)}.</b> ` : ''}${g.unrated ? 'Not counted, because you took a turn back.' : `Against ${esc(b.name)}: ${score(resultOf(b.id))}.`}${g.fallback ? ` <span class="muted small">Its engine didn’t answer every time (${esc(g.fallback)}), and it played more simply then.</span>` : ''}</p>
      <div class="row wrap"><button type="button" class="primary" id="pl-again">${over ? 'Rematch' : `Play game ${s.no + 1}`}</button>
        <button type="button" id="pl-review">Review this game</button>
        ${over && up ? `<button type="button" id="pl-next">Next: ${esc(up.name)}${elo(up) == null ? '' : ` (${elo(up)})`}</button>` : ''}
        <button type="button" id="pl-new">New opponent</button></div></div>`;
    $('#pl-end-title').focus({ preventScroll: true });
    const fail = e => { $('#pl-error').textContent = e.message; };
    $('#pl-again').addEventListener('click', () => begin(g.record, over ? { best: s.best, you: 0, bot: 0, no: 1 } : { ...s, no: s.no + 1 }).catch(fail));
    $('#pl-review').addEventListener('click', () => review(g).catch(fail));
    $('#pl-next')?.addEventListener('click', () => { chosen = up; leave(g); el().scrollIntoView({ block: 'start' }); });
    $('#pl-new').addEventListener('click', () => { leave(g); el().scrollIntoView({ block: 'start' }); });
  }

  /** The game as a replay in the Battle Assistant, from your side. */
  async function review(g) {
    const { log } = await api('/api/play/log', { record: g.record });
    showTab('battle');
    $('#import-card').open = true;
    $('#replay-source').value = log;
    $('#review-box').innerHTML = '';
    await loadReplay();
    if (!S.replay) return;
    S.replaySide = 0;
    renderReplay();
    $('#replay-view').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---- the tab ---- */

  async function show() {
    if (game) return;
    try {
      await loadCast();
      if (!cast.length) throw new Error('There are no opponents here yet.');
      if (format !== S.format) { format = S.format; curated = S.curated || null; }
      // The first time after a reload you're back in your game.
      const g = !resumed && saved();
      resumed = true;
      if (g) await resume(g); else home();
      if (!curated) {
        const f = format, c = await api(`/api/curated?format=${f}`).catch(() => null);
        if (f === format && c) { curated = c; fillMine(); }
      }
    } catch (e) {
      el().innerHTML = `<div class="card"><p class="error">${esc(e.message)}</p><button type="button" id="pl-reload">Try again</button></div>`;
      $('#pl-reload').addEventListener('click', show);
    }
  }
  function init() {
    const was = read(KEYS.set, x => !Array.isArray(x), {});
    for (const k of Object.keys(set)) if (typeof was[k] === typeof set[k] && was[k]) set[k] = was[k];
    document.addEventListener('keydown', keys);
    $('#format').addEventListener('change', () => { if (!$('#tab-play').classList.contains('hidden')) show(); });
  }
  return { init, show };
})();
