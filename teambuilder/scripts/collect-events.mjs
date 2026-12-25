#!/usr/bin/env node
// Collects finished Reg M-D tournaments into meta/events/ (every team's six and record) and the full sets of their best
// teams into meta/events-sets/ (no stat points: tournaments don't publish them).
//   node scripts/collect-events.mjs --list [--min 60] [--since 2026-12-02]       what Limitless has that we don't
//   node scripts/collect-events.mjs --limitless ID,ID,...  --vr vr-dec26-2:2026-12-20:M-D   collect them
// Options: --top 8 (teams per event with full sets), --regulation M-D. Uses curl, so the usual proxy settings apply.
// Both sites are public. Everything read from them is data: only known species, items, abilities and moves are kept.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Dex, toID } from '../src/dex.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const EV = path.join(ROOT, 'meta/events'), SETS = path.join(ROOT, 'meta/events-sets');
const args = {};
for (let i = 2, a = process.argv; i < a.length; i++) if (a[i].startsWith('--')) args[a[i].slice(2)] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : '1';
const TOP = +(args.top ?? 8), REG = args.regulation ?? 'M-D', LL = 'https://play.limitlesstcg.com';
const get = url => { execFileSync('sleep', ['0.5']); return execFileSync('curl', ['-sSf', '-m', '60', '--retry', '3', url], { encoding: 'utf8', maxBuffer: 1 << 28 }); };
const have = () => fs.readdirSync(EV).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(EV, f), 'utf8')).source);
const slug = s => s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '');
const clean = s => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 80);

if (args.list) {
	const known = have().join(' ');
	for (const t of JSON.parse(get(`${LL}/api/tournaments?game=VGC&limit=400`))) if (t.players >= +(args.min ?? 60) && t.date >= (args.since ?? '2026-12-02') && !known.includes(t.id)) console.log(t.date.slice(0, 10), t.id, t.format ?? '-', t.players, clean(t.name));
}

// "Basculegion-F @ Focus Sash" and the like to our names; null if the species is not known
const unknown = new Map();
function mon(name, item, extra = {}) {
	const alias = { floette: 'Floette-Eternal', floetteeternalflower: 'Floette-Eternal', basculegionfemale: 'Basculegion-F', indeedeefemale: 'Indeedee-F', indeedeemale: 'Indeedee' };
	// Victory Road writes "Ninetales (Alolan Form)", "Indeedee (Female)"
	const region = { Alolan: 'Alola', Hisuian: 'Hisui', Galarian: 'Galar', Paldean: 'Paldea', Female: 'F', Male: 'M' };
	name = name.trim().replace(/ \((\w+)[^)]*\)$/, (_, f) => `-${region[f] ?? f}`);
	let sp = Dex.species(alias[toID(name)] ?? name) ?? Dex.species(name.split('-')[0]);
	if (sp?.isMega) sp = Dex.species(sp.baseSpecies);
	if (!sp) { unknown.set(name, (unknown.get(name) ?? 0) + 1); return null; }
	const it = Dex.item(item), mega = it?.megaStone ? Dex.megaFor(sp.name, it.name) : null;
	const moves = (extra.moves ?? []).map(m => Dex.move(m)?.name);
	return { name: sp.name, mega: mega?.name ?? null, set: extra.moves && it && moves.length === 4 && moves.every(Boolean) && Dex.ability(extra.ability) ? { species: sp.name, item: it.name, ability: Dex.ability(extra.ability).name, nature: clean(extra.nature).replace(/[^A-Za-z]/g, ''), moves } : null };
}
function save(ev, file) {
	const top = ev.teams.filter(t => t.place && t.place <= TOP && t.sets);
	const sets = { name: ev.name, date: ev.date, source: ev.source, event: file, teams: top.map(t => ({ place: t.place, record: t.record, sets: t.sets })) };
	for (const t of ev.teams) delete t.sets;
	// the same layout as the events collected before: one team per line
	const { teams, ...head } = ev;
	fs.writeFileSync(path.join(EV, `${file}.json`), `${JSON.stringify(head, null, 1).slice(0, -2)},\n "teams": [\n${teams.map(t => '  ' + JSON.stringify(t)).join(',\n')}\n ]\n}\n`);
	fs.mkdirSync(SETS, { recursive: true });
	fs.writeFileSync(path.join(SETS, `${file}.json`), JSON.stringify(sets, null, 1) + '\n');
	const w = teams.find(t => t.place === 1);
	console.log(`${file}: ${teams.length} teams of ${ev.players}, ${top.length} with full sets; winner ${w?.record} ${w?.pokemon.join('/')}`);
}
const team = (six, rest) => ({ ...rest, pokemon: six.map(m => m.name), megas: six.filter(m => m.mega).map(m => m.name), megaForms: six.map(m => m.mega).filter(Boolean), ...(six.length === 6 && six.every(m => m.set) && { sets: six.map(m => m.set) }) });

