/*
 * "Meta": what people will bring to the next major, what does well against it, and how the season got here. Everything
 * shown was worked out beforehand (scripts/meta, scripts/build-meta.ts; docs/META.md) and comes as one file, meta.json.
 */
const Meta = (() => {
  let data = null, asked = null, open = null, all = false, count, weight;
  const FORMAT = 'gen9championsvgc2026regmd', MONTHS = 'January February March April May June July August September October November December'.split(' ');
  const pc = (x, d = 0) => `${(100 * x).toFixed(d)}%`, one = x => (100 * x).toFixed(1);
  const signed = (x, d = 0) => { const v = (100 * x).toFixed(d); return Number(v) === 0 ? '0' : `${x > 0 ? '+' : '−'}${v.replace('-', '')}`; };
  const day = d => `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`, short = d => `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1].slice(0, 3)}`;
  const mon = n => `<span class="pk">${showdownSprite(n)}${esc(n)}</span>`;
  const strip = six => `<div class="team-strip">${six.map(n => `<span class="mon-chip${/-Mega/.test(n) ? ' mega' : ''}">${showdownSprite(n)}${esc(n)}</span>`).join('')}</div>`;

  async function show() {
    if (data) return;
    const out = $('#meta');
    if (!asked) asked = fetch('meta.json').then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); });
    try { data = await asked; } catch (e) { asked = null; out.innerHTML = `<div class="card"><p class="error">The forecast couldn’t be loaded (${esc(e.message)}). Open this tab again to retry.</p></div>`; return; }
    open = data.history.length - 1; ({ teams: count, weight } = data.next.setting || { teams: 'all', weight: 1 });
    out.innerHTML = `<div class="card" id="meta-next"></div><div class="card" id="meta-bring"></div><div class="card" id="meta-season"></div><div class="card" id="meta-test"></div>`;
    next(); bring(); season(); proof();
  }

  /** The forecast as the switches say. */
  const chosen = () => data.next.views?.find(v => v.teams === count && (count === 'off' || v.weight === weight));

  /** The forecast: a bar for the share of teams, a line for how far off it may be, a tick for the last major. */
  function next() {
    const n = data.next, view = chosen(), about = new Map(n.usage.map(u => [u.name, u]));
    // As the switches say; what a Pokémon had elsewhere (the last major, online) is the same in every view.
    const usage = view ? view.usage.map(([name, p, a, b]) => ({ major: 0, now: 0, before: 0, vr: 0, day2: 0, rest: 0, ...about.get(name), name, p, range: [a, b] })) : n.usage;
    const megas = view ? view.megas.map(([name, p, a, b]) => ({ name, p, range: [a, b] })) : n.megas;
    const most = Math.max(...usage.map(u => Math.max(u.range[1], u.major))) * 1.02, at = x => `${(100 * x / most).toFixed(1)}%`, vr = n.vr?.length;
    const rows = usage.slice(0, all ? 48 : 20).map(u => {
      const change = u.p - u.major, week = u.now - u.before, there = count === 'day2' ? u.day2 : u.vr, apart = there - u.rest;
      return `<tr><td>${mon(u.name)}</td>
        <td class="fore" title="${esc(u.name)}: ${pc(u.p)} of teams, likely ${pc(u.range[0])} to ${pc(u.range[1])}${u.major ? `; ${pc(u.major)} at ${esc(n.last)}` : ''}"><span class="fore-bar" style="width:${at(u.p)}"></span><span class="fore-range" style="left:${at(u.range[0])};width:${at(u.range[1] - u.range[0])}"></span>${u.major ? `<span class="fore-last" style="left:${at(u.major)}"></span>` : ''}</td>
        <td class="num"><b>${pc(u.p)}</b></td><td class="num muted nowrap">${pc(u.range[0])}–${pc(u.range[1])}</td>
        <td class="num">${u.major ? `<span class="${Math.abs(change) < .03 ? 'muted' : ''}">${signed(change)}</span>` : 'new'}</td><td class="num ${Math.abs(week) < .03 ? 'muted' : ''}">${signed(week)}</td>${vr ? `<td class="num ${Math.abs(apart) < .05 ? 'muted' : ''}" title="${esc(u.name)}: ${pc(u.vr)} of Victory Road teams, ${pc(u.day2)} on Day 2, ${pc(u.rest)} in the other online tournaments">${pc(there)}</td>` : ''}</tr>`;
    }).join('');
    $('#meta-next').innerHTML = `<h2>What people will bring to ${esc(n.title)} <span class="muted small">${day(n.date)} ${n.date.slice(0, 4)} · Reg ${esc(n.reg)}</span></h2>
      <p>Forecast made on ${day(n.made)} from ${n.teams.toLocaleString()} teams in ${n.events} online tournaments${vr ? `, among them the Victory Road challenges of ${n.vr.map(e => day(e.date)).join(' and ')} (${n.vr.reduce((a, e) => a + e.teams, 0)} teams, ${n.vr.reduce((a, e) => a + e.day2, 0)} of them on Day 2)` : ''}${n.first ? `. No Regional has been played in Reg ${esc(n.reg)} yet, so expect it to be less exact than later ones` : ', and the majors so far'}.</p>
      ${view ? switches(n, view) : ''}
      <div class="meta-cols"><div>
        <div class="scroll-x"><table class="fore-table"><tr><th>Pokémon</th><th class="fore-head"><span class="key"><i class="fore-bar"></i>forecast</span> <span class="key"><i class="fore-range"></i>likely range</span> <span class="key"><i class="fore-last"></i>${esc(n.last)}</span></th><th class="num">Teams</th><th class="num">Range</th><th class="num" title="Points up or down since ${esc(n.last)}">vs ${esc(n.last)}</th><th class="num" title="Points up or down online, the last eight days against the eight before">Online, week</th>${vr ? `<th class="num" title="Share of the teams at the Victory Road challenges; dark: 5 points or more from the other online tournaments">Victory Road${count === 'day2' ? ' Day 2' : ''}</th>` : ''}</tr>${rows}</table></div>
        <button class="small" id="meta-all">${all ? 'Show the top 20' : `Show ${Math.min(48, usage.length)}`}</button>
      </div><div>
        <h3>Mega Evolutions</h3><table>${megas.slice(0, 10).map(m => `<tr><td>${mon(m.name)}</td><td class="num"><b>${pc(m.p)}</b></td><td class="num muted nowrap">${pc(m.range[0])}–${pc(m.range[1])}</td></tr>`).join('')}</table>
        <h3>Seen together</h3><table>${(view || n).pairs.slice(0, 8).map(p => `<tr><td>${p.names.map(mon).join(' ')}</td><td class="num"><b>${pc(p.p)}</b></td></tr>`).join('')}</table>
      </div></div>
      <p class="muted small">The ranges are as wide as it took to hold four in five Pokémon${n.first ? ' at the first majors of a regulation' : ''} in the blind test.</p>`;
    $('#meta-all').addEventListener('click', () => { all = !all; next(); });
    $$('[data-vr-teams], [data-vr-weight]').forEach(b => b.addEventListener('click', () => {
      const by = b.dataset.vrTeams ? 'vr-teams' : 'vr-weight', to = b.getAttribute(`data-${by}`);
      if (by === 'vr-teams') count = to; else weight = Number(to);
      next(); bring(); sayField(); $(`[data-${by}="${to}"]`).focus();
    }));
  }

  /** Which Victory Road teams count and for how much, and how well that way of counting did before. */
  function switches(n, view) {
    const pick = (attr, now, list) => list.map(([v, text, title]) => `<button type="button" class="small" ${attr}="${v}" aria-pressed="${v === now}"${title ? ` title="${title}"` : ''}${attr === 'data-vr-weight' && count === 'off' ? ' disabled' : ''}>${text}</button>`).join('');
    const without = n.views.find(v => v.teams === 'off');
    return `<div class="vr-switches">
        <div class="row" role="group" aria-label="Victory Road teams that count"><span>Victory Road teams</span>${pick('data-vr-teams', count, [['all', 'All'], ['day2', 'Day 2 only', 'Those still playing after the eight rounds of Day 1'], ['off', 'None']])}</div>
        <div class="row" role="group" aria-label="Weight of the Victory Road teams"><span>Weight</span>${pick('data-vr-weight', weight, [[1, '×1', 'Like any other online tournament'], [3, '×3', 'Like three online tournaments'], [6, '×6', 'About as much as a major']])}</div>
      </div>
      <p class="muted small" id="vr-record">At the ${view.of} Reg M-C majors, ${count === 'off' ? `leaving Victory Road out had ${pc(view.right, 1)} of team slots right` : `this setting would have had ${pc(view.right, 1)} of team slots right, against ${pc(without.right, 1)} without Victory Road, and been the better one at ${view.better}`}. The settings differ by less than half a point on average, so none is clearly best. They change everything in this box, the teams to bring, and the field that teams are tested against.</p>`;
  }

  function bring() {
    const n = data.next, view = chosen() || n, t = data.test, picks = view.bring.map(k => n.roster[k]), cards = picks.map((b, i) => `<div class="team-card">
      <div class="head"><div><span class="muted">#${i + 1}</span> <b>${esc(b.species.slice(0, 2).join(' + '))}</b></div><div class="row">
        <button class="small" data-meta-test="${i}">Test against this field</button><button class="small" data-meta-mine="${i}">Use as my team</button><button class="small" data-meta-opp="${i}">Use as opponent</button><button class="small" data-meta-copy="${i}">Copy team</button></div></div>
      ${strip(b.species)}
      <p class="small">These six: won ${b.played[1]} of ${b.played[2]} matches, ${b.played[0]} players.${b.near[0] > b.played[0] ? ` With five of them the same: ${b.near[1]} of ${b.near[2]} (${pc(b.near[1] / b.near[2])}), ${b.near[0]} players.` : ''}</p>
      <details><summary>Team (Showdown export; the stat points are the usual ones)</summary><pre class="paste">${esc(b.paste)}</pre></details></div>`).join('');
    const better = view.builds.filter(b => b.worth > 0).slice(0, 8), worse = view.builds.filter(b => b.worth < 0).reverse().slice(0, 8);
    const builds = l => `<table><tr><th>Pokémon</th><th>Item</th><th class="num">Of its teams</th><th class="num">Points</th></tr>${l.map(b => `<tr><td>${mon(b.name)}</td><td>${esc(b.item)}</td><td class="num">${pc(b.share)}</td><td class="num ${b.worth > 0 ? 'good-text' : 'bad-text'}">${b.worth > 0 ? '+' : '−'}${Math.abs(b.worth).toFixed(1)}</td></tr>`).join('')}</table>`;
    $('#meta-bring').innerHTML = `<h2>What to bring against it</h2>
      <p>Teams people have played, rated against the forecast field from who beat whom at ${data.history.length} majors and online. Treat it as a shortlist: in the blind test, players close to a top-ten pick won ${pc(t['picks won'], 1)} of their matches, those close to the last top eight ${pc(t['copied won'], 1)}.</p>
      ${cards}
      <h3>Items that do better, and worse, than the Pokémon’s others</h3>
      <div class="vs-grid">${builds(better)}${builds(worse)}</div>
      <p class="muted small">Points of win rate, next to the same Pokémon with an average item. Only items on at least a tenth of its teams.</p>`;
    const paste = b => { $('#my-paste').value = b.paste; localStorage.setItem('vgc.myPaste', b.paste); return regulation().then(parseMine); };
    $$('[data-meta-copy]').forEach(b => b.addEventListener('click', () => { navigator.clipboard?.writeText(picks[b.dataset.metaCopy].paste); b.textContent = 'Copied'; }));
    $$('[data-meta-mine]').forEach(b => b.addEventListener('click', async () => { await paste(picks[b.dataset.metaMine]); showTab('battle'); }));
    $$('[data-meta-opp]').forEach(b => b.addEventListener('click', async () => { await regulation(); setOpponent({ paste: picks[b.dataset.metaOpp].paste }); }));
    $$('[data-meta-test]').forEach(b => b.addEventListener('click', async () => { await paste(picks[b.dataset.metaTest]); $('#against').value = 'field'; showTab('finder'); $('#test-team').click(); }));
  }
  /** These teams are for the forecast's regulation: switch to it if another one is picked. */
  async function regulation() {
    if (S.format === FORMAT || !S.formats.some(f => f.id === FORMAT)) return;
    $('#format').value = FORMAT; $('#format').dispatchEvent(new Event('change'));
  }

  /** Every major in one table: rows are Pokémon, columns events, the shade is the share of teams. */
  function season() {
    const H = data.history, peak = new Map();
    H.forEach(e => e.usage.forEach(([n, u]) => peak.set(n, Math.max(peak.get(n) || 0, u))));
    const last = Object.fromEntries(H[H.length - 1].usage.map(x => [x[0], x[1]])), names = [...peak].filter(([, p]) => p >= .2).map(([n]) => n).sort((a, b) => (last[b] || 0) - (last[a] || 0));
    const regs = H.reduce((a, e) => { if (a.at(-1)?.[0] === e.reg) a.at(-1)[1]++; else a.push([e.reg, 1]); return a; }, []), starts = i => i > 0 && H[i].reg !== H[i - 1].reg;
    const cell = (n, e, i) => { const x = e.usage.find(u => u[0] === n), p = x?.[1] || 0; return `<td class="num${starts(i) ? ' new-reg' : ''}" style="--p:${Math.round(100 * Math.min(1, p / .6))}%" title="${esc(n)}, ${esc(e.title)}: ${x ? `${pc(p)} of teams, won ${signed(x[2], 1)} points against the average, ${pc(x[4])} of the top ${e.cut}` : 'under 1% of teams'}">${x ? Math.round(100 * p) : '·'}</td>`; };
    const a = data.response, said = k => signed(a[k].change);
    $('#meta-season').innerHTML = `<h2>The season so far</h2>
      <p>Share of teams (%) at every Champions major. Pick an event for who won, what did well and what changed.</p>
      <div class="scroll-x"><table class="season"><tr><th></th>${regs.map(([r, k], i) => `<th colspan="${k}" class="${i ? 'new-reg' : ''}">Reg ${esc(r)}</th>`).join('')}</tr>
        <tr><th></th>${H.map((e, i) => `<th class="${starts(i) ? 'new-reg' : ''}"><button type="button" class="event-pick" data-event="${i}" aria-pressed="${i === open}">${esc(e.title)}<span>${short(e.date)}</span></button></th>`).join('')}</tr>
        ${names.map(n => `<tr><th class="row-head">${mon(n)}</th>${H.map((e, i) => cell(n, e, i)).join('')}</tr>`).join('')}</table></div>
      <div id="meta-event"></div>
      <h3>How the meta answers</h3>
      <p>Over 44 majors of this season and the last, a Pokémon’s share at the next major went, on average:</p>
      <table class="answers">
        <tr><td>after it clearly won more than the average team</td><td class="num"><b>${said('won 3+ points more than average (clearly)')}%</b></td></tr>
        <tr><td>after it was at least twice as common in the top 32 as in the field</td><td class="num"><b>${said('twice its share of the top 32 or more')}%</b></td></tr>
        <tr><td>after average results</td><td class="num"><b>${said('about average')}%</b></td></tr>
        <tr><td>after it clearly won less</td><td class="num"><b>${said('won 3+ points less (clearly)')}%</b></td></tr>
        <tr><td>after it was at most half as common in the top 32</td><td class="num"><b>${said('half its share of the top 32 or less')}%</b></td></tr></table>
      <p class="muted small">Relative to its share: +10% takes a Pokémon from 20% to 22% of teams. People follow results, but slowly.</p>`;
    $$('[data-event]').forEach(b => b.addEventListener('click', () => { open = Number(b.dataset.event); $$('[data-event]').forEach(x => x.setAttribute('aria-pressed', x === b)); event(); }));
    event();
  }

  function event() {
    const H = data.history, e = H[open];
    // The last major of an earlier weekend; small ones say too little about the change.
    const before = H.filter(x => x.reg === e.reg && Date.parse(e.date) - Date.parse(x.date) > 2 * 864e5 && x.players >= 300).at(-1), was = Object.fromEntries((before?.usage || []).map(x => [x[0], x[1]])), s = e.score;
    // A difference counts as clear when chance alone would rarely make it (1.6 standard errors).
    const clear = x => Math.abs(x[2]) * Math.sqrt(x[3]) / .5 >= 1.6, big = e.usage.filter(x => x[1] >= .05);
    const good = big.filter(x => x[2] > 0 && clear(x)).sort((a, b) => b[2] - a[2]).slice(0, 4), bad = big.filter(x => x[2] < 0 && clear(x)).sort((a, b) => a[2] - b[2]).slice(0, 4);
    const moved = before ? [...new Set([...e.usage.map(x => x[0]), ...Object.keys(was)])].map(n => [n, (e.usage.find(x => x[0] === n)?.[1] || 0) - (was[n] || 0)]).filter(x => Math.abs(x[1]) >= .03).sort((a, b) => b[1] - a[1]) : [];
    const list = l => l.length ? l.map(x => `${esc(x[0])} ${x[1]}`).join(', ') : 'nothing clear';
    const answered = before ? before.usage.filter(x => x[1] >= .05 && clear(x)) : [], went = (x, up) => ((e.usage.find(y => y[0] === x[0])?.[1] || 0) > x[1]) === up;
    const winners = answered.filter(x => x[2] > 0), losers = answered.filter(x => x[2] < 0);
    $('#meta-event').innerHTML = `<h3>${esc(e.title)} <span class="muted small">${day(e.date)} · Reg ${esc(e.reg)} · ${e.players.toLocaleString()} players</span></h3>
      <p><b>Won by</b></p>${strip(e.top[0].species)}
      <ul class="facts">
        <li><b>Did well</b> (points of win rate above the average team): ${list(good.map(x => [x[0], signed(x[2], 1)]))}.</li>
        <li><b>Did badly:</b> ${list(bad.map(x => [x[0], signed(x[2], 1)]))}.</li>
        ${before ? `<li><b>Changed since ${esc(before.title)}</b> (points of usage): ${list(moved.filter(x => x[1] > 0).slice(0, 5).map(x => [x[0], signed(x[1])]))}; ${list(moved.filter(x => x[1] < 0).reverse().slice(0, 5).map(x => [x[0], signed(x[1])]))}.</li>
        ${answered.length ? `<li><b>The answer to ${esc(before.title)}:</b> ${winners.length ? `${winners.filter(x => went(x, true)).length} of its ${winners.length} clear winners grew` : 'it had no clear winners'}${losers.length ? `, ${losers.filter(x => went(x, false)).length} of its ${losers.length} clear losers shrank` : ''}.</li>` : ''}` : `<li>The first major of Reg ${esc(e.reg)}.</li>`}
        <li><b>The forecast</b> made the day before, without seeing it: ${pc(s.forecast, 1)} of team slots right. “Same as the last major” would have had ${pc(s.last, 1)}, the last weeks online ${pc(s.online, 1)}, the best possible about ${pc(s.ceiling, 1)}.</li>
      </ul>
      <div class="meta-cols even"><div class="scroll-x"><table><tr><th>Pokémon</th><th class="num">Teams</th><th class="num">Forecast</th>${before ? '<th class="num">Change</th>' : ''}<th class="num" title="Points of win rate against the average team; grey: could be chance">Won</th><th class="num">Top ${e.cut}</th></tr>
        ${e.usage.slice(0, 20).map(x => `<tr><td>${mon(x[0])}</td><td class="num"><b>${pc(x[1])}</b></td><td class="num muted">${x[0] in e.foreseen ? pc(e.foreseen[x[0]]) : '–'}</td>${before ? `<td class="num">${signed(x[1] - (was[x[0]] || 0))}</td>` : ''}<td class="num ${!clear(x) ? 'muted' : x[2] > 0 ? 'good-text' : 'bad-text'}">${signed(x[2], 1)}</td><td class="num">${pc(x[4])}</td></tr>`).join('')}</table></div>
      <div><h4>Top 8</h4><table class="event-table">${e.top.map(t => `<tr><td class="num">${t.place}</td><td class="num muted nowrap">${t.rec.slice(0, 2).join('–')}</td><td><span class="mini-six">${t.species.map(n => `<span title="${esc(n)}">${showdownSprite(n)}</span>`).join('')}</span></td></tr>`).join('')}</table></div></div>`;
  }

  function proof() {
    const t = data.test, row = (n, v, b) => `<tr><td>${b ? `<b>${n}</b>` : n}</td><td class="num">${b ? `<b>${one(v)}%</b>` : `${one(v)}%`}</td></tr>`;
    $('#meta-test').innerHTML = `<h2>How far to trust it</h2>
      <p>The forecaster was built on last season’s 28 Scarlet and Violet majors only, then <a href="https://github.com/hanktwichell/stockvish/commit/e1007c394" target="_blank" rel="noopener">frozen in public</a>, then run once on this season’s ${data.history.length} majors, each from what was known the day before it.</p>
      <div class="meta-cols even"><div><table><tr><th>Average over ${data.history.length} majors</th><th class="num">Team slots right</th></tr>${row('This forecast', t.forecast, true)}${row('The last three weeks online', t.online)}${row('Same as the last major', t['last major'])}${row('Mean of the last three majors', t['last three'])}${row('Best possible, as players are a random draw', t.ceiling)}</table></div>
      <ul class="facts"><li>It beat each of the three simple guesses at 14 or more of the 16 majors.</li><li>${t['moves right'].replace('/', ' of ')} changes of three points or more went the way it said.</li><li>The fifth of each field it rated best won ${pc(t.fifths[0], 1)} of its matches, the worst fifth ${pc(t.fifths[4], 1)}.</li><li>Worst case: Worlds, 83% of slots right, and its team ratings meant nothing there.</li><li>Online play does most of the work: the forecast adds ${(100 * (t.forecast - t.online)).toFixed(1)} points to it.</li></ul></div>
      <p class="small"><a href="https://github.com/hanktwichell/stockvish/blob/main/app/docs/META.md" target="_blank" rel="noopener">The method, the rules of the test and all results</a> · Data: official results through pokedata.ovh, online tournaments from play.limitlesstcg.com</p>`;
  }
  /** The switches, once the forecast has been opened; and the field they stand for, as the finder's `against`. */
  const setting = () => (data?.next.views ? { teams: count, weight: count === 'off' ? 0 : weight } : null);
  const field = () => { const s = setting(); return s ? `field:${s.teams}:${s.weight}` : 'field'; };
  return { show, setting, field };
})();
