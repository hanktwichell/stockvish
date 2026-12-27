// The look of a guide: guideHtml() makes the article and CSS styles it. scripts/guides.mjs puts it into a page of the website, and the same
// article goes into the single-file copy of the ratings page (scripts/site.mjs --artifact). Colors and fonts are the site's.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nice = s => esc(s).replace(/-Eternal/g, '');
const pair = a => a.map(nice).join(' + ');

export const CSS = `.g{max-width:1240px;margin:0 auto;padding:clamp(24px,4vw,48px) max(24px,4vw) 48px}
.g h1{font-size:clamp(32px,4.4vw,52px);max-width:22ch}
.g h2{margin:44px 0 10px;border-bottom:2px solid var(--text);padding-bottom:8px}
.g .lede{font-size:19px;max-width:64ch}
.g .six{list-style:none;padding:0;margin:20px 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:0 20px}
.g .six li{border-top:1px solid var(--line);padding:10px 0;line-height:1.35}.g .six b{display:block;font-size:18px}.g .six span{color:var(--muted);font-size:15px}
.g .plan{padding-left:22px;margin:0}.g .plan li{max-width:74ch;margin:0 0 10px;padding-left:4px}
.g .first{background:var(--band);padding:16px 20px;margin:0 0 18px;display:flex;flex-wrap:wrap;gap:6px 40px;align-items:baseline}.g .first b{font:600 24px/1.25 var(--display)}.g .first small{display:block;color:var(--muted);font-size:15px}
.g .mu{list-style:none;margin:0;padding:0}.g .mu li{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.3fr) 5.5em;gap:4px 24px;padding:14px 0;border-bottom:1px solid var(--line)}
.g .mu h3{margin:0;font-size:18px}.g .mu small{color:var(--muted);font-size:15px;display:block}.g .mu .do b{font-size:18px}.g .mu .win{font:600 24px/1.2 var(--display);text-align:right}.g .mu .win small{font:500 14px/1.3 var(--body)}.g .mu p{grid-column:1/-1;margin:2px 0 0;font-size:16px;max-width:90ch}
.g .mon6{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:8px 48px}.g .mon6 section{border-top:1px solid var(--line);padding:16px 0}.g .mon6 h3{font-size:24px;margin:0}.g .role{color:var(--accent);font-weight:600;margin:0}.g .mon6 ul{margin:8px 0;padding-left:20px}.g .mon6 li{margin-bottom:5px}.g .where{font-weight:600}.g dl{margin:8px 0 0;font-size:16px}.g dt{color:var(--muted);font-size:15px}.g dd{margin:0 0 6px}
.g .spd{list-style:none;margin:0;padding:0;max-width:900px}.g .spd li{display:grid;grid-template-columns:11em 4em minmax(0,1fr);gap:2px 16px;padding:8px 0;border-bottom:1px solid var(--line)}.g .spd b:nth-child(2){font-family:var(--display)}.g .spd span{color:var(--muted);font-size:16px}
.g .rec{list-style:none;margin:0;padding:0;columns:2 320px;column-gap:48px}.g .rec li{display:flex;justify-content:space-between;gap:16px;border-bottom:1px solid var(--line);padding:7px 0;break-inside:avoid}
.g .fine{color:var(--muted);font-size:15px;max-width:80ch}.g pre{max-height:none}
.g .all{list-style:none;padding:0;margin:20px 0}.g .all li{border-bottom:1px solid var(--line);padding:12px 0}.g .all a{font-weight:700;font-size:19px;display:block}.g .all span{color:var(--muted)}
.g .top{margin:0 0 18px;display:flex;gap:20px;flex-wrap:wrap}.g .top a{display:inline-flex;align-items:center;min-height:44px}
@media(max-width:640px){.g .mu li{grid-template-columns:minmax(0,1fr) auto}.g .mu .do{grid-column:1/-1;grid-row:2}.g .spd li{grid-template-columns:minmax(0,1fr) auto}.g .spd span{grid-column:1/-1}}
@media print{.g .top,.site-head,.copy{display:none}.g .mu li,.g .mon6 section{break-inside:avoid}}
`;

