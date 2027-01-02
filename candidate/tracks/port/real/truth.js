'use strict';
// What a side really chose on a turn, from its request and its accepted choice, and how the log's words (harness/shown.js) compare with it.
// ENGINE: the folder whose harness is used.
const path = require('path'), H = path.join(path.resolve(process.env.ENGINE), 'harness'), {toID, dex} = require(path.join(H, 'lib/sd')), {baseOf} = require(path.join(H, 'shown'));
/** Per place: null (nothing to choose), {to}, or {move, aim (0: none), mega}. */
function chosen(q, text) {
  const parts = text.split(',').map(x => x.trim()); let k = 0;
  return [0, 1].map(i => { const a = q.active[i], dead = !q.side.pokemon[i] || / fnt$/.test(q.side.pokemon[i].condition) || q.side.pokemon[i].commanding; if (!a || (dead && parts.length < 2)) return null; const w = (parts.length < 2 ? parts[k++] : parts[i]).split(/\s+/); if (!w[0] || w[0] === 'pass') return null;
    if (w[0] === 'switch') return {to: baseOf(q.side.pokemon[w[1] - 1].details.split(',')[0])}; const m = a.moves[w[1] - 1]; return {move: toID(m.move || m.id), aim: +(w.slice(2).find(x => /^[+-]?\d$/.test(x)) || 0), mega: w.some(x => /^mega/.test(x)), lone: a.moves.length === 1}; });
}
const fresh = () => ({turns: 0, places: 0, full: 0, aimless: 0, stayed: 0, switches: 0, masked: 0, replies: 0, 'replies full': 0, 'replies part': 0, 'replies nothing': 0, wrong: {}, show: []});
/** `words`: the two words; `c`: `chosen`. Counts in n as showdown.js does; anything wrong is kept with `lines`. */
function compare(n, words, c, lines, more) {
  let un = 0, part = 0, live = 0; n.turns++;
  words.forEach((w, q) => { const y = w.split(':'), t = c[q]; if (!t && ['-', 'stay', '?'].includes(y[0])) return;
    n.places++; live++; let bad = null; const mega = {y: true, n: false}[y[y.length - 1]];
    if (!t) bad = `${w}, but it had nothing to choose`; else if (w === '?') { n.masked++; un++; } else if (w === '-') bad = 'nobody there?';
    else if (y[0] === 'switch') { n.switches++; if (t.to !== y[2]) bad = 'switch'; }
    else { if (y[0] === 'stay') { n.stayed++; un++; if (t.to) bad = 'stayed, but it switched'; } else if (t.to) bad = 'a move, but it switched'; else if (t.move !== y[1]) bad = 'move'; else if (y[2] === '?') { if (t.aim) { n.aimless++; part++; } else n.full++; } else if (+y[2] !== t.aim && !(t.lone && !t.aim)) bad = 'aim'; else n.full++; if (!bad && !t.to && mega !== undefined && mega !== t.mega) bad = 'mega'; }
    if (bad) { n.wrong[bad] = (n.wrong[bad] || 0) + 1; if (n.show.length < +(process.env.SHOW || 8)) n.show.push({bad, w, t, q, ...more, lines: lines.filter(l => !/^\|(request|t:|inactive|-damage|-heal)/.test(l))}); } });
  if (live) { n.replies++; n[un === live ? 'replies nothing' : un || part ? 'replies part' : 'replies full']++; }
}
module.exports = {chosen, compare, fresh, H};
