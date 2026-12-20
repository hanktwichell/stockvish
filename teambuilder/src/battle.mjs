// Doubles battle simulator for Pokémon Champions (Reg M-D).
//
// Built on the engine's damage calculator. It models the mechanics that decide
// games in this format: bring-6-pick-4 team preview, Mega Evolution (one per
// side), priority/speed ordering with dynamic speed, Trick Room and Tailwind,
// Protect/Wide Guard, Fake Out, redirection, Intimidate and its punishers,
// weather/terrain (with seeds, Psychic Terrain priority block), Armor Tail,
// Prankster, Good as Gold, pivoting, items (Sash, Sitrus, resist berries,
// Choice, Life Orb, White Herb, Rocky Helmet, ...), Champions status rules
// (1/8 full paralysis, 1–2 turn sleep, 3-turn freeze) and end-of-turn effects.
//
// It is a model, not a port of Pokémon Showdown: see docs/SIMULATOR.md for what
// is and isn't implemented.
import { Dex, toID } from './dex.mjs';
import { calcStats } from './stats.mjs';
import { calcDamage, getSpeed, isGrounded } from './damage.mjs';

// ---------------------------------------------------------------------------------
// RNG (mulberry32) so battles are reproducible from a seed.
export function makeRng(seed) {
	let a = seed >>> 0;
	const next = () => {
		a = (a + 0x6D2B79F5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	return {
		next,
		chance: (num, den) => next() * den < num,
		int: n => Math.floor(next() * n),
		pick: arr => arr[Math.floor(next() * arr.length)],
	};
}

const WEATHER_ROCKS = { sun: 'heatrock', rain: 'damprock', sand: 'smoothrock', snow: 'icyrock' };
const WEATHER_ABILITY = { drought: 'sun', drizzle: 'rain', sandstream: 'sand', snowwarning: 'snow' };
const WEATHER_MOVE = { sunnyday: 'sun', raindance: 'rain', sandstorm: 'sand', snowscape: 'snow' };
const TERRAIN_ABILITY = { grassysurge: 'grassy', electricsurge: 'electric', psychicsurge: 'psychic', mistysurge: 'misty' };
const TERRAIN_MOVE = { grassyterrain: 'grassy', electricterrain: 'electric', psychicterrain: 'psychic', mistyterrain: 'misty' };
const SEEDS = { grassyseed: ['grassy', 'def'], electricseed: ['electric', 'def'], psychicseed: ['psychic', 'spd'], mistyseed: ['misty', 'spd'] };
const INTIMIDATE_IMMUNE = new Set(['clearbody', 'innerfocus', 'oblivious', 'owntempo', 'scrappy', 'hypercutter', 'whitesmoke', 'fullmetalbody']);
const DROP_IMMUNE = new Set(['clearbody', 'whitesmoke', 'fullmetalbody']);
const SPREAD = new Set(['allAdjacentFoes', 'allAdjacent']);
// Moves that shatter Reflect, Light Screen and Aurora Veil on the target's side before hitting.
export const SCREEN_BREAKERS = new Set(['brickbreak', 'psychicfangs', 'ragingbull']);
const SINGLE_FOE = new Set(['normal', 'any', 'adjacentFoe', 'randomNormal']);
const CHARGE_MOVES = { solarbeam: 'sun', solarblade: 'sun', electroshot: 'rain', meteorbeam: null };
const SETUP_BOOST_STATS = ['atk', 'def', 'spa', 'spd', 'spe'];

// ---------------------------------------------------------------------------------
export class Mon {
	constructor(set, side, index) {
		this.set = set;
		this.side = side;
		this.index = index;
		this.baseSpeciesData = Dex.species(set.species);
		this.nature = set.nature;
		this.sps = set.sps || {};
		this.item = toID(set.item);
		this.setForm(this.baseSpeciesData, set.ability);
		this.maxhp = this.stats.hp;
		this.hp = this.maxhp;
		this.moves = set.moves.map(toID);
		this.boosts = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, accuracy: 0, evasion: 0 };
		this.status = null;
		this.statusTurns = 0;
		this.volatiles = {};
		this.abilityOn = false;
		this.fainted = false;
		this.megaSpecies = this.item ? Dex.megaFor(this.baseSpeciesData.name, this.item) : null;
		this.activeTurns = 0;
		this.protectCount = 0;
		this.lastMove = null;
		this.timesHit = 0;
		this.isActive = false;
		this.slot = -1;
	}

	setForm(species, abilityName) {
		this.species = species;
		this.name = species.name;
		this.types = [...species.types];
		this.ability = toID(abilityName || Object.values(species.abilities)[0]);
		this.stats = calcStats(species, this.sps, this.nature);
		if (this.maxhp) this.stats.hp = this.maxhp;
		this.weightkg = species.weightkg;
	}

	get hpPercent() { return 100 * this.hp / this.maxhp; }
	hasType(t) { return this.types.includes(t); }
	get alive() { return !this.fainted && this.hp > 0; }
}

// ---------------------------------------------------------------------------------
export class Battle {
	/**
	 * @param teams  [sets[6], sets[6]]
	 * @param ais    [ai, ai] objects implementing preview/chooseActions/chooseReplacement
	 */
	constructor(teams, ais, { seed = 1, maxTurns = 40, log = false } = {}) {
		this.rng = makeRng(seed);
		this.ais = ais;
		this.maxTurns = maxTurns;
		this.logging = log;
		this.lines = [];
		this.turnNum = 0;
		this.field = { weather: null, weatherTurns: 0, terrain: null, terrainTurns: 0, trickRoom: 0, trickRoomBy: null };
		this.teams = teams;
		this.sides = [0, 1].map(i => ({
			id: i, mons: [], active: [null, null], megaUsed: false, fainted: 0,
			cond: { tailwind: 0, auroraVeil: 0, reflect: 0, lightScreen: 0 },
			wideGuard: false, quickGuard: false, plannedMega: null, plan: 'normal',
		}));
		this.winner = undefined;
		this.stats = { [0]: { megaTurn: null }, [1]: { megaTurn: null } };
	}

	// Deep copy of the battle state (for lookahead search). The copy gets its own RNG
	// seed and AIs; sets/species data are shared (immutable).
	clone(seed, ais) {
		const b = Object.create(Battle.prototype);
		Object.assign(b, this);
		b.rng = makeRng(seed);
		b.ais = ais;
		b.logging = false;
		b.lines = [];
		b.field = { ...this.field };
		b.stats = { 0: { ...this.stats[0] }, 1: { ...this.stats[1] } };
		b.sides = this.sides.map(side => {
			const ns = { ...side, cond: { ...side.cond } };
			ns.mons = side.mons.map(m => {
				const c = Object.create(Mon.prototype);
				Object.assign(c, m);
				c.side = ns;
				c.boosts = { ...m.boosts };
				c.stats = { ...m.stats };
				c.types = [...m.types];
				c.volatiles = {};
				for (const [k, v] of Object.entries(m.volatiles)) c.volatiles[k] = v && typeof v === 'object' ? { ...v } : v;
				return c;
			});
			ns.active = side.active.map(m => (m ? ns.mons[side.mons.indexOf(m)] : null));
			return ns;
		});
		return b;
	}

	// The clone's counterpart of a mon from another copy of this battle.
	mirror(mon) { return mon && this.sides[mon.side.id].mons[mon.side.mons.indexOf(mon)]; }

	log(s) { if (this.logging) this.lines.push(s); }
	foeSide(side) { return this.sides[1 - side.id]; }
	actives(side) { return side.active.filter(m => m && m.alive); }
	allActive() { return [...this.actives(this.sides[0]), ...this.actives(this.sides[1])]; }
	ally(mon) { const a = mon.side.active[1 - mon.slot]; return a && a.alive ? a : null; }
	foes(mon) { return this.actives(this.foeSide(mon.side)); }
	bench(side) { return side.mons.filter(m => !m.isActive && m.alive); }
	weather() { return this.field.weather; }

	speed(mon) {
		return getSpeed(mon, { tailwind: mon.side.cond.tailwind > 0 }, { weather: this.field.weather, terrain: this.field.terrain });
	}

	calcField(attacker, defender) {
		const ds = defender.side;
		const dAlly = this.ally(defender);
		return {
			weather: this.field.weather,
			terrain: this.field.terrain,
			attackerSide: { helpingHand: !!attacker.volatiles.helpinghand },
			defenderSide: {
				auroraVeil: ds.cond.auroraVeil > 0, reflect: ds.cond.reflect > 0, lightScreen: ds.cond.lightScreen > 0,
				friendGuard: dAlly?.ability === 'friendguard',
			},
			fairyAura: this.allActive().some(m => m.ability === 'fairyaura'),
		};
	}

	// --- setup -------------------------------------------------------------------
	start() {
		for (const i of [0, 1]) {
			const pick = this.ais[i].preview(this, i);
			const side = this.sides[i];
			side.mons = pick.bring.map((ti, k) => new Mon(this.teams[i][ti], side, k));
			side.plannedMega = pick.mega ?? null;
			side.plan = pick.plan ?? 'normal';
		}
		const entering = [];
		for (const side of this.sides) {
			for (const slot of [0, 1]) {
				const mon = side.mons[slot];
				this.placeActive(side, slot, mon);
				entering.push(mon);
			}
		}
		this.log(`Leads: ${this.sides.map(s => s.active.map(m => m.name).join(' + ')).join(' vs ')}`);
		this.runEntryEffects(entering);
	}

	placeActive(side, slot, mon) {
		side.active[slot] = mon;
		mon.isActive = true;
		mon.slot = slot;
		mon.activeTurns = 0;
		mon.protectCount = 0;
		mon.volatiles = {};
		mon.lastMove = null;
		mon.boosts = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, accuracy: 0, evasion: 0 };
		if (mon.ability !== 'unburden' || mon.item) mon.abilityOn = mon.abilityOn && mon.ability === 'unburden';
		if (mon.ability === 'flashfire') mon.abilityOn = false;
	}

	runEntryEffects(mons) {
		const ordered = [...mons].sort((a, b) => this.speed(b) - this.speed(a) || this.rng.next() - 0.5);
		for (const m of ordered) if (m.alive && m.isActive) this.onEntry(m);
	}

	onEntry(mon) {
		const ab = mon.ability;
		if (WEATHER_ABILITY[ab]) this.setWeather(WEATHER_ABILITY[ab], mon);
		if (TERRAIN_ABILITY[ab]) this.setTerrain(TERRAIN_ABILITY[ab], mon);
		if (ab === 'intimidate') {
			for (const foe of this.foes(mon)) this.intimidate(mon, foe);
		}
		if (ab === 'hospitality') {
			const a = this.ally(mon);
			if (a && a.hp < a.maxhp) this.heal(a, Math.floor(a.maxhp / 4), 'Hospitality');
		}
		if (ab === 'specialorder') this.boost(mon, { spa: 1 }, mon);
		this.checkSeed(mon);
	}

	intimidate(source, foe) {
		if (foe.volatiles.substitute) return;
		if (INTIMIDATE_IMMUNE.has(foe.ability)) { this.log(`  ${foe.name} is unaffected by Intimidate`); return; }
		if (foe.ability === 'guarddog') { this.boost(foe, { atk: 1 }, foe); return; }
		this.boost(foe, { atk: -1 }, source);
		if (foe.ability === 'rattled') this.boost(foe, { spe: 1 }, foe);
		if (foe.item === 'adrenalineorb' && foe.alive) { this.consumeItem(foe); this.boost(foe, { spe: 1 }, foe); }
	}

	// --- field --------------------------------------------------------------------
	setWeather(type, source) {
		if (this.field.weather === type) return false;
		this.field.weather = type;
		this.field.weatherTurns = source?.item === WEATHER_ROCKS[type] ? 8 : 5;
		this.log(`  ${type} began (${source?.name ?? ''})`);
		return true;
	}

	setTerrain(type, source) {
		if (this.field.terrain === type) return false;
		this.field.terrain = type;
		this.field.terrainTurns = source?.item === 'terrainextender' ? 8 : 5;
		this.log(`  ${type} terrain began (${source?.name ?? ''})`);
		for (const m of this.allActive()) this.checkSeed(m);
		return true;
	}

	checkSeed(mon) {
		const seed = SEEDS[mon.item];
		if (!seed || !mon.alive || this.field.terrain !== seed[0]) return;
		this.consumeItem(mon);
		this.boost(mon, { [seed[1]]: 1 }, mon);
	}

	// --- HP / items / status -----------------------------------------------------------
	consumeItem(mon) {
		mon.item = '';
		if (mon.ability === 'unburden') mon.abilityOn = true;
	}

	heal(mon, amount, why = '') {
		if (!mon.alive || amount <= 0) return 0;
		const before = mon.hp;
		mon.hp = Math.min(mon.maxhp, mon.hp + amount);
		if (mon.hp > before) this.log(`  ${mon.name} healed ${mon.hp - before} ${why}`);
		return mon.hp - before;
	}

	damage(mon, amount, why = '') {
		if (!mon.alive || amount <= 0) return 0;
		const dealt = Math.min(mon.hp, Math.floor(amount));
		mon.hp -= dealt;
		this.log(`  ${mon.name} lost ${dealt} HP${why ? ` (${why})` : ''} → ${Math.max(0, mon.hpPercent).toFixed(0)}%`);
		this.afterDamage(mon);
		return dealt;
	}

	afterDamage(mon) {
		if (mon.hp <= 0) { this.faint(mon); return; }
		if (mon.item === 'sitrusberry' && mon.hp * 2 <= mon.maxhp) {
			this.consumeItem(mon);
			this.heal(mon, Math.floor(mon.maxhp / 4), 'Sitrus Berry');
		}
	}

	faint(mon) {
		if (mon.fainted) return;
		mon.hp = 0;
		mon.fainted = true;
		mon.side.fainted++;
		this.log(`  ${mon.name} fainted!`);
	}

	trySetStatus(target, status, source, { fromMove = null } = {}) {
		if (!target.alive || target.status) return false;
		if (target.volatiles.substitute && source !== target) return false;
		const grounded = isGrounded(target);
		if (this.field.terrain === 'misty' && grounded) return false;
		if (status === 'slp' && this.field.terrain === 'electric' && grounded) return false;
		const ab = target.ability;
		if (status === 'brn' && (target.hasType('Fire') || ['waterveil', 'waterbubble', 'thermalexchange'].includes(ab))) return false;
		if (status === 'par' && (target.hasType('Electric') || ab === 'limber')) return false;
		if ((status === 'psn' || status === 'tox') && (target.hasType('Poison') || target.hasType('Steel') || ab === 'immunity')) return false;
		if (status === 'frz' && (target.hasType('Ice') || this.field.weather === 'sun')) return false;
		if (status === 'slp' && ['insomnia', 'vitalspirit', 'sweetveil'].includes(ab)) return false;
		if (ab === 'purifyingsalt' || ab === 'comatose') return false;
		if (fromMove && fromMove.category === 'Status' && fromMove.type === 'Electric' && target.hasType('Ground')) return false;
		target.status = status;
		target.statusTurns = status === 'slp' ? this.rng.pick([2, 3, 3]) : status === 'frz' ? 3 : status === 'tox' ? 1 : 0;
		this.log(`  ${target.name} is now ${status}`);
		if (target.item === 'lumberry') { this.consumeItem(target); target.status = null; this.log(`  ${target.name}'s Lum Berry cured it`); }
		return true;
	}

	boost(target, boosts, source) {
		if (!target.alive) return;
		const fromFoe = source && source.side !== target.side;
		let dropped = false;
		for (let [stat, amt] of Object.entries(boosts)) {
			if (target.ability === 'contrary') amt = -amt;
			if (amt < 0 && fromFoe && (DROP_IMMUNE.has(target.ability) || target.volatiles.substitute)) continue;
			const before = target.boosts[stat] ?? 0;
			const after = Math.max(-6, Math.min(6, before + amt));
			if (after === before) continue;
			target.boosts[stat] = after;
			this.log(`  ${target.name} ${stat} ${after > before ? '+' : ''}${after - before} → ${after}`);
			if (after < before) dropped = true;
		}
		if (dropped && fromFoe) {
			if (target.ability === 'defiant') this.boost(target, { atk: 2 }, target);
			if (target.ability === 'competitive') this.boost(target, { spa: 2 }, target);
		}
		if (dropped && target.item === 'whiteherb') {
			for (const s of Object.keys(target.boosts)) if (target.boosts[s] < 0) target.boosts[s] = 0;
			this.consumeItem(target);
			this.log(`  ${target.name}'s White Herb restored its stats`);
		}
		// Mirror Herb: copy positive boosts gained by a foe (once)
		if (!fromFoe && Object.values(boosts).some(v => v > 0) && target.ability !== 'contrary') {
			for (const foe of this.foes(target)) {
				if (foe.item === 'mirrorherb') {
					const gained = Object.fromEntries(Object.entries(boosts).filter(([, v]) => v > 0));
					this.consumeItem(foe);
					this.log(`  ${foe.name}'s Mirror Herb copied the boosts`);
					this.boost(foe, gained, foe);
				}
			}
		}
	}

	// --- switching ----------------------------------------------------------------------
	switchOut(mon) {
		if (mon.ability === 'regenerator' && mon.alive) mon.hp = Math.min(mon.maxhp, mon.hp + Math.floor(mon.maxhp / 3));
		if (mon.status === 'tox') mon.statusTurns = 1;
		mon.isActive = false;
		mon.side.active[mon.slot] = null;
		mon.volatiles = {};
		if (mon.ability === 'flashfire') mon.abilityOn = false;
	}

	switchIn(side, slot, mon, runEntry = true) {
		const old = side.active[slot];
		if (old && old.alive) { this.log(`  Side ${side.id} withdrew ${old.name}`); this.switchOut(old); }
		this.placeActive(side, slot, mon);
		this.log(`  Side ${side.id} sent out ${mon.name}`);
		if (runEntry) this.onEntry(mon);
	}

	canSwitch(mon) {
		if (mon.hasType('Ghost') || mon.item === 'shedshell') return true;
		return !this.foes(mon).some(f => f.ability === 'shadowtag');
	}

	// --- Mega Evolution ------------------------------------------------------------------
	megaEvolve(mon) {
		const side = mon.side;
		if (side.megaUsed || !mon.megaSpecies || mon.item === '') return;
		side.megaUsed = true;
		const newAbility = Object.values(mon.megaSpecies.abilities)[0];
		mon.setForm(mon.megaSpecies, newAbility);
		this.stats[side.id].megaTurn = this.turnNum;
		this.log(`  ${mon.baseSpeciesData.name} Mega Evolved into ${mon.name}!`);
		this.onEntry(mon);
	}

	// --- turn loop -------------------------------------------------------------------------
	run() {
		this.start();
		while (this.winner === undefined) {
			this.turn();
			this.checkWin();
			if (this.winner === undefined && this.turnNum >= this.maxTurns) this.decideByHP();
		}
		return { winner: this.winner, turns: this.turnNum, log: this.lines };
	}

	checkWin() {
		const alive = this.sides.map(s => s.mons.some(m => m.alive));
		if (!alive[0] && !alive[1]) this.winner = null;
		else if (!alive[0]) this.winner = 1;
		else if (!alive[1]) this.winner = 0;
	}

	decideByHP() {
		const score = this.sides.map(s => s.mons.reduce((a, m) => a + (m.alive ? m.hp / m.maxhp : 0), 0));
		this.winner = score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1;
		this.log(`Turn limit: decided on remaining HP ${score.map(x => x.toFixed(2)).join(' vs ')}`);
	}

	turn() {
		this.turnNum++;
		this.log(`== Turn ${this.turnNum}`);
		for (const side of this.sides) side.wideGuard = side.quickGuard = false;
		for (const m of this.allActive()) {
			m.activeTurns++;
			for (const v of ['protect', 'flinch', 'followme', 'ragepowder', 'helpinghand', 'moved']) delete m.volatiles[v];
		}

		// 1. choices
		const actions = [];
		for (const side of this.sides) {
			const choices = this.ais[side.id].chooseActions(this, side.id);
			for (const c of choices) if (c && c.mon.alive && c.mon.isActive) actions.push(c);
		}
		// 2. switches
		const switches = actions.filter(a => a.kind === 'switch').sort((a, b) => this.speed(b.mon) - this.speed(a.mon));
		for (const a of switches) {
			if (!a.mon.isActive || !a.to.alive || a.to.isActive) continue;
			this.switchIn(a.mon.side, a.mon.slot, a.to);
		}
		// 3. Mega Evolution (speed order)
		const megas = actions.filter(a => a.kind === 'move' && a.mega).sort((a, b) => this.speed(b.mon) - this.speed(a.mon));
		for (const a of megas) if (a.mon.alive && a.mon.isActive) this.megaEvolve(a.mon);
		// 4. moves, ordered dynamically by priority then speed
		let queue = actions.filter(a => a.kind === 'move');
		for (const a of queue) a.mon.volatiles.queuedMove = this.resolveMoveId(a.mon, a.move);
		while (queue.length) {
			queue = queue.filter(a => a.mon.alive && a.mon.isActive);
			if (!queue.length) break;
			const tr = this.field.trickRoom > 0;
			let best = null, bestKey = null;
			for (const a of queue) {
				const pri = this.priorityOf(a.mon, this.resolveMoveId(a.mon, a.move));
				const spe = this.speed(a.mon) * (tr ? -1 : 1);
				const key = [pri, spe, this.rng.next()];
				if (!best || key[0] > bestKey[0] || (key[0] === bestKey[0] && (key[1] > bestKey[1] || (key[1] === bestKey[1] && key[2] > bestKey[2])))) {
					best = a; bestKey = key;
				}
			}
			queue = queue.filter(a => a !== best);
			this.remainingActions = queue.length;
			this.useMove(best);
			this.checkWin();
			if (this.winner !== undefined) return;
		}
		// 5. end of turn
		this.endOfTurn();
	}

	resolveMoveId(mon, moveId) {
		if (mon.volatiles.charging) return mon.volatiles.charging;
		if (mon.volatiles.encore) return mon.volatiles.encore.move;
		if (mon.volatiles.choiceLock && mon.moves.includes(mon.volatiles.choiceLock)) return mon.volatiles.choiceLock;
		return moveId;
	}

	priorityOf(mon, moveId) {
		const mv = Dex.move(moveId);
		let p = mv.priority || 0;
		if (moveId === 'grassyglide' && this.field.terrain === 'grassy' && isGrounded(mon)) p += 1;
		if (mon.ability === 'prankster' && mv.category === 'Status') p += 1;
		if (mon.ability === 'triage' && mv.flags?.heal) p += 3;
		if (mon.ability === 'galewings' && mv.type === 'Flying' && mon.hp === mon.maxhp) p += 1;
		return p;
	}

	// --- move execution -------------------------------------------------------------------
	useMove(action) {
		const mon = action.mon;
		let moveId = this.resolveMoveId(mon, action.move);
		const mv = Dex.move(moveId);
		mon.volatiles.moved = true;
		delete mon.volatiles.queuedMove;

		delete mon.volatiles.glaiverush;
		if (mon.volatiles.mustrecharge) { delete mon.volatiles.mustrecharge; this.log(`${mon.name} must recharge`); return; }
		if (mon.volatiles.flinch) { this.log(`${mon.name} flinched`); return; }
		if (mon.status === 'slp') {
			mon.statusTurns--;
			if (mon.statusTurns <= 0) { mon.status = null; this.log(`${mon.name} woke up`); }
			else { this.log(`${mon.name} is asleep`); return; }
		}
		if (mon.status === 'frz') {
			mon.statusTurns--;
			if (mv.flags?.defrost || mon.statusTurns <= 0 || this.rng.chance(1, 4)) { mon.status = null; this.log(`${mon.name} thawed`); }
			else { this.log(`${mon.name} is frozen`); return; }
		}
		if (mon.status === 'par' && this.rng.chance(1, 8)) { this.log(`${mon.name} is fully paralyzed`); return; }
		if (mv.category === 'Status' && (mon.volatiles.taunt || mon.item === 'assaultvest')) { this.log(`${mon.name} can't use ${mv.name}`); return; }
		if (mv.flags?.sound && mon.volatiles.throatchop) { this.log(`${mon.name} can't use sound moves`); return; }
		if (mon.volatiles.disabled?.move === moveId) { this.log(`${mon.name}'s ${mv.name} is disabled`); return; }

		// Charge moves
		if (moveId in CHARGE_MOVES && !mon.volatiles.charging) {
			const instant = CHARGE_MOVES[moveId] && (this.field.weather === CHARGE_MOVES[moveId] || (moveId.startsWith('solar') && mon.ability === 'megasol'));
			if (!instant) {
				if (moveId === 'electroshot' || moveId === 'meteorbeam') this.boost(mon, { spa: 1 }, mon);
				if (mon.item === 'powerherb') { this.consumeItem(mon); }
				else {
					mon.volatiles.charging = moveId;
					this.log(`${mon.name} is charging ${mv.name}`);
					return;
				}
			}
		}
		delete mon.volatiles.charging;

		this.log(`${mon.name} used ${mv.name}`);
		if (mon.item && Dex.item(mon.item)?.isChoice) mon.volatiles.choiceLock = moveId;
		if (mv.stallingMove) {
			if (this.remainingActions === 0 || !this.rng.chance(1, 3 ** mon.protectCount)) {
				this.log(`  but it failed`);
				mon.protectCount = 0;
				mon.lastMove = moveId;
				return;
			}
			mon.protectCount++;
		} else {
			mon.protectCount = 0;
		}
		mon.lastMove = moveId;

		if (moveId === 'fakeout' || moveId === 'firstimpression') {
			if (mon.activeTurns > 1) { this.log(`  but it failed`); return; }
		}

		if (mv.category === 'Status') this.runStatusMove(mon, mv, moveId, action);
		else this.runAttack(mon, mv, moveId, action);
	}

	// Which targets the move actually goes to (after redirection / retargeting).
	// Expanding Force hits both foes when its user is grounded in Psychic Terrain.
	isSpreadUse(mon, moveId) {
		return moveId === 'expandingforce' && this.field.terrain === 'psychic' && isGrounded(mon);
	}

	resolveTargets(mon, mv, moveId, action) {
		const foes = this.foes(mon);
		if (SPREAD.has(mv.target) || this.isSpreadUse(mon, moveId)) {
			const t = [...foes];
			if (mv.target === 'allAdjacent') { const a = this.ally(mon); if (a) t.push(a); }
			return t;
		}
		if (mv.target === 'adjacentAlly') { const a = this.ally(mon); return a ? [a] : []; }
		if (mv.target === 'self' || mv.target === 'adjacentAllyOrSelf') return [mon];
		if (!SINGLE_FOE.has(mv.target)) return [];
		let target = action.target ? this.sides[action.target.side].active[action.target.slot] : null;
		const targetIsFoe = target && target.side !== mon.side;
		if (!target || !target.alive) {
			if (!foes.length) return [];
			target = this.rng.pick(foes);
		}
		// Redirection (only for moves aimed at foes)
		if (target.side !== mon.side || !targetIsFoe) {
			const redirectors = this.foes(mon).filter(f => f.volatiles.followme || (f.volatiles.ragepowder && !mon.hasType('Grass')));
			if (redirectors.length && !['stalwart', 'propellertail'].includes(mon.ability) && moveId !== 'snipeshot') {
				target = redirectors[0];
			} else {
				const type = this.moveType(mon, mv);
				const rodAbility = type === 'Electric' ? 'lightningrod' : type === 'Water' ? 'stormdrain' : null;
				if (rodAbility && target.ability !== rodAbility) {
					const rod = [...foes, this.ally(mon)].find(m => m && m.alive && m !== mon && m.ability === rodAbility);
					if (rod) target = rod;
				}
			}
		}
		return [target];
	}

	moveType(mon, mv) {
		if (mon.ability === 'liquidvoice' && mv.flags?.sound) return 'Water';
		const ate = { aerilate: 'Flying', pixilate: 'Fairy', refrigerate: 'Ice', galvanize: 'Electric', dragonize: 'Dragon' }[mon.ability];
		if (ate && mv.type === 'Normal') return ate;
		if (toID(mv.name) === 'weatherball' && this.field.weather) return { sun: 'Fire', rain: 'Water', sand: 'Rock', snow: 'Ice' }[this.field.weather];
		return mv.type;
	}

	// Priority / Prankster / Psychic Terrain / Armor Tail / Protect / Wide Guard checks.
	blocked(mon, target, mv, moveId) {
		if (target === mon) return false;
		const pri = this.priorityOf(mon, moveId);
		const isFoe = target.side !== mon.side;
		// Feint lifts Protect and the side guards before it hits.
		if (mv.breaksProtect && isFoe) {
			if (target.volatiles.protect) { delete target.volatiles.protect; this.log(`  ${target.name} fell for the feint`); }
			target.side.wideGuard = target.side.quickGuard = false;
		}
		if (pri > 0 && isFoe) {
			if (this.field.terrain === 'psychic' && isGrounded(target)) { this.log(`  ${target.name} is protected by Psychic Terrain`); return true; }
			if (this.actives(target.side).some(m => ['armortail', 'queenlymajesty', 'dazzling'].includes(m.ability))) { this.log(`  blocked by Armor Tail`); return true; }
			if (target.side.quickGuard && mv.flags?.protect) { this.log(`  Quick Guard protected ${target.name}`); return true; }
		}
		if (isFoe && mv.category === 'Status' && mon.ability === 'prankster' && target.hasType('Dark') && mv.target !== 'allySide') return true;
		if (isFoe && mv.category === 'Status' && target.ability === 'goodasgold') { this.log(`  ${target.name}'s Good as Gold blocks it`); return true; }
		if (target.volatiles.protect && mv.flags?.protect && isFoe) { this.log(`  ${target.name} protected itself`); return true; }
		if (isFoe && (SPREAD.has(mv.target) || this.isSpreadUse(mon, moveId)) && target.side.wideGuard && mv.flags?.protect) { this.log(`  Wide Guard protected ${target.name}`); return true; }
		return false;
	}

	accuracyHit(mon, target, mv, moveId) {
		if (mv.accuracy === true) return true;
		if (mon.ability === 'noguard' || target.ability === 'noguard' || target.volatiles.glaiverush) return true;
		const w = this.field.weather;
		if (moveId === 'blizzard' && w === 'snow') return true;
		if (['thunder', 'hurricane'].includes(moveId)) {
			if (w === 'rain') return true;
			if (w === 'sun') return this.rng.chance(50, 100);
		}
		let acc = mv.accuracy;
		if (mon.item === 'widelens') acc = acc * 1.1;
		if (mon.ability === 'compoundeyes') acc = acc * 1.3;
		if (mon.ability === 'hustle' && mv.category === 'Physical') acc *= 0.8;
		return this.rng.next() * 100 < acc;
	}

	runAttack(mon, mv, moveId, action) {
		// Sucker Punch: target must be about to use a damaging move
		let targets = this.resolveTargets(mon, mv, moveId, action);
		if (moveId === 'suckerpunch' || moveId === 'thunderclap') {
			const t = targets[0];
			const q = t && t.volatiles.queuedMove && Dex.move(t.volatiles.queuedMove);
			if (!t || t.volatiles.moved || !q || q.category === 'Status') { this.log(`  but it failed`); return; }
		}
		const spreadHit = targets.length > 1;
		let totalDealt = 0, anyHit = false;
		const hitTargets = [];
		for (const target of targets) {
			if (!target.alive) continue;
			if (this.blocked(mon, target, mv, moveId)) continue;
			if (!this.accuracyHit(mon, target, mv, moveId)) { this.log(`  missed ${target.name}`); continue; }
			const dealt = this.hit(mon, target, mv, moveId, spreadHit);
			if (dealt === null) continue;
			anyHit = true;
			totalDealt += dealt;
			hitTargets.push(target);
		}
		if (!anyHit) return;
		// self effects
		if (mv.flags?.recharge) mon.volatiles.mustrecharge = true;
		if (moveId === 'glaiverush') mon.volatiles.glaiverush = true; // takes double damage and can't dodge until it moves again
		if (mv.recoil && totalDealt && mon.ability !== 'rockhead') this.damage(mon, Math.max(1, Math.round(totalDealt * mv.recoil[0] / mv.recoil[1])), 'recoil');
		if (mv.drain && totalDealt) this.heal(mon, Math.max(1, Math.round(totalDealt * mv.drain[0] / mv.drain[1])), 'drain');
		if (mon.item === 'lifeorb' && totalDealt && mon.ability !== 'sheerforce') this.damage(mon, Math.floor(mon.maxhp / 10), 'Life Orb');
		if (mv.self?.boosts && mon.alive) this.boost(mon, mv.self.boosts, mon);
		if (mv.selfSwitch && mon.alive && this.bench(mon.side).length) this.pivot(mon);
	}

	// Returns damage dealt, or null if it had no effect.
	hit(mon, target, mv, moveId, spreadHit) {
		// Fixed-damage moves
		if (mv.damage === 'level') {
			const type = this.moveType(mon, mv);
			if (Dex.effectiveness(type, target.types) === 0) return null;
			return this.applyHit(mon, target, mv, moveId, 50, 1);
		}
		// Brick Break & co. remove the target side's screens first (unless the target is immune to the move's type).
		if (SCREEN_BREAKERS.has(moveId) && target.side !== mon.side && Dex.effectiveness(this.moveType(mon, mv), target.types) !== 0) {
			const c = target.side.cond;
			if (c.auroraVeil || c.reflect || c.lightScreen) { c.auroraVeil = c.reflect = c.lightScreen = 0; this.log(`  ${mon.name} shattered the screens`); }
		}
		const critStage = (mv.critRatio || 1) - 1 + (mon.item === 'scopelens' ? 1 : 0) + (mon.ability === 'superluck' ? 1 : 0);
		const crit = [1 / 24, 1 / 8, 1 / 2, 1][Math.min(3, critStage)] > this.rng.next();
		const res = calcDamage(mon, target, moveId, this.calcField(mon, target), {
			fast: true, spreadHit, crit, faintedAllies: mon.side.fainted, timesHit: mon.timesHit,
		});
		if (res.effectiveness === 0) {
			this.onAbsorb(target, res, mon);
			this.log(`  it doesn't affect ${target.name}`);
			return null;
		}
		let dmg = res.rolls[this.rng.int(16)];
		if (res.berry) { this.log(`  ${target.name}'s berry weakened the hit`); this.consumeItem(target); }
		if (crit) this.log(`  critical hit!`);
		return this.applyHit(mon, target, mv, moveId, dmg, res.effectiveness, res.hits || 1);
	}

	applyHit(mon, target, mv, moveId, dmg, eff, hits = 1) {
		// Substitute
		if (target.volatiles.substitute && !mv.flags?.sound && mon.ability !== 'infiltrator') {
			target.volatiles.substitute -= dmg;
			this.log(`  the substitute took the hit`);
			if (target.volatiles.substitute <= 0) { delete target.volatiles.substitute; this.log(`  ${target.name}'s substitute broke`); }
			return 0;
		}
		// Focus Sash / Sturdy
		if (dmg >= target.hp && target.hp === target.maxhp && hits === 1) {
			if (target.item === 'focussash') { dmg = target.hp - 1; this.consumeItem(target); this.log(`  ${target.name} hung on with Focus Sash`); }
			else if (target.ability === 'sturdy') { dmg = target.hp - 1; this.log(`  ${target.name} endured with Sturdy`); }
		}
		const dealt = Math.min(target.hp, dmg);
		target.hp -= dealt;
		target.timesHit++;
		this.log(`  ${target.name} took ${dealt} (${(100 * dealt / target.maxhp).toFixed(0)}%) → ${Math.max(0, target.hpPercent).toFixed(0)}%${eff > 1 ? ' super effective' : eff < 1 ? ' resisted' : ''}`);
		const type = this.moveType(mon, mv);
		const contact = mv.flags?.contact && mon.ability !== 'longreach';
		if (target.hp <= 0) this.faint(target);
		// on-hit reactions of the target
		if (target.alive) {
			if (eff > 1 && target.item === 'weaknesspolicy') { this.consumeItem(target); this.boost(target, { atk: 2, spa: 2 }, target); }
			if (target.ability === 'stamina') this.boost(target, { def: 1 }, target);
			if (target.ability === 'watercompaction' && type === 'Water') this.boost(target, { def: 2 }, target);
			if (target.ability === 'thermalexchange' && type === 'Fire') this.boost(target, { atk: 1 }, target);
			if (target.ability === 'justified' && type === 'Dark') this.boost(target, { atk: 1 }, target);
			if (target.ability === 'berserk' && (target.hp + dealt) * 2 > target.maxhp && target.hp * 2 <= target.maxhp) this.boost(target, { spa: 1 }, target);
			if (target.ability === 'cursedbody' && this.rng.chance(3, 10) && mon.alive) { mon.volatiles.disabled = { move: moveId, turns: 4 }; }
			this.afterDamage(target);
		}
		if (contact && mon.alive) {
			if (['roughskin', 'ironbarbs'].includes(target.ability)) this.damage(mon, Math.floor(mon.maxhp / 8), 'Rough Skin');
			if (target.item === 'rockyhelmet') this.damage(mon, Math.floor(mon.maxhp / 6), 'Rocky Helmet');
			if (target.ability === 'flamebody' && this.rng.chance(3, 10)) this.trySetStatus(mon, 'brn', target);
			if (target.ability === 'static' && this.rng.chance(3, 10)) this.trySetStatus(mon, 'par', target);
			if (target.ability === 'spicyspray') this.trySetStatus(mon, 'brn', target);
			if (mon.ability === 'poisontouch' && target.alive && this.rng.chance(3, 10)) this.trySetStatus(target, 'psn', mon);
		}
		if (moveId === 'knockoff' && target.alive && target.item && !Dex.item(target.item)?.megaStone && target.ability !== 'stickyhold') {
			this.log(`  ${target.name} lost its ${target.item}`);
			this.consumeItem(target);
		}
		if (moveId === 'throatchop' && target.alive) target.volatiles.throatchop = 2;
		if (['magmastorm', 'firespin', 'whirlpool', 'sandtomb', 'infestation', 'bind', 'wrap'].includes(moveId) && target.alive) {
			target.volatiles.partiallytrapped = target.volatiles.partiallytrapped || 4;
		}
		// secondary effects
		if (target.alive && mon.ability !== 'sheerforce' && target.ability !== 'shielddust') {
			const secs = mv.secondaries || (mv.secondary ? [mv.secondary] : []);
			for (const sec of secs) {
				let chance = sec.chance ?? 100;
				if (mon.ability === 'serenegrace') chance *= 2;
				if (!this.rng.chance(chance, 100)) continue;
				if (moveId === 'direclaw') this.trySetStatus(target, this.rng.pick(['psn', 'par', 'slp']), mon);
				if (sec.status) this.trySetStatus(target, sec.status, mon);
				if (sec.volatileStatus === 'flinch' && !target.volatiles.moved && target.ability !== 'innerfocus') target.volatiles.flinch = true;
				if (sec.boosts) this.boost(target, sec.boosts, mon);
				if (sec.self?.boosts && mon.alive) this.boost(mon, sec.self.boosts, mon);
			}
		}
		return dealt;
	}

	onAbsorb(target, res, source) {
		const ab = res.immuneAbility;
		if (!ab) return;
		if (ab === 'flashfire') target.abilityOn = true;
		if (ab === 'lightningrod' || ab === 'stormdrain') this.boost(target, { spa: 1 }, target);
		if (ab === 'sapsipper') this.boost(target, { atk: 1 }, target);
		if (ab === 'motordrive') this.boost(target, { spe: 1 }, target);
		if (ab === 'wellbakedbody') this.boost(target, { def: 2 }, target);
		if (['voltabsorb', 'waterabsorb', 'dryskin', 'eartheater'].includes(ab)) this.heal(target, Math.floor(target.maxhp / 4), ab);
	}

	pivot(mon) {
		const side = mon.side;
		const choice = this.ais[side.id].chooseReplacement(this, side.id, mon.slot, { pivot: mon });
		if (!choice) return;
		this.switchIn(side, mon.slot, choice);
	}

	runStatusMove(mon, mv, moveId, action) {
		const side = mon.side;
		const ally = this.ally(mon);
		// Side / field moves
		if (mv.sideCondition) {
			const c = mv.sideCondition;
			if (c === 'tailwind') { if (side.cond.tailwind) return this.log('  but it failed'); side.cond.tailwind = 4; this.log('  Tailwind blew!'); }
			else if (c === 'auroraveil') {
				if (this.field.weather !== 'snow' || side.cond.auroraVeil) return this.log('  but it failed');
				side.cond.auroraVeil = mon.item === 'lightclay' ? 8 : 5;
			} else if (c === 'reflect' || c === 'lightscreen') {
				const k = c === 'reflect' ? 'reflect' : 'lightScreen';
				if (side.cond[k]) return this.log('  but it failed');
				side.cond[k] = mon.item === 'lightclay' ? 8 : 5;
			} else if (c === 'wideguard') { side.wideGuard = true; } else if (c === 'quickguard') { side.quickGuard = true; }
			return;
		}
		if (mv.pseudoWeather === 'trickroom') {
			this.field.trickRoom = this.field.trickRoom ? 0 : 5;
			this.field.trickRoomBy = this.field.trickRoom ? mon.side.id : null;
			this.log(`  Trick Room ${this.field.trickRoom ? 'twisted the dimensions' : 'ended'}`);
			return;
		}
		if (mv.weather && WEATHER_MOVE[moveId]) { this.setWeather(WEATHER_MOVE[moveId], mon); return; }
		if (mv.terrain && TERRAIN_MOVE[moveId]) { this.setTerrain(TERRAIN_MOVE[moveId], mon); return; }

		switch (moveId) {
		case 'protect': case 'detect': case 'spikyshield': case 'kingsshield': case 'banefulbunker': case 'silktrap': case 'burningbulwark':
			mon.volatiles.protect = true; return;
		case 'followme': case 'ragepowder':
			mon.volatiles[moveId] = true; return;
		case 'helpinghand':
			if (ally) ally.volatiles.helpinghand = true; return;
		case 'perishsong': {
			// Every Pokémon on the field without a count gets one (Soundproof is immune): it faints
			// at the end of the third turn after this one unless it switches out first.
			let any = false;
			for (const m of this.allActive()) {
				if (m.volatiles.perish || m.ability === 'soundproof') continue;
				m.volatiles.perish = 4; any = true;
			}
			if (!any) this.log('  but it failed');
			return;
		}
		case 'clangoroussoul':
			// +1 to every stat for a third of max HP; fails at or below a third.
			if (mon.hp <= Math.floor(mon.maxhp / 3)) return this.log('  but it failed');
			this.damage(mon, Math.floor(mon.maxhp / 3), 'Clangorous Soul');
			this.boost(mon, mv.boosts, mon); return;
		case 'haze':
			for (const m of this.allActive()) for (const s of Object.keys(m.boosts)) m.boosts[s] = 0;
			this.log('  all stat changes were eliminated'); return;
		case 'substitute':
			if (mon.volatiles.substitute || mon.hp <= mon.maxhp / 4) return this.log('  but it failed');
			this.damage(mon, Math.floor(mon.maxhp / 4), 'Substitute');
			mon.volatiles.substitute = Math.floor(mon.maxhp / 4); return;
		case 'lifedew':
			for (const m of [mon, ally].filter(Boolean)) this.heal(m, Math.floor(m.maxhp / 4), 'Life Dew');
			return;
		case 'strengthsap': {
			const t = this.resolveTargets(mon, mv, moveId, action)[0];
			if (!t || this.blocked(mon, t, mv, moveId)) return;
			const atk = Math.floor(t.stats.atk * ([2, 2, 2, 2, 2, 2, 2, 3, 4, 5, 6, 7, 8][t.boosts.atk + 6] / [8, 7, 6, 5, 4, 3, 2, 2, 2, 2, 2, 2, 2][t.boosts.atk + 6]));
			this.boost(t, { atk: -1 }, mon);
			this.heal(mon, atk, 'Strength Sap'); return;
		}
		case 'encore': {
			const t = this.resolveTargets(mon, mv, moveId, action)[0];
			if (!t || this.blocked(mon, t, mv, moveId) || !t.lastMove || t.volatiles.encore || ['encore', 'struggle'].includes(t.lastMove)) return this.log('  but it failed');
			if (t.ability === 'aromaveil') return;
			t.volatiles.encore = { move: t.lastMove, turns: 3 };
			this.log(`  ${t.name} must use ${t.lastMove}`); return;
		}
		case 'taunt': {
			const t = this.resolveTargets(mon, mv, moveId, action)[0];
			if (!t || this.blocked(mon, t, mv, moveId)) return;
			t.volatiles.taunt = 3; return;
		}
		case 'trick': case 'switcheroo': {
			const t = this.resolveTargets(mon, mv, moveId, action)[0];
			if (!t || this.blocked(mon, t, mv, moveId)) return;
			if (Dex.item(t.item)?.megaStone || Dex.item(mon.item)?.megaStone || t.ability === 'stickyhold') return this.log('  but it failed');
			[t.item, mon.item] = [mon.item, t.item];
			delete mon.volatiles.choiceLock; delete t.volatiles.choiceLock;
			if (!mon.item && mon.ability === 'unburden') mon.abilityOn = true;
			if (!t.item && t.ability === 'unburden') t.abilityOn = true;
			this.log(`  ${mon.name} and ${t.name} swapped items`); return;
		}
		case 'partingshot': {
			const t = this.resolveTargets(mon, mv, moveId, action)[0];
			if (t && !this.blocked(mon, t, mv, moveId)) this.boost(t, { atk: -1, spa: -1 }, mon);
			if (this.bench(side).length) this.pivot(mon);
			return;
		}
		}
		// Healing self
		if (mv.heal && mv.target === 'self') { this.heal(mon, Math.round(mon.maxhp * mv.heal[0] / mv.heal[1]), mv.name); return; }
		if (mv.heal && SINGLE_FOE.has(mv.target) === false && mv.target === 'any' && action.target) {
			const t = this.sides[action.target.side].active[action.target.slot];
			if (t) this.heal(t, Math.round(t.maxhp * mv.heal[0] / mv.heal[1]), mv.name);
			return;
		}
		// Boosting moves
		if (mv.boosts && mv.target === 'self') { this.boost(mon, mv.boosts, mon); return; }
		if (mv.boosts && mv.target === 'adjacentAllyOrSelf') { this.boost(mon, mv.boosts, mon); return; }
		// Moves aimed at foes (status / stat drops)
		const targets = this.resolveTargets(mon, mv, moveId, action);
		for (const t of targets) {
			if (!t.alive || this.blocked(mon, t, mv, moveId)) continue;
			if (!this.accuracyHit(mon, t, mv, moveId)) { this.log(`  missed ${t.name}`); continue; }
			if (moveId === 'yawn') {
				// Drowsy: falls asleep at the end of the next turn unless it switches out first.
				if (t.status || t.volatiles.yawn) { this.log('  but it failed'); continue; }
				t.volatiles.yawn = 2; this.log(`  ${t.name} grew drowsy`); continue;
			}
			if (mv.status) {
				const type = this.moveType(mon, mv);
				if (Dex.effectiveness(type, t.types) === 0 && !['toxic'].includes(moveId)) { this.log(`  it doesn't affect ${t.name}`); continue; }
				if (type === 'Fire' && t.ability === 'flashfire') { t.abilityOn = true; continue; }
				this.trySetStatus(t, mv.status, mon, { fromMove: mv });
			}
			if (mv.boosts) this.boost(t, mv.boosts, mon);
		}
	}

	// --- end of turn ------------------------------------------------------------------------
	endOfTurn() {
		const f = this.field;
		const order = this.allActive().sort((a, b) => this.speed(b) - this.speed(a));
		for (const m of order) {
			if (!m.alive) continue;
			if (f.weather === 'sand' && !m.hasType('Rock') && !m.hasType('Ground') && !m.hasType('Steel') &&
				!['sandveil', 'sandrush', 'sandforce', 'overcoat', 'magicguard'].includes(m.ability)) {
				this.damage(m, Math.floor(m.maxhp / 16), 'sandstorm');
			}
		}
		for (const m of order) {
			if (!m.alive) continue;
			if (f.terrain === 'grassy' && isGrounded(m)) this.heal(m, Math.floor(m.maxhp / 16), 'Grassy Terrain');
			if (m.item === 'leftovers') this.heal(m, Math.floor(m.maxhp / 16), 'Leftovers');
			if (m.ability === 'raindish' && f.weather === 'rain') this.heal(m, Math.floor(m.maxhp / 16), 'Rain Dish');
			if (m.ability === 'icebody' && f.weather === 'snow') this.heal(m, Math.floor(m.maxhp / 16), 'Ice Body');
		}
		for (const m of order) {
			if (!m.alive || m.ability === 'magicguard') continue;
			if (m.status === 'brn') this.damage(m, Math.floor(m.maxhp / 16), 'burn');
			if (m.status === 'psn' && m.ability !== 'poisonheal') this.damage(m, Math.floor(m.maxhp / 8), 'poison');
			if (m.status === 'tox' && m.ability !== 'poisonheal') { this.damage(m, Math.floor(m.maxhp * m.statusTurns / 16), 'toxic'); m.statusTurns++; }
			if (m.volatiles.partiallytrapped && m.alive) {
				this.damage(m, Math.floor(m.maxhp / 8), 'trap');
				if (--m.volatiles.partiallytrapped <= 0) delete m.volatiles.partiallytrapped;
			}
			if (m.item === 'flameorb' && !m.status) this.trySetStatus(m, 'brn', m);
			if (m.item === 'toxicorb' && !m.status) this.trySetStatus(m, 'tox', m);
		}
		for (const m of order) {
			if (!m.alive || !m.volatiles.yawn) continue;
			if (--m.volatiles.yawn <= 0) { delete m.volatiles.yawn; this.trySetStatus(m, 'slp', m); }
		}
		// Perish Song counts
		for (const m of order) {
			if (!m.alive || !m.volatiles.perish) continue;
			m.volatiles.perish--;
			this.log(`  ${m.name}'s perish count fell to ${m.volatiles.perish}`);
			if (m.volatiles.perish <= 0) this.damage(m, m.hp, 'Perish Song');
		}
		// durations
		if (f.weather && --f.weatherTurns <= 0) { this.log(`  ${f.weather} ended`); f.weather = null; }
		if (f.terrain && --f.terrainTurns <= 0) { this.log(`  ${f.terrain} terrain ended`); f.terrain = null; }
		if (f.trickRoom && --f.trickRoom <= 0) { f.trickRoom = 0; this.log('  Trick Room ended'); }
		for (const side of this.sides) {
			for (const k of Object.keys(side.cond)) if (side.cond[k] > 0) side.cond[k]--;
		}
		for (const m of this.allActive()) {
			if (m.volatiles.encore && --m.volatiles.encore.turns <= 0) delete m.volatiles.encore;
			if (m.volatiles.throatchop && --m.volatiles.throatchop <= 0) delete m.volatiles.throatchop;
			if (m.volatiles.disabled && --m.volatiles.disabled.turns <= 0) delete m.volatiles.disabled;
			if (m.volatiles.taunt && --m.volatiles.taunt <= 0) delete m.volatiles.taunt;
		}
		this.checkWin();
		if (this.winner !== undefined) return;
		// replacements for fainted actives
		const entering = [];
		for (const side of this.sides) {
			for (const slot of [0, 1]) {
				const cur = side.active[slot];
				if (cur && cur.alive) continue;
				if (cur) { cur.isActive = false; side.active[slot] = null; }
				if (!this.bench(side).length) continue;
				const pick = this.ais[side.id].chooseReplacement(this, side.id, slot, {});
				if (pick) { this.switchIn(side, slot, pick, false); entering.push(pick); }
			}
		}
		this.runEntryEffects(entering);
	}
}
