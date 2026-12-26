// The forge's non-Engine parts: candidate generation from real data, applying and combining changes, legality,
// paired statistics and the racing bookkeeping. scripts/forge.mjs drives it with the Engine (`teameval`).
//
// A team is an array of sets as parseTeam returns them. A change is a plain object
//   { kind: 'move'|'item'|'spread'|'ability'|'set'|'member', who: <species of the member it touches>, ...fields, sig, label }
// `sig` is a stable string id, `label` a human one. Changes are always relative to one incumbent team.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Dex, toID, NATURES } from './dex.mjs';
import { parseTeam, exportTeam, validateTeam } from './team.mjs';
import { STATS } from './stats.mjs';

const clone = x => JSON.parse(JSON.stringify(x));

// ---------- usage data (engine/data/usage.json) ----------

export function loadUsage(file) {
	return JSON.parse(fs.readFileSync(file, 'utf8')).species;
}

const isStone = item => !!Dex.item(item)?.megaStone;
export const megaName = set => (isStone(set.item) ? Dex.megaFor(Dex.species(set.species)?.name, set.item)?.name ?? null : null);
export const baseName = set => Dex.species(set.species)?.name ?? set.species;

// The usage entries that describe a set: its Mega forme's (moves, spreads, teammates) when it holds its stone, and
// its base forme's (items, abilities).
export function usageOf(usage, set) {
	const base = usage[baseName(set)] ?? null;
	const mega = megaName(set) ? usage[megaName(set)] ?? null : null;
	return { base, mega, play: mega ?? base };
}
const share = (list, id) => (list ?? []).find(([k]) => k === id)?.[1] ?? 0;

// ---------- set helpers ----------

export function spreadKey(set) {
	return `${set.nature}:${STATS.map(s => set.sps[s] || 0).join('/')}`;
}
export function parseSpread(key) {
	const [nature, nums] = key.split(':');
	const v = nums.split('/').map(Number);
	return { nature, sps: Object.fromEntries(STATS.map((s, i) => [s, v[i]]).filter(([, x]) => x)) };
}
const damaging = m => { const mv = Dex.move(m); return mv && mv.category !== 'Status'; };
// 'physical', 'special', 'mixed' or 'support' from the set's damaging moves.
export function attackStyle(set) {
	const cats = new Set(set.moves.map(Dex.move).filter(m => m && m.category !== 'Status').map(m => m.category));
	return cats.size === 0 ? 'support' : cats.size === 2 ? 'mixed' : cats.has('Physical') ? 'physical' : 'special';
}
function moveFits(set, move) {
	const mv = Dex.move(move);
	if (!mv) return false;
	if (mv.category === 'Status') return true;
	const st = attackStyle(set);
	return st === 'mixed' || st === 'support' || (st === 'physical') === (mv.category === 'Physical');
}
function spreadFits(set, key) {
	const { nature, sps } = parseSpread(key);
	const st = attackStyle(set);
	const n = NATURES[toID(nature)];
	if (st === 'physical') return (sps.atk || 0) >= (sps.spa || 0) && n?.plus !== 'spa';
	if (st === 'special') return (sps.spa || 0) >= (sps.atk || 0) && n?.plus !== 'atk';
	return true;
}
// A Focus Sash keeps an attacker alive from full HP, so points in bulk beside points in Speed do little for it. Usage
// counts spreads per species, not per item: such a spread usually belongs to another item (Basculegion's 15 HP / 14 Spe
// is for a Choice Scarf). No Speed at all is a choice (Trick Room), and a supporter keeps what it has.
export function sashMisfit(set, key) {
	if (toID(set.item) !== 'focussash') return false;
	const { hp = 0, def = 0, spd = 0, spe = 0, atk = 0, spa = 0 } = parseSpread(key).sps;
	return Math.max(atk, spa) >= 28 && spe > 0 && hp + def + spd > 4;
}
const usedSpreads = (u, set) => { const ks = (u?.spreads ?? []).map(([k]) => k).filter(k => spreadFits(set, k)); return [...ks.filter(k => !sashMisfit(set, k)), ...ks.filter(k => sashMisfit(set, k))]; };
const hasStatus = set => set.moves.some(m => Dex.move(m)?.category === 'Status');