export function guideHtml(g, { home = '#', all = null } = {}) {
	const G = g.guide, N = g.notes ?? {}, name = s => nice(G.pokemon.find(p => p.species === s)?.name ?? s), two = a => a.map(name).join(' + ');
	const open = N.opening ?? g.fallback;
	return `<article class="g">
<p class="top"><a href="${home}">← Team ratings</a>${all ? `<a href="${all}">All guides</a>` : ''}</p>
<h1>How to play ${nice(g.title)}</h1>
<p class="lede">${esc(N.intro ?? `Style: ${G.style}.`)}</p>
<ul class="six">${g.sets.map((s, i) => `<li><b>${nice(G.pokemon[i].name)}</b><span>${esc(s.item)}<br>${s.moves.map(esc).join(', ')}</span></li>`).join('')}</ul>
<h2>The plan</h2>
<ul class="plan">${(N.plan ?? G.plan).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>What to lead and bring</h2>
${open ? `<div class="first"><div><small>If you aren't sure, lead</small><b>${two(open.lead)}</b></div><div><small>with these in the back</small><b>${two(open.back)}</b></div></div>` : ''}
${N.openingNote ? `<p>${esc(N.openingNote)}</p>` : ''}
${G.matchups.length ? `<ul class="mu">${G.matchups.map(m => { const n = N.matchups?.[m.id]; return `<li><div><h3>${nice(m.name)}</h3><small>${m.share}% of recent tournament teams are close to this</small></div>
<div class="do"><b>Lead ${two(m.lead)}</b><small>Back: ${two(m.back)}</small>${m.alt ? `<small>Also good: ${two(m.alt.lead)}, back ${two(m.alt.back)}</small>` : ''}</div>
<div class="win">${m.fresh === 0 ? '<small>First pass only, still being checked</small>' : `${m.win}%<small>± ${m.margin}</small>`}</div>${n || m.tip ? `<p>${esc(n ?? m.tip)}</p>` : ''}</li>`; }).join('')}</ul>
<p class="fine">From ${g.tests.toLocaleString('en-US')} games: Dragonite, our engine, tried all 90 ways to bring and lead against each team, then replayed the best ones. It played both sides, so a person's results will differ; use the percentages to compare openings and matchups. Two openings within the ± are equally good. Opponents' stat points are guesses.</p>` : '<p class="fine">We are still testing every opening of this team against the common tournament teams. The table goes here when that is done.</p>'}
${g.ladder ? `<h2>What worked on the ladder</h2><p>Our bot won ${g.ladder.w} of ${g.ladder.w + g.ladder.l} games with this team. Its records by opening pair:</p><ul class="rec">${g.ladder.leads.map(([l, w, n]) => `<li><span>${two(l)}</span><b>${w}–${n - w}</b></li>`).join('')}</ul>` : ''}
<h2>Each Pokémon</h2>
<div class="mon6">${G.pokemon.map(p => { const n = N.pokemon?.[p.species]; return `<section><h3>${nice(p.name)}</h3><p class="role">${esc(n?.role ?? p.role)}</p><p class="where">${esc(n?.where ?? p.where)}</p><ul>${(n?.tips ?? p.tips).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
${p.beats.length || p.fears.length ? `<dl>${p.beats.length ? `<dt>Knocks out in one hit</dt><dd>${p.beats.map(nice).join(', ')}</dd>` : ''}${p.fears.length ? `<dt>Is knocked out in one hit by</dt><dd>${p.fears.map(nice).join('; ')}</dd>` : ''}</dl>` : ''}</section>`; }).join('')}</div>
<h2>Who moves first</h2>
<ul class="spd">${G.speeds.map(s => `<li><b>${nice(s.name)}</b><b>${s.speed}</b><span>${s.how ? `${esc(s.how)}. ` : ''}${s.under ? (s.under.length ? `Slower than ${s.under.map(nice).join(', ')}` : 'Faster than everything in the 16 teams above') : ''}</span></li>`).join('')}</ul>
<p class="fine">Speed without Tailwind, which doubles it. The names are the most common faster Pokémon, with their usual stat points.</p>
<h2>Habits that win games</h2>
<ul class="plan">${(N.rules ?? G.rules).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>The team</h2>
<pre>${esc(g.paste)}</pre>
</article>`;
}
