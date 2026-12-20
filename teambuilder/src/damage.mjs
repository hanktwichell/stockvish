// Gen 9 / Pokémon Champions damage calculator.
//
// Mirrors Pokémon Showdown's getDamage + the Champions modifyDamage order:
//   base -> spread -> weather -> crit -> random -> STAB -> type -> burn -> final mods
// with 4096-based fixed-point modifiers and Showdown's rounding rules.
import { Dex, toID } from './dex.mjs';
import { calcStats, applyBoost } from './stats.mjs';

const tr = n => Math.trunc(n);
// Showdown's battle.modify(): value * (mod/4096), rounding half down.
const modify = (value, mod4096) => tr((tr(value * mod4096) + 2048 - 1) / 4096);
// Chain several 4096-based modifiers the way Showdown's event system does.
const chain = mods => mods.reduce((acc, m) => tr((acc * m + 2048) / 4096), 4096);

const TYPE_ITEMS = {
	charcoal: 'Fire', mysticwater: 'Water', miracleseed: 'Grass', magnet: 'Electric',
	nevermeltice: 'Ice', blackbelt: 'Fighting', poisonbarb: 'Poison', softsand: 'Ground',
	sharpbeak: 'Flying', twistedspoon: 'Psychic', silverpowder: 'Bug', hardstone: 'Rock',
	spelltag: 'Ghost', dragonfang: 'Dragon', blackglasses: 'Dark', metalcoat: 'Steel',
	silkscarf: 'Normal', fairyfeather: 'Fairy',
};
const RESIST_BERRIES = {
	occaberry: 'Fire', passhoberry: 'Water', wacanberry: 'Electric', rindoberry: 'Grass',
	yacheberry: 'Ice', chopleberry: 'Fighting', kebiaberry: 'Poison', shucaberry: 'Ground',
	cobaberry: 'Flying', payapaberry: 'Psychic', tangaberry: 'Bug', chartiberry: 'Rock',
	kasibberry: 'Ghost', habanberry: 'Dragon', colburberry: 'Dark', babiriberry: 'Steel',
	roseliberry: 'Fairy', chilanberry: 'Normal',
};
const ATE_ABILITIES = { aerilate: 'Flying', pixilate: 'Fairy', refrigerate: 'Ice', galvanize: 'Electric', dragonize: 'Dragon' };
const ALWAYS_CRIT = new Set(['flowertrick', 'wickedblow', 'surgingstrikes', 'frostbreath', 'stormthrow']);
const SPREAD_TARGETS = new Set(['allAdjacentFoes', 'allAdjacent']);

// ---------------------------------------------------------------------------------
// Pokémon construction

// set: { species, item, ability, nature, sps: {hp,..}, moves: [], mega?: bool,
//        boosts?, status?, hpPercent?, abilityOn? (Flash Fire / Special Order etc) }
export function makePokemon(set) {
	let species = Dex.species(set.species);
	if (!species) throw new Error(`Unknown species ${set.species}`);
	let ability = set.ability;
	if (set.mega !== false) {
		const megaSp = set.item && Dex.megaFor(species.name, set.item);
		if (megaSp && set.mega) {
			species = megaSp;
			ability = Object.values(megaSp.abilities)[0];
		}
	}
	const stats = calcStats(species, set.sps || {}, set.nature);
	return {
		name: set.name || species.name,
		species,
		types: species.types,
		ability: toID(ability || Object.values(species.abilities)[0]),
		item: toID(set.item),
		nature: set.nature,
		sps: set.sps || {},
		stats,
		moves: set.moves || [],
		boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...(set.boosts || {}) },
		status: set.status || null,
		hpPercent: set.hpPercent ?? 100,
		abilityOn: !!set.abilityOn,
		weightkg: species.weightkg,
		set,
	};
}

export function isGrounded(p, field = {}) {
	if (field.gravity) return true;
	if (p.item === 'ironball') return true;
	if (p.types.includes('Flying')) return false;
	if (p.ability === 'levitate') return false;
	if (p.item === 'airballoon') return false;
	return true;
}

