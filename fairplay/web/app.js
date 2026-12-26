/* The dashboard. Everything that came from a battle or a person goes through esc() before it becomes HTML. */
import { LEAST, REVIEW_AT, STATUS, finding, limits, n, reach } from './words.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const main = $('#main'), dialog = $('#dialog');
let me = null, state = {}, drawing = 0;

async function api(path, body, method) {
  const r = await fetch(path, body || method ? { method: method || 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) } : {});
  const v = await r.json().catch(() => ({ error: 'The service did not answer. Is it still running?' }));
  if (r.status === 401 && me) { me = null; route(); }
  if (!r.ok) throw new Error(v.error || 'That did not work.');
  return v;
}
const when = t => t ? new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';
const day = t => t ? new Date(t).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '';
let quiet;
const say = text => { $('#said').textContent = text; clearTimeout(quiet); quiet = setTimeout(() => { $('#said').textContent = ''; }, 3500); };
const score = z => z === null || z === undefined ? '–' : (z < 0 ? '−' : '') + Math.abs(z).toFixed(2);

/** A form whose errors show next to its button. */
function onSubmit(form, act) {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const b = $('button.main', form) || $('button', form), err = $('.error', form) || form.appendChild(Object.assign(document.createElement('p'), { className: 'error' }));
    err.textContent = ''; b.disabled = true;
    try { await act(Object.fromEntries(new FormData(form)), form); } catch (x) { err.textContent = x.message; } finally { b.disabled = false; }
  });
}
function show(html) { dialog.innerHTML = html; if (!dialog.open) dialog.showModal(); $$('[data-close]', dialog).forEach(b => b.addEventListener('click', () => dialog.close())); }
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
const secret = (title, text, value) => show(`<h2>${title}</h2><p>${text}</p><p class="secret">${esc(value)}</p><button class="main" data-close>Done</button>`);

/* ---------- signing in ---------- */

const [, wayIn, ticket] = /^#(setup|invite|demo)=([\w-]+)$/.exec(location.hash) || [];
if (wayIn) history.replaceState(null, '', location.pathname);
let pending = wayIn ? { way: wayIn, token: ticket } : null;

