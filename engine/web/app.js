'use strict';
{
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const pct = x => Math.round(100 * x);
  const svgNS = 'http://www.w3.org/2000/svg';

  let game = {teams: null, names: {p1: '', p2: ''}, winner: null, rows: [], sample: true, replay: ''};
  let worker = null;

  const who = s => {
    const n = game.names[s === 0 ? 'p1' : 'p2'];
    return n ? `${s === 0 ? 'P1' : 'P2'} ${n}` : `Player ${s + 1}`;
  };

  // one point per turn: player 1's win chance before it (the first row of the turn)
  function points() {
    const by = new Map();
    for (const r of game.rows) if (!by.has(r.turn)) by.set(r.turn, r.p1_win);
    return [...by].sort((a, b) => a[0] - b[0]);
  }

  function draw() {
    const svg = $('chart');
    const W = svg.clientWidth || 600, H = svg.clientHeight || 300;
    const pad = {l: 40, r: 14, t: 14, b: 28};
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pts = points();
    const css = getComputedStyle(document.body);
    const ink = css.getPropertyValue('--text').trim() || '#101418';
    const parts = [];
    const maxT = Math.max(2, ...pts.map(p => p[0]));
    const x = t => pad.l + (W - pad.l - pad.r) * (t - 1) / Math.max(1, maxT - 1);
    const y = v => pad.t + (H - pad.t - pad.b) * (1 - v);
    for (const v of [0, 0.25, 0.5, 0.75, 1]) {
      parts.push(`<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="${v === 0.5 ? 2 : 1}"/>`);
      parts.push(`<text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end">${pct(v)}%</text>`);
    }
    const step = Math.max(1, Math.ceil(maxT / Math.max(2, Math.floor((W - 60) / 44))));
    for (let t = 1; t <= maxT; t += step) parts.push(`<text x="${x(t)}" y="${H - 8}" text-anchor="middle">T${t}</text>`);
    if (pts.length) {
      const area = `M${x(pts[0][0])},${y(0.5)} ` + pts.map(([t, v]) => `L${x(t)},${y(v)}`).join(' ') + ` L${x(pts[pts.length - 1][0])},${y(0.5)} Z`;
      parts.push(`<path d="${area}" fill="var(--blue)" opacity="0.10"/>`);
      parts.push(`<polyline points="${pts.map(([t, v]) => `${x(t)},${y(v)}`).join(' ')}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>`);
      for (const [t, v] of pts) parts.push(`<circle cx="${x(t)}" cy="${y(v)}" r="3.5" fill="${ink}"/>`);
      // the costly choices, marked on the turn they were made
      const bad = game.rows.filter(r => r.verdict === 'blunder' || r.verdict === 'mistake').sort((a, b) => b.loss - a.loss).slice(0, 4);
      const labels = new Map(); // how many labels a turn has already, so that both players' don't overlap
      for (const r of bad) {
        const k = labels.get(r.turn) || 0;
        labels.set(r.turn, k + 1);
        const v = (pts.find(p => p[0] === r.turn) || [0, 0.5])[1];
        const col = r.verdict === 'blunder' ? 'var(--bad)' : 'var(--warn)';
        const lx = Math.min(Math.max(x(r.turn), pad.l + 40), W - pad.r - 40);
        const above = v < 0.55;
        parts.push(`<circle cx="${x(r.turn)}" cy="${y(v)}" r="7" fill="none" stroke="${col}" stroke-width="3"/>`);
        parts.push(`<text x="${lx}" y="${y(v) + (above ? -14 - 17 * k : 24 + 17 * k)}" text-anchor="middle" style="fill:${col};font-weight:700">P${r.side + 1} −${pct(r.loss)}</text>`);
      }
    } else {
      parts.push(`<text x="${W / 2}" y="${H / 2}" text-anchor="middle">No turns yet</text>`);
    }
    svg.innerHTML = parts.join('');
  }

  function summary() {
    const rows = game.rows;
    const figs = [];
    let best = null;
    for (const r of rows) if (!best || r.loss > best.loss) best = r;
    const pts = points();
    if (best && best.loss >= 0.07) {
      const i = pts.findIndex(p => p[0] === best.turn);
      const after = pts[i + 1] ? pct(pts[i + 1][1]) : null;
      const before = i >= 0 ? pct(pts[i][1]) : null;
      $('finding').textContent = `${who(best.side)}'s ${best.verdict} on turn ${best.turn} cost ${pct(best.loss)} points of win chance` +
        (after !== null && before !== null ? `: player 1 went from ${before}% to ${after}%` : '');
      figs.push(`<div class="fig key"><b>−${pct(best.loss)}</b><small>points on turn ${best.turn}, the costliest choice, by ${esc(who(best.side))}</small></div>`);
    } else if (rows.length) {
      $('finding').textContent = `A clean game: no choice cost more than ${best ? pct(best.loss) : 0} points of win chance`;
    }
    for (const s of [0, 1]) {
      const mine = rows.filter(r => r.side === s);
      if (!mine.length) continue;
      const avg = mine.reduce((a, r) => a + r.loss, 0) / mine.length;
      const n = (v, many) => { const k = mine.filter(r => r.verdict === v).length; return `${k} ${k === 1 ? v : many}`; };
      figs.push(`<div class="fig"><b class="${s ? 'p2' : 'p1'}">${(100 * avg).toFixed(1)}</b><small>points of win chance ${esc(who(s))} gave up per turn, with ${n('blunder', 'blunders')}, ${n('mistake', 'mistakes')} and ${n('inaccuracy', 'inaccuracies')}</small></div>`);
    }
    if (game.winner === 0 || game.winner === 1) figs.push(`<div class="fig"><b>${game.winner === 0 ? 'P1' : 'P2'}</b><small>won the game</small></div>`);
    $('figs').innerHTML = figs.join('');
    $('teams').innerHTML = game.teams ? game.teams.map((t, s) => `<span class="${s ? 'p2' : 'p1'}">${esc(who(s))}: ${t.map(esc).join(', ')}</span>`).join('') : '';
  }

  function table() {
    $('rows').innerHTML = game.rows.map(r => {
      const vd = r.verdict ? `<span class="v-${r.verdict}">${r.verdict}</span> ` : '';
      const w = Math.min(100, 100 * r.loss / 0.4);
      return `<tr><td class="n">${r.turn}</td><td class="${r.side ? 'p2' : 'p1'}">P${r.side + 1}</td><td class="n">${pct(r.p1_win)}%</td>` +
        `<td>${esc(r.played)}</td><td><div class="bar"><i class="${r.verdict || ''}" style="width:${Math.max(2, w)}px"></i><span>${vd}${(100 * r.loss).toFixed(1)}</span></div></td>` +
        `<td>${r.same ? '<span class="same">same</span>' : esc(r.best)}</td></tr>`;
    }).join('');
  }

  function render() {
    draw();
    summary();
    table();
    $('which').textContent = game.sample ? `Sample: a rated Regulation M-D Bo3 game from Showdown's public replays${game.replay ? ` (${game.replay})` : ''}, players' names left out.` : '';
  }

  new ResizeObserver(draw).observe($('chart'));

  // a replay saved from Showdown (HTML), its JSON, or the plain log
  function logFrom(text) {
    const m = /<script[^>]*class="battle-log-data"[^>]*>([\s\S]*?)<\/script>/i.exec(text);
    if (m) return m[1].replace(/\\\//g, '/');
    const t = text.trim();
    if (t.startsWith('{')) {
      try { return JSON.parse(t).log || ''; } catch { /* not JSON */ }
    }
    return text;
  }

  const WHY = {
    'no sheets': 'This log has no team sheets. The review needs a game that shows both teams (Showdown\'s Bo3 formats).',
    'no turns': 'No turns found in this log.',
  };

  function review(text) {
    const log = logFrom(text);
    if (!/\|turn\|/.test(log)) {
      $('status').textContent = 'That doesn\'t look like a Showdown battle log (no turns found).';
      return;
    }
    if (worker) worker.terminate();
    worker = new Worker('worker.js');
    $('go').disabled = true;
    $('status').textContent = 'Starting Dragonite…';
    $('bar').style.width = '0';
    let total = 0, done = 0;
    worker.onmessage = e => {
      const m = e.data;
      if (m.type === 'start') {
        total = m.turns;
        game = {teams: m.teams, names: m.names, winner: m.winner, rows: [], sample: false, replay: ''};
        render();
        $('finding').textContent = 'Reviewing your game';
      } else if (m.type === 'rows') {
        done++;
        game.rows.push(...m.rows);
        $('bar').style.width = `${(100 * done / Math.max(1, total)).toFixed(0)}%`;
        $('status').textContent = `Turn ${m.turn}: ${done} of ${total} reviewed`;
        render();
      } else if (m.type === 'done') {
        $('status').textContent = `Done: ${total} turns reviewed.`;
        $('go').disabled = false;
        render();
      } else if (m.type === 'error') {
        const k = String(m.error);
        $('status').textContent = WHY[k] || (/^(species|item|ability|move) /.test(k) ? `Dragonite doesn't know the ${k} (only Regulation M-D's Pokémon, items and moves).` : `Couldn't review this game: ${k}`);
        $('go').disabled = false;
      }
    };
    worker.postMessage({log, ms: +$('ms').value});
  }

  $('f').addEventListener('submit', e => {
    e.preventDefault();
    review($('log').value);
  });
  $('file').addEventListener('change', async e => {
    const f = e.target.files[0];
    if (f) { $('log').value = logFrom(await f.text()); }
  });
  const ta = $('log');
  ta.addEventListener('dragover', e => { e.preventDefault(); ta.classList.add('drop'); });
  ta.addEventListener('dragleave', () => ta.classList.remove('drop'));
  ta.addEventListener('drop', async e => {
    e.preventDefault();
    ta.classList.remove('drop');
    const f = e.dataTransfer.files[0];
    if (f) ta.value = logFrom(await f.text());
  });

  addEventListener('claude:export', e => e.detail.setRows('#tbl', game.rows.map(r => ({
    Turn: r.turn, Player: `P${r.side + 1}`, 'P1 win': `${pct(r.p1_win)}%`, Played: r.played,
    Cost: (100 * r.loss).toFixed(1), Verdict: r.verdict, "Dragonite's choice": r.same ? 'same' : r.best,
  }))));

  fetch('sample.json').then(r => r.json()).then(s => {
    if (!game.sample) return;
    game = {...s, sample: true};
    render();
  }).catch(() => { $('finding').textContent = 'Paste a game above to review it'; draw(); });
  draw();
}
