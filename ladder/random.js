// The two random battle pages, /ladder/random/ (doubles) and /ladder/random-singles/: the page's data file is in <body data-games>.
/** Ditto's singles player has version numbers of its own: "ditto-singles-1.0" → "Ditto singles v1.0". */
const named = v => /^ditto-singles-/.test(v) ? 'Ditto singles v' + v.slice(14) : versionName(v);
let games = [], state = {ver: '', res: '', mon: '', shown: 25};
const view = () => games.filter(g => !state.ver || g.version === state.ver), highest = gs => Math.max(...gs.map(g => g.ratingAfter));

function summary(gs) {
  const w = wins(gs), l = losses(gs), rated = gs.filter(g => g.ratingAfter != null);
  $('t-rec').textContent = `${count(w)} ${w === 1 ? 'win' : 'wins'} and ${count(l)} ${l === 1 ? 'loss' : 'losses'}`;
  $('t-n').textContent = count(gs.length); $('t-pct').textContent = pct(w, w + l);
  $('t-rating').textContent = rated.length ? rated[0].ratingAfter : '–'; $('t-peak').textContent = rated.length ? highest(rated) : '–';
  const K = g => g.version + '|' + g.bot;
  $('vers').innerHTML = [...new Set(gs.map(K))].map(k => { const xs = gs.filter(g => K(g) === k), r = xs.filter(g => g.ratingAfter != null);
    return `<tr><td><b>${esc(named(xs[0].version))}</b><div class="small">${esc(xs[0].bot)}</div></td><td class="num">${wins(xs)}-${losses(xs)}</td><td class="num">${pct(wins(xs), xs.length)}</td>${perfCell(xs)}<td class="num">${r.length ? `${r[0].ratingAfter}<div class="small">highest ${highest(r)}</div>` : '–'}</td></tr>`; }).join('');
  const B = [[1800, 9999, '1800 and up'], [1600, 1800, '1600 to 1799'], [1400, 1600, '1400 to 1599'], [1200, 1400, '1200 to 1399'], [0, 1200, 'Under 1200']];
  $('bands').innerHTML = B.map(([a, b, name]) => { const xs = gs.filter(g => g.oppRating != null && g.oppRating >= a && g.oppRating < b), w = wins(xs), l = losses(xs);
    return xs.length ? `<tr><td>${name}</td><td class="num">${xs.length}</td><td class="num">${w}-${l}</td><td class="num">${pct(w, w + l)}</td><td class="hide-m"><div class="bar"><i style="width:${Math.round(100 * w / (w + l || 1))}%"></i></div></td></tr>` : ''; }).join('');
}

function list(gs) {
  const q = state.mon.trim().toLowerCase(), rows = gs.filter(g => (!state.res || g.result === state.res) && (!q || [...g.ourTeam, ...g.oppTeam].some(m => m.toLowerCase().includes(q)))), left = rows.length - state.shown;
  $('count').textContent = `${count(rows.length)} of ${count(gs.length)} games, ${count(wins(rows))} won and ${count(losses(rows))} lost`;
  $('more').hidden = left <= 0; $('more').textContent = `Show ${Math.min(100, left)} more`;
  $('games').querySelector('tbody').innerHTML = rows.slice(0, state.shown).map(g => `<tr><td class="num">${esc(when(g.date))}</td><td class="res ${g.result}">${g.result === 'win' ? 'Win' : g.result === 'loss' ? 'Loss' : 'Tie'}</td><td class="num">${g.turns}</td>
    <td class="num">${g.rating ?? ''}${g.ratingAfter != null ? ' → ' + g.ratingAfter : ''}</td><td class="num hide-m">${g.oppRating ?? ''}</td><td>${mons(g.ourTeam)}<div class="small">${esc(named(g.version))}</div></td><td>${mons(g.oppTeam)}</td>
    <td class="links">${g.replay ? `<a href="${esc(g.replay)}" target="_blank" rel="noopener">Watch</a>` : '<span class="small">Private game</span>'}</td></tr>`).join('') || '<tr><td colspan="8">No games match these filters. Try clearing one.</td></tr>';
}

function render() { state.shown = 25; summary(view()); list(view()); }

fetch(document.body.dataset.games, {cache: 'no-store'}).then(r => r.json()).then(d => {
  games = d.games;
  $('sub').insertAdjacentHTML('beforeend', ` The Pokémon listed are the ones each side showed. Updated ${esc(when(d.updated))} UTC.`);
  const versions = [...new Set(games.map(g => g.version))];
  if (versions.length > 1) buttons('f-ver', versions.map(v => [v, named(v)]), v => { state.ver = v; render(); }); else $('f-ver').parentElement.remove();
  buttons('f-res', [['win', 'Wins'], ['loss', 'Losses']], v => { state.res = v; state.shown = 25; list(view()); });
  $('mons').innerHTML = [...new Set(games.flatMap(g => [...g.ourTeam, ...g.oppTeam]))].sort().map(option).join('');
  $('f-mon').oninput = e => { state.mon = e.target.value; state.shown = 25; list(view()); };
  $('more').onclick = () => { state.shown += 100; list(view()); };
  render();
}).catch(loadFailed);