export function getSpeed(p, side = {}, field = {}) {
	let s = applyBoost(p.stats.spe, p.boosts.spe);
	const mods = [];
	const w = field.weather;
	if (p.item === 'choicescarf') mods.push(6144);
	if (p.item === 'ironball') mods.push(2048);
	if (p.ability === 'swiftswim' && w === 'rain') mods.push(8192);
	if (p.ability === 'chlorophyll' && w === 'sun') mods.push(8192);
	if (p.ability === 'slushrush' && w === 'snow') mods.push(8192);
	if (p.ability === 'sandrush' && w === 'sand') mods.push(8192);
	if (p.ability === 'surgesurfer' && field.terrain === 'electric') mods.push(8192);
	if (p.ability === 'unburden' && p.abilityOn) mods.push(8192);
	if (p.ability === 'quickfeet' && p.status) mods.push(6144);
	if (mods.length) s = modify(s, chain(mods));
	if (side.tailwind) s *= 2;
	if (p.status === 'par' && p.ability !== 'quickfeet') s = tr(s / 2);
	return s;
}

// ---------------------------------------------------------------------------------
// Move resolution (type / base power / category after effects)

function resolveMove(attacker, defender, moveName, field, opts) {
	const base = Dex.move(moveName);
	if (!base) throw new Error(`Unknown move ${moveName}`);
	const mv = { ...base, id: toID(base.name), flags: base.flags || {} };
	const ab = attacker.ability;
	const weather = effectiveWeather(attacker, field);

	// Type changes
	if (mv.id === 'weatherball' && weather) {
		mv.type = { sun: 'Fire', rain: 'Water', sand: 'Rock', snow: 'Ice' }[weather];
		mv.basePower *= 2;
	}
	if (mv.id === 'terrainpulse' && field.terrain && isGrounded(attacker, field)) {
		mv.type = { electric: 'Electric', grassy: 'Grass', psychic: 'Psychic', misty: 'Fairy' }[field.terrain];
		mv.basePower *= 2;
	}
	if (ab === 'liquidvoice' && mv.flags.sound) mv.type = 'Water';
	if (ATE_ABILITIES[ab] && mv.type === 'Normal' && !['weatherball', 'terrainpulse'].includes(mv.id)) {
		mv.type = ATE_ABILITIES[ab];
		mv.ateBoost = true;
	}

	// Variable base power
	const hpFrac = attacker.hpPercent / 100;
	switch (mv.id) {
	case 'dragonenergy': case 'eruption': case 'waterspout':
		mv.basePower = Math.max(1, tr(150 * attacker.hpPercent / 100)); break;
	case 'lastrespects':
		mv.basePower = 50 + 50 * (opts.faintedAllies || 0); break;
	case 'beatup': {
		// One hit per healthy party member, each 5 + its base Attack / 10 (averaged here).
		const party = attacker.side?.mons?.filter(x => x.alive && !x.status) ?? [attacker];
		const n = Math.max(1, party.length);
		mv.basePower = Math.max(1, tr(party.reduce((a, x) => a + 5 + Math.floor(((x.baseSpeciesData ?? (typeof x.species === 'object' ? x.species : Dex.species(x.species)))?.baseStats.atk ?? 100) / 10), 0) / n));
		mv.multihit = n; break;
	}
	case 'ragefist':
		mv.basePower = 50 + 50 * (opts.timesHit || 0); break;
	case 'heavyslam': case 'heatcrash': {
		const r = attacker.weightkg / defender.weightkg;
		mv.basePower = r >= 5 ? 120 : r >= 4 ? 100 : r >= 3 ? 80 : r >= 2 ? 60 : 40; break;
	}
	case 'lowkick': case 'grassknot': {
		const w = defender.weightkg;
		mv.basePower = w >= 200 ? 120 : w >= 100 ? 100 : w >= 50 ? 80 : w >= 25 ? 60 : w >= 10 ? 40 : 20; break;
	}
	case 'acrobatics': if (!attacker.item || opts.itemConsumed) mv.basePower *= 2; break;
	case 'facade': if (attacker.status) mv.basePower *= 2; break;
	case 'hex': case 'infernalparade': if (defender.status) mv.basePower *= 2; break;
	case 'venoshock': case 'barbbarrage': if (defender.status === 'psn' || defender.status === 'tox') mv.basePower *= 2; break;
	case 'knockoff': if (defender.item && !defender.item.endsWith('ite') && !defender.item.endsWith('itez') && !opts.defenderItemGone) mv.knockBoost = true; break;
	case 'expandingforce':
		if (field.terrain === 'psychic' && isGrounded(attacker, field)) { mv.basePower = tr(mv.basePower * 1.5); mv.target = 'allAdjacentFoes'; }
		break;
	case 'risingvoltage': if (field.terrain === 'electric' && isGrounded(defender, field)) mv.basePower *= 2; break;
	case 'solarbeam': case 'solarblade':
		if (weather && weather !== 'sun') mv.basePower = tr(mv.basePower / 2); break;
	case 'electroshot': case 'meteorbeam': break;
	case 'storedpower': case 'powertrip': {
		const pos = Object.values(attacker.boosts).reduce((a, b) => a + Math.max(0, b), 0);
		mv.basePower = 20 + 20 * pos; break;
	}
	}
	return mv;
}

