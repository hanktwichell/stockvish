// Helpers the ladder pages share (/ladder/, /ladder/bo3/, /ladder/random/, /ladder/random-singles/).
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const count = n => n.toLocaleString('en-US');
const press = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
const pct = (w, n) => n ? Math.round(100 * w / n) + '%' : '–';
const mons = (all, brought) => '<div class="mons">' + all.map(m =>
  `<span class="mon${brought && !brought.includes(m) ? ' out' : ''}">${esc(m)}</span>`).join('') + '</div>';
// Performance rating: the rating at which the expected wins against these opponents equal the actual ones, and its
// standard error. Combos dealt in a shuffle share one account rating, so their average ratings can't tell them apart.
function performance(gs) {
  const xs = gs.filter(g => g.oppRating != null && (g.result === 'win' || g.result === 'loss')), w = xs.filter(g => g.result === 'win').length;
  if (!w || w === xs.length) return null;
  const p = r => xs.map(g => 1 / (1 + 10 ** ((g.oppRating - r) / 400)));
  let lo = 0, hi = 4000;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (p(m).reduce((a, x) => a + x, 0) < w) lo = m; else hi = m; }
  return {r: Math.round(lo), se: Math.round(400 / Math.LN10 / Math.sqrt(p(lo).reduce((a, x) => a + x * (1 - x), 0)))};
}

/** "tyranitar-1.10" → "Tyranitar"; a bare number is Dragonite's. */
const engine = v => { const m = /^([a-z]+)-/.exec(v || ''); return m ? m[1][0].toUpperCase() + m[1].slice(1) : 'Dragonite'; };
const versionName = v => `${engine(v)} v${(v || '?').replace(/^[a-z]+-/, '')}`;
const when = d => d.slice(0, 16).replace('T', ' ');
const wins = xs => xs.filter(x => x.result === 'win').length, losses = xs => xs.filter(x => x.result === 'loss').length;
const perfCell = xs => { const p = performance(xs); return `<td class="num">${p ? `${p.r} <span class="small">±${p.se}</span>` : '–'}</td>`; };
const option = v => `<option value="${esc(v)}">${esc(v)}</option>`;
/** A row of buttons, one pressed at a time; calls `pick` with the chosen value. */
function buttons(id, values, pick) {
  $(id).insertAdjacentHTML('beforeend', values.map(([v, name]) => `<button data-v="${esc(v)}" aria-pressed="false">${esc(name)}</button>`).join(''));
  $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of $(id).children) press(x, x === b); pick(b.dataset.v); });
}
/** Records grouped by `key`, most games first: [{name, xs, w, l}]. */
function group(xs, key) {
  const m = new Map(); for (const x of xs) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
  return [...m].map(([name, xs]) => ({name, xs, w: wins(xs), l: losses(xs)})).sort((a, b) => b.xs.length - a.xs.length);
}
const loadFailed = e => { $('t-rec').textContent = 'The results did not load'; $('sub').textContent = 'Reload the page to try again. The reason given was: ' + e.message; };
