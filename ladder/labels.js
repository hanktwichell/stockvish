'use strict';
// Which of our teams a game was really played with. When Showdown dropped the connection, the ladder client rejoined its
// games in progress under the label of the team it had dealt last (until Dec 23, 2026), so about 1 game in 300 has the
// wrong team or play style in its file. The game itself shows our six Pokémon with their items and stats: games with the
// same six, items and stats are the same team, and the name most of them carry is the right one.
const TEAM_S = 'Recommended S (ladder Snow)';
// Also until Dec 23, 2026, a game that Showdown opened a moment after closing its search was filed as Team S, the client's default.
const S_SIX = 'Ceruledge|Glimmora|Kingambit|Ninetales-Alola|Raichu|Staraptor';
const clean = n => n ? String(n).replace(/^.*\//, '').replace(/^Team S \(ladder Snow\)$/, TEAM_S) : null;

/** Our team at preview as one string, from the first request (null when the file has none). */
function shown(g) {
  const l = (g.raw || []).find(l => l.startsWith('|request|') && l.includes('"stats"'));
  if (!l) return null;
  let r; try { r = JSON.parse(l.slice(9)); } catch { return null; }
  // only at preview: later the request no longer shows the six as they started
  return r.teamPreview ? r.side.pokemon.map(p => [p.details.split(',')[0], p.item, p.condition.split('/')[1], ...Object.values(p.stats)].join(' ')).sort().join('|') : null;
}
/** Our six species as the preview lists them. */
const six = g => (g.log || []).filter(l => l.startsWith(`|poke|${g.side}|`)).map(l => l.split('|')[3].split(',')[0].replace(/-\*$/, '')).sort().join('|') || null;

/** A collector: add() every game, then team(g) is the team it was played with, sure(g) whether its label can be trusted. */
function labels() {
  const votes = new Map(), vote = (k, n) => { if (!k || !n) return; const m = votes.get(k) || votes.set(k, new Map()).get(k); m.set(n, (m.get(n) || 0) + 1); };
  const win = k => { const m = k && votes.get(k); return m ? [...m].sort((a, b) => b[1] - a[1])[0][0] : null; };
  const info = g => ({name: clean(g.teamName) === TEAM_S && six(g) && six(g) !== S_SIX ? null : clean(g.teamName), shown: shown(g), six: six(g), preview: (g.choices || []).some(c => String(c.choice).startsWith('team ')), kept: !!g.rejoined});
  return {
    info,
    add(i) { if (i.preview && i.name) { vote(i.shown, i.name); vote(i.six, i.name); } },
    /** {team, sure}: sure is false when we rejoined the game after its preview, so its play style may have changed on the way */
    of(i) {
      if (i.kept) return {team: i.name || win(i.shown) || win(i.six), sure: true};   // the client since then keeps each game's own label
      const team = win(i.shown) || win(i.six) || i.name;
      return {team, sure: i.preview};
    },
  };
}
/** Whether a name is one of our own accounts: a game between two of them says nothing about the ladder and isn't counted. */
const OURS = new Set(['stockvish10', 'stockvishy', 'stockvishbot', 'stockvishtyranitar', 'stockvishdragonite', 'stockvishsalamence', 'stockvishditto', 'stockvishmetagross']);
const own = name => OURS.has(String(name || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
module.exports = {labels, clean, own};
