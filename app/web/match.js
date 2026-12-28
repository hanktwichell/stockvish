/*
 * The games of a best-of-three, from the link of one of them (src/data/match.ts, POST /api/import-match). The game the
 * link names opens at once; the others are looked for meanwhile, and then it's one press to switch between them or to
 * save the whole set to the notes.
 */
const Match = (() => {
  /** The match on the page: what was found, or that it's being looked for. */
  let m = null, seq = 0;
  const user = name => String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const same = (a, b) => (a.id && b.id ? a.id === b.id : a.playedAt === b.playedAt && a.turns?.length === b.turns?.length);
  const list = ns => (ns.length > 1 ? `games ${ns.slice(0, -1).join(', ')} and ${ns.at(-1)}` : `game ${ns[0]}`);
  const isLog = text => text.startsWith('|') || text.includes('\n|');

  /** Look for the other games of the one just loaded. `source`: what was in the box, which may be several links. */
  async function look(source) {
    const n = ++seq, r = S.replay;
    m = null;
    if (!r.match && (isLog(source) || source.split(/[\s,]+/).length < 2)) return render();
    m = { looking: true };
    render();
    let got;
    try { got = await api('/api/import-match', { source }); } catch (e) { got = { games: [], missing: [], error: e.message }; }
    if (n !== seq) return;
    // The one on the page stays the same object, with what was picked on it.
    m = { ...got, games: got.games.map(g => (!g.error && same(g, r) ? Object.assign(r, { no: g.no }) : g)) };
    if (m.games.length < 2 && !m.missing.length && !m.error) m = null;
    render();
  }
  /** Another game than the match's was opened. */
  function forget() { seq++; m = null; render(); }

  const playable = () => m.games.filter(g => !g.error);
  const me = () => user(S.replay.players[S.replaySide]);
  const mySide = g => Math.max(0, g.players.findIndex(p => user(p) === me()));
  const won = g => (g.winner ? user(g.winner) === me() : null);

  function render() {
    const el = $('#match-box');
    if (!m) { el.innerHTML = ''; return; }
    if (m.looking) { el.innerHTML = '<div class="match-bar"><span class="muted">Looking for this match’s other games…</span></div>'; return; }
    if (m.error) { el.innerHTML = `<div class="match-bar"><span class="error">The match’s other games: ${esc(m.error)}</span></div>`; return; }
    const r = S.replay, mine = r.players[S.replaySide] || 'you', vs = r.players[1 - S.replaySide] || 'the opponent', games = playable();
    const w = m.games.filter(g => won(g) === true).length, l = m.games.filter(g => won(g) === false).length;
    const tab = (g, i) => `<button class="small" data-match-game="${i}" aria-pressed="${g === r}" ${g.error ? `disabled title="${esc(g.error)}"` : ''}>Game ${g.no}${won(g) === null ? '' : `: <span class="${won(g) ? 'good-text' : 'bad-text'}">${won(g) ? 'won' : 'lost'}</span>`}</button>`;
    el.innerHTML = `<div class="match-bar">
      <span><b>Best of ${m.of}</b> · ${esc(mine)} <b>${w}–${l}</b> ${esc(vs)}</span>
      <span class="match-games" role="group" aria-label="Games of this match">${m.games.map(tab).join('')}</span>
      ${games.length > 1 ? `<button id="match-note" class="small" title="The leads, what came and the score of each game, and what they give away about ${esc(vs)}’s stat points">Save all ${games.length} games to notes on ${esc(vs)}</button>` : ''}
      ${games.length > 1 ? `<button id="match-guided" class="small" title="The turns that cost ${esc(mine)} the most, from all the games: play them again before seeing the answer">Guided review of all ${games.length} games</button>` : ''}
      <span id="match-logged" class="muted small"></span>
      ${m.missing.length ? `<span class="muted small match-missing">${missing()}</span>` : ''}
    </div>`;
    $$('[data-match-game]', el).forEach(b => b.addEventListener('click', () => open(m.games[b.dataset.matchGame])));
    $('#match-note')?.addEventListener('click', save);
    $('#match-guided')?.addEventListener('click', e => guidedReview(playable().map(g => ({ replay: g, side: mySide(g), no: g.no })), e.currentTarget));
  }
  const missing = () => (m.trouble ? `Couldn’t look for ${list(m.missing)}: ${esc(m.trouble)}`
    : m.open ? `No public replay of game ${m.missing[0]}. If it was played, add its link under this one and load again.`
      : `No public replay of ${list(m.missing)}. Add ${m.missing.length > 1 ? 'their links' : 'its link'} under this one and load again.`);

  function open(g) {
    if (g === S.replay) return;
    const side = mySide(g);
    S.replay = g;
    S.replaySide = side;
    S.replayTurn = 1;
    $('#review-box').innerHTML = '';
    renderReplay();
    render();
  }

  /** Every game goes the way of one saved by itself; the set goes on from the last. */
  function save() {
    const games = playable();
    let last;
    for (const g of games) last = saveReplayGame(g, mySide(g));
    $('#match-note').textContent = `All ${games.length} saved ✓`;
    $('#match-note').disabled = true;
    const note = $('#replay-note');
    if (note) { note.textContent = 'Saved to notes ✓'; note.disabled = true; $('#replay-logged').textContent = ''; }
    afterLog($('#match-logged'), last.key, last.at, loadReplayTeams);
  }

  return { look, forget, render };
})();
