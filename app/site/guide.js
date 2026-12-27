'use strict';
/**
 * How to play this team: the plan, each Pokémon's job and your lead against the common teams. The words come at once
 * from /api/team-guide (src/engine/guide.ts); the leads are found one team at a time with the opening book's games, and
 * the words are written again with what they found. The last guide is kept in this browser (vgc.guide).
 */
const Guide = (() => {
  const read = () => { try { return JSON.parse(localStorage.getItem('vgc.guide')); } catch { return null; } };
  const keep = v => { try { localStorage.setItem('vgc.guide', JSON.stringify(v)); } catch { /* full or blocked: not kept */ } };
  /** Everything about the team that a guide depends on. */
  const keyOf = () => `${S.format}|${S.my.team.map(t => JSON.stringify([t.species, t.item, t.ability, t.nature, t.evs, [...t.moves].sort()])).sort().join('|')}`;
  const box = () => $('#guide');
  /** What's on the page: { key, format, team, name, guide, foes, guessed, matchups }. */
  let now = null, run = 0;

  async function open() {
    showTab('coach');
    $('#coach-home').classList.add('hidden');
    box().classList.remove('hidden');
    scrollTo(0, 0);
    if (S.my.team.length !== 6) {
      box().innerHTML = `${bar()}<h2>How to play your team</h2><p>Paste your team of six in the Battle Assistant first.</p><button class="primary" id="guide-paste">Paste my team</button>`;
      wire();
      $('#guide-paste').addEventListener('click', () => { showTab('battle'); $('#my-paste').focus(); });
      return;
    }
    const key = keyOf();
    if (now?.key === key) return show();
    run++;
    const saved = read(), was = saved?.key === key && Array.isArray(saved.matchups) ? saved.matchups : [];
    now = { key, format: S.format, team: S.my.team, matchups: was };
    box().innerHTML = `${bar()}<p class="muted" role="status">Writing the guide…</p>`;
    wire();
    try { await write(now); } catch (e) { now = null; box().innerHTML = `${bar()}<p class="error">${esc(e.message)}</p>`; wire(); }
  }
  function close() {
    box().classList.add('hidden');
    $('#coach-home').classList.remove('hidden');
    Coach.render();
  }

  /** (Re)writes the words with the leads found so far. */
  async function write(g) {
    const r = await api('/api/team-guide', { format: g.format, team: g.team, matchups: g.matchups });
    Object.assign(g, r);
    if (g === now) show();
  }

  async function findLeads() {
    const g = now, mine = ++run, going = () => g === now && mine === run;
    const left = g.foes.filter(f => !g.matchups.some(m => m.id === f.id));
    try {
      for (const [i, f] of left.entries()) {
        show(`Playing ${f.name}, ${g.foes.length - left.length + i + 1} of ${g.foes.length}…`);
        const why = await Coach.opening(g.format, g.team, f.paste);
        if (!going()) return;
        if (!why) throw new Error("The quick games can't play this team, so there are no leads for it.");
        const alt = why.leads[why.weak].better[0];
        g.matchups.push({ id: f.id, name: f.name, share: f.share, lead: why.pick.lead, back: why.pick.back, win: why.pick.win, margin: why.pick.margin,
          theirLeads: why.leads.map(l => ({ lead: l.lead, share: l.share, win: l.win })), ...(why.leads.length > 1 ? { weakLead: { lead: why.leads[why.weak].lead, share: why.leads[why.weak].share, win: why.leads[why.weak].win, better: alt ? { lead: alt.lead, win: alt.win } : null } } : {}) });
        await write(g);
        if (!going()) return;
        keep({ key: g.key, matchups: g.matchups });
      }
      run++;
      show();
    } catch (e) { if (going()) { run++; show(); $('#guide-status').innerHTML = `<span class="error">${esc(e.message)}</span>`; } }
  }

  const bar = () => '<div class="guide-bar"><button type="button" class="link" id="guide-back">← Coach</button></div>';
  const and = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
  const name = s => esc(s.replace('-Eternal', ''));
  const names = l => l.map(name).join(' + ');
  const list = l => `<ul class="guide-list">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;

  function leads(g, status) {
    const rows = g.guide.matchups.map((m, i) => ({ ...m, i })).sort((a, b) => b.share - a.share), total = g.foes.length, able = useRust() && (S.rustOps || []).includes('policy');
    const shares = g.foes.some(f => f.share !== g.foes[0]?.share), W = rows.reduce((s, m) => s + m.share, 0), all = Math.round(rows.reduce((s, m) => s + m.share * m.win, 0) / (W || 1));
    if (!total) return '';
    return `<section class="card guide-leads"><h2>What to lead</h2>
      <p class="muted">${rows.length ? '' : 'Your best lead and the two behind it against each common team, found by playing quick games. '}${rows.length && !status ? `About <b>${all}%</b> over ${rows.length === total ? `these ${total} teams` : `the ${rows.length} of ${total} teams played so far`}${shares ? ', the common ones counting more' : ''}. ` : ''}</p>
      <div class="row wrap">${status ? '<button id="guide-stop">Stop</button>' : rows.length < total ? `<button id="guide-find" class="primary"${able ? '' : ' disabled'}>${rows.length ? 'Find the rest' : `Find my leads against ${total} teams`}</button>` : ''}
        <span class="muted small" id="guide-status" role="status">${status ? esc(status) : able || rows.length === total ? '' : 'This needs Stockvish Dragonite: choose it at the top.'}</span></div>
      ${rows.length ? `<div class="guide-matchups">${rows.map(m => `<div class="opening">
        <h3>${esc(m.name)}${shares ? ` <span class="muted small">${Math.round(m.share)}% of teams</span>` : ''}</h3>
        <p>Lead <b>${names(m.lead)}</b>, with ${m.back.map(name).join(' and ')} behind. <span class="nowrap"><b>${Math.round(m.win)}%</b> <span class="muted small">±${Math.ceil(m.margin)}</span></span></p>
        ${m.weakLead ? `<p class="small">Hardest when they lead ${names(m.weakLead.lead)}: ${Math.round(m.weakLead.win)}%${m.weakLead.better ? `. There ${names(m.weakLead.better.lead)} does better (${Math.round(m.weakLead.better.win)}%)` : ''}.</p>` : ''}
        ${m.tip ? `<p class="small">${esc(m.tip)}</p>` : ''}
        <button class="small" data-guide-study="${esc(m.id)}">Study this matchup</button></div>`).join('')}</div>
        <p class="muted small">Open sheets and the usual stat points. Quick games scaled to real battles: good for choosing what to practise, not a promise.</p>` : ''}</section>`;
  }

  function show(status = '') {
    const g = now, G = g?.guide;
    if (!G || box().classList.contains('hidden')) return;
    const open = new Set($$('details[data-mon]', box()).filter(d => d.open).map(d => d.dataset.mon)), fresh = !$('.guide-mons', box());
    const focus = document.activeElement?.id;
    box().innerHTML = `${bar()}
      <div class="card"><div class="guide-head"><h2>How to play your team</h2><button id="guide-print" class="small">Print</button></div>
        <div class="team-strip">${G.pokemon.map(m => `<span class="mon-chip">${showdownSprite(m.species)}${esc(m.name)}</span>`).join('')}</div>
        <p class="guide-style">${esc(G.style)}</p>${list(G.plan)}
        ${g.guessed.length ? `<p class="muted small">${esc(and(g.guessed))} came without stat points, so ${g.guessed.length > 1 ? 'they have' : 'it has'} the usual ones here.</p>` : ''}</div>
      ${leads(g, status)}
      <section class="card"><h2>Each Pokémon</h2><div class="guide-mons">${G.pokemon.map((m, i) => `<details data-mon="${esc(m.species)}"${fresh ? (i < 2 ? ' open' : '') : open.has(m.species) ? ' open' : ''}>
        <summary>${showdownSprite(m.species)}<span><b>${esc(m.name)}</b> <span class="muted small">${esc(m.item || '')}</span><br><span class="small">${esc(m.role)}</span></span></summary>
        <p>${esc(m.where)}</p>${list(m.tips)}
        ${m.beats.length ? `<p class="small"><b class="good-text">Knocks out in one hit</b> ${m.beats.map(esc).join(', ')}</p>` : ''}
        ${m.fears.length ? `<p class="small"><b class="bad-text">Knocked out in one hit by</b> ${m.fears.map(esc).join(', ')}</p>` : ''}</details>`).join('')}</div>
        ${g.foes.length ? '<p class="muted small">One-hit knockouts are from full HP with the lowest damage roll, against the Pokémon of the common teams.</p>' : ''}</section>
      <div class="guide-pair"><section class="card"><h2>Who moves first</h2><table class="guide-speeds"><tr><th>Pokémon</th><th class="num">Speed</th>${g.foes.length ? '<th>Slower than</th>' : ''}</tr>
        ${G.speeds.map(s => `<tr><td>${esc(s.name)}${s.how ? `<br><span class="muted small">${esc(s.how)}</span>` : ''}</td><td class="num">${s.speed}</td>${g.foes.length ? `<td class="small">${s.under?.length ? s.under.map(esc).join(', ') : 'none of the common ones'}</td>` : ''}</tr>`).join('')}</table></section>
      <section class="card"><h2>Every turn</h2>${list(G.rules)}</section></div>`;
    wire();
    if (focus?.startsWith('guide-')) (document.getElementById(focus) || $('#guide-stop') || $('#guide-find'))?.focus({ preventScroll: true });
  }

  function wire() {
    $('#guide-back').addEventListener('click', close);
    $('#guide-find')?.addEventListener('click', findLeads);
    $('#guide-stop')?.addEventListener('click', () => { run++; show(); });
    $('#guide-print')?.addEventListener('click', () => {
      const shut = $$('details[data-mon]', box()).filter(d => !d.open);
      shut.forEach(d => { d.open = true; });
      document.body.classList.add('print-guide');
      window.print();
      document.body.classList.remove('print-guide');
      shut.forEach(d => { d.open = false; });
    });
    $$('[data-guide-study]', box()).forEach(b => b.addEventListener('click', () => setOpponent({ paste: now.foes.find(f => f.id === b.dataset.guideStudy).paste })));
  }

  function init() {
    $('#coach-guide').addEventListener('click', open);
    $('#my-guide').addEventListener('click', open);
  }
  /** Coming back to the tab with another team in hand: the old guide isn't about it. */
  const stale = () => { if (now && now.key !== keyOf() && !box().classList.contains('hidden')) { run++; close(); } };
  return { init, open, stale };
})();
