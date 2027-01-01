'use strict';
/**
 * The Coach tab: what to do next, and one place to start preparing, training and reviewing. The work itself is done by
 * the pages it opens (app.js): team preview, puzzles and the guided review. What it adds of its own:
 *
 *  - the opening book: your lead, its win chance and its weak spot against teams you're likely to meet;
 *  - habits: the kinds of slip your guided reviews keep finding, named only once there are enough of them.
 *
 * Everything it remembers stays in this browser: vgc.coachLog (reviewed games) and vgc.book (the last opening book).
 */
const Coach = (() => {
  const MAX_GAMES = 100, BOOK = 8;
  /** A habit needs this many cases, over this many games. */
  const CASES = 5, GAMES = 3;
  /** Games on each side of a "before and now" comparison. */
  const SPAN = 10;

  const read = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) ?? or; } catch { return or; } };
  const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* full or blocked: not kept */ } };
  const games = () => { const l = read('vgc.coachLog', []); return Array.isArray(l) ? l : []; };

  /** Remembers a guided review: once a game and side, however often it's reviewed. */
  function log(entry) {
    write('vgc.coachLog', [...games().filter(g => g.key !== entry.key), { ...entry, at: Date.now() }].slice(-MAX_GAMES));
    render();
  }

  /** The kinds of slip that repeat, most costly first. */
  function habits(list = games()) {
    const by = new Map();
    for (const g of list) for (const s of g.slips) for (const text of s.themes) {
      const e = by.get(text) || { text, cases: 0, games: new Set(), cost: 0 };
      e.cases++; e.games.add(g.key); e.cost += s.cost / s.themes.length;
      by.set(text, e);
    }
    return [...by.values()].filter(e => e.cases >= CASES && e.games.size >= GAMES).sort((a, b) => b.cost - a.cost).map(e => ({ ...e, games: e.games.size }));
  }

  /** Average accuracy of the last games against the ones before them; null until there are enough of both. */
  function trend(list = games()) {
    const a = list.filter(g => g.accuracy != null).map(g => g.accuracy), mean = x => Math.round(x.reduce((s, v) => s + v, 0) / x.length);
    return a.length < 2 * SPAN ? null : { now: mean(a.slice(-SPAN)), before: mean(a.slice(-2 * SPAN, -SPAN)) };
  }

  /** The one thing to do now. */
  function nextStep() {
    const due = duePuzzles().length, daily = dailyLog()[utcDay()];
    if (due) return { text: `${due} of your own puzzle${due === 1 ? ' is' : 's are'} due.`, why: 'They come from turns that cost you, and coming back to them is how they stick.', label: 'Play them', go: () => { open(); practiseMine(); } };
    if (!S.my.team.length) return { text: 'Start with your team.', why: 'The coach needs it for leads, openings and advice you can follow.', label: 'Paste my team', go: () => { showTab('battle'); $('#my-paste').focus(); } };
    if (!games().length) return { text: 'Review a game you lost.', why: 'It finds the turns that cost the most, and lets you try them again.', label: 'Choose a game', go: () => $('#coach-source').focus() };
    if (!daily) return { text: "Today's puzzle is waiting.", why: 'One turn from a top-rated game.', label: 'Daily puzzle', go: () => { open(); $('#puzzle-daily').click(); } };
    return { text: 'Prepare for your next opponent.', why: "See your lead against the teams you're likely to meet, and where each one is weak.", label: 'Opening book', go: () => $('#coach-book').click() };
  }
  /** Opens the part of the Battle Assistant where replays, reviews and puzzles are. */
  const open = () => { showTab('battle'); $('#import-card').open = true; };

  /* ---- opening book ---- */

  /**
   * Whom to prepare for, without the same six twice: teams that together look like the field forecast for the next major
   * (the first ones are a fair sample), a past regulation's major top cuts, or where there's neither, recent top cuts
   * with full lists. Of those the best runs come first: second of 200 beat more people than first of 70.
   */
  function field(c) {
    const six = list => list.map(baseId).sort().join(), seen = new Set([six(S.my.team.map(t => t.species))]), out = [];
    const all = c?.field?.teams?.length ? c.field.teams.map(t => ({ name: `${t.place ? `#${t.place} at` : 'A team from'} ${t.event}`, species: t.species, paste: t.paste }))
      : (c?.events || []).flatMap(e => e.teams.filter(t => t.paste).map(t => ({ name: `${t.player}, #${t.place}${e.players ? ` of ${e.players}` : ''} at ${e.name}`, run: (e.players || 64) / t.place, species: t.pokemon, paste: t.paste }))).sort((a, b) => b.run - a.run);
    for (const t of all) {
      const key = six(t.species);
      if (!seen.has(key)) { seen.add(key); out.push(t); }
    }
    return out.slice(0, BOOK);
  }
  /** The field file as the Meta tab's switches have it (the page's own fieldAs of src/engine/teamfinder.ts). */
  function drawn(f) {
    const s = f?.views && (Meta.setting() || f.setting), v = s && f.views.find(v => v.teams === s.teams && v.weight === s.weight);
    return v ? { ...f, setting: s, teams: v.order.map(i => f.teams[i] || f.more[i - f.teams.length]) } : f;
  }
  const sameSetting = (a, b) => a?.teams === b?.teams && a?.weight === b?.weight;
  /** What those teams are, for the foot of the book. */
  const fieldNote = f => (f?.forecast ? `Real teams from recent online events that together look like the field forecast for ${f.forecast}${vrText(f.setting)}` : f?.teams?.length ? "Teams from this regulation's majors" : 'Recent top-cut teams whose full lists were published');
  const bookKey = () => `${S.format}|${S.my.team.map(t => `${t.species}@${t.item}:${[...t.moves].sort()}`).sort().join('|')}`;

  /** Your best lead against one team, and why (/api/lead-coach): null when the quick games can't play one of the two. */
  async function opening(format, mine, paste) {
    const opp = (await api('/api/parse-team', { format, paste })).team, ask = { format, sheets: 'open', myTeam: mine, oppTeam: opp };
    const p = (await api('/api/engine-preview', ask)), th = p.theirs;
    const policy = (await askRust({ op: 'policy', who: 'self', id: Date.now(), log: th.log, request: th.request, sheets: 'open', teams: [th.teams[0], p.teams[0]], top: 90 }, 1).catch(() => null))?.policy;
    const quick = policy?.length ? await api('/api/quick-preview', { ...ask, policy, seen: [] }) : null;
    return quick && await api('/api/lead-coach', { ...ask, policy, seen: [], pick: quick.picks[0], quality: 'fast' });
  }

  let making = false;
  async function makeBook() {
    const box = $('#coach-book-out'), btn = $('#coach-book');
    if (making) return;
    try {
      if (S.my.team.length !== 6) throw new Error('Paste your team of six in the Battle Assistant first.');
      if (!useRust() || !(S.rustOps || []).includes('policy')) throw new Error('The opening book needs Stockvish Dragonite and a Pokémon Champions regulation. Choose them at the top.');
      const from = drawn(S.curated?.field), teams = field({ ...S.curated, field: from });
      if (!teams.length) throw new Error('There are no tournament lists for this regulation yet.');
      making = true; btn.disabled = true;
      const key = bookKey(), format = S.format, mine = S.my.team, rows = [];
      for (const [i, t] of teams.entries()) {
        if (key !== bookKey()) throw new Error('Your team or regulation changed, so the book was stopped.');
        showBook({ key, rows }, `Playing team ${i + 1} of ${teams.length}…`);
        const why = await opening(format, mine, t.paste);
        if (why) rows.push({ ...t, lead: why.pick.lead, back: why.pick.back, win: why.pick.win, margin: why.pick.margin, first: why.leads[0], weak: why.leads[why.weak], several: why.leads.length > 1 });
      }
      if (!rows.length) throw new Error("The quick games can't play your team, so there is no book for it.");
      const book = { key, rows, at: Date.now(), note: fieldNote(from), setting: from?.setting };
      write('vgc.book', book);
      showBook(book);
    } catch (e) { box.innerHTML = `<p class="error">${esc(e.message)}</p>`; }
    making = false; btn.disabled = false;
  }

  function showBook(book, status = '') {
    const box = $('#coach-book-out'), rows = book.rows.map((r, i) => ({ ...r, i })).sort((a, b) => a.win - b.win);
    const by = new Map();
    for (const r of rows) by.set(r.lead.join(' + '), (by.get(r.lead.join(' + ')) || 0) + 1);
    const [top, n] = [...by].sort((a, b) => b[1] - a[1])[0] || [];
    const now = drawn(S.curated?.field), old = !status && book.at && now?.setting && !sameSetting(book.setting || now.setting, now.setting);
    box.innerHTML = `${status ? `<p class="muted" role="status">${esc(status)}</p>` : ''}
      ${old ? `<p class="notice small" id="book-old">This book was made for another field${esc(vrText(book.setting))}. Make it again for the one chosen now${esc(vrText(now.setting))}.</p>` : ''}
      ${!status && rows.length ? `<p>Hardest: the team with <b>${rows[0].species.slice(0, 3).map(esc).join(', ')}</b> (${rows[0].win}%). ${n > 1 ? `Your usual lead is <b>${esc(top)}</b>, in ${n} of ${rows.length}.` : 'Each team asks for a different lead.'}</p>` : ''}
      ${rows.length ? `<div class="coach-book">${rows.map(r => `<div class="opening">
        <div class="team-strip">${r.species.map(sp => `<span class="mon-chip">${showdownSprite(sp)}${esc(sp)}</span>`).join('')}</div>
        <div class="muted small">${esc(r.name)}</div>
        <p>Lead <b>${r.lead.map(esc).join(' + ')}</b>, with ${r.back.map(esc).join(' and ')} behind. <span class="nowrap"><b>${r.win}%</b> <span class="muted small">±${r.margin}</span></span></p>
        <p class="small">They're likeliest to lead ${r.first.lead.map(esc).join(' + ')} (${r.first.share}%). ${r.several ? `Watch for <b>${r.weak.lead.map(esc).join(' + ')}</b>: ${r.weak.win}% there${r.weak.better.length ? `, where ${r.weak.better[0].lead.map(esc).join(' + ')} does better (${r.weak.better[0].win}%)` : ''}.` : ''}</p>
        <button class="small" data-study="${r.i}">Study this matchup</button></div>`).join('')}</div>
        <p class="muted small">${esc(book.note || fieldNote())}, on open sheets; stat points are the usual ones. From quick games scaled to real battles, so use it to choose what to study.${book.at ? ` Made ${new Date(book.at).toLocaleDateString()}.` : ''}</p>` : ''}`;
    $$('[data-study]', box).forEach(b => b.addEventListener('click', () => setOpponent({ paste: book.rows[Number(b.dataset.study)].paste })));
  }

  /* ---- the page ---- */

  function render() {
    const box = $('#coach-home');
    if (!box) return;
    const next = nextStep(), list = games(), found = habits(list), t = trend(list), mine = myPuzzles().length, st = puzzleStats();
    $('#coach-next').innerHTML = `<div><h2>${esc(next.text)}</h2><p class="muted">${esc(next.why)}</p></div><button class="primary" id="coach-go">${esc(next.label)}</button>`;
    $('#coach-go').addEventListener('click', next.go);
    $('#coach-mine').textContent = mine ? `Your puzzles (${duePuzzles().length} due of ${mine})` : 'Your puzzles';
    $('#coach-mine').disabled = !duePuzzles().length;
    $('#coach-mine-note').textContent = mine ? '' : 'Your own puzzles appear after your first guided review.';
    const slips = list.reduce((a, g) => a + g.slips.length, 0);
    $('#coach-progress').innerHTML = !list.length ? '<p class="muted">Nothing yet. Each guided review adds a game here.</p>' : `
      <p><b>${list.length}</b> game${list.length === 1 ? '' : 's'} reviewed · <b>${slips}</b> costly turn${slips === 1 ? '' : 's'} · <b>${st.n}</b> puzzle${st.n === 1 ? '' : 's'} answered</p>
      ${t ? `<p>Accuracy: <b>${t.now}</b> over your last ${SPAN} games, <b>${t.before}</b> over the ${SPAN} before.</p>` : `<p class="muted small">Accuracy is compared after ${2 * SPAN} games: one game says little.</p>`}
      ${found.length ? `<h3>Habits to work on</h3><ul class="why">${found.slice(0, 3).map(h => `<li><b>${esc(h.text)}</b>: ${h.cases} times in ${h.games} games</li>`).join('')}</ul>` : `<p class="muted small">No habit yet. The coach names one after ${CASES} cases in ${GAMES} different games.</p>`}`;
    const book = read('vgc.book', null);
    if (!making) { if (book?.rows?.length && S.my.team.length && book.key === bookKey()) showBook(book); else $('#coach-book-out').innerHTML = ''; }
  }

  function init() {
    $('#coach-book').addEventListener('click', makeBook);
    $('#coach-mine').addEventListener('click', () => { open(); practiseMine(); });
    $('#coach-daily').addEventListener('click', () => { open(); $('#puzzle-daily').click(); });
    $('#coach-random').addEventListener('click', () => { open(); $('#puzzle-start').click(); });
    $('#coach-preview').addEventListener('click', () => { showTab('battle'); $('#opp-paste').scrollIntoView({ block: 'center' }); });
    $('#coach-load').addEventListener('click', async () => {
      const source = $('#coach-source').value.trim();
      if (!source) return $('#coach-source').focus();
      open();
      $('#replay-source').value = source;
      await loadReplay();
      $('#replay-view').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#coach-watch').addEventListener('click', () => { showTab('watch'); $('#watch-link').focus(); });
    render();
  }
  return { init, render, log, habits, trend, field, drawn, opening };
})();
