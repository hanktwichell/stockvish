#!/usr/bin/env node
// Builds the "how to play it" pages: site/guides/<team>.html, one for each team of guides/teams, and site/guides/index.html.
//   node scripts/guides.mjs
// Text: src/guide.mjs (rules on the sets, damage and speed) plus what we wrote by hand in guides/notes/<team>.json.
// Openings: guides/results/*.jsonl, from scripts/guide-games.sh. Ladder openings: guides/ladder.json (scripts/guide-ladder.py).
import fs from 'node:fs';
import path from 'node:path';
import { Dex } from '../src/dex.mjs';
import { loadSets, naturalField } from '../src/analysis.mjs';
import { makePokemon, calcDamage } from '../src/damage.mjs';
import { exportTeam } from '../src/team.mjs';
import { teamGuide } from '../src/guide.mjs';
import { openings, bestOpenings } from '../src/guide-picks.mjs';
import { guideHtml, CSS } from '../src/guide-page.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), at = (...p) => path.join(ROOT, ...p), json = f => JSON.parse(fs.readFileSync(at(f), 'utf8'));
const dex = Object.fromEntries([['species', 'species'], ['moves', 'move'], ['items', 'item'], ['abilities', 'ability']].map(([k, f]) => [k, { get: n => Dex[f](n) }]));
const mons = new Map(), mk = s => { if (!mons.has(s)) mons.set(s, makePokemon({ ...s, mega: !!Dex.item(s.item)?.megaStone })); return mons.get(s); };
const damage = (a, b, move) => { const A = mk(a), B = mk(b), r = calcDamage(A, B, move, naturalField(A, B)); return [r.minPct, r.maxPct]; };
const opponents = json('guides/meta/index.json').map(o => ({ ...o, team: loadSets(at(`guides/meta/${o.id}.txt`)) }));
const packs = Object.fromEntries((fs.existsSync(at('guides/results')) ? fs.readdirSync(at('guides/results')).filter(f => f.endsWith('.jsonl')).sort() : []).flatMap(f => fs.readFileSync(at('guides/results', f), 'utf8').trim().split('\n').map(l => { const p = JSON.parse(l); return [p.team, p]; })));
const ladder = fs.existsSync(at('guides/ladder.json')) ? json('guides/ladder.json') : {};

// The website's page around a guide: fonts, colors and header come from the ratings page, so that they can't drift apart.
const tpl = fs.readFileSync(at('site/template.html'), 'utf8'), up = s => s.replaceAll('../../', '../../../');
const base = up(tpl.match(/<style>([\s\S]*?)\.legend\{/)[1]) + tpl.match(/^pre\{.*$/m)[0] + '\n' + tpl.match(/^a\{.*$/m)[0] + '\n';
const head = up(tpl.match(/<header class="site-head"[\s\S]*?<\/header>/)[0].replace(' hidden', ''));
const page = (title, body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="guide.css">
</head>
<body>
${head}
<main>${body}</main>
</body>
</html>
`;

export function buildGuides() {
	return fs.readdirSync(at('guides/teams')).filter(f => f.endsWith('.txt')).sort().map(f => {
		const file = f.slice(0, -4), slug = file.replace(/^\d+-/, ''), team = loadSets(at('guides/teams', f)), pack = packs[file];
		const title = fs.readFileSync(at('guides/teams', f), 'utf8').split('\n')[0].replace(/^# /, '');
		const nf = at('guides/notes', `${slug}.json`), notes = fs.existsSync(nf) ? JSON.parse(fs.readFileSync(nf, 'utf8')) : {};
		let matchups = [], fallback = null, tests = 0;
		if (pack) {
			const O = openings(pack), sp = p => p.split('-').map(i => team[i].species), need = 4;
			for (const o of opponents) {
				if (!O[o.id]) continue;
				const L = bestOpenings(O[o.id], need), b = L[0], lead = p => p.split('-').slice(0, 2).join(), alt = L.find(x => lead(x.pick) !== lead(b.pick) && b.win - x.win < 8), [x, y] = [sp(b.pick), alt && sp(alt.pick)];
				matchups.push({ id: o.id, name: o.name, share: o.share, lead: x.slice(0, 2), back: x.slice(2), win: Math.round(b.win), margin: Math.round(b.margin), fresh: b.fresh[1], alt: y && { lead: y.slice(0, 2), back: y.slice(2), win: Math.round(alt.win) } });
			}
			const sum = new Map(); let W = 0;
			for (const o of opponents) if (O[o.id]) { W += o.share; for (const x of O[o.id]) sum.set(x.pick, (sum.get(x.pick) ?? 0) + o.share * x.win); }
			const [p, s] = [...sum].sort((a, b) => b[1] - a[1])[0], six = sp(p); fallback = { lead: six.slice(0, 2), back: six.slice(2), win: Math.round(s / W) };
			tests = [pack.first, pack.confirm].flatMap(x => Object.values(x)).flatMap(x => Object.values(x)).reduce((a, [, n]) => a + n, 0);
		}
		const guide = teamGuide({ team, dex, matchups, opponents, damage });
		return { slug, title, six: team.map(s => s.species).sort().join('/'), notes, guide, fallback, tests, ladder: ladder[slug] ?? null, sets: team, paste: exportTeam(team) };
	});
}

const indexHtml = (G, { home, href }) => `<article class="g"><p class="top"><a href="${home}">← Team ratings</a></p><h1>How to play our teams</h1><p class="lede">One page for each team: the plan, what to lead and bring against ${opponents.length} common tournament teams, and what to do with each Pokémon.</p><ul class="all">${G.map(g => `<li><a href="${href(g.slug)}">${g.title}</a><span>${g.guide.pokemon.map(p => p.name.replace('-Eternal', '')).join(', ')}</span></li>`).join('')}</ul></article>`;
// Everything as views of one page, for the single-file copy: #guides is the list, #guide-<team> one team.
export function guideViews() {
	const G = buildGuides(), view = (id, h) => `<div id="${id}" class="view" hidden>${h}</div>`;
	return `<style>${CSS}</style>\n` + view('guides', indexHtml(G, { home: '#top', href: s => `#guide-${s}` })) + G.map(g => view(`guide-${g.slug}`, guideHtml(g, { home: '#top', all: '#guides' }))).join('\n') + `
<script>
{
	const own = [...document.body.children].filter(x => !x.matches('script, style, .view')), views = [...document.querySelectorAll('.view')]; let at = 0, was = null;
	const show = () => { const v = views.find(v => v.id === location.hash.slice(1)); if (!v && !was) return; if (!was) at = scrollY; for (const x of views) x.hidden = x !== v; for (const x of own) x.style.display = v ? 'none' : ''; scrollTo(0, v ? 0 : at); was = v; };
	addEventListener('hashchange', show); show();
}
</script>`;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
	const G = buildGuides(), dir = at('site/guides'); fs.mkdirSync(dir, { recursive: true });
	for (const f of fs.readdirSync(dir)) if (f.endsWith('.html') && !G.some(g => `${g.slug}.html` === f) && f !== 'index.html') fs.unlinkSync(path.join(dir, f));
	fs.writeFileSync(path.join(dir, 'guide.css'), base + CSS);
	for (const g of G) fs.writeFileSync(path.join(dir, `${g.slug}.html`), page(`How to play ${g.title}`, guideHtml(g, { home: '../', all: './' })));
	fs.writeFileSync(path.join(dir, 'index.html'), page('How to play our teams', indexHtml(G, { home: '../', href: s => `${s}.html` })));
	console.log(`wrote ${G.length} guides, ${G.filter(g => g.tests).length} with tested openings`);
}
