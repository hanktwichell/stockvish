/*
 * The opponent's stat points over a best-of-three. Open team sheets hide them; hits and turn orders give them away.
 * They come from the games of the set logged from replays, and from what you add on the battle board. The working out is
 * src/engine/match-points.ts (POST /api/match-points); all of it stays in this browser.
 */
const Points = (() => {
  const STAT = { hp: 'HP', atk: 'Attack', def: 'Defense', spa: 'Sp. Atk', spd: 'Sp. Def', spe: 'Speed' };
  const SHORT = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' };
  /** Games kept, over all opponents: a log is some 10 kB and a browser holds about 5 MB. */
  const KEEP = 12;
  const store = () => { try { return JSON.parse(localStorage.getItem('vgc.oppSeen')) || []; } catch { return []; } };
  /** What was added on the board in the game going on. */
  let sights = [], result = null, seq = 0, form = {}, set = null;
  const using = () => localStorage.getItem('vgc.usePoints') !== '0';

  /** Keep a game with the notes: `game` is {log, side} or {sights}. The same game again (its `at`) replaces the first. */
  function keep(key, at, game, replaces) {
    if (!key || !(game.log || game.sights?.length)) return;
    const list = [...store().filter(g => !(g.key === key && (g.at === at || g.at === replaces))), { key, at, ...game }].sort((a, b) => a.at - b.at).slice(-KEEP);
    // A full browser store: the oldest games go first.
    while (list.length) { try { localStorage.setItem('vgc.oppSeen', JSON.stringify(list)); break; } catch { list.shift(); } }
  }
  function forget(key, at) { localStorage.setItem('vgc.oppSeen', JSON.stringify(store().filter(g => !(g.key === key && g.at === at)))); learn(); }
  const logged = (key, at, replaces) => keep(key, at, { sights }, replaces);

  /** The games of the set going on, oldest first, with the one on the board last. */
  function games() {
    const key = oppNotesKey(), now = set?.key === key && S.nextGame?.key !== key ? set.at : setTime(key), onBoard = S.logged?.key === key ? S.logged.at : null;
    const list = store().filter(g => g.key === key && Math.abs(now - g.at) < SITTING && !(g.sights && g.at === onBoard));
    return sights.length ? [...list, { sights }] : list;
  }

  /** Work it out again, and give the engines the opponent's likely points (or the sheet's own back). */
  async function learn() {
    const n = ++seq, list = S.sheets === 'open' && S.opp.sheet?.length && S.my.team.length ? games() : [];
    let r = null;
    if (list.length) {
      try { r = await api('/api/match-points', { format: S.format, mine: S.my.team, opp: S.opp.sheet, games: list.map(g => (g.log ? { log: g.log, side: g.side } : { sights: g.sights })) }); } catch (e) { r = { error: e.message, mons: [], told: [] }; }
      if (n !== seq) return;
      r.games = list.length;
    }
    result = r;
    apply();
    render();
  }
  function apply() {
    if (S.sheets !== 'open' || !S.opp.sheet) return;
    const was = JSON.stringify(S.opp.team);
    S.opp.team = S.opp.sheet.map((s, i) => { const m = using() && result?.mons[i]; return m?.evs ? { ...s, evs: m.evs, spreads: m.spreads } : s; });
    if (JSON.stringify(S.opp.team) === was) return;
    refreshReport();
    if ($('#speed-wrap').open) loadSpeedTiers();
  }

  const span = ([a, b]) => (a === b ? `${a}` : `${a}–${b}`);
  const unit = () => (fmt().champions ? 'points' : 'EVs');
  const told = m => m.learned.map(k => m.ranges.find(x => x.stat === k));
  /** One line for the team preview card. */
  function line() {
    const list = (result?.mons || []).filter(m => m.learned.length);
    if (!list.length) return '';
    return ` <b>Stat points so far:</b> ${list.map(m => `${esc(m.species)} ${told(m).slice(0, 2).map(x => `${STAT[x.stat]} ${span(x.value)}`).join(', ')}`).join(' · ')}.${using() ? ' This preview counts on them.' : ''}`;
  }
  const asPlayed = evs => Object.keys(STAT).filter(k => evs[k]).map(k => `${evs[k]} ${SHORT[k]}`).join(' / ') || 'none';
  function table() {
    const r = result;
    if (!r) return '';
    if (r.error) return `<p class="error small">The stat points couldn't be worked out: ${esc(r.error)}</p>`;
    const any = r.mons.some(m => m.learned.length);
    return `${rows(r.mons)}
      ${any ? `<label class="checkbox small"><input type="checkbox" data-use-points ${using() ? 'checked' : ''}> Use these points for previews, best moves and damage</label>` : ''}
      <p class="muted small">From ${r.facts} hit${r.facts === 1 ? '' : 's'} and turn orders in ${r.games} game${r.games === 1 ? '' : 's'} of this set.${r.unread ? ` ${r.unread} couldn't be read.` : ''} Stats are at level 50. In test matches with known points, these ranges held the real number about 9 times in 10 (HP and Speed 8 in 10).</p>`;
  }
  /** What's known of a team's points, a row for each Pokémon there's something to say about. */
  function rows(mons) {
    const rows = mons.filter(m => m.learned.length), rest = mons.filter(m => !m.learned.length && !m.known), given = mons.filter(m => m.known);
    const cell = x => `<span class="pt"><b>${STAT[x.stat]}</b> ${span(x.value)} <span class="muted">(${span(x.points)} ${unit()}; before: ${span(x.usual)})</span></span>`;
    return `${rows.length ? `<table class="points-table"><tr><th>Pokémon</th><th>What the hits and turn orders say</th><th>The engine plays it with</th></tr>
      ${rows.map(m => `<tr><td><span class="pt-mon">${showdownSprite(m.species)}${esc(m.species)}</span></td><td>${told(m).map(cell).join('')}</td><td class="small">${m.spreads ? m.spreads.map(s => `<span class="pt">${asPlayed(s.evs)}${m.spreads.length > 1 ? ` <span class="muted">${Math.round(100 * s.w)}%</span>` : ''}</span>`).join('') : '—'}</td></tr>`).join('')}</table>` : ''}
      ${rest.length ? `<p class="muted small">Nothing telling yet about ${rest.length === mons.length ? 'any of them' : rest.map(m => esc(m.species)).join(', ')}.</p>` : ''}
      ${given.length ? `<p class="muted small">On the sheet already: ${given.map(m => esc(m.species)).join(', ')}.</p>` : ''}`;
  }

  const seatName = (side, sp) => `${side ? 'their' : 'your'} ${sp}`;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function sightText(s) {
    if (s.kind === 'order') return `${cap(seatName(s.first.side, s.first.species))} moved before ${seatName(s.second.side, s.second.species)}`;
    const before = (s.target.side ? s.board.opp : s.board.mine).mons.find(m => m.species === s.target.species)?.hp;
    return `${cap(seatName(s.user.side, s.user.species))}'s ${s.move} on ${seatName(s.target.side, s.target.species)}: ${before}% to ${s.left}%${s.crit ? ', critical hit' : ''}${s.helped ? ', with Helping Hand' : ''}`;
  }
  /** Whoever stands on the field, as [value, words, side, board Pokémon]. */
  const field = () => ['opp', 'mine'].flatMap(k => S.board[k].mons.map((m, i) => [`${k}:${i}`, m, k === 'opp' ? 1 : 0]).filter(([, m]) => (m.slot === 0 || m.slot === 1) && !m.fainted).sort((a, b) => a[1].slot - b[1].slot).map(([v, m, side]) => [v, cap(seatName(side, m.species)), side, m]));
  const at = v => field().find(x => x[0] === v);

  function render() {
    const open = S.sheets === 'open', html = open ? table() : '';
    $('#opp-points').innerHTML = html && `<h4>Their stat points</h4>${html}`;
    $('#points-wrap').classList.toggle('hidden', !open || !S.board);
    if (open && S.board) renderForm(html);
    $$('[data-use-points]').forEach(x => x.addEventListener('change', () => { localStorage.setItem('vgc.usePoints', x.checked ? '1' : '0'); apply(); render(); }));
  }
  function renderForm(html) {
    const who = field(), pick = (k, list, i) => { if (!list.some(x => x[0] === form[k])) form[k] = (list[i] || list[0] || [''])[0]; };
    pick('user', who, 0);
    const side = at(form.user)?.[2], mon = at(form.user)?.[3], targets = who.filter(x => x[0] !== form.user), foes = [...targets.filter(x => x[2] !== side), ...targets.filter(x => x[2] === side)];
    pick('target', foes, 0); pick('first', who, 0); pick('second', who.filter(x => x[0] !== form.first && x[2] !== at(form.first)?.[2]).concat(who.filter(x => x[0] !== form.first)), 0);
    const moves = mon ? (side ? S.opp : S.my).summaries[mon.idx]?.attacks || [] : [];
    if (!moves.includes(form.move)) form.move = moves[0] || '';
    const sel = (k, list, label) => `<select data-sight="${k}" aria-label="${label}">${list.map(([v, t]) => `<option value="${esc(v)}" ${v === form[k] ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    const notes = result?.told[result.told.length - 1] || [], waiting = notes.length !== sights.length;
    $('#points-status').textContent = sights.length ? `${sights.length} added this game` : '';
    $('#points-body').innerHTML = `
      <p class="muted small">Open sheets hide stat points, but hits and turn orders give them away. Add what you see, with the board as it was right before (Mega Evolution, boosts, weather, Tailwind). For Showdown games, load the replay instead and save it to your notes.</p>
      ${who.length < 2 ? '<p class="muted small">Put the Pokémon on the field first.</p>' : `
      <div class="sight-row"><b>A hit</b> ${sel('user', who, 'Who attacked')} used ${sel('move', moves.map(m => [m, m]), 'Move')} on ${sel('target', foes, 'Who was hit')}
        leaving <input type="number" class="tiny" min="0" max="100" id="sight-left" value="${esc(form.left ?? '')}" aria-label="HP left, in per cent">%
        <label class="checkbox"><input type="checkbox" id="sight-crit" ${form.crit ? 'checked' : ''}> Critical hit</label> <label class="checkbox"><input type="checkbox" id="sight-help" ${form.help ? 'checked' : ''}> Helping Hand</label>
        <button class="small primary" id="sight-hit" title="Counts it, and sets the target's HP on the board">Add hit</button></div>
      <div class="sight-row"><b>Who was faster</b> ${sel('first', who, 'Who moved first')} moved before ${sel('second', who.filter(x => x[0] !== form.first), 'Who moved later')}
        <button class="small" id="sight-order" title="Only for moves of the same priority">Add order</button> <span class="muted small">moves of the same priority only</span></div>
      <p id="sight-problem" class="error small" role="alert"></p>`}
      ${sights.length ? `<ul class="sights small">${sights.map((s, i) => `<li>Turn ${s.board.turn || 1}: ${esc(sightText(s))}${!waiting && notes[i] ? ` <span class="bad-text">Not counted: ${esc(notes[i])}.</span>` : ''} <button class="link" data-drop-sight="${i}" aria-label="Remove">remove</button></li>`).join('')}</ul>` : ''}
      ${html}`;
    $$('[data-sight]').forEach(x => x.addEventListener('change', () => { form[x.dataset.sight] = x.value; render(); }));
    // The board may be drawn again before the hit is added.
    $('#sight-left')?.addEventListener('input', e => { form.left = e.target.value; });
    for (const k of ['crit', 'help']) $(`#sight-${k}`)?.addEventListener('change', e => { form[k] = e.target.checked; });
    $('#sight-hit')?.addEventListener('click', addHit);
    $('#sight-left')?.addEventListener('keydown', e => { if (e.key === 'Enter') addHit(); });
    $('#sight-order')?.addEventListener('click', addOrder);
    $$('[data-drop-sight]').forEach(b => b.addEventListener('click', () => { sights.splice(Number(b.dataset.dropSight), 1); changed(); }));
  }
  /** The board as it stands, without the sets: those are the two sheets'. */
  const boardNow = () => { const b = engineBoard(), bare = s => ({ ...s, mons: s.mons.map(({ set, known, ...m }) => m) }); return JSON.parse(JSON.stringify({ ...b, mine: bare(b.mine), opp: bare(b.opp) })); };
  const seat = v => { const x = at(v); return x && { side: x[2], species: x[3].species }; };
  /** A game already logged takes what is added or removed afterwards. */
  function changed() {
    const key = oppNotesKey();
    if (S.logged?.key === key) { if (sights.length) logged(key, S.logged.at); else localStorage.setItem('vgc.oppSeen', JSON.stringify(store().filter(g => !(g.key === key && g.at === S.logged.at)))); }
    render();
    return learn();
  }
  function addHit() {
    const left = $('#sight-left').value.trim(), target = at(form.target), problem = !target || !at(form.user) ? 'Choose two Pokémon on the field.' : left === '' || !(Number(left) >= 0) ? 'Say how much HP the target had left, in per cent.' : Number(left) >= target[3].hp ? `${target[1]} is at ${target[3].hp}% on the board, so the hit has to leave less.` : '';
    $('#sight-problem').textContent = problem;
    if (problem) { $('#sight-left').focus(); return; }
    sights.push({ kind: 'hit', board: boardNow(), user: seat(form.user), move: form.move, target: seat(form.target), left: Number(left), ...($('#sight-crit').checked ? { crit: true } : {}), ...($('#sight-help').checked ? { helped: true } : {}) });
    Object.assign(form, { left: '', crit: false, help: false });
    target[3].hp = Number(left);
    if (!target[3].hp) target[3].fainted = true;
    renderBoard();
    changed();
  }
  function addOrder() {
    if (!at(form.first) || !at(form.second)) return;
    sights.push({ kind: 'order', board: boardNow(), first: seat(form.first), second: seat(form.second) });
    changed();
  }
  /** Another game on the board: `after`, the game of the set it follows ({key, at}), which may be an old one. */
  function fresh(after) { sights = []; form = {}; set = after || (set?.key === oppNotesKey() ? set : null); learn(); }

  return { keep, forget, logged, learn, line, render, rows, fresh };
})();