function effectiveWeather(p, field) {
	if (p?.ability === 'megasol') return 'sun';
	return field.weather || null;
}

// ---------------------------------------------------------------------------------
// Core damage calc

/**
 * @returns {{rolls:number[], min, max, minPct, maxPct, koChance, desc, move, effectiveness}}
 * field: { weather, terrain, gravity, attackerSide:{helpingHand, tailwind, ...}, defenderSide:{reflect,
 *          lightScreen, auroraVeil, friendGuard}, fairyAura, spread (override) }
 * opts:  { crit, faintedAllies, spreadHit (default from move target), defenderHP (absolute) }
 */
export function calcDamage(attacker, defender, moveName, field = {}, opts = {}) {
	const mv = resolveMove(attacker, defender, moveName, field, opts);
	const res = { move: mv.name, rolls: [0], min: 0, max: 0, minPct: 0, maxPct: 0, effectiveness: 1, koChance: 0 };
	if (mv.category === 'Status') return res;

	const atkSide = field.attackerSide || {};
	const defSide = field.defenderSide || {};
	const moldBreaker = ['moldbreaker', 'teravolt', 'turboblaze'].includes(attacker.ability);
	const defAb = moldBreaker ? '' : defender.ability;
	const weather = effectiveWeather(attacker, field);
	const defWeather = field.weather; // defender-side weather effects (sand/snow def boost)

	// ---- Immunities
	let eff = Dex.effectiveness(mv.type, defender.types);
	if (mv.id === 'freezedry' && defender.types.includes('Water')) eff *= 4; // 0.5 -> 2
	if (mv.id === 'flyingpress') eff *= Dex.effectiveness('Flying', defender.types);
	if (mv.id === 'thousandarrows' && defender.types.includes('Flying')) eff = Dex.effectiveness('Ground', defender.types.filter(t => t !== 'Flying'));
	if (mv.type === 'Ground' && !isGrounded(defender, field) && mv.id !== 'thousandarrows') {
		if (defender.types.includes('Flying') || (defAb === 'levitate') || defender.item === 'airballoon') eff = 0;
	}
	if (attacker.ability === 'scrappy' && defender.types.includes('Ghost') && ['Normal', 'Fighting'].includes(mv.type)) {
		eff = Dex.effectiveness(mv.type, defender.types.filter(t => t !== 'Ghost'));
	}
	const abilityImmune = (
		(defAb === 'flashfire' && mv.type === 'Fire') ||
		(defAb === 'wellbakedbody' && mv.type === 'Fire') ||
		(['waterabsorb', 'stormdrain', 'dryskin'].includes(defAb) && mv.type === 'Water') ||
		(['voltabsorb', 'lightningrod', 'motordrive'].includes(defAb) && mv.type === 'Electric') ||
		(defAb === 'sapsipper' && mv.type === 'Grass') ||
		(defAb === 'eartheater' && mv.type === 'Ground') ||
		(defAb === 'windrider' && mv.flags.wind) ||
		(defAb === 'bulletproof' && mv.flags.bullet) ||
		(defAb === 'soundproof' && mv.flags.sound) ||
		(defAb === 'wonderguard' && eff <= 1)
	);
	if (eff === 0 || abilityImmune) {
		res.effectiveness = 0;
		res.immuneAbility = abilityImmune ? defAb : null;
		res.type = mv.type;
		if (!opts.fast) res.desc = describe(attacker, defender, mv, res, field, opts);
		return res;
	}
	res.effectiveness = eff;

	const isPhysical = mv.category === 'Physical';
	const isCrit = !!opts.crit || ALWAYS_CRIT.has(mv.id) || mv.willCrit;
	const spreadHit = opts.spreadHit ?? (SPREAD_TARGETS.has(mv.target) && field.singleTarget !== true);

	// ---- Base power modifiers (onBasePower chain)
	let bp = mv.basePower;
	const bpMods = [];
	if (atkSide.helpingHand) bpMods.push(6144);
	if (attacker.ability === 'technician' && bp <= 60) bpMods.push(6144);
	if (attacker.ability === 'toughclaws' && mv.flags.contact) bpMods.push(5325);
	if (attacker.ability === 'sharpness' && mv.flags.slicing) bpMods.push(6144);
	if (attacker.ability === 'ironfist' && mv.flags.punch) bpMods.push(4915);
	if (attacker.ability === 'strongjaw' && mv.flags.bite) bpMods.push(6144);
	if (attacker.ability === 'megalauncher' && mv.flags.pulse) bpMods.push(6144);
	if (attacker.ability === 'punkrock' && mv.flags.sound) bpMods.push(5325);
	if (attacker.ability === 'sheerforce' && (mv.secondary || mv.secondaries)) bpMods.push(5325);
	if (attacker.ability === 'reckless' && mv.recoil) bpMods.push(4915);
	if (attacker.ability === 'sandforce' && field.weather === 'sand' && ['Rock', 'Ground', 'Steel'].includes(mv.type)) bpMods.push(5325);
	if (attacker.ability === 'analytic' && opts.movesLast) bpMods.push(5325);
	if (mv.ateBoost) bpMods.push(4915);
	if (field.fairyAura || attacker.ability === 'fairyaura' || defender.ability === 'fairyaura') {
		if (mv.type === 'Fairy') bpMods.push(5448);
	}
	const itemType = TYPE_ITEMS[attacker.item];
	if (itemType && itemType === mv.type) bpMods.push(4915);
	if (attacker.item === 'muscleband' && isPhysical) bpMods.push(4505);
	if (attacker.item === 'wiseglasses' && !isPhysical) bpMods.push(4505);
	if (attacker.item === 'normalgem' && mv.type === 'Normal') bpMods.push(5325);
	if (mv.knockBoost) bpMods.push(6144);
	// Terrain
	if (field.terrain && isGrounded(attacker, field)) {
		if (field.terrain === 'electric' && mv.type === 'Electric') bpMods.push(5325);
		if (field.terrain === 'grassy' && mv.type === 'Grass') bpMods.push(5325);
		if (field.terrain === 'psychic' && mv.type === 'Psychic') bpMods.push(5325);
	}
	if (field.terrain === 'grassy' && ['earthquake', 'bulldoze', 'magnitude'].includes(mv.id) && isGrounded(defender, field)) bpMods.push(2048);
	if (field.terrain === 'misty' && mv.type === 'Dragon' && isGrounded(defender, field)) bpMods.push(2048);
	if (mv.id === 'psyblade' && field.terrain === 'electric') bpMods.push(6144);
	if (mv.id === 'hydrosteam' && weather === 'sun') bpMods.push(6144);
	if (defAb === 'heatproof' && mv.type === 'Fire') bpMods.push(2048);
	if (defAb === 'dryskin' && mv.type === 'Fire') bpMods.push(5120);
	if (attacker.ability === 'supremeoverlord' && opts.faintedAllies) bpMods.push([4096, 4506, 4915, 5325, 5734, 6144][Math.min(5, opts.faintedAllies)]);
	if (bpMods.length) bp = Math.max(1, modify(bp, chain(bpMods)));

	// ---- Attack stat
	const attackSource = mv.id === 'foulplay' ? defender : attacker;
	let atkStatName = mv.id === 'bodypress' ? 'def' : (isPhysical ? 'atk' : 'spa');
	let atkBoost = attackSource.boosts[atkStatName];
	if (defAb === 'unaware') atkBoost = 0;
	if (isCrit && atkBoost < 0) atkBoost = 0;
	let attack = applyBoost(attackSource.stats[atkStatName], atkBoost);
	const atkMods = [];
	const aAb = attacker.ability;
	if (isPhysical) {
		if (['hugepower', 'purepower'].includes(aAb)) atkMods.push(8192);
		if (aAb === 'hustle') atkMods.push(6144);
		if (aAb === 'guts' && attacker.status) atkMods.push(6144);
		if (attacker.item === 'choiceband') atkMods.push(6144);
	} else {
		if (aAb === 'solarpower' && weather === 'sun') atkMods.push(6144);
		if (attacker.item === 'choicespecs') atkMods.push(6144);
	}
	if (attacker.item === 'lightball' && attacker.species.baseSpecies === 'Pikachu') atkMods.push(8192);
	if (aAb === 'dragonsmaw' && mv.type === 'Dragon') atkMods.push(6144);
	if (aAb === 'transistor' && mv.type === 'Electric') atkMods.push(5325);
	if (aAb === 'steelworker' && mv.type === 'Steel') atkMods.push(6144);
	if (aAb === 'rockypayload' && mv.type === 'Rock') atkMods.push(6144);
	if (aAb === 'waterbubble' && mv.type === 'Water') atkMods.push(8192);
	if (aAb === 'flashfire' && attacker.abilityOn && mv.type === 'Fire') atkMods.push(6144);
	const pinch = { blaze: 'Fire', torrent: 'Water', overgrow: 'Grass', swarm: 'Bug' }[aAb];
	if (pinch === mv.type && attacker.hpPercent <= 100 / 3) atkMods.push(6144);
	if (defAb === 'thickfat' && ['Fire', 'Ice'].includes(mv.type)) atkMods.push(2048);
	if (defAb === 'purifyingsalt' && mv.type === 'Ghost') atkMods.push(2048);
	if (defAb === 'waterbubble' && mv.type === 'Fire') atkMods.push(2048);
	if (atkMods.length) attack = modify(attack, chain(atkMods));

	// ---- Defense stat
	let defStatName = (isPhysical || ['psyshock', 'psystrike', 'secretsword'].includes(mv.id)) ? 'def' : 'spd';
	let defBoost = defender.boosts[defStatName];
	if (aAb === 'unaware' || mv.ignoreDefensive || (isCrit && defBoost > 0)) defBoost = 0;
	let defense = applyBoost(defender.stats[defStatName], defBoost);
	const defMods = [];
	if (defWeather === 'sand' && defender.types.includes('Rock') && defStatName === 'spd') defMods.push(6144);
	if (defWeather === 'snow' && defender.types.includes('Ice') && defStatName === 'def') defMods.push(6144);
	if (defender.item === 'assaultvest' && defStatName === 'spd') defMods.push(6144);
	if (defAb === 'furcoat' && defStatName === 'def') defMods.push(8192);
	if (defAb === 'marvelscale' && defender.status && defStatName === 'def') defMods.push(6144);
	if (defAb === 'grasspelt' && field.terrain === 'grassy' && defStatName === 'def') defMods.push(6144);
	if (defMods.length) defense = modify(defense, chain(defMods));

	// ---- Base damage
	let base = tr(tr(tr(tr(2 * 50 / 5 + 2) * bp * attack) / defense) / 50);
	base += 2;
	if (spreadHit) base = modify(base, 3072);
	if (attacker.ability === 'parentalbond' && !spreadHit && !mv.multihit) res.parentalBond = true;
	// Weather (Mega Sol makes the attacker's own moves act as if in sun)
	if (weather === 'sun') {
		if (mv.type === 'Fire') base = modify(base, 6144);
		else if (mv.type === 'Water' && mv.id !== 'hydrosteam') base = modify(base, 2048);
	} else if (weather === 'rain') {
		if (mv.type === 'Water') base = modify(base, 6144);
		else if (mv.type === 'Fire') base = modify(base, 2048);
	}
	if (isCrit) base = tr(base * (aAb === 'sniper' ? 2.25 : 1.5));

	// ---- Final modifiers (ModifyDamage event)
	const finalMods = [];
	const screen = !isCrit && aAb !== 'infiltrator' && (
		defSide.auroraVeil || (isPhysical ? defSide.reflect : defSide.lightScreen));
	if (screen) finalMods.push(2732);
	if (defAb === 'multiscale' || defAb === 'shadowshield') { if (defender.hpPercent >= 100) finalMods.push(2048); }
	if (['filter', 'solidrock', 'prismarmor'].includes(defAb) && eff > 1) finalMods.push(3072);
	if (defAb === 'fluffy' && mv.flags.contact) finalMods.push(2048);
	if (defAb === 'fluffy' && mv.type === 'Fire') finalMods.push(8192);
	if (defAb === 'icescales' && !isPhysical) finalMods.push(2048);
	if (defAb === 'punkrock' && mv.flags.sound) finalMods.push(2048);
	if (defAb === 'auraguard' && mv.flags.contact) finalMods.push(2048);
	if (defSide.friendGuard) finalMods.push(3072);
	if (defender.volatiles?.glaiverush) finalMods.push(8192);
	if (aAb === 'tintedlens' && eff < 1) finalMods.push(8192);
	if (aAb === 'neuroforce' && eff > 1) finalMods.push(5120);
	if (attacker.item === 'expertbelt' && eff > 1) finalMods.push(4915);
	if (attacker.item === 'lifeorb') finalMods.push(5324);
	if (['collisioncourse', 'electrodrift'].includes(mv.id) && eff > 1) finalMods.push(5461);
	const berryType = RESIST_BERRIES[defender.item];
	if (berryType && berryType === mv.type && (eff > 1 || berryType === 'Normal') && !opts.defenderItemGone) {
		finalMods.push(2048);
		res.berry = true;
	}
	const finalMod = chain(finalMods);

	const stab = (attacker.types.includes(mv.type) || ['protean', 'libero'].includes(aAb)) ?
		(aAb === 'adaptability' ? 8192 : 6144) : 4096;

	const rolls = [];
	for (let r = 85; r <= 100; r++) {
		let d = tr(base * r / 100);
		if (stab !== 4096) d = modify(d, stab);
		// type effectiveness
		let e = eff;
		while (e >= 2) { d *= 2; e /= 2; }
		while (e > 0 && e <= 0.5) { d = tr(d / 2); e *= 2; }
		if (attacker.status === 'brn' && isPhysical && aAb !== 'guts' && mv.id !== 'facade') d = modify(d, 2048);
		d = modify(d, finalMod);
		if (opts.protected && aAb === 'piercingdrill' && mv.flags.contact) d = modify(d, 1024);
		d = Math.max(1, tr(d) % 65536);
		rolls.push(d);
	}

	// Multi-hit moves: sum per-hit rolls
	let hits = 1;
	if (mv.multihit) {
		hits = Array.isArray(mv.multihit) ? (opts.hits || (attacker.ability === 'skilllink' ? mv.multihit[1] : 3)) : mv.multihit;
		if (mv.id === 'populationbomb' && !opts.hits) hits = attacker.item === 'widelens' ? 10 : 7;
	}
	let finalRolls = rolls.map(d => d * hits);
	if (res.parentalBond) finalRolls = rolls.map(d => d + modify(d, 1024));

	const hp = opts.defenderHP ?? Math.floor(defender.stats.hp * defender.hpPercent / 100);
	res.rolls = finalRolls;
	res.min = finalRolls[0];
	res.max = finalRolls[15];
	res.minPct = +(100 * res.min / defender.stats.hp).toFixed(1);
	res.maxPct = +(100 * res.max / defender.stats.hp).toFixed(1);
	res.hits = hits;
	res.spread = spreadHit;
	res.crit = isCrit;
	res.type = mv.type;
	res.bp = bp;
	res.koChance = finalRolls.filter(d => d >= hp).length / 16;
	if (opts.fast) return res;
	res.nHKO = nHKO(finalRolls, hp, defender);
	res.desc = describe(attacker, defender, mv, res, field, opts);
	return res;
}