// ---------- legality ----------

export const teamKey = team => team.map(s => [baseName(s), s.item, s.ability, spreadKey(s), [...s.moves].map(toID).sort().join(',')].join(';')).sort().join('|');
export const teamHash = team => crypto.createHash('sha1').update(teamKey(team)).digest('hex').slice(0, 10);

// Reg M-D legality (validateTeam) plus at most two Mega Stones on the team (as the Engine's builder and our teams).
export function legal(team) {
	const problems = validateTeam(team);
	if (team.filter(s => isStone(s.item)).length > 2) problems.push('more than two Mega Stones');
	return problems;
}

// ---------- the set pool: real sets by species ----------

// Reads every set in the given paste files / directories (a directory: its .txt files). Each set is tagged with its
// source. Illegal sets are skipped.
export function loadPool(sources) {
	const pool = [];
	for (const src of sources) {
		if (!fs.existsSync(src)) continue;
		const files = fs.statSync(src).isDirectory() ? fs.readdirSync(src).filter(f => f.endsWith('.txt')).sort().map(f => path.join(src, f)) : [src];
		for (const f of files) {
			for (const s of parseTeam(fs.readFileSync(f, 'utf8'))) {
				if (!Dex.species(s.species) || !s.moves.length) continue;
				s.species = Dex.species(s.species).name;
				s.item = Dex.item(s.item)?.name ?? s.item;
				if (validateTeam([s]).filter(p => !/Team has/.test(p)).length) continue;
				pool.push({ ...s, source: path.basename(f) });
			}
		}
	}
	return pool;
}

// How typical a set is: the usage of its moves, item, ability and spread.
export function typicality(usage, set) {
	const u = usageOf(usage, set);
	if (!u.play) return 0;
	const mv = set.moves.reduce((a, m) => a + share(u.play.moves, toID(m)), 0);
	return mv + share(u.base?.items, toID(set.item)) + 0.5 * share(u.base?.abilities, toID(set.ability)) + share(u.play.spreads, spreadKey(set));
}

// A set built from usage alone: top ability, the most used moves that fit one attack style (Protect if common),
// the top spread of that style and the top item not in `taken`.
export function synthSet(usage, species, stone, taken = new Set()) {
	const sp = Dex.species(species);
	if (!sp) return null;
	const set = { species: sp.name, item: stone ?? '', ability: '', nature: 'Hardy', sps: {}, moves: [], level: 50 };
	const u = usageOf(usage, set);
	if (!u.play) return null;
	const legalAb = Object.values(sp.abilities);
	set.ability = (u.base?.abilities ?? []).map(([a]) => Dex.ability(a)?.name).find(a => legalAb.includes(a)) ?? legalAb[0];
	const moves = (u.play.moves ?? []).map(([m]) => Dex.move(m)?.name).filter(m => m && Dex.canLearn(sp, m));
	for (const m of moves) {
		if (set.moves.length === 4) break;
		if (moveFits(set, m)) set.moves.push(m);
	}
	if (!stone) set.item = (u.base?.items ?? []).map(([i]) => Dex.item(i)).find(it => it && !it.megaStone && !taken.has(it.name))?.name ?? '';
	const spreads = usedSpreads(u.play, set);
	if (spreads[0]) Object.assign(set, parseSpread(spreads[0]));
	return set;
}

// ---------- whole sets from published tournament lists ----------

