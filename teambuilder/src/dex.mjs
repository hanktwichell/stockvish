// Data access for the extracted Pokémon Champions data (see scripts/extract-data.mjs).
import fs from 'node:fs';
import path from 'node:path';

const DATA = path.resolve(import.meta.dirname, '../data');
const load = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));

export const toID = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

const species = load('species.json');
const moves = load('moves.json');
const items = load('items.json');
const abilities = load('abilities.json');
const learnsets = load('learnsets.json');
const typechart = load('typechart.json');

// Common aliases used by usage sites (Pikalytics etc.).
const SPECIES_ALIASES = {
	floetteeternalmega: 'floettemega',
	basculegionm: 'basculegion',
	indeedeem: 'indeedee',
	meowsticm: 'meowstic',
	greninjabattlebond: 'greninjabond',
};

export const Dex = {
	species(name) {
		const id = toID(name);
		return species[SPECIES_ALIASES[id] || id] || null;
	},
	move(name) { return moves[toID(name)] || null; },
	item(name) { return items[toID(name)] || null; },
	ability(name) { return abilities[toID(name)] || null; },
	allSpecies() { return Object.values(species); },
	learnset(sp) { return sp?.learnset ? learnsets[sp.learnset] : []; },
	canLearn(sp, move) {
		const ls = this.learnset(sp);
		return ls.includes(toID(move));
	},
	// Effectiveness multiplier of an attacking type against a list of defending types.
	effectiveness(atkType, defTypes) {
		let mult = 1;
		for (const t of defTypes) mult *= typechart[t]?.[atkType] ?? 1;
		return mult;
	},
	types() { return Object.keys(typechart).filter(t => t !== 'Stellar'); },
	megaFor(baseSpeciesName, itemName) {
		const it = this.item(itemName);
		if (!it?.megaStone) return null;
		const target = it.megaStone[baseSpeciesName];
		return target ? this.species(target) : null;
	},
};

export const NATURES = {
	adamant: { plus: 'atk', minus: 'spa' }, bold: { plus: 'def', minus: 'atk' },
	brave: { plus: 'atk', minus: 'spe' }, calm: { plus: 'spd', minus: 'atk' },
	careful: { plus: 'spd', minus: 'spa' }, gentle: { plus: 'spd', minus: 'def' },
	hasty: { plus: 'spe', minus: 'def' }, impish: { plus: 'def', minus: 'spa' },
	jolly: { plus: 'spe', minus: 'spa' }, lax: { plus: 'def', minus: 'spd' },
	lonely: { plus: 'atk', minus: 'def' }, mild: { plus: 'spa', minus: 'def' },
	modest: { plus: 'spa', minus: 'atk' }, naive: { plus: 'spe', minus: 'spd' },
	naughty: { plus: 'atk', minus: 'spd' }, quiet: { plus: 'spa', minus: 'spe' },
	rash: { plus: 'spa', minus: 'spd' }, relaxed: { plus: 'def', minus: 'spe' },
	sassy: { plus: 'spd', minus: 'spe' }, timid: { plus: 'spe', minus: 'atk' },
	hardy: {}, docile: {}, serious: {}, bashful: {}, quirky: {},
};
