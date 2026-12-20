#!/usr/bin/env node
// Extracts the Pokémon Champions data the engine needs from a Pokémon Showdown
// checkout and writes compact JSON into ./data. The Showdown source is parsed
// as text (see src/literal-parser.mjs); none of it is executed.
//
//   SHOWDOWN_PATH=/path/to/pokemon-showdown node scripts/extract-data.mjs

import fs from 'node:fs';
import path from 'node:path';
import { parseExportedObject } from '../src/literal-parser.mjs';

const ROOT = process.env.SHOWDOWN_PATH || path.resolve('../smogon/pokemon-showdown');
const OUT = path.resolve(import.meta.dirname, '../data');
const read = (rel, name) => parseExportedObject(fs.readFileSync(path.join(ROOT, 'data', rel), 'utf8'), name);

function merge(base, mod) {
	const out = { ...base };
	for (const [id, entry] of Object.entries(mod)) {
		out[id] = entry.inherit ? { ...base[id], ...entry } : entry;
		delete out[id].inherit;
	}
	return out;
}

const pokedex = read('pokedex.ts', 'Pokedex');
const formatsData = read('mods/champions/formats-data.ts', 'FormatsData');
const moves = merge(read('moves.ts', 'Moves'), read('mods/champions/moves.ts', 'Moves'));
const items = merge(read('items.ts', 'Items'), read('mods/champions/items.ts', 'Items'));
const abilities = merge(read('abilities.ts', 'Abilities'), read('mods/champions/abilities.ts', 'Abilities'));
const learnsets = read('mods/champions/learnsets.ts', 'Learnsets');
const typechart = read('typechart.ts', 'TypeChart');

const toID = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

// --- items -------------------------------------------------------------------
const outItems = {};
for (const [id, it] of Object.entries(items)) {
	if (it.isNonstandard) continue;
	outItems[id] = {
		name: it.name,
		megaStone: it.megaStone,
		megaEvolves: it.megaEvolves,
		itemUser: it.itemUser,
		isChoice: it.isChoice,
		isBerry: it.isBerry,
		naturalGift: it.naturalGift,
		onPlate: it.onPlate,
		desc: it.shortDesc || it.desc,
	};
}

// --- species -----------------------------------------------------------------
const BANNED_TAGS = new Set(['Mythical', 'Restricted Legendary']);
const outSpecies = {};
for (const [id, sp] of Object.entries(pokedex)) {
	const fd = formatsData[id];
	if (!fd || fd.tier === 'Illegal' || fd.isNonstandard) continue;
	if ((sp.tags || []).some(t => BANNED_TAGS.has(t))) continue;
	if (sp.requiredItem && !outItems[toID(sp.requiredItem)]) continue;
	const learnsetId = [id, sp.changesFrom, sp.battleOnly, sp.baseSpecies]
		.map(n => toID(n || '')).find(n => n && learnsets[n]?.learnset) || null;
	outSpecies[id] = {
		name: sp.name,
		num: sp.num,
		baseSpecies: sp.baseSpecies || sp.name,
		forme: sp.forme,
		types: sp.types,
		baseStats: sp.baseStats,
		abilities: sp.abilities,
		weightkg: sp.weightkg,
		gender: sp.gender,
		requiredItem: sp.requiredItem,
		battleOnly: sp.battleOnly,
		isMega: /Mega/.test(sp.forme || ''),
		tags: sp.tags,
		learnset: learnsetId,
		tier: fd.tier,
		doublesTier: fd.doublesTier,
	};
}

// --- learnsets (only for legal species) -----------------------------------------
const outLearnsets = {};
for (const sp of Object.values(outSpecies)) {
	if (sp.learnset && !outLearnsets[sp.learnset]) {
		outLearnsets[sp.learnset] = Object.keys(learnsets[sp.learnset].learnset).sort();
	}
}

// --- moves ---------------------------------------------------------------------
const outMoves = {};
for (const [id, mv] of Object.entries(moves)) {
	if (mv.isNonstandard) continue;
	outMoves[id] = {
		name: mv.name,
		type: mv.type,
		category: mv.category,
		basePower: mv.basePower,
		accuracy: mv.accuracy,
		priority: mv.priority,
		target: mv.target,
		flags: mv.flags,
		multihit: mv.multihit,
		drain: mv.drain,
		recoil: mv.recoil,
		secondary: mv.secondary,
		self: mv.self,
		selfBoost: mv.selfBoost,
		boosts: mv.boosts,
		willCrit: mv.willCrit,
		critRatio: mv.critRatio,
		overrideOffensiveStat: mv.overrideOffensiveStat,
		overrideDefensiveStat: mv.overrideDefensiveStat,
		overrideOffensivePokemon: mv.overrideOffensivePokemon,
		ignoreDefensive: mv.ignoreDefensive,
		breaksProtect: mv.breaksProtect,
		pp: mv.pp,
		status: mv.status,
		volatileStatus: mv.volatileStatus,
		sideCondition: mv.sideCondition,
		slotCondition: mv.slotCondition,
		weather: mv.weather,
		terrain: mv.terrain,
		pseudoWeather: mv.pseudoWeather,
		selfSwitch: mv.selfSwitch,
		forceSwitch: mv.forceSwitch,
		heal: mv.heal,
		stallingMove: mv.stallingMove,
		secondaries: mv.secondaries,
		ohko: mv.ohko,
		damage: mv.damage,
		desc: mv.shortDesc || mv.desc,
	};
}

// --- abilities -------------------------------------------------------------------
const outAbilities = {};
for (const [id, ab] of Object.entries(abilities)) {
	if (ab.isNonstandard) continue;
	outAbilities[id] = { name: ab.name, desc: ab.shortDesc || ab.desc };
}

// --- type chart --------------------------------------------------------------------
// typechart[defType].damageTaken[atkType]: 0 neutral, 1 weak, 2 resist, 3 immune
const outTypes = {};
for (const [id, t] of Object.entries(typechart)) {
	if (t.isNonstandard) continue;
	const name = id[0].toUpperCase() + id.slice(1);
	outTypes[name] = {};
	for (const [atk, v] of Object.entries(t.damageTaken)) {
		if (atk[0] === atk[0].toUpperCase()) outTypes[name][atk] = [1, 2, 0.5, 0][v];
	}
}

fs.mkdirSync(OUT, { recursive: true });
const write = (f, o) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(o) + '\n');
write('species.json', outSpecies);
write('moves.json', outMoves);
write('items.json', outItems);
write('abilities.json', outAbilities);
write('learnsets.json', outLearnsets);
write('typechart.json', outTypes);

let rev = 'unknown';
try {
	const head = fs.readFileSync(path.join(ROOT, '.git/HEAD'), 'utf8').trim();
	rev = head.startsWith('ref:') ? fs.readFileSync(path.join(ROOT, '.git', head.slice(5)), 'utf8').trim() : head;
} catch {}
write('SOURCE.json', { source: 'smogon/pokemon-showdown', commit: rev, extracted: new Date().toISOString() });

console.log(`species ${Object.keys(outSpecies).length} (megas ${Object.values(outSpecies).filter(s => s.isMega).length}), ` +
	`moves ${Object.keys(outMoves).length}, items ${Object.keys(outItems).length}, learnsets ${Object.keys(outLearnsets).length}`);