// Whole sets by species from the app's count of published lists (app/src/data/lists/<format>.json): for each species
// (Mega formes under their own name) its sets that at least `min` teams ran, most used first, with their share.
// The lists don't publish stat points, so a set here has a nature but no spread.
export function loadListSets(file, { min = 3 } = {}) {
	const out = {};
	for (const e of Object.values(JSON.parse(fs.readFileSync(file, 'utf8')).pokemon)) {
		const sets = (e.sets ?? []).filter(x => x.n >= min).map(x => ({
			item: Dex.item(x.item)?.name ?? '', ability: Dex.ability(x.ability)?.name ?? '', nature: x.nature, moves: x.moves.map(m => Dex.move(m)?.name), share: x.n / e.n,
		})).filter(x => x.item && x.ability && x.moves.length === 4 && x.moves.every(Boolean));
		if (sets.length) out[e.name] = sets.sort((a, b) => b.share - a.share);
	}
	return out;
}

// A published set with stat points: `own` (the current member's points) if it keeps the same attack style, else the most
// used spread that fits it, with the published nature first. Null if usage has no spread that fits.
function withSpread(usage, species, x, own = null) {
	const set = { species, item: x.item, ability: x.ability, nature: x.nature, sps: {}, moves: [...x.moves], level: 50 };
	if (own && attackStyle(own) === attackStyle(set)) return { ...set, nature: own.nature, sps: clone(own.sps) };
	const keys = usedSpreads(usageOf(usage, set).play, set);
	const key = keys.find(k => parseSpread(k).nature === x.nature) ?? keys[0];
	return key ? Object.assign(set, parseSpread(key)) : null;
}

// A published team (meta/events-sets) with stat points, or null if usage has no spread for a set. Some lists show the
// Mega's ability; those sets get the species' most used one.
export function listedTeam(usage, sets) {
	const ability = s => { const ok = Object.values(Dex.species(s.species).abilities); return ok.includes(s.ability) ? s.ability : (usage[s.species]?.abilities ?? []).map(([a]) => Dex.ability(a)?.name).find(a => ok.includes(a)) ?? ok[0]; };
	const team = sets.map(s => withSpread(usage, s.species, { ...s, ability: ability(s) }));
	return team.every(Boolean) ? team : null;
}

// Whole-set changes: each member's `n` most used published sets that differ from its own. A set change replaces moves,
// item and ability together, which single changes can only reach one step at a time.
function setChanges(team, usage, listSets, n) {
	const out = [];
	for (const s of team) {
		const who = baseName(s);
		const same = x => toID(x.item) === toID(s.item) && x.moves.map(toID).sort().join() === s.moves.map(toID).sort().join();
		for (const x of (listSets[megaName(s) ?? who] ?? []).filter(x => !same(x)).slice(0, n)) {
			const set = withSpread(usage, who, x, s);
			if (!set) continue;
			const key = `${x.item}:${x.moves.map(toID).sort().join(',')}`;
			out.push({ kind: 'set', who, set, sig: `set:${who}>${key}`, label: `${who} set: ${x.item}, ${x.moves.join(' / ')}`, prior: x.share });
		}
	}
	return out;
}

