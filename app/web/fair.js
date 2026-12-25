/*
 * "Fair play": do a player's choices look like an engine's? The check runs in src/engine/fairplay.ts; what it was
 * measured on, and how often it's wrong, comes with the model (GET /api/fair-play; docs/BENCHMARKS.md, "Fair play").
 * It never says that somebody cheated, and it says how little a single match proves.
 */
const Fair = (() => {
  let study = null;
  const say = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
  const lines = ls => ls.filter(l => !l.endsWith(': —')).map(l => `<span class="play-line">${esc(l)}</span>`).join('');

  async function show() {
    if (study) return;
    try { study = await api('/api/fair-play'); } catch (e) { $('#fair-study').innerHTML = `<p class="error">${esc(e.message)}</p>`; return; }
    $('#fair-study').innerHTML = human() + trust();
  }
  function start() {
    $('#fair-go').addEventListener('click', check);
    $('#fair-player').addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  }

  /** One link a line, or one whole battle log (it starts with "|" or is a saved page). */
  function sources() {
    const text = $('#fair-source').value.trim();
    if (!text) return [];
    return /^\||<script|\n\|/.test(text) ? [text] : [...new Set(text.split(/[\s,]+/).filter(Boolean))];
  }
  async function check() {
    const list = sources(), player = $('#fair-player').value.trim();
    if (!list.length && !player) { $('#fair-source').focus(); return; }
    await show();
    $('#fair-result').innerHTML = '';
    let r;
    try { r = await runJob('/api/jobs/fair-play', { sources: list, player, format: S.format, count: Number($('#fair-count').value) }, $('#fair-progress'), $('#fair-go')); } catch { return; }
    $('#fair-result').innerHTML = r.people.map(person).join('') + (r.left.length ? `<div class="card"><p class="small">Left out ${say(r.left.length, 'game')}:</p><ul class="small">${r.left.map(x => `<li>${esc(x.id)}: ${esc(x.why)}</li>`).join('')}</ul></div>` : '') || '<div class="card"><p>No game could be checked.</p></div>';
    $$('[data-fair-open]').forEach(b => b.addEventListener('click', () => { showTab('battle'); $('#import-card').open = true; openReviewedTurn(b.dataset.fairOpen, Number(b.dataset.side), Number(b.dataset.turn)); }));
    $('#fair-result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /** How many more matches like these it takes until nearly everybody following Stockvish would be noticed. */
  function yet(p) {
    const matches = p.matches, need = study.followed.find(([, c]) => c >= study.least)?.[0];
    return need > p.decisions && matches ? `${say(Math.ceil((need - p.decisions) / (p.decisions / matches)), 'more match', 'more matches')} like ${matches > 1 ? 'these' : 'this'} would be enough to notice nearly everyone who does that.` : 'Add more of their matches.';
  }
  /** What the check would have noticed with this many turns. */
  const reach = p => `With ${say(p.decisions, 'turn')} the check notices about ${Math.round(p.followed)} in 100 people who follow Stockvish on every turn, and about ${Math.round(p.caught)} in 100 of our own engines playing by themselves. Most other bots go unnoticed.`;

  /** The finding in words. With few turns there is little to find, and a high score rests on little. */
  function finding(p) {
    const few = p.followed < study.least;
    if (p.decisions < 8 || (few && p.z < 2.33)) return ['Too few turns to tell', `${reach(p)} ${yet(p)}`];
    if (p.z < 1.64) return ['Nothing unusual for a strong player', `That isn’t a clean bill of health. ${reach(p)} Help on a few turns mostly goes unnoticed.`];
    if (p.z < 2.33) return ['A little more engine-like than usual', `About 1 strong player in ${Math.round(p.oneIn)} scores this high without help. On its own that means nothing.`];
    const flag = `About 1 strong player in ${Math.round(p.oneIn)} scores this high without help, so check enough players and some honest ones will. It’s a reason to look at more matches, not proof: the check can’t see why someone chose a play.${few ? ` And it’s only ${say(p.decisions, 'turn')}.` : ''}`;
    return [few ? 'Engine-like, but over few turns' : p.z < study.people.highest[0] ? 'More engine-like than nearly all strong players' : `More engine-like than all ${study.people.count} strong players tested`, flag];
  }

  /** Where strong people, engines and people following Stockvish end up with this many turns, and where this player is. */
  function curves(p) {
    const n = Math.max(p.decisions, 1), { phi, tau } = study.people, v = p.variance / n || study.variance;
    const scale = Math.sqrt(phi * v * n + (tau * n) ** 2), at = e => [e.mean * n / scale, Math.sqrt(e.phi * e.variance * n + (e.tau * n) ** 2) / scale], own = at(study.engines), follow = at(study.followers);
    const lo = -3.2, hi = Math.max(4.2, follow[0] + 2.4 * follow[1], p.z + .6), narrow = innerWidth < 600, W = narrow ? 340 : 640, H = 150, x = z => 10 + (z - lo) / (hi - lo) * (W - 20), peak = Math.max(1, 1 / own[1], 1 / follow[1]);
    const line = (m, s) => { let d = ''; for (let i = 0; i <= 90; i++) { const z = lo + (hi - lo) * i / 90; d += `${i ? 'L' : 'M'}${x(z).toFixed(1)} ${(H - 30 - (H - 58) * Math.exp(-(((z - m) / s) ** 2) / 2) / s / peak).toFixed(1)}`; } return d; };
    const area = d => `${d}L${W - 10} ${H - 30}L10 ${H - 30}Z`, people = line(0, 1), engines = line(...own), followers = line(...follow), me = x(Math.max(lo, Math.min(hi, p.z)));
    return `<figure class="fair-curves"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Score ${p.z.toFixed(1)}. Strong people centre on 0, engines on ${own[0].toFixed(1)} and people following Stockvish on ${follow[0].toFixed(1)} with this many turns.">
      <path class="people" d="${area(people)}"/><path class="engines" d="${area(engines)}"/><path class="followers" d="${area(followers)}"/><path class="people line" d="${people}"/><path class="engines line" d="${engines}"/><path class="followers line" d="${followers}"/>
      <line class="base" x1="10" x2="${W - 10}" y1="${H - 30}" y2="${H - 30}"/><line class="me" x1="${me}" x2="${me}" y1="16" y2="${H - 30}"/><text class="me" x="${me}" y="12" text-anchor="${me > W - 90 ? 'end' : me < 90 ? 'start' : 'middle'}">${esc(p.name.slice(0, 22))}</text>
      <text x="10" y="${H - 10}">less engine-like</text><text x="${W - 10}" y="${H - 10}" text-anchor="end">more engine-like</text></svg>
      <figcaption class="small"><span class="key"><i class="people"></i>strong people</span> <span class="key"><i class="engines"></i>engines on their own</span> <span class="key"><i class="followers"></i>people following Stockvish</span> over ${say(p.decisions, 'turn')}</figcaption></figure>`;
  }

  function person(p) {
    const [head, more] = finding(p), top = study.groups.find(g => g.key === 'top'), all = study.groups.find(g => g.key === 'all'), eng = study.groups.find(g => g.key === 'engines');
    const row = (name, given, picks, me) => `<tr${me ? ' class="me"' : ''}><td>${me ? `<b>${name}</b>` : name}</td><td class="num">${me ? `<b>${given.toFixed(1)}</b>` : given.toFixed(1)}</td><td class="num">${Math.round(picks)}%</td></tr>`;
    const turn = t => `<tr><td class="nowrap">${esc(t.opponent)}<div class="muted small">${p.games.length > 1 ? `game ${p.games.findIndex(g => g.id === t.gameId && g.side === t.side) + 1}, ` : ''}turn ${t.turn}</div></td><td data-is="Played">${lines(t.played)}${t.frees ? '<div class="muted small">leaves a Choice lock</div>' : ''}</td><td data-is="Engine’s best">${lines(t.engine)}</td><td class="num" data-is="Gave up">${t.cost.toFixed(1)}</td><td class="num" data-is="People play it">${t.human < 1 ? '&lt;1' : t.human}%</td><td class="num" data-is="Evidence">${t.bits > 0 ? '+' : t.bits < 0 ? '−' : ''}${Math.abs(t.bits).toFixed(2)}</td><td>${/^gen\d/.test(t.gameId) ? `<button class="small" data-fair-open="${esc(t.gameId)}" data-side="${t.side}" data-turn="${t.turn}">Open</button>` : ''}</td></tr>`;
    const by = [...p.turns].sort((a, b) => b.bits - a.bits), table = l => `<div class="scroll-x"><table class="fair-turns"><tr><th>Against</th><th>Played</th><th>Engine’s best</th><th class="num" title="Win chance given up, in points">Gave up</th><th class="num" title="How likely a person is to play it, by the engine’s model of human play">People play it</th><th class="num" title="Evidence for an engine’s help beyond what a strong person gives in this position. It counts more on turns where people often go wrong.">Evidence</th><th></th></tr>${l.map(turn).join('')}</table></div>`;
    const skipped = Object.values(p.skipped).reduce((a, b) => a + b, 0);
    return `<div class="card fair-person"><h2>${esc(p.name)} <span class="muted small">${say(p.games.length, 'game')} · ${say(p.decisions, 'turn')} judged${skipped ? `, ${skipped} not` : ''}</span></h2>
      <p class="fair-finding">${head}</p><p>${more}</p>
      <div class="meta-cols even"><div>${curves(p)}</div><div><table class="fair-play"><tr><th>How well it was played</th><th class="num" title="Win chance given up against the engine’s best, per turn while the game was open">Given up a turn</th><th class="num">Engine’s pick</th></tr>
        ${p.givenUp === null ? '' : row(esc(p.name), p.givenUp, p.picks, true)}${row(top.name, top.givenUp, top.picks)}${row(all.name, all.givenUp, all.picks)}${row(eng.name, eng.givenUp, eng.picks)}</table>
        <p class="muted small">Over ${say(p.open, 'open turn')}. In a single match luck moves these by several points.</p></div></div>
      <details><summary>The turns that weigh most</summary><h3>Like an engine</h3>${table(by.slice(0, 5).filter(t => t.bits > 0))}<h3>Like a person</h3>${table(by.slice(-5).reverse().filter(t => t.bits < 0))}
      <p class="muted small">A play counts as evidence only when engines make it more often than strong people would in the same position. A good move everyone finds counts for nothing, and a human move says little: somebody with help needn’t use it every turn.</p></details></div>`;
  }

  /** What the study found about the best people. */
  function human() {
    return `<div class="card"><h2>How good is the best human play?</h2>
      <p>${study.text.human}</p>
      <div class="scroll-x"><table class="fair-groups"><tr><th>Who</th><th class="num">Turns</th><th class="num" title="Win chance given up against the engine’s best, per open turn, in points">Given up a turn</th><th class="num">Engine’s pick</th><th class="num">In its top 3</th><th class="num" title="Turns that gave up 15 points or more">Blunders</th></tr>
      ${study.groups.map(g => `<tr${g.engine ? ' class="engine"' : ''}><td>${esc(g.name)}</td><td class="num muted">${g.turns.toLocaleString()}</td><td class="num"><b>${g.givenUp.toFixed(1)}</b> <span class="muted small">±${g.error.toFixed(1)}</span></td><td class="num">${Math.round(g.picks)}%</td><td class="num">${Math.round(g.top3)}%</td><td class="num">${Math.round(g.blunders)}%</td></tr>`).join('')}</table></div>
      <p class="muted small">${study.text.groups}</p></div>`;
  }
  function trust() {
    return `<div class="card"><h2>How far to trust the check</h2>
      <div class="meta-cols even"><div><div class="scroll-x"><table><tr><th>Matches</th>${study.power.map(p => `<th class="num">${esc(p.name)}</th>`).join('')}</tr>${study.power[0].by.map(([n], i) => `<tr><td>${n}</td>${study.power.map(p => `<td class="num">${p.by[i][1] >= 99.5 ? '99%+' : `${Math.round(p.by[i][1])}%`}</td>`).join('')}</tr>`).join('')}</table></div>
        <p class="muted small">How often each reaches a score of 2.33 after so many matches. ${study.people.highest.filter(z => z >= 2.33).length} of the ${study.people.count} strong people did too, and nothing suggests they had help.</p></div>
      <ul class="facts">${study.text.trust.map(t => `<li>${t}</li>`).join('')}</ul></div>
      <p class="small"><a href="https://github.com/hanktwichell/stockvish/blob/main/app/docs/BENCHMARKS.md#fair-play" target="_blank" rel="noopener">The method and all results</a></p></div>`;
  }
  return { show, start };
})();