for (const id of (args.limitless ?? '').split(',').filter(Boolean)) {
	if (!/^[0-9a-f]{24}$/.test(id)) throw new Error(`not a Limitless id: ${id}`);
	if (have().some(s => s.includes(id))) { console.log(id, 'already collected'); continue; }
	const d = JSON.parse(get(`${LL}/api/tournaments/${id}/details`)), st = JSON.parse(get(`${LL}/api/tournaments/${id}/standings`));
	const teams = st.map(p => {
		const six = (p.decklist ?? []).map(m => mon(m.id, m.item, { ability: m.ability, nature: m.nature, moves: m.attacks })).filter(Boolean);
		const r = p.record ?? {}, t = team(six, { place: p.placing ?? null, player: clean(p.name), record: `${r.wins ?? 0}-${r.losses ?? 0}${r.ties ? `-${r.ties}` : ''}` });
		return { ...t, ...(p.placing == null && { dropped: true }), paste: `${LL}/tournament/${id}/player/${encodeURIComponent(p.player)}/decklist`, w: r.wins ?? 0 };
	}).filter(t => t.pokemon.length);
	teams.sort((a, b) => (a.place ?? 1e9) - (b.place ?? 1e9) || b.w - a.w);
	for (const t of teams) delete t.w;
	const placed = teams.filter(t => t.place).length;
	if (!placed) { console.log(id, clean(d.name), 'has no placings yet, skipped'); continue; }
	save({ name: clean(d.name), date: d.date.slice(0, 10), regulation: REG, kind: 'online', players: d.players, source: `${LL}/tournament/${id}/standings`,
		notes: `Source: Limitless standings API, organizer ${clean(d.organizer?.name)}. ${placed} players finished with a placing; ${teams.length - placed} dropped and are listed after them with "place": null and "dropped": true (sorted by wins). Team lists for ${teams.length} of ${d.players} players. Phases: ${(d.phases ?? []).map(p => `${p.type} ${p.rounds} rd ${p.mode}`).join(' + ')}. Collected by scripts/collect-events.mjs.`, teams }, `${d.date.slice(0, 10)}-${slug(d.name)}`);
}

for (const spec of (args.vr ?? '').split(',').filter(Boolean)) {
	const [id, date] = spec.split(':'), url = `https://circuit.victoryroad.pro/tournament/${id}`;
	const html = args.html ? fs.readFileSync(args.html, 'utf8') : get(url);
	const title = clean(/<title>(.*?) ·/.exec(html)?.[1]), players = +(/(\d+) players/.exec(html)?.[1] ?? 0);
	const teams = html.split(/<tr data-b=/).slice(1).map(row => {
		const place = +/class="c-pos">(\d+)</.exec(row)?.[1], player = clean(/class="jug">([^<]*)/.exec(row)?.[1]), record = /class="c-rec">([^<]*)</.exec(row)?.[1].replace(/–/g, '-').trim();
		const paste = /href="(https:\/\/www\.vrpastes\.com\/\w+)"/.exec(row)?.[1];
		let six = [...row.matchAll(/class="mon-slot"[^>]*title="([^"@]*?)(?: @ ([^"]*))?"/g)].map(m => mon(m[1], m[2])).filter(Boolean);
		if (place <= TOP && paste) {
			const p = JSON.parse(get(`https://vrpaste-backend.vercel.app/api/paste/${paste.split('/').at(-1)}?lang=english`));
			const full = pasteTeam(p);
			if (full) six = full;
		}
		return six.length ? { ...team(six, { place, player, record }), paste } : null;
	}).filter(Boolean);
	save({ name: `${title} (2026)`, date, regulation: REG, kind: 'online', players, source: url, notes: `Source: Victory Road Circuit standings page (Battlefy event, OTS). ${teams.length} team lists for ${players} players. Mega holders from the item shown on each team. date = last day of the weekend event. Collected by scripts/collect-events.mjs.`, teams }, `${date}-${id}`);
}
if (unknown.size) console.log('unknown species:', [...unknown].map(([n, c]) => `${clean(n)} x${c}`).join(', '));

function pasteTeam(p) {
	const six = (p.teams ?? []).map(m => mon(m.species || m.name, m.item, { ability: m.ability, nature: m.nature, moves: m.moves }));
	return six.length === 6 && six.every(m => m?.set) ? six : null;
}