// Approximate n-hit KO: smallest n where max-roll sum >= hp, with probability of the min case.
function nHKO(rolls, hp, defender) {
	const heal = (defender.item === 'sitrusberry') ? Math.floor(defender.stats.hp / 4) : 0;
	for (let n = 1; n <= 5; n++) {
		// probability over all roll combinations, approximated by independence via DP
		let dist = new Map([[0, 1]]);
		for (let i = 0; i < n; i++) {
			const next = new Map();
			for (const [dmg, p] of dist) for (const r of rolls) {
				const k = dmg + r; next.set(k, (next.get(k) || 0) + p / 16);
			}
			dist = next;
		}
		let chance = 0;
		for (const [dmg, p] of dist) {
			// Sitrus heals once when crossing 50%; approximate by adding heal if multi-hit KO
			const need = (n > 1 && heal) ? hp + heal : hp;
			if (dmg >= need) chance += p;
		}
		if (chance > 0) return { n, chance: +chance.toFixed(3) };
	}
	return { n: 6, chance: 0 };
}

function describe(attacker, defender, mv, res, field, opts) {
	const a = attacker, d = defender;
	const spAtk = mv.category === 'Physical' ? 'atk' : 'spa';
	const spDef = mv.category === 'Physical' || ['psyshock'].includes(mv.id) ? 'def' : 'spd';
	const boost = b => b ? (b > 0 ? `+${b} ` : `${b} `) : '';
	const parts = [
		`${boost(a.boosts[spAtk])}${a.sps[spAtk] || 0} SP ${a.item ? Dex.item(a.item)?.name + ' ' : ''}${a.name}`,
		`${field.attackerSide?.helpingHand ? 'Helping Hand ' : ''}${mv.name}${res.spread ? ' (spread)' : ''}`,
		`vs. ${boost(d.boosts[spDef])}${d.sps.hp || 0} HP / ${d.sps[spDef] || 0} SP ${d.item ? Dex.item(d.item)?.name + ' ' : ''}${d.name}`,
	];
	if (field.weather) parts.push(`in ${field.weather}`);
	if (field.terrain) parts.push(`on ${field.terrain} terrain`);
	if (res.effectiveness === 0) return parts.join(' ') + ': immune';
	const ko = res.nHKO ? (res.nHKO.n === 1 ? `${(res.koChance * 100).toFixed(1)}% to OHKO` :
		`${(res.nHKO.chance * 100).toFixed(1)}% to ${res.nHKO.n}HKO`) : '';
	return `${parts.join(' ')}: ${res.min}-${res.max} (${res.minPct} - ${res.maxPct}%) -- ${ko}`;
}