async function signIn() {
  const form = (title, text, fields, button) => { main.innerHTML = `<div class="narrow"><h1>${title}</h1><p>${text}</p><form>${fields}<p></p><button class="main">${button}</button><p class="error" role="alert"></p></form></div>`; $('input', main)?.focus(); return $('form', main); };
  const newPass = '<label for="password">Password<small>At least 10 characters</small></label><input id="password" name="password" type="password" minlength="10" required autocomplete="new-password">';
  const name = '<label for="name">Your name<small>Your decisions and notes are recorded under it</small></label><input id="name" name="name" required minlength="2" maxlength="40" autocomplete="username">';
  const enter = async (path, body) => { const r = await api(path, body); me = r.user; pending = null; state.setup = false; if (/^#?$/.test(location.hash)) history.replaceState(null, '', '#review'); route(); };
  if (pending?.way === 'demo') try { return await enter('/api/demo', { token: pending.token }); } catch { pending = null; }
  if (pending?.way === 'setup' && state.setup) return onSubmit(form('Set up Fair Play', 'You will be the admin: you can invite reviewers, make keys for other programs and delete data.', name + newPass, 'Create my account'), v => enter('/api/setup', { ...v, token: pending.token }));
  if (pending?.way === 'invite') {
    try {
      const i = await api('/api/invited', { token: pending.token });
      return onSubmit(form(i.name ? `Choose a new password, ${esc(i.name)}` : 'Join the reviewers', i.name ? 'You will be signed out everywhere else.' : `You were invited as ${i.role === 'admin' ? 'an admin' : 'a reviewer'}. What you see here is about real people: keep it to yourself.`, (i.name ? '' : name) + newPass, i.name ? 'Save' : 'Join'), v => enter('/api/accept', { ...v, token: pending.token }));
    } catch (e) { main.innerHTML = `<h1>This link doesn’t work</h1><p>${esc(e.message)}</p>`; pending = null; return; }
  }
  if (state.setup) { main.innerHTML = '<h1>Almost there</h1><p>Open the set-up link that the terminal shows. Only whoever started this service can create the first account.</p>'; return; }
  if (state.demo) { main.innerHTML = '<h1>This is the demo</h1><p>Open the link that the terminal shows. It works for as long as the demo runs, in any browser on this computer.</p>'; return; }
  onSubmit(form('Sign in', 'For the named reviewers of this event or site.', '<label for="name">Name</label><input id="name" name="name" required autocomplete="username"><label for="password">Password</label><input id="password" name="password" type="password" required autocomplete="current-password">', 'Sign in'), v => enter('/api/login', v));
}

/* ---------- the list ---------- */

function crowdText(c) {
  if (!c.checked) return '<p>No account has enough judged turns yet.</p>';
  const e = c.expected < 1 ? 'fewer than 1 honest player' : `about ${n(Math.round(c.expected), 'honest player')}`;
  return `<p><b>${n(c.checked, 'account')} checked.</b> Among that many, ${e} would come up for review by luck alone. Here ${c.high > 1 ? `${c.high} have` : `${c.high || 'none'} has`}.</p>${c.middle === null ? '' : `<p>The middle player here scores ${score(c.middle)}, not 0. Your players differ from the strong ones the check was measured on, so scores here are ${c.middle > 0 ? 'too high' : 'too low'} across the board. Judge them against each other.</p>`}`;
}
const chip = a => { const f = finding(a); return `<span class="chip ${f.key}">${f.short}</span>`; };

async function review(q) {
  const view = q.get('view') || 'open', find = q.get('q') || '', page = Number(q.get('page')) || 0;
  const [o, l] = await Promise.all([api('/api/overview'), api(`/api/accounts?view=${view}&q=${encodeURIComponent(find)}&page=${page}`)]);
  const to = (v, p = 0, s = find) => `#review?view=${v}${s ? `&q=${encodeURIComponent(s)}` : ''}${p ? `&page=${p}` : ''}`;
  const empty = find ? 'No account matches that name.' : view === 'open' ? (o.crowd.checked ? 'Nobody to review. Accounts come up here when their play is unusual enough.' : 'Nothing checked yet. <a href="#add">Add battles</a> to begin.') : view === 'closed' ? 'No closed cases.' : 'No accounts yet. <a href="#add">Add battles</a> to begin.';
  return () => {
    main.innerHTML = `<h1>Accounts by how unusual their play is</h1>
      <p>The check compares choices with what strong people and engines do in the same positions. A high score is a reason to look, never a verdict.</p>
      <div class="crowd">${crowdText(o.crowd)}</div>${busy(o.queue)}
      <div class="bar"><div class="views grow">${[['open', `To review (${o.to_review})`], ['all', 'All accounts'], ['closed', 'Closed']].map(([v, t]) => `<a href="${to(v)}"${v === view ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div>
        <form id="find" class="bar"><input name="q" type="search" value="${esc(find)}" placeholder="Find a name" aria-label="Find a name"><button>Find</button></form></div>
      ${l.list.length ? `<div class="scroll"><table><tr><th>Account</th><th>Finding</th><th class="num" title="0 is a usual strong player. Corrected for checking the same account again and again.">Score</th><th class="num wide" title="One strong player in this many scores this high without help">Honest players this high</th><th class="num wide">Matches</th><th class="num wide">Turns</th><th class="wide">Case</th></tr>
        ${l.list.map(a => `<tr><td><a href="#account/${a.id}"><b>${esc(a.name)}</b></a>${a.label ? `<span class="sub">${esc(a.label)}</span>` : ''}</td><td>${chip(a)}</td><td class="num">${score(a.corrected)}</td><td class="num wide">${a.corrected === null ? '–' : a.one_in < 3 ? 'many' : `1 in ${Math.round(a.one_in)}`}</td><td class="num wide">${a.matches}</td><td class="num wide">${a.decisions}</td><td class="wide">${STATUS[a.status]}${a.status_at ? `<span class="sub">${day(a.status_at)}</span>` : ''}</td></tr>`).join('')}</table></div>` : `<p>${empty}</p>`}
      ${l.total > l.size ? `<div class="bar">${page ? `<a class="button" href="${to(view, page - 1)}">Previous</a>` : ''}<span class="muted">${page * l.size + 1} to ${Math.min(l.total, (page + 1) * l.size)} of ${l.total}</span>${(page + 1) * l.size < l.total ? `<a class="button" href="${to(view, page + 1)}">Next</a>` : ''}</div>` : ''}`;
    $('#find').addEventListener('submit', e => { e.preventDefault(); location.hash = to(view === 'open' ? 'all' : view, 0, e.target.q.value.trim()); });
  };
}
function busy(q) {
  if (q.trouble) return `<p class="error">Checks are paused: ${esc(q.trouble)}. It tries again by itself; the first start needs the internet for usage statistics.</p>`;
  const left = q.waiting + q.checking;
  return !left && !q.links ? '' : `<p>${q.checking ? `Checking <progress max="1" value="${q.doing[0]?.frac || 0}"></progress> ` : ''}${left ? `${n(left, 'match', 'matches')} to go.` : ''} ${q.links ? `${n(q.links, 'replay')} still to download, one a second.` : ''} <a href="#activity">Activity</a></p>`;
}

/* ---------- one account ---------- */

/** Where strong people, engines and people following Stockvish end up with this many turns, and where this account is. */
function curves(a, study, variance) {
  if (a.corrected === null) return '';
  const t = a.decisions, { phi, tau } = study.people, scale = Math.sqrt(phi * variance + (tau * t) ** 2), at = e => [e.mean * t / scale, Math.sqrt(e.phi * e.variance * t + (e.tau * t) ** 2) / scale];
  const own = at(study.engines), follow = at(study.followers), lo = -3.2, hi = Math.max(4.4, Math.min(12, follow[0] + 2 * follow[1]), a.corrected + .8), W = innerWidth < 640 ? 360 : 700, H = 190, x = z => 8 + (z - lo) / (hi - lo) * (W - 16), base = H - 26, peak = Math.max(1, 1 / own[1], 1 / follow[1]);
  const path = ([m, s]) => Array.from({ length: 121 }, (_, i) => { const z = lo + (hi - lo) * i / 120; return `${i ? 'L' : 'M'}${x(z).toFixed(1)} ${(base - (H - 74) * Math.exp(-(((z - m) / s) ** 2) / 2) / s / peak).toFixed(1)}`; }).join('');
  const you = x(a.corrected), side = z => z > W - 130 ? 'end' : z < 130 ? 'start' : 'middle';
  return `<figure><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Score ${score(a.corrected)}. With this many turns strong people centre on 0, engines playing on their own on ${own[0].toFixed(1)}, and people following Stockvish on every turn on ${follow[0].toFixed(1)}. Review starts at ${REVIEW_AT}.">
    <path class="people" d="${path([0, 1])}L${W - 8} ${base}L8 ${base}Z"/><path class="engines" d="${path(own)}"/><path class="followers" d="${path(follow)}"/><line class="base" x1="8" x2="${W - 8}" y1="${base}" y2="${base}"/>
    <line class="limit" x1="${x(REVIEW_AT)}" x2="${x(REVIEW_AT)}" y1="34" y2="${base}"/><line class="you" x1="${you}" x2="${you}" y1="20" y2="${base}"/><text class="me" x="${you}" y="14" text-anchor="${side(you)}">${esc(a.name.slice(0, 24))} ${score(a.corrected)}</text>
    <text x="8" y="${H - 6}">less engine-like</text><text x="${x(REVIEW_AT)}" y="${H - 6}" text-anchor="middle">review from ${REVIEW_AT}</text><text x="${W - 8}" y="${H - 6}" text-anchor="end">more engine-like</text></svg>
    <figcaption><span class="key"><i></i>strong people</span><span class="key"><i class="engines"></i>engines on their own</span><span class="key"><i class="followers"></i>people following Stockvish every turn</span> with ${n(t, 'turn')} like these</figcaption></figure>`;
}
const plays = l => l.filter(x => !x.endsWith(': —')).map(x => `<span class="play">${esc(x)}</span>`).join('');
const bits = b => `${b >= .005 ? '+' : b <= -.005 ? '−' : ''}${Math.abs(b).toFixed(2)}`;

const sorted = m => [...m.turns].sort((p, q) => q.bits - p.bits);
const turnRow = (m, t) => { const game = m.games.findIndex(g => g.id === t.gameId) + 1; return `<tr><td class="nowrap">Game ${game}, turn ${t.turn}<span class="sub"><button class="plain" data-turn="${t.turn}" data-game="${esc(t.gameId)}" data-side="${t.side}" data-match="${m.id}">See the position</button></span></td><td data-is="Played">${plays(t.played)}${t.frees ? '<span class="sub">leaves a Choice lock</span>' : ''}</td><td data-is="Engine’s best">${plays(t.engine)}</td><td class="num" data-is="Gave up">${t.cost.toFixed(1)}</td><td class="num" data-is="People play it">${t.human < 1 ? 'under 1' : t.human}%</td><td class="num" data-is="Evidence">${bits(t.bits)}</td></tr>`; };
function matchBlock(m, first) {
  const by = sorted(m), bigger = m.excess, skipped = Object.entries(m.skipped);
  return `<details${first ? ' open' : ''}><summary><b>Against ${esc(m.opponent)}</b> <span class="sub">${[m.event && esc(m.event), day(m.played), n(m.decisions, 'judged turn'), `evidence ${bits(bigger)}`].filter(Boolean).join(' · ')}</span></summary>
    <p class="small">${m.games.map((g, i) => g.link ? `<a href="${esc(g.link)}" target="_blank" rel="noopener noreferrer">Replay of game ${i + 1}</a>` : `Game ${i + 1}: ${esc(g.source)}`).join(' · ')}</p>
    ${m.games.some(g => g.source === 'uploaded file') ? '<p class="small">Uploaded logs aren’t confirmed by Showdown: anyone could have edited them. Ask for the replay link before you rely on them.</p>' : ''}
    <div class="scroll"><table class="turns"><tr><th>When</th><th>Played</th><th>Engine’s best</th><th class="num" title="Win chance given up against the engine’s best, in points">Gave up</th><th class="num" title="How likely a strong person is to play it here">People play it</th><th class="num" title="How much this play speaks for an engine’s help, beyond what people give by chance. It counts more on turns where people often go wrong.">Evidence</th></tr>${by.slice(0, 6).map(t => turnRow(m, t)).join('')}</table></div>
    ${by.length > 6 ? `<button class="plain" data-more="${m.id}">Show the other ${n(by.length - 6, 'turn')}, down to the most human</button>` : ''}
    ${skipped.length ? `<p class="small muted">Not judged: ${skipped.map(([w, k]) => `${n(k, 'turn')} (${esc(w)})`).join(', ')}.</p>` : ''}</details>`;
}

async function account(id) {
  const d = await api(`/api/accounts/${id}`), a = d.account, f = finding(a, d.study), sum = k => d.matches.reduce((t, m) => t + m[k], 0), open = sum('open');
  const avg = k => open ? d.matches.reduce((t, m) => t + (m[k] ?? 0) * m.open, 0) / open : null, top = d.study?.groups.find(g => g.key === 'top'), given = avg('given_up'), picks = avg('picks');
  return () => {
    main.innerHTML = `<p><a href="#review">All accounts</a></p><div class="account"><section><h1>${esc(a.name)}</h1>
      <p class="muted">${a.label ? `Registered as ${esc(a.label)}. ` : ''}<button class="plain" id="label">${a.label ? 'Change' : 'Add their registered name'}</button></p>
      <p class="finding">${f.head}</p><p>${f.text}</p>${d.waiting ? `<p>${n(d.waiting, 'more match', 'more matches')} of theirs still to be checked.</p>` : ''}
      ${d.study ? curves(a, d.study, sum('variance')) : ''}
      <dl class="facts"><div><dt>Score</dt><dd>${score(a.corrected)}<small>${d.looks > 1 ? `the highest of ${d.looks} looks, corrected for looking that often; ${score(a.z)} as it stands` : 'looked at once'}</small></dd></div>
        <div><dt>Checked</dt><dd>${n(a.matches, 'match', 'matches')}<small>${n(a.decisions, 'judged turn')}</small></dd></div>
        ${given === null ? '' : `<div><dt>Win chance given up a turn</dt><dd>${given.toFixed(1)}<small>strong players: ${top?.givenUp.toFixed(1)}</small></dd></div><div><dt>Engine’s own pick</dt><dd>${Math.round(picks)}%<small>strong players: ${Math.round(top?.picks)}%</small></dd></div>`}</dl>
      ${f.key === 'high' ? `<div class="crowd">${crowdText(d.crowd)}</div><p>${reach(a)}</p>` : ''}
      <h2>Matches and turns</h2><p>The turns that speak most for an engine come first. A good move that everyone finds counts for nothing.</p>${d.matches.map((m, i) => matchBlock(m, !i)).join('') || '<p>The battles were deleted when they reached the time limit.</p>'}</section>
      <aside class="case"><h2>Case</h2><p><b>${STATUS[a.status]}</b>${a.status_at ? ` <span class="muted">since ${when(a.status_at)}</span>` : ''}</p>
      <form id="status"><label for="to">Change to</label><select id="to" name="status">${['reviewing', 'none', 'passed', 'new'].filter(s => s !== a.status).map(s => `<option value="${s}">${STATUS[s]}</option>`).join('')}</select>
        <label for="why">Reason<small>Goes into the record the player can get. Needed to close a case.</small></label><textarea id="why" name="text" maxlength="5000"></textarea><button class="main">Save</button><p class="error" role="alert"></p></form>
      <h2>Notes</h2><form id="note"><textarea name="text" maxlength="5000" aria-label="New note" placeholder="Only reviewers see notes"></textarea><button>Add note</button><p class="error" role="alert"></p></form>
      <ul class="log">${d.notes.map(x => `<li><span class="sub">${esc(x.by === 'system' ? 'Automatic' : x.by)}, ${when(x.at)}</span>${esc(x.text)}</li>`).join('')}</ul>
      <h2>For the player</h2><p>Everything the check used about them, how it works and how often it’s wrong. Give it to them if they ask or appeal.</p>
      <p><a class="button" href="/api/accounts/${a.id}/export" download>Record as a page</a> <a class="button" href="/api/accounts/${a.id}/export?as=json" download>With battle logs</a></p>
      <h2>Before you decide</h2><ul class="small">${limits(d.study).slice(2).map(l => `<li>${l}</li>`).join('')}</ul>
      ${me.role === 'admin' ? '<p><button id="remove">Delete this player’s data</button></p>' : ''}</aside></div>`;
    const again = () => route(true);
    onSubmit($('#status'), async v => { await api(`/api/accounts/${id}/status`, v); say('Saved'); again(); });
    onSubmit($('#note'), async v => { await api(`/api/accounts/${id}/notes`, v); say('Note added'); again(); });
    $('#label').addEventListener('click', () => { show(`<h2>Registered name</h2><form><label for="l">The name they signed up under</label><input id="l" name="label" maxlength="60" value="${esc(a.label)}"><p></p><button class="main">Save</button> <button type="button" data-close>Cancel</button><p class="error" role="alert"></p></form>`); onSubmit($('form', dialog), async v => { await api(`/api/accounts/${id}/label`, v); dialog.close(); again(); }); });
    $('#remove')?.addEventListener('click', () => { show(`<h2>Delete everything about ${esc(a.name)}?</h2><p>Results, case, notes and decisions go for good, and their name is taken out of the battles others played against them. Notes on other accounts aren’t searched. New battles they play would be checked again.</p><form><button class="main">Delete for good</button> <button type="button" data-close>Keep</button><p class="error" role="alert"></p></form>`); onSubmit($('form', dialog), async () => { await api(`/api/accounts/${id}`, {}, 'DELETE'); dialog.close(); say('Deleted'); location.hash = '#review'; }); });
    main.onclick = e => {
      const t = e.target.closest('[data-turn]'), more = e.target.closest('[data-more]'), of = x => d.matches.find(m => m.id === Number(x));
      if (t) position(t.dataset.game, Number(t.dataset.turn), Number(t.dataset.side), of(t.dataset.match)).catch(x => say(x.message));
      if (more) { const m = of(more.dataset.more); $('table.turns tbody', more.parentElement).insertAdjacentHTML('beforeend', sorted(m).slice(6).map(x => turnRow(m, x)).join('')); more.hidden = true; }
    };
  };
}

/* ---------- a position ---------- */

const left = (k, v) => v ? `${k} (${n(v, 'turn')} left)` : '';
const FIELD = { raindance: 'Rain', sunnyday: 'Sun', sandstorm: 'Sandstorm', snowscape: 'Snow', snow: 'Snow', electricterrain: 'Electric Terrain', grassyterrain: 'Grassy Terrain', mistyterrain: 'Misty Terrain', psychicterrain: 'Psychic Terrain' };
async function position(game, turn, side, match, stepping) {
  const v = await api(`/api/turn?game=${encodeURIComponent(game)}&turn=${turn}`);
  // Closed while the next turn was still loading: leave it closed.
  if (stepping && !dialog.open) return;
  const judged = match.turns.find(t => t.gameId === game && t.turn === turn && t.side === side), f = v.field;
  const mon = m => m.slot === null ? '' : `<div class="mon"><b>${esc(m.forme)}</b>${m.status ? ` · ${esc(m.status)}` : ''} <span class="muted">${m.hp}% HP</span><div class="hp"><i style="width:${Math.max(0, Math.min(100, m.hp))}%"></i></div><span class="small">${[m.item, m.ability, m.lastMove && `last used ${m.lastMove}`].filter(Boolean).map(esc).join(' · ')}<br>${m.moves.map(esc).join(', ')}${Object.entries(m.boosts).filter(b => b[1]).map(([s, b]) => ` · ${esc(s)} ${b > 0 ? '+' : ''}${b}`).join('')}</span></div>`;
  const half = i => { const s = v.sides[i]; return `<div><h3>${esc(v.players[i])}</h3>${s.mons.filter(m => m.slot !== null && !m.fainted).sort((p, q) => p.slot - q.slot).map(mon).join('')}<div class="mon back small">${s.mons.filter(m => m.slot === null || m.fainted).map(m => `${esc(m.species)} ${m.fainted ? '(fainted)' : m.brought ? `${m.hp}%` : '(not brought)'}`).join(', ')}</div><p class="small">${[left('Tailwind', s.tailwind), left('Reflect', s.reflect), left('Light Screen', s.lightScreen), left('Aurora Veil', s.auroraVeil)].filter(Boolean).join(', ')}</p></div>`; };
  for (const k of ['weather', 'terrain']) f[k] = FIELD[String(f[k]).toLowerCase().replace(/[^a-z]/g, '')] || f[k];
  const field = [f.weather && left(esc(f.weather), f.weatherTurns) || esc(f.weather), f.terrain && left(esc(f.terrain), f.terrainTurns) || esc(f.terrain), left('Trick Room', f.trickRoom), left('Gravity', f.gravity)].filter(Boolean).join(', ');
  show(`<h2>Game ${match.games.findIndex(g => g.id === game) + 1}, start of turn ${turn}</h2>${field ? `<p>${field}</p>` : ''}<div class="board">${half(side)}${half(1 - side)}</div>
    ${judged ? `<div class="scroll"><table><tr><th>${esc(v.players[side])} played</th><th>Engine’s best</th><th class="num">Gave up</th><th class="num">People play it</th><th class="num">Evidence</th></tr><tr><td>${plays(judged.played)}</td><td>${plays(judged.engine)}</td><td class="num">${judged.cost.toFixed(1)}</td><td class="num">${judged.human < 1 ? 'under 1' : judged.human}%</td><td class="num">${bits(judged.bits)}</td></tr></table></div>` : '<p class="muted">This turn wasn’t judged.</p>'}
    <h3>What happened</h3><ul>${v.events.map(e => `<li>${esc(e)}</li>`).join('')}</ul>
    <div class="bar"><button data-to="${turn - 1}"${turn <= 1 ? ' disabled' : ''}>Turn before</button><button data-to="${turn + 1}"${turn >= v.turns ? ' disabled' : ''}>Next turn</button><button class="main" data-close>Close</button></div>`);
  $$('[data-to]', dialog).forEach(b => b.addEventListener('click', () => position(game, Number(b.dataset.to), side, match, true).catch(e => say(e.message))));
}

/* ---------- adding battles ---------- */

async function add() {
  const o = await api('/api/overview');
  return () => {
    main.innerHTML = `<h1>Add battles</h1><p>For a tournament: paste anything that has the replay links in it. For a server or an app that should send battles by itself, an admin makes a key under Settings.</p>
      <form id="import"><label for="name">Event<small>So that you can tell where a match came from</small></label><input id="name" name="name" maxlength="100" placeholder="Winter Cup, round 1 to 5">
      <label for="text">Replay links<small>One a line, a whole spreadsheet, or a chat: the links are found by themselves</small></label><textarea id="text" name="text" placeholder="https://replay.pokemonshowdown.com/gen9championsvgc2026regmdbo3-1234567890"></textarea>
      <label for="files">Or files<small>Saved replays (.html), battle logs (.log, .txt), or a .csv with links</small></label><input id="files" type="file" multiple accept=".html,.log,.txt,.csv,.json">
      <label for="players">Registered names, if they differ from the Showdown names<small>One player a line: registered name, Showdown name</small></label><textarea id="players" name="players" placeholder="Alex Example, alexplays123"></textarea>
      <p></p><button class="main">Check these battles</button><p class="error" role="alert"></p></form>
      <h2>What can be checked</h2><p>${o.formats.length ? o.formats.map(esc).join(', ') : 'Pokémon Champions VGC regulations'}, with open team sheets. Everything else is listed under Activity as not checked, which says nothing about the players. Send every game of a match: one match is almost never enough, and the more matches of a player, the better.</p>
      <p>Ask players before the event: say in the rules that battles are checked, by whom, and how long data is kept (here ${n(o.keep_days, 'day')}).</p>`;
    onSubmit($('#import'), async v => {
      const files = await Promise.all([...$('#files').files].slice(0, 2000).map(async f => ({ name: f.name, text: await f.text() })));
      const r = await api('/api/import', { name: v.name, text: v.text, players: v.players, files });
      location.hash = '#activity';
      if (r.problems.length) show(`<h2>${n(r.problems.length, 'file')} couldn’t be added</h2><ul>${r.problems.slice(0, 50).map(p => `<li><b>${esc(p.file)}</b>: ${esc(p.why)}</li>`).join('')}</ul><button class="main" data-close>OK</button>`);
      else say(`${n(r.links + r.files, 'battle')} on the way`);
    });
  };
}

async function activity(q) {
  const s = q.get('state') || 'missed', v = await api(`/api/matches?state=${s}`);
  return () => {
    main.innerHTML = `<h1>Activity</h1>${busy(v.queue) || '<p>Everything that came in has been looked at.</p>'}
      ${v.batches.length ? `<h2>Imports</h2><div class="scroll"><table><tr><th>Event</th><th>Added</th><th class="num">Matches</th><th class="num">Checked</th><th class="num">Not checked</th><th>Links that failed</th></tr>${v.batches.map(b => `<tr><td>${esc(b.name)}</td><td>${esc(b.by)}<span class="sub">${when(b.created)}</span></td><td class="num">${b.matches}${b.fetching ? `<span class="sub">${b.fetching} to download</span>` : ''}</td><td class="num">${b.done}</td><td class="num">${b.missed}</td><td>${b.bad.length ? `<details><summary>${b.bad.length}</summary>${b.bad.map(x => `<span class="play small">${esc(x.replay)}: ${esc(x.why)}</span>`).join('')}</details>` : 'none'}</td></tr>`).join('')}</table></div>` : ''}
      <h2>Matches</h2><div class="views"><a href="#activity"${s === 'missed' ? ' aria-current="page"' : ''}>Not checked (${v.queue.not_checked + v.queue.failed})</a><a href="#activity?state=waiting"${s === 'waiting' ? ' aria-current="page"' : ''}>Waiting (${v.queue.waiting + v.queue.checking})</a></div>
      <p class="small muted">${s === 'missed' ? '“Not checked” says nothing about the players.' : 'A best of three waits up to an hour for its next game.'}</p>
      ${v.list.length ? `<div class="scroll"><table><tr><th>Match</th><th>Format</th><th>Played</th><th>${s === 'missed' ? 'Why not' : 'State'}</th></tr>${v.list.map(m => `<tr><td>${esc(m.who)}<span class="sub">${[m.event && esc(m.event), n(m.games, 'game')].filter(Boolean).join(' · ')}</span></td><td>${esc(m.format)}</td><td>${day(m.played)}</td><td>${s === 'missed' ? esc(m.why) : m.state === 'checking' ? 'Being checked' : 'Waiting'}${m.state === 'failed' ? ` <button class="plain" data-again="${m.id}">Try again</button>` : ''}</td></tr>`).join('')}</table></div>` : '<p>None.</p>'}`;
    $$('[data-again]').forEach(b => b.addEventListener('click', async () => { await api(`/api/matches/${b.dataset.again}/again`, {}); route(true); }));
  };
}

/* ---------- settings ---------- */

async function settings() {
  const v = await api('/api/admin'), link = t => `${location.origin}/#invite=${t}`;
  return () => {
    const del = (kind, id, what) => `<button class="plain" data-del="${kind}/${id}" data-what="${esc(what)}">Remove</button>`;
    main.innerHTML = `<h1>Settings</h1>
      <h2>Reviewers</h2><p>Only these people can see the dashboard. Each decision is recorded under their name.</p>
      <div class="scroll"><table><tr><th>Name</th><th>Role</th><th>Since</th><th></th></tr>${v.users.map(u => `<tr><td>${esc(u.name)}</td><td>${u.role === 'admin' ? 'Admin' : 'Reviewer'}</td><td>${day(u.created)}</td><td>${u.id === v.me ? 'You' : `<button class="plain" data-pass="${u.id}">New password link</button> ${del('users', u.id, `${u.name}’s access`)}`}</td></tr>`).join('')}</table></div>
      <form id="invite" class="bar"><input name="label" placeholder="Who is it for?" aria-label="Who the invitation is for" required maxlength="60"><select name="role" aria-label="Role"><option value="reviewer">Reviewer</option><option value="admin">Admin</option></select><button class="main">Make an invitation link</button><p class="error" role="alert"></p></form>
      <h2>Keys for other programs</h2><p>A Showdown server or an app sends battles with a key. “Send only” is enough for that. Set-up: docs/SHOWDOWN.md and docs/API.md.</p>
      ${v.keys.length ? `<div class="scroll"><table><tr><th>Name</th><th>May</th><th>Last used</th><th></th></tr>${v.keys.map(k => `<tr><td>${esc(k.name)}</td><td>${{ read: 'Send and read results', delete: 'Send, read results and delete players' }[k.scope] || 'Send only'}</td><td>${k.used ? when(k.used) : 'never'}</td><td>${del('keys', k.id, `the key ${k.name}`)}</td></tr>`).join('')}</table></div>` : ''}
      <form id="key" class="bar"><input name="name" placeholder="My Showdown server" aria-label="Name of the key" required maxlength="60"><select name="scope" aria-label="What it may do"><option value="send">Send only</option><option value="read">Send and read results</option><option value="delete">Send, read results and delete players</option></select><button class="main">Make a key</button><p class="error" role="alert"></p></form>
      <h2>Tell another program</h2><p>When an account comes up for review or a case is closed, a signed message goes to this address. It carries no verdict: don’t act on it automatically.</p>
      ${v.webhooks.length ? `<div class="scroll"><table><tr><th>Address</th><th>Last message</th><th></th></tr>${v.webhooks.map(w => `<tr><td>${esc(w.url)}</td><td>${esc(w.last || 'none yet')}</td><td><button class="plain" data-test="${w.id}">Send a test</button> ${del('webhooks', w.id, 'this address')}</td></tr>`).join('')}</table></div>` : ''}
      <form id="hook" class="bar"><input class="grow" name="url" type="url" placeholder="https://example.com/fair-play" aria-label="Address" required><button class="main">Add</button><p class="error" role="alert"></p></form>
      <h2>How long data is kept</h2><p>Battles, results and closed cases are deleted after this time. Open cases stay until they are closed. Chat is never stored.</p>
      <form id="keep" class="bar"><input name="keep_days" type="number" min="1" max="3650" value="${v.keep_days}" aria-label="Days"><span>days</span><button class="main">Save</button><p class="error" role="alert"></p></form>
      <h2>Who did what</h2><details><summary>The last ${n(v.audit.length, 'entry', 'entries')}</summary><div class="scroll"><table><tr><th>When</th><th>Who</th><th>What</th><th>Account</th></tr>${v.audit.map(x => `<tr><td class="nowrap">${when(x.at)}</td><td>${esc(x.by === 'system' ? 'Automatic' : x.by)}</td><td>${esc(x.what)}</td><td>${x.account ? `<a href="#account/${esc(x.account)}">${esc(x.account)}</a>` : ''}</td></tr>`).join('')}</table></div></details>
      <p class="small muted">Detector ${esc(v.version || 'not ready')}</p>`;
    const inviteLink = (t, who) => secret('Send them this link', `It works once, for 3 days. Send it to ${esc(who)} privately: whoever opens it gets in.`, link(t));
    onSubmit($('#invite'), async x => { const r = await api('/api/admin/invite', x); route(true); inviteLink(r.token, x.label); });
    onSubmit($('#key'), async x => { const r = await api('/api/admin/keys', x); route(true); secret('Copy the key now', 'It is shown only this once.', r.key); });
    onSubmit($('#hook'), async x => { const r = await api('/api/admin/webhooks', x); route(true); secret('Copy the signing secret now', 'The other program uses it to make sure that messages come from here. It is shown only this once.', r.secret); });
    onSubmit($('#keep'), async x => { const r = await api('/api/admin/settings', x); say(r.deleted ? `Saved. ${n(r.deleted, 'old match', 'old matches')} deleted.` : 'Saved'); });
    $$('[data-pass]').forEach(b => b.addEventListener('click', async () => inviteLink((await api(`/api/admin/users/${b.dataset.pass}/password`, {})).token, 'them')));
    $$('[data-test]').forEach(b => b.addEventListener('click', async () => { b.disabled = true; say((await api(`/api/admin/webhooks/${b.dataset.test}/test`, {})).said || 'Sent'); route(true); }));
    $$('[data-del]').forEach(b => b.addEventListener('click', () => { show(`<h2>Remove ${esc(b.dataset.what)}?</h2><form><button class="main">Remove</button> <button type="button" data-close>Keep</button><p class="error" role="alert"></p></form>`); onSubmit($('form', dialog), async () => { await api(`/api/admin/${b.dataset.del}`, {}, 'DELETE'); dialog.close(); route(true); }); }));
  };
}

async function help() {
  const { study } = await api('/api/overview');
  return () => { main.innerHTML = `<h1>How to read this</h1>
    <h2>What the score is</h2><p>For each turn the check asks: does this choice look more like a strong person’s, or like one by somebody who sometimes asks an engine? Good moves that everyone finds count for nothing, human ones say little, and turns where people often go wrong count more. The score adds this up over an account’s matches. A usual strong player scores 0, and two out of three are between −1 and 1. From ${REVIEW_AT} an account comes up for review.</p>
    <p>Under ${LEAST} judged turns there is no score. A turn isn’t judged when the log doesn’t show the whole choice, for example when a Pokémon fainted before it acted.</p>
    <h2>Two corrections</h2><p><b>Looking again and again.</b> An account checked after every match gets many chances to be unlucky, so its score is brought down to what would be as unusual in a single look.</p><p><b>Many accounts.</b> Check enough people and some honest ones score high. The list always says how many to expect.</p>
    <h2>What it can’t tell you</h2><ul>${limits(study).map(l => `<li>${l}</li>`).join('')}</ul>
    ${study ? `<h2>How often it notices help</h2><div class="scroll"><table><tr><th>After</th>${study.power.map(p => `<th class="num">${esc(p.name)}</th>`).join('')}</tr>${study.power[0].by.map(([m], i) => `<tr><td>${n(m, 'match', 'matches')}</td>${study.power.map(p => `<td class="num">${p.by[i][1] >= 99.5 ? 'over 99%' : `${Math.round(p.by[i][1])}%`}</td>`).join('')}</tr>`).join('')}</table></div><p class="small muted">With one look. The correction for repeated looks makes these a little lower.</p>` : ''}
    <h2>A fair review</h2><ol><li>Open the matches and look at the turns with the most evidence. Is there a human reason for them?</li><li>Check more of the player’s matches. If the score came from luck, it usually falls.</li><li>Look for other evidence: reports, video, how they explain their choices.</li><li>Hear the player. Give them the record from their page.</li><li>Let a second person decide with you, and write down why.</li></ol>`; };
}

/* ---------- getting around ---------- */

const PAGES = { review, add, activity, settings, help };
async function route(still) {
  const mine = ++drawing, [path, query = ''] = (location.hash.slice(1) || 'review').split('?'), [page, id] = path.split('/');
  $('#nav').innerHTML = !me ? '' : [['review', 'Review'], ['add', 'Add battles'], ['activity', 'Activity'], ...(me.role === 'admin' ? [['settings', 'Settings']] : []), ['help', 'How to read this']].map(([p, t]) => `<a href="#${p}"${p === page ? ' aria-current="page"' : ''}>${t}</a>`).join('') + '<button id="out">Sign out</button>';
  $('#out')?.addEventListener('click', async () => { await api('/api/logout', {}); me = null; route(); });
  if (!me) return signIn();
  try {
    const draw = await (page === 'account' ? account(encodeURIComponent(id || '')) : (PAGES[page] || review)(new URLSearchParams(query)));
    if (mine !== drawing) return;
    draw();
    if (!still) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
  } catch (e) { if (mine === drawing && me) main.innerHTML = `<h1>That didn’t work</h1><p>${esc(e.message)}</p><p><a href="#review">Back to the accounts</a></p>`; }
}
addEventListener('hashchange', () => { dialog.close(); route(); });
// Lists refresh by themselves; a page somebody may be typing in doesn't.
setInterval(() => { if (me && !document.hidden && !dialog.open && /^#?(review|activity|$)/.test(location.hash) && !main.contains(document.activeElement?.closest('input,details,a,button'))) route(true); }, 5000);
state = await api('/api/state'); me = state.user;
if (state.demo) { $('#banner').hidden = false; $('#banner').textContent = 'Demo: every player and every match here is made up.'; }
route();