// The best set for a species (optionally as a given Mega) for a team: the most typical pool set, its item replaced by
// the best usage item not on the rest of the team if it clashes; a usage-built set when the pool has none. With
// `listSets`, the most used published set whose item is free comes first.
export function setFor(usage, pool, species, { mega = null, taken = new Set(), listSets = null } = {}) {
	const name = Dex.species(species)?.name;
	const stone = mega ? findStone(name, mega) : null;
	if (mega && !stone) return null;
	for (const x of listSets?.[mega ?? name] ?? []) {
		if (taken.has(x.item) || isStone(x.item) !== !!mega) continue;
		const set = withSpread(usage, name, x);
		if (set && !validateTeam([set]).filter(p => !/Team has/.test(p)).length) return set;
	}
	const cands = pool.filter(s => s.species === name && (mega ? s.item === stone : !isStone(s.item)));
	let set = cands.length ? clone(cands.sort((a, b) => typicality(usage, b) - typicality(usage, a) || a.source.localeCompare(b.source))[0]) : synthSet(usage, name, stone, taken);
	if (!set) return null;
	delete set.source; delete set.usage; delete set.role; delete set.name;
	if (!stone && taken.has(set.item)) {
		const u = usageOf(usage, set);
		set.item = (u.base?.items ?? []).map(([i]) => Dex.item(i)).find(it => it && !it.megaStone && !taken.has(it.name) && (!it.isChoice || !hasStatus(set)))?.name ?? '';
	}
	return set;
}
function findStone(base, mega) {
	for (const it of allItems()) if (it.megaStone?.[base] === mega) return it.name;
	return null;
}
let ITEMS = null;
const allItems = () => (ITEMS ??= Object.values(JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../data/items.json'), 'utf8'))));

// ---------- changes ----------

const idx = (team, who) => team.findIndex(s => baseName(s) === who);

export function applyChange(team, ch) {
	const t = clone(team);
	const i = idx(t, ch.who);
	if (i < 0) return null;
	const s = t[i];
	switch (ch.kind) {
		case 'move': {
			const j = s.moves.findIndex(m => toID(m) === toID(ch.from));
			if (j < 0 || s.moves.some(m => toID(m) === toID(ch.to))) return null;
			s.moves[j] = ch.to;
			break;
		}
		case 'item': if (s.item !== ch.from) return null; s.item = ch.to; break;
		case 'ability': if (s.ability !== ch.from) return null; s.ability = ch.to; break;
		case 'spread': if (spreadKey(s) !== ch.from) return null; Object.assign(s, parseSpread(ch.to)); break;
		case 'member': case 'set': t[i] = clone(ch.set); break;
		default: throw new Error(`unknown change ${ch.kind}`);
	}
	return t;
}

// Applies changes in order; null if any does not apply or the result is not legal.
export function applyChanges(team, changes) {
	let t = team;
	for (const ch of changes) { t = applyChange(t, ch); if (!t) return null; }
	return legal(t).length ? null : t;
}

// Two changes conflict when they touch the same thing (a member or whole set that is replaced, the same move, item, spread or
// ability of one member).
export function conflicts(a, b) {
	if (a.who !== b.who) return false;
	if ([a.kind, b.kind].some(k => k === 'member' || k === 'set')) return true;
	if (a.kind !== b.kind) return false;
	if (a.kind === 'move') return toID(a.from) === toID(b.from) || toID(a.to) === toID(b.to);
	return true;
}

const mk = (kind, who, from, to, label) => ({ kind, who, from, to, sig: `${kind}:${who}:${from}>${to}`, label });

// Every single change worth testing on `team`, from usage data and the pool, each with a prior (usage share of
// what it brings in). Options:
//   moves: new moves per member (4), items: per member (3), spreads: per member (2), members: new species (8), each tried in two slots,
//   minShare: the least usage share an option needs (0.02), extraSpreads: { species: [spreadKey...] } (spreadopt),
//   listMembers: members taken from real lists that share 3 or more species with the team (0 = off),
//   listSets: whole published sets (loadListSets); then sets: whole-set changes per member (3).
export function neighborhood(team, usage, pool, opt = {}) {
	const { moves: nMoves = 4, items: nItems = 3, spreads: nSpreads = 2, members: nMembers = 8, minShare = 0.02, extraSpreads = {}, listMembers: nList = 0, listSets = null, sets: nSets = 3 } = opt;
	const out = [];
	const teamItems = new Set(team.map(s => s.item).filter(Boolean));
	for (const s of team) {
		const who = baseName(s), sp = Dex.species(s.species), u = usageOf(usage, s);
		if (!u.play) continue;
		// moves: a new move replaces a move of its own type if there is one, and the set's least used move
		const have = new Set(s.moves.map(toID));
		const cur = s.moves.map(m => [m, share(u.play.moves, toID(m))]).sort((a, b) => a[1] - b[1]);
		const newMoves = (u.play.moves ?? []).filter(([m, w]) => w >= minShare && !have.has(m) && Dex.move(m) && Dex.canLearn(sp, m) && moveFits(s, m)).slice(0, nMoves);
		for (const [m, w] of newMoves) {
			const to = Dex.move(m).name;
			const targets = new Set();
			if (damaging(to)) { const same = s.moves.find(x => damaging(x) && Dex.move(x).type === Dex.move(to).type); if (same) targets.add(same); }
			targets.add(cur[0][0]);
			for (const from of targets) out.push({ ...mk('move', who, from, to, `${who}: ${from} → ${to}`), prior: w });
		}
		// items (not on a Mega: its stone stays)
		if (!isStone(s.item)) {
			const its = (u.base?.items ?? []).map(([i, w]) => [Dex.item(i), w]).filter(([it, w]) => it && w >= minShare && !it.megaStone && it.name !== s.item && !teamItems.has(it.name) && (!it.isChoice || !hasStatus(s))).slice(0, nItems);
			for (const [it, w] of its) out.push({ ...mk('item', who, s.item, it.name, `${who}: ${s.item || 'no item'} → ${it.name}`), prior: w });
		}
		// abilities
		for (const [a, w] of u.base?.abilities ?? []) {
			const ab = Dex.ability(a)?.name;
			if (ab && w >= 0.1 && ab !== s.ability && Object.values(sp.abilities).includes(ab)) out.push({ ...mk('ability', who, s.ability, ab, `${who}: ${s.ability} → ${ab}`), prior: w });
		}
		// spreads: the most used ones of the set's attack style, and proposals from outside (spreadopt)
		const own = spreadKey(s);
		const common = (u.play.spreads ?? []).filter(([k, w]) => w >= minShare * 2.5 && spreadFits(s, k));
		// a Focus Sash holder whose own spread doesn't suit it also gets the most used one that does with its own nature
		const suited = sashMisfit(s, own) ? common.filter(([k]) => !sashMisfit(s, k) && parseSpread(k).nature === s.nature).slice(0, 1).map(([k, w]) => [k, Math.max(w, 0.2)]) : [];
		const sps = [...(extraSpreads[who] ?? []).map(k => [k, 0.05]), ...suited, ...common.filter(([k]) => !sashMisfit(s, k)).slice(0, nSpreads)];
		const seenSp = new Set([own]);
		for (const [k, w] of sps) {
			if (seenSp.has(k)) continue;
			seenSp.add(k);
			const { nature, sps: v } = parseSpread(k);
			const total = Object.values(v).reduce((a, x) => a + x, 0);
			if (total > 66 || Object.values(v).some(x => x > 32)) continue;
			out.push({ ...mk('spread', who, own, k, `${who}: ${own} → ${k}`), prior: w });
		}
	}
	// members: the species this team's members are most often played with (top `members`). Each replaces two
	// slots: the member it shares the most types with (a like-for-like swap), and the member the rest of the team is
	// least often played with.
	const nums = new Set(team.map(x => Dex.species(x.species).num));
	const mates = new Map();
	for (const r of team) for (const [name, w] of usageOf(usage, r).play?.teammates ?? []) mates.set(name, (mates.get(name) ?? 0) + w);
	const fit = s => team.filter(x => x !== s).reduce((a, r) => a + share(usageOf(usage, r).play?.teammates, megaName(s) ?? baseName(s)), 0);
	const typesOf = name => Dex.species(name)?.types ?? [];
	const formTypes = s => typesOf(megaName(s) ?? baseName(s));
	let added = 0;
	for (const [name, w] of [...mates].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
		if (added >= nMembers) break;
		const fsp = Dex.species(name);
		if (!fsp) continue;
		const base = fsp.isMega ? Dex.species(fsp.baseSpecies) : fsp;
		if (!base || nums.has(base.num)) continue;
		const slots = [];
		const byType = [...team].sort((a, b) => formTypes(b).filter(t => fsp.types.includes(t)).length - formTypes(a).filter(t => fsp.types.includes(t)).length || fit(a) - fit(b));
		const byFit = [...team].sort((a, b) => fit(a) - fit(b));
		for (const s of [byType[0], byFit[0], byFit[1]]) if (!slots.includes(s) && slots.length < 2) slots.push(s);
		let any = false;
		for (const s of slots) {
			const who = baseName(s);
			const rest = team.filter(x => x !== s);
			if (fsp.isMega && rest.filter(x => isStone(x.item)).length >= 2) continue;
			const set = setFor(usage, pool, base.name, { mega: fsp.isMega ? fsp.name : null, taken: new Set(rest.map(x => x.item).filter(Boolean)), listSets });
			if (!set || legal([...rest, set]).length) continue;
			any = true;
			out.push({ kind: 'member', who, from: who, to: fsp.name, set, sig: `member:${who}>${fsp.name}`, label: `${who} → ${fsp.isMega ? fsp.name : base.name} @ ${set.item || 'no item'}`, prior: w / team.length });
		}
		if (any) added++;
	}
	if (nList) out.push(...listMembers(team, pool, nList));
	if (listSets) out.push(...setChanges(team, usage, listSets, nSets));
	// keep the legal ones, once each
	const seen = new Set();
	return out.filter(ch => { if (seen.has(ch.sig)) return false; seen.add(ch.sig); return !!applyChanges(team, [ch]); });
}

// Members from real lists close to this team: every pool list that shares 3 or more species with it offers its other
// members, with that list's own set. Each option is scored by how close its lists are (the sum over lists of shared
// species - 2) and replaces a member that the closest such list does not run: first the one with the most types in
// common, then the one its close lists run least. The top `n` species are kept.
export function listMembers(team, pool, n) {
	const have = new Set(team.map(baseName)), nums = new Set(team.map(x => Dex.species(x.species).num));
	const lists = new Map();
	for (const s of pool) { const l = lists.get(s.source) ?? []; l.push(s); lists.set(s.source, l); }
	const close = [...lists].map(([source, sets]) => ({ source, sets, shared: new Set(sets.map(baseName).filter(x => have.has(x))) })).filter(l => l.sets.length <= 6 && l.shared.size >= 3 && l.shared.size < 6);
	const opts = new Map(), runs = new Map();
	for (const l of close) {
		for (const who of l.shared) runs.set(who, (runs.get(who) ?? 0) + l.shared.size - 2);
		for (const s of l.sets) {
			if (nums.has(Dex.species(s.species).num)) continue;
			const name = megaName(s) ?? baseName(s);
			const o = opts.get(name) ?? { name, score: 0, best: null, shared: 0 };
			o.score += l.shared.size - 2;
			if (l.shared.size > o.shared) { o.shared = l.shared.size; o.best = { set: s, list: l }; }
			opts.set(name, o);
		}
	}
	const out = [];
	const formTypes = s => Dex.species(megaName(s) ?? baseName(s))?.types ?? [];
	const total = close.reduce((a, l) => a + l.shared.size - 2, 0);
	for (const o of [...opts.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, n)) {
		const types = Dex.species(o.name).types;
		const free = team.filter(s => !o.best.list.shared.has(baseName(s)));
		const byType = [...free].sort((a, b) => formTypes(b).filter(t => types.includes(t)).length - formTypes(a).filter(t => types.includes(t)).length);
		const byRuns = [...free].sort((a, b) => (runs.get(baseName(a)) ?? 0) - (runs.get(baseName(b)) ?? 0));
		for (const s of new Set([byType[0], byRuns[0]])) {
			const who = baseName(s);
			const set = clone(o.best.set);
			delete set.source; delete set.usage; delete set.role; delete set.name;
			if (legal([...team.filter(x => x !== s), set]).length) continue;
			// the set's item is part of the signature: usage teammates may offer the same species with another set
			out.push({ kind: 'member', who, from: who, to: o.name, set, sig: `member:${who}>${o.name}@${set.item}`, label: `${who} → ${isStone(set.item) ? o.name : baseName(set)} @ ${set.item} (${o.best.list.source.replace(/\.txt$/, '')})`, prior: o.score / total });
		}
	}
	return out;
}

// Member swaps weighed by real tournament records (results/records/ratings.json from scripts/record-rating.py): the
// prior of X → Y grows by exp(k × (rating of Y - rating of X)). The records predicted held-out results about as well as
// simulated games did, and they come from people. They only order the changes; games still decide.
export function weighByRecords(changes, ratings, k = 5) {
	const key = n => { const s = Dex.species(n); const b = s?.isMega ? s.baseSpecies : s?.name ?? n; return /^(Floette|Basculegion|Indeedee)/.exec(b)?.[0] ?? b; };
	const r = n => ratings[key(n)]?.rating ?? 0;
	return changes.map(c => (c.kind === 'member' ? { ...c, prior: c.prior * Math.exp(k * (r(c.to) - r(c.from))) } : c));
}

// The `n` most promising changes by prior, keeping each kind's share of the list (priors are not comparable between
// kinds: a common move has a share near 1, a common teammate near 0.3).
export function trimByPrior(changes, n) {
	if (changes.length <= n) return changes;
	const kinds = new Map();
	for (const c of changes) { const l = kinds.get(c.kind) ?? []; l.push(c); kinds.set(c.kind, l); }
	const rank = new Map();
	for (const l of kinds.values()) [...l].sort((a, b) => b.prior - a.prior || a.sig.localeCompare(b.sig)).forEach((c, i) => rank.set(c, (i + 0.5) / l.length));
	const kept = new Set([...changes].sort((a, b) => rank.get(a) - rank.get(b) || a.sig.localeCompare(b.sig)).slice(0, n));
	return changes.filter(c => kept.has(c));
}

// How many candidates a race can start with so that every rung fits in `budget` games (the control plays too).
export function entrantsFor(budget, rungs, keep, most) {
	for (let n = most; n > 1; n--) {
		let cost = 0, m = n;
		for (const g of rungs) { cost += (m + 1) * g; m = Math.ceil(m * keep); }
		if (cost <= budget) return n;
	}
	return 1;
}

// The mean of independent paired differences (the fast and the strong confirm), each weighted the same.
export function meanDiff(ds) {
	return { diff: ds.reduce((a, d) => a + d.diff, 0) / ds.length, se: Math.sqrt(ds.reduce((a, d) => a + d.se ** 2, 0)) / ds.length };
}

// Do the held-out lists agree that a change helps? `diffs` holds one paired difference to the seed (from pairedDiff) per
// held-out set. They disagree when any set is worse by more than `maxZ` of its own se, or when they are worse on average.
export function heldOutAgree(diffs, { maxZ = 1.5 } = {}) {
	const ds = diffs.filter(d => d && d.n);
	if (!ds.length) return { ok: true, mean: null };
	const mean = meanDiff(ds);
	return { ok: mean.diff >= 0 && ds.every(d => d.diff >= -maxZ * d.se), mean };
}

// Compatible combinations of the given changes: every pair, and every larger set up to `maxSize` drawn from the
// first `topForTriples` changes. Each combination is an array of changes in the input order.
export function combinations(changes, { maxSize = 3, topForTriples = 5 } = {}) {
	const out = [];
	for (let i = 0; i < changes.length; i++) for (let j = i + 1; j < changes.length; j++) if (!conflicts(changes[i], changes[j])) out.push([changes[i], changes[j]]);
	const top = changes.slice(0, topForTriples);
	const big = (start, cur) => {
		if (cur.length >= 3) out.push(cur);
		if (cur.length === maxSize) return;
		for (let i = start; i < top.length; i++) if (!cur.some(c => conflicts(c, top[i]))) big(i + 1, [...cur, top[i]]);
	};
	big(0, []);
	return out;
}

export const comboSig = chs => chs.map(c => c.sig).sort().join(' + ');
export const comboLabel = chs => chs.map(c => c.label).join(' + ');

// ---------- paired statistics on teameval matrices ----------

// Splits `games` over lists by weight, in pairs of games (each side once). Systematic sampling: every list gets its
// expected number of pairs rounded down or up, and exactly that number on average over seeds, so the plain win rate over
// the games is an unbiased estimate of the weighted one.
export function allot(weights, games, seed) {
	const sum = weights.reduce((a, x) => a + x, 0), pairs = Math.max(1, Math.round(games / 2));
	const u = crypto.createHash('sha1').update(`allot ${seed}`).digest().readUInt32BE(0) / 2 ** 32;
	let c = 0, done = 0;
	return weights.map((w, i) => {
		c += w / sum * pairs;
		const upto = i === weights.length - 1 ? pairs : Math.min(pairs, Math.floor(c + u)), n = upto - done;
		done = upto;
		return 2 * n;
	});
}

// A matrix as teameval writes it: header "team\t<list>...", rows "<team>\tw/n...". Returns { lists, rows: {team: [[w,n]...]} }.
export function parseMatrix(text) {
	const L = text.trim().split('\n').map(l => l.split('\t'));
	const lists = L[0].slice(1);
	const rows = {};
	for (const r of L.slice(1)) rows[r[0]] = r.slice(1).map(c => c.split('/').map(Number));
	return { lists, rows };
}

// Adds a matrix's cells to per-team, per-list tallies: tally[team][list] = [w, n].
export function addTally(tally, matrix) {
	for (const [team, cells] of Object.entries(matrix.rows)) {
		const t = (tally[team] ??= {});
		matrix.lists.forEach((l, i) => { const c = (t[l] ??= [0, 0]); c[0] += cells[i][0]; c[1] += cells[i][1]; });
	}
	return tally;
}

// Win rate and its standard error (binomial over games).
export function rate(t, lists = null) {
	let w = 0, n = 0;
	for (const [l, [a, b]] of Object.entries(t ?? {})) if (!lists || lists.includes(l)) { w += a; n += b; }
	const p = n ? w / n : NaN;
	return { w, n, p, se: n ? Math.sqrt(p * (1 - p) / n) : NaN };
}

// Paired difference of team A over team B on games they both played (same seeds, so the same opponents in every
// game). Stratified by list: the opponent draw cancels, and the variance is the within-list one (shrunk rates, so a
// cell of one game does not claim zero variance).
export function pairedDiff(ta, tb) {
	let n = 0, d = 0, v = 0;
	for (const l of Object.keys(ta ?? {})) {
		const a = ta[l], b = tb?.[l];
		if (!b || !a[1]) continue;
		if (a[1] !== b[1]) throw new Error(`unpaired cell ${l}: ${a[1]} vs ${b[1]} games`);
		const pa = (a[0] + 1) / (a[1] + 2), pb = (b[0] + 1) / (b[1] + 2);
		n += a[1]; d += a[0] - b[0]; v += a[1] * (pa * (1 - pa) + pb * (1 - pb));
	}
	return { n, diff: n ? d / n : 0, se: n ? Math.sqrt(v) / n : Infinity };
}

// Successive halving bookkeeping: which candidates go on after a rung. `scores` is [{id, diff, se}]; keeps
// ceil(len * keep), at least `min`, best by diff (ties: smaller se, then id). With `slack`, a candidate below the cut
// also stays if it is within `slack` of its own se of the last one in, up to ceil(len * cap) in all: a hard cut on a
// noisy rung drops real gains by a fraction of a point.
export function survivors(scores, { keep = 1 / 3, min = 1, slack = 0, cap = 1 / 2 } = {}) {
	const k = Math.max(min, Math.ceil(scores.length * keep));
	const sorted = [...scores].sort((a, b) => b.diff - a.diff || a.se - b.se || String(a.id).localeCompare(String(b.id)));
	const line = sorted[Math.min(k, sorted.length) - 1]?.diff ?? 0, most = Math.max(k, Math.ceil(scores.length * cap));
	return sorted.filter((s, i) => i < k || (slack > 0 && i < most && s.diff >= line - slack * s.se)).map(s => s.id);
}

export { exportTeam, parseTeam };
