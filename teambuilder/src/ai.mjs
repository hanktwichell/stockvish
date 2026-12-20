// Heuristic doubles AI, plus a pool of play styles built from it (PILOTS, below).
// Tournaments pilot both sides with the same pool, so differences in results come from
// the teams, not the pilot, and a team that only works for one way of playing shows it.
//
// Each turn it scores every (move, target) / switch option for both active
// Pokémon using damage calcs (expected damage, KO chances, who moves first,
// incoming threat) plus support-move heuristics (Fake Out, Protect, Tailwind,
// Trick Room, redirection, setup, Encore, ...), then picks the best pair of
// actions with an overkill penalty. A small exploration rate adds variety.
//
// Trick Room: team preview builds a separate Trick Room plan (setter + Pokémon that
// are good when the slow side moves first) and uses it when it scores clearly better.
// A side on that plan leads its setter, covers it with Fake Out / Follow Me, sets the
// room and never cancels its own; opponents focus an unset setter. SearchAI looks two
// turns ahead whenever Trick Room is at stake.
import { Dex, toID } from './dex.mjs';
import { makePokemon, calcDamage, isGrounded } from './damage.mjs';
import { SCREEN_BREAKERS } from './battle.mjs';

const SETUP = new Set(['calmmind', 'nastyplot', 'swordsdance', 'dragondance', 'bulkup', 'irondefense', 'coil', 'quiverdance', 'shellsmash', 'agility', 'clangoroussoul']);
const PROTECT = new Set(['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark']);
const SPREAD = new Set(['allAdjacentFoes', 'allAdjacent']);
const PIVOT = new Set(['uturn', 'flipturn', 'voltswitch', 'partingshot']);
const SPEED_CONTROL_ATTACKS = new Set(['icywind', 'electroweb', 'bulldoze', 'rocktomb']);
const WEATHER_OF = { drought: 'sun', drizzle: 'rain', sandstream: 'sand', snowwarning: 'snow' };
const WEATHER_MOVES = { sunnyday: 'sun', raindance: 'rain', sandstorm: 'sand', snowscape: 'snow' };
const TERRAIN_OF = { grassysurge: 'grassy', electricsurge: 'electric', psychicsurge: 'psychic', mistysurge: 'misty' };
const TERRAIN_MOVES = { grassyterrain: 'grassy', electricterrain: 'electric', psychicterrain: 'psychic', mistyterrain: 'misty' };

const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const TR_TURN_VALUE = 0.5; // position value of one turn of Trick Room fully in our favour

export class HeuristicAI {
	constructor({ epsilon = 0.08, previewNoise = 6, style = {} } = {}) {
		this.epsilon = epsilon;
		this.previewNoise = previewNoise;
		// Play-style knobs (1 / 0 = the plain heuristic):
		//   attack, protect, support, setup: multipliers on the scores of damaging moves,
		//     Protect-type moves, other status moves, and stat-boosting moves;
		//   switchBias: added to every switch score (negative = stays in);
		//   focus: bonus share for both actives hitting the same single target;
		//   temperature: > 0 samples among the best pairs (softmax over score / temperature)
		//     instead of always taking the best.
		this.style = { attack: 1, protect: 1, support: 1, setup: 1, switchBias: 0, focus: 0, temperature: 0, ...style };
	}

	// ----------------------------------------------------------------------------------
	// Team preview: bring 4, pick leads, plan which Mega to use, and choose a game
	// plan. Teams with a Trick Room setter get two candidate plans: the normal one and
	// a Trick Room plan valued with the speed order reversed (slow Pokémon move
	// first). The higher-scoring plan is used, and the battle AI plays to it.
	preview(battle, sideIdx) {
		// A prepared pick (see prep.mjs): one choice, or a mixed strategy to sample from.
		if (this.prepared) {
			const cs = [].concat(this.prepared);
			let r = battle.rng.next() * cs.reduce((s, c) => s + (c.w ?? 1), 0), c = cs[cs.length - 1];
			for (const x of cs) if ((r -= x.w ?? 1) <= 0) { c = x; break; }
			return { bring: c.bring, mega: c.mega == null ? null : battle.teams[sideIdx][c.mega], plan: c.plan ?? 'normal' };
		}
		const rng = battle.rng;
		const ours = battle.teams[sideIdx], theirs = battle.teams[1 - sideIdx];
		const asMega = (s, mega) => makePokemon({ ...s, mega: mega && !!Dex.item(s.item)?.megaStone });
		const megaIdx = ours.map((s, i) => i).filter(i => Dex.item(ours[i].item)?.megaStone);
		// The weather / terrain this team can set (abilities of any form, incl. Megas, or moves).
		const forms = ours.map(s => [asMega(s, false), ...(Dex.item(s.item)?.megaStone ? [asMega(s, true)] : [])]);
		const setterOf = kind => {
			for (let i = 0; i < ours.length; i++) for (const f of forms[i]) {
				const w = (kind === 'w' ? WEATHER_OF : TERRAIN_OF)[f.ability];
				if (w) return { w, i };
			}
			for (let i = 0; i < ours.length; i++) for (const m of ours[i].moves.map(toID)) {
				const w = (kind === 'w' ? WEATHER_MOVES : TERRAIN_MOVES)[m];
				if (w) return { w, i, move: true };
			}
			return null;
		};
		const wSet = setterOf('w'), tSet = setterOf('t');
		const field = { weather: wSet?.w ?? null, terrain: tSet?.w ?? null };
		const plain = {};
		// Fraction of (our mon, their mon) speed pairs that Tailwind flips in our favour.
		const spe = sets => sets.map(st => Math.max(asMega(st, false).stats.spe, asMega(st, true).stats.spe));
		const os = spe(ours), ts = spe(theirs);
		let flips = 0;
		for (const a of os) for (const b of ts) if (a <= b && 2 * a > b) flips++;
		const twPairs = flips / (os.length * ts.length);
		const foes = theirs.map(s => asMega(s, true));
		const isSetter = i => ours[i].moves.map(toID).includes('trickroom');
		// Value of one Pokémon against the opposing six. Who moves first matters: a hit
		// that lands first is worth more, and one taken first hurts more.
		const value = (mon, set, fld, tr) => {
			let v = 0;
			for (const f of foes) {
				const off = Math.min(bestExpected(mon, f, fld).pct, 100);
				const def = Math.min(bestExpected(f, mon, fld).pct, 100);
				const d = mon.stats.spe - f.stats.spe;
				const first = d === 0 ? 0.5 : (d > 0) !== tr ? 1 : 0;
				v += off * (0.7 + 0.3 * first) - 0.8 * def * (1 - 0.3 * first);
			}
			v /= foes.length;
			const mv = set.moves.map(toID);
			if (mv.includes('fakeout')) v += 12;
			if (mv.includes('tailwind')) v += tr ? 0 : 6 + 60 * twPairs;
			if (mv.includes('followme') || mv.includes('ragepowder')) v += tr ? 20 : 14;
			if (mv.includes('helpinghand')) v += 3;
			if (mv.includes('auroraveil') && field.weather === 'snow') v += 18;
			if (mv.includes('wideguard')) v += 4;
			if (toID(set.ability) === 'intimidate') v += foes.some(f => ['defiant', 'competitive'].includes(f.ability)) ? 2 : 8;
			if (tr && mv.includes('trickroom')) v += 30;
			return v;
		};
		const fieldGain = ours.reduce((a, s) => a + value(asMega(s, true), s, field, false) - value(asMega(s, true), s, plain, false), 0);
		const noise = ours.map(() => (rng.next() * 2 - 1) * this.previewNoise);

		const makePlan = tr => {
			let planned = null, plannedVal = -Infinity;
			// forceMega (used by matchup preparation) fixes which Mega the plan is built around.
			for (const i of this.forceMega != null && megaIdx.includes(this.forceMega) ? [this.forceMega] : megaIdx) {
				const v = value(asMega(ours[i], true), ours[i], field, tr) + 10;
				if (v > plannedVal) { plannedVal = v; planned = i; }
			}
			const vals = ours.map((s, i) => (i === planned ? plannedVal : value(asMega(s, false), s, field, tr)) + noise[i]);
			for (const st of [wSet, tSet]) if (st && !st.move) vals[st.i] += Math.max(0, fieldGain / 3);
			const order = ours.map((s, i) => i).sort((a, b) => vals[b] - vals[a]);
			let bring = order.slice(0, 4);
			if (planned !== null && !bring.includes(planned)) bring[3] = planned;
			if (tr && !bring.some(isSetter)) {
				const best = order.find(isSetter);
				const drop = [...bring].reverse().find(i => i !== planned);
				bring[bring.indexOf(drop)] = best;
			}
			const leadScore = i => {
				const st = ours[i], mv = st.moves.map(toID), ab = toID(st.ability);
				let v = vals[i];
				if (mv.includes('fakeout')) v += 15;
				if (!tr && mv.includes('tailwind')) v += 12;
				if (tr && isSetter(i)) v += 60;
				if (wSet?.i === i || tSet?.i === i) v += 12;
				if (ab === 'intimidate') v += 5;
				if (/seed$/.test(toID(st.item))) v += 8;
				if (mv.includes('followme') || mv.includes('ragepowder')) v += tr ? 18 : 8;
				return v + rng.next() * 4;
			};
			const leads = [...bring].sort((a, b) => leadScore(b) - leadScore(a)).slice(0, 2);
			bring = [...leads, ...bring.filter(i => !leads.includes(i))];
			const score = bring.reduce((a, i) => a + vals[i], 0);
			return { bring, mega: planned !== null && bring.includes(planned) ? ours[planned] : null, plan: tr ? 'tr' : 'normal', score };
		};
		const normal = makePlan(false);
		if (!ours.some((s, i) => isSetter(i))) return normal;
		const trPlan = makePlan(true);
		// Trick Room costs a turn to set and can be stopped, so it must clearly win.
		return trPlan.score > normal.score + 15 ? trPlan : normal;
	}

	// ----------------------------------------------------------------------------------
	// All joint actions for this side's actives, best first (heuristic score).
	rankPairs(battle, sideIdx) {
		const side = battle.sides[sideIdx];
		const mons = [0, 1].map(s => side.active[s]).map(m => (m && m.alive ? m : null));
		const ctx = this.context(battle, side);
		const opts = mons.map(m => (m ? this.options(battle, side, m, ctx) : []));
		const top = opts.map(o => o.sort((a, b) => b.score - a.score).slice(0, 6));
		let pairs = [];
		if (!mons[0] || !mons[1]) {
			const i = mons[0] ? 0 : 1;
			if (!mons[i]) return [];
			pairs = top[i].map(o => ({ acts: i === 0 ? [o, null] : [null, o], score: o.score }));
		} else {
			for (const a of top[0]) for (const b of top[1]) {
				if (a.kind === 'switch' && b.kind === 'switch' && a.to === b.to) continue;
				pairs.push({ acts: [a, b], score: a.score + b.score + this.synergy(a, b, ctx) + this.synergy(b, a, ctx) });
			}
		}
		pairs.sort((x, y) => y.score - x.score);
		return pairs.map(p => ({ ...p, acts: this.finalize(battle, side, mons, p.acts) }));
	}

	// Attach the acting mon and the Mega Evolution flag to a joint action.
	finalize(battle, side, mons, acts) {
		const megaFor = m => !side.megaUsed && m.megaSpecies && m.item && (!side.plannedMega || m.set === side.plannedMega);
		let megaAssigned = false;
		return acts.map((o, slot) => {
			if (!o) return null;
			const m = mons[slot];
			const act = { ...o, mon: m };
			if (o.kind === 'move' && !megaAssigned && megaFor(m)) { act.mega = true; megaAssigned = true; }
			return act;
		});
	}

	chooseActions(battle, sideIdx) {
		const pairs = this.rankPairs(battle, sideIdx);
		if (!pairs.length) return [null, null];
		let pick = pairs[0];
		const T = this.style.temperature;
		if (T > 0 && pairs.length > 1) {
			const top = pairs.slice(0, 8), ws = top.map(p => Math.exp((p.score - top[0].score) / T));
			let r = battle.rng.next() * ws.reduce((a, b) => a + b, 0);
			pick = top[top.length - 1];
			for (let i = 0; i < top.length; i++) if ((r -= ws[i]) <= 0) { pick = top[i]; break; }
		} else if (pairs.length > 1 && battle.rng.next() < this.epsilon) pick = pairs[1 + battle.rng.int(Math.min(2, pairs.length - 1))];
		return pick.acts;
	}

	// Per-turn context: threats of each foe against each of our actives.
	context(battle, side) {
		const ours = battle.actives(side), foes = battle.actives(battle.foeSide(side));
		const threat = new Map(); // ourMon -> { max, koBy: [foe...], sum }
		const tr = battle.field.trickRoom > 0;
		const faster = (a, b) => tr ? battle.speed(a) < battle.speed(b) : battle.speed(a) > battle.speed(b);
		for (const m of ours) {
			let max = 0, sum = 0; const koBy = [];
			for (const f of foes) {
				const h = bestExpected(f, m, battle.calcField(f, m));
				const pct = h.dmg / m.hp * 100;
				max = Math.max(max, pct); sum += pct;
				if (h.dmg >= m.hp && (faster(f, m) || h.priority > 0)) koBy.push(f);
			}
			threat.set(m, { max, sum, koBy });
		}
		const foeThreat = new Map();
		for (const f of foes) {
			let max = 0;
			for (const m of ours) max = Math.max(max, bestExpected(f, m, battle.calcField(f, m)).dmg / m.hp * 100);
			foeThreat.set(f, max);
		}
		// weather our planned Mega will set when it Mega Evolves at the start of this turn
		let pendingWeather = null;
		if (!side.megaUsed) for (const m of ours) {
			if (m.megaSpecies && (!side.plannedMega || m.set === side.plannedMega)) {
				const ab = toID(Object.values(m.megaSpecies.abilities)[0] ?? '');
				if (WEATHER_OF[ab]) pendingWeather = WEATHER_OF[ab];
			}
		}
		// Shadow Tag from our planned Mega, which evolves before anyone moves this turn
		let pendingTag = false;
		if (!side.megaUsed) for (const m of ours) {
			if (m.megaSpecies && (!side.plannedMega || m.set === side.plannedMega) &&
				toID(Object.values(m.megaSpecies.abilities)[0] ?? '') === 'shadowtag') pendingTag = true;
		}
		const trapped = t => !battle.canSwitch(t) || (pendingTag && !t.hasType('Ghost') && t.item !== 'shedshell');
		return { ours, foes, threat, foeThreat, faster, tr, pendingWeather, trapped, claimed: new Map() };
	}

	synergy(a, b, ctx) {
		let s = 0;
		// Helping Hand is worth a share of the partner's attack
		if (a.move === 'helpinghand') s += b.kind === 'move' && b.damageValue ? 0.45 * b.damageValue : -15;
		// overkill: both attacking the same single target that one of them already KOs
		if (a.kind === 'move' && b.kind === 'move' && a.target && b.target && !a.spread && !b.spread &&
			a.target.side === b.target.side && a.target.slot === b.target.slot && a.ko && b.ko) s -= 0.4 * Math.min(a.damageValue, b.damageValue);
		// focus fire (style): both actives on one target that neither KOs alone
		if (this.style.focus && a.kind === 'move' && b.kind === 'move' && a.target && b.target && !a.spread && !b.spread &&
			a.target.side === b.target.side && a.target.slot === b.target.slot && !(a.ko || b.ko)) s += this.style.focus * Math.min(a.damageValue, b.damageValue) / 2;
		// follow me is pointless if partner protects
		if ((a.move === 'followme' || a.move === 'ragepowder') && PROTECT.has(b.move)) s -= 20;
		// Trick Room support: cover the setter with Fake Out or redirection; never set it twice
		// (the second use would end it).
		if (a.move === 'trickroom') {
			if (b.move === 'trickroom') s -= 500;
			else if (b.move === 'fakeout' || b.move === 'followme' || b.move === 'ragepowder') s += 20;
		}
		return s;
	}

	options(battle, side, m, ctx) {
		const out = [];
		const ally = battle.ally(m);
		const foeSide = battle.foeSide(side);
		const th = ctx.threat.get(m) || { max: 0, sum: 0, koBy: [] };
		// Recharging after Hyper Beam: the turn is spent whatever is chosen.
		if (m.volatiles.mustrecharge) return [{ kind: 'move', move: m.moves[0], target: null, score: 0 }];
		const forced = m.volatiles.charging || m.volatiles.encore?.move ||
			(m.volatiles.choiceLock && m.moves.includes(m.volatiles.choiceLock) ? m.volatiles.choiceLock : null);
		const moves = forced ? [forced] : m.moves.filter(id => !(m.volatiles.disabled?.move === id));
		const willBeOutsped = th.koBy.length > 0;

		for (const id of moves) {
			const mv = Dex.move(id);
			if (!mv) continue;
			if (mv.category === 'Status' && (m.volatiles.taunt || m.item === 'assaultvest')) continue;
			if (mv.flags?.sound && m.volatiles.throatchop) continue;
			if (mv.category !== 'Status') {
				const targets = SPREAD.has(mv.target) || battle.isSpreadUse(m, id) ? [null] : ctx.foes;
				for (const t of targets) {
					const o = this.attackValue(battle, m, mv, id, t, ctx, willBeOutsped);
					if (o) out.push(o);
				}
			} else {
				const o = this.statusValue(battle, side, m, mv, id, ctx, th, ally);
				if (o) out.push(...(Array.isArray(o) ? o : [o]));
			}
		}
		// switching
		if (!forced || m.volatiles.choiceLock) {
			const bench = battle.bench(side);
			if (bench.length && battle.canSwitch(m)) {
				const cur = this.matchup(battle, m, ctx.foes);
				for (const b of bench) {
					const gain = this.matchup(battle, b, ctx.foes) - cur;
					let score = gain - 25 + (willBeOutsped ? 10 : 0);
					if (isSetterThreat(battle, m)) score -= 40; // don't abandon the Trick Room plan
					// under our own room, bring in Pokémon that are slow enough to use it
					if (battle.field.trickRoom >= 2 && battle.field.trickRoomBy === side.id &&
						ctx.foes.every(f => battle.speed(b) < battle.speed(f))) score += 10;
					score += this.style.switchBias;
					// a Pokémon on its last perish count faints at the end of this turn
					if (m.volatiles.perish === 1) score += 120;
					else if (m.volatiles.perish === 2) score += 15;
					if (score > 0) out.push({ kind: 'switch', to: b, score });
				}
			}
		}
		const st = this.style;
		for (const o of out) {
			if (o.kind !== 'move' || o.score <= 0) continue;
			const id = o.move, mv = Dex.move(id);
			const k = PROTECT.has(id) ? st.protect : SETUP.has(id) ? st.setup : mv?.category === 'Status' ? st.support : st.attack;
			o.score *= k;
			if (o.damageValue) o.damageValue *= k;
		}
		if (!out.length) {
			const id = moves[0] || m.moves[0];
			out.push({ kind: 'move', move: id, target: ctx.foes[0] ? tgt(ctx.foes[0]) : null, score: 0 });
		}
		return out;
	}

	attackValue(battle, m, mv, id, t, ctx, willBeOutsped) {
		const spread = SPREAD.has(mv.target) || battle.isSpreadUse(m, id);
		const victims = spread ? [...ctx.foes] : [t];
		const ally = battle.ally(m);
		if (spread && mv.target === 'allAdjacent' && ally) victims.push(ally);
		const pri = battle.priorityOf(m, id);
		// A screen breaker hits as if the screens were gone, and removing them is worth the
		// damage the screens would have absorbed from our side over their remaining turns.
		const fc = t?.side.cond;
		const breaks = !!(t && SCREEN_BREAKERS.has(id) && fc && (fc.auroraVeil || fc.reflect || fc.lightScreen) && Dex.effectiveness(battle.moveType(m, mv), t.types) !== 0);
		let value = 0, ko = false;
		for (const v of victims) {
			const isAlly = v.side === m.side;
			if (pri > 0 && !isAlly && ((battle.field.terrain === 'psychic' && isGrounded(v)) ||
				battle.actives(v.side).some(x => ['armortail', 'queenlymajesty', 'dazzling'].includes(x.ability)))) continue;
			let dmg;
			if (mv.damage === 'level') dmg = Dex.effectiveness(mv.type, v.types) === 0 ? 0 : 50;
			else {
				let fld = battle.calcField(m, v);
				if (breaks) fld = { ...fld, defenderSide: { ...fld.defenderSide, auroraVeil: false, reflect: false, lightScreen: false } };
				const r = calcDamage(m, v, id, fld, { fast: true, spreadHit: victims.length > 1, faintedAllies: m.side.fainted, timesHit: m.timesHit });
				if (r.effectiveness === 0) { value -= r.immuneAbility ? 15 : 0; continue; }
				dmg = avg(r.rolls);
				if (r.rolls[0] >= v.hp) ko = !isAlly;
				if (v.item === 'focussash' && v.hp === v.maxhp && (r.hits || 1) === 1) dmg = Math.min(dmg, v.hp - 1);
			}
			if (v.volatiles.substitute) dmg = 0;
			const acc = accuracyOf(battle, m, v, mv, id);
			const frac = Math.min(1, dmg / v.hp);
			if (isAlly) { value -= frac * 120 + (dmg >= v.hp ? 80 : 0); continue; }
			let weight = 1 + (ctx.foeThreat.get(v) || 0) / 200;
			// a trapped foe on its last perish count faints at the end of the turn anyway
			if (v.volatiles.perish === 1 && !battle.canSwitch(v)) weight *= 0.25;
			// Focus a Trick Room setter before it moves (Trick Room goes last).
			if (isSetterThreat(battle, v)) weight += 0.5;
			value += acc * (frac * 100 + (dmg >= v.hp ? 45 : 0)) * weight;
		}
		if (breaks) value += 12 * Math.min(3, Math.max(fc.auroraVeil, fc.reflect, fc.lightScreen));
		if (value === 0 && !spread) return null;
		if (id === 'fakeout' || id === 'firstimpression') {
			if (m.activeTurns > 1) return null;
			if (id === 'fakeout' && t && !t.hasType('Ghost') && t.ability !== 'innerfocus' && value > 0) {
				value += 30 + 0.4 * (ctx.foeThreat.get(t) || 0);
				// Cover our Trick Room setter: flinch whoever threatens it most.
				if (ally && isSetterThreat(battle, ally)) {
					const toSetter = bestExpected(t, ally, battle.calcField(t, ally)).dmg / ally.hp * 100;
					value += 20 + 0.5 * Math.min(100, toSetter);
				}
			}
			if (id === 'fakeout' && t && isSetterThreat(battle, t)) value += 25; // stop their room
		}
		// Feint: worth a little more into a foe that may Protect this turn (it lifts the Protect).
		if (mv.breaksProtect && t && !t.protectCount && t.moves.some(x => PROTECT.has(x))) value += 12;
		if (pri <= 0 && willBeOutsped) value *= 0.45;
		if (mv.self?.boosts && m.item !== 'whiteherb' && m.ability !== 'contrary') value -= 6;
		if (mv.recoil) value -= 4;
		if (mv.flags?.recharge) value *= 0.55; // loses the next turn
		if (id === 'glaiverush') value -= 10 + 0.15 * (ctx.threat.get(m)?.max || 0); // takes double damage next turn
		if (id === 'suckerpunch') value *= 0.7;
		if (['solarbeam', 'solarblade'].includes(id) && battle.field.weather !== 'sun' && m.ability !== 'megasol') value *= 0.35;
		if (id === 'electroshot' && battle.field.weather !== 'rain') value *= 0.5;
		if (SPEED_CONTROL_ATTACKS.has(id) && !battle.field.trickRoom) value += 8;
		if (PIVOT.has(id) && battle.bench(m.side).length && (ctx.threat.get(m)?.max || 0) > 50) value += 8;
		if (m.volatiles.encore && value <= 0) value = 1;
		return { kind: 'move', move: id, target: t ? tgt(t) : null, score: value, damageValue: Math.max(0, value), ko, spread };
	}

	statusValue(battle, side, m, mv, id, ctx, th, ally) {
		const f = battle.field;
		const prankBlocked = t => m.ability === 'prankster' && ((f.terrain === 'psychic' && isGrounded(t)) || t.hasType('Dark') ||
			battle.actives(t.side).some(x => x.ability === 'armortail'));
		const ourAlive = side.mons.filter(x => x.alive);
		const foeAlive = battle.foeSide(side).mons.filter(x => x.alive);
		if (PROTECT.has(id)) {
			if (m.protectCount > 0) return { kind: 'move', move: id, score: 2 };
			let s = Math.min(th.max, 150) * 0.35 + (th.koBy.length ? 28 : 0) - 8;
			if (m.activeTurns === 1 && ctx.foes.some(x => x.moves.includes('fakeout'))) s += 6;
			// stall out a trapped foe's perish count
			if (!(m.volatiles.perish <= 1) && ctx.foes.some(x => x.volatiles.perish && ctx.trapped(x))) s += 25;
			return { kind: 'move', move: id, score: s };
		}
		switch (id) {
		case 'tailwind': {
			if (side.cond.tailwind || f.trickRoom) return null;
			// speed pairs (ours vs theirs, all remaining) that Tailwind flips; actives count double
			let flips = 0;
			for (const a of ourAlive) for (const b of foeAlive) {
				const sa = battle.speed(a), sb = battle.speed(b);
				if (sa <= sb && 2 * sa > sb) flips += (a.isActive ? 2 : 1) * (b.isActive ? 2 : 1);
			}
			return { kind: 'move', move: id, score: 10 + Math.min(70, 6 * flips) };
		}
		case 'trickroom': {
			// net speed pairs (ours vs theirs, all remaining) that Trick Room flips in our favour
			let net = 0;
			for (const a of ourAlive) for (const b of foeAlive) {
				const sa = battle.speed(a), sb = battle.speed(b), w = (a.isActive ? 2 : 1) * (b.isActive ? 2 : 1);
				net += (sa < sb ? w : sa > sb ? -w : 0) * (f.trickRoom ? -1 : 1);
			}
			if (f.trickRoom) {
				// Using it again ends the room: only to undo the opponent's.
				if (side.plan === 'tr' || f.trickRoomBy === side.id) return null;
				return net > 0 ? { kind: 'move', move: id, score: 10 + Math.min(60, 5 * net) } : null;
			}
			if (side.plan === 'tr') {
				// The game plan: set it, unless the setter is about to be KO'd anyway (it moves last).
				return { kind: 'move', move: id, score: 70 + Math.min(40, 3 * Math.max(0, net)) - (th.koBy.length ? 25 : 0) };
			}
			return net > 0 ? { kind: 'move', move: id, score: 15 + Math.min(80, 6 * net) } : null;
		}
		case 'auroraveil': case 'reflect': case 'lightscreen': {
			const k = { auroraveil: 'auroraVeil', reflect: 'reflect', lightscreen: 'lightScreen' }[id];
			if (side.cond[k] || (id === 'auroraveil' && side.cond.reflect && side.cond.lightScreen)) return null;
			if (id === 'auroraveil' && f.weather !== 'snow' && ctx.pendingWeather !== 'snow') return null;
			// a third less damage for several turns: worth a share of the incoming pressure
			const incoming = ctx.ours.reduce((a, x) => a + (ctx.threat.get(x)?.sum || 0), 0);
			const share = id === 'auroraveil' ? 1 : ctx.foes.filter(x => (x.stats.atk > x.stats.spa) === (id === 'reflect')).length / Math.max(1, ctx.foes.length);
			return { kind: 'move', move: id, score: share * Math.min(95, 15 + 0.3 * incoming) };
		}
		case 'followme': case 'ragepowder': {
			if (!ally) return null;
			const allyTh = ctx.threat.get(ally) || { max: 0, koBy: [] };
			let s = Math.min(allyTh.max, 150) * 0.4 + (allyTh.koBy.length ? 20 : 0) - (th.koBy.length ? 25 : 0);
			if (isSetterThreat(battle, ally)) s += 25; // redirect attacks away from our Trick Room setter
			return { kind: 'move', move: id, score: s };
		}
		case 'helpinghand':
			return ally ? { kind: 'move', move: id, score: 0 } : null; // valued in synergy()
		case 'wideguard': {
			const spreadThreat = ctx.foes.some(x => x.moves.some(mid => SPREAD.has(Dex.move(mid)?.target) && Dex.move(mid).category !== 'Status'));
			return spreadThreat ? { kind: 'move', move: id, score: 14 } : null;
		}
		case 'yawn': {
			// Sleep at the end of next turn unless the foe switches: worth less than direct sleep.
			const sleeps = t => !t.status && !t.volatiles.yawn && !t.volatiles.substitute && !['insomnia', 'vitalspirit', 'sweetveil', 'purifyingsalt', 'comatose'].includes(t.ability) &&
				!(isGrounded(t) && ['electric', 'misty'].includes(f.terrain)) && !prankBlocked(t) && t.ability !== 'goodasgold';
			return ctx.foes.filter(sleeps).map(t => ({ kind: 'move', move: id, target: tgt(t), score: battle.bench(t.side).length && battle.canSwitch(t) ? 16 : 26 }));
		}
		case 'coaching': {
			// +1 Atk / +1 Def to the partner: worth it for a physical attacker.
			if (!ally || !ally.alive) return null;
			const phys = ally.moves.some(x => Dex.move(x)?.category === 'Physical');
			return phys ? { kind: 'move', move: id, score: Math.max(0, 22 - 10 * ally.boosts.atk) } : null;
		}
		case 'quickguard': {
			// Blocks the foes' priority moves into our side this turn: Fake Out on their first turn,
			// priority attacks (weighted by how much they hurt) and Prankster moves.
			if (f.terrain === 'psychic') return null;
			let s = 0;
			for (const x of ctx.foes) for (const mid of x.moves) {
				const fm = Dex.move(mid);
				if (!fm?.flags?.protect || battle.priorityOf(x, mid) <= 0) continue;
				if (mid === 'fakeout') { if (x.activeTurns <= 1) s += 22; continue; }
				if (fm.category === 'Status') { s += 6; continue; }
				const hurt = Math.max(...ctx.ours.map(o => bestExpected(x, o, battle.calcField(x, o), mid)?.dmg / o.hp || 0));
				s += Math.min(25, 4 + 30 * hurt);
			}
			return s > 8 ? { kind: 'move', move: id, score: Math.min(s, 45) } : null;
		}
		case 'perishsong': {
			// Worth it when it traps foes into a count they cannot escape and costs us little:
			// each foe that would get a count and cannot switch is a near-certain KO; each of ours
			// that cannot switch out is one too.
			if (m.volatiles.throatchop) return null;
			const fresh = x => !x.volatiles.perish && x.ability !== 'soundproof';
			const escapes = x => battle.canSwitch(x) && battle.bench(x.side).length > 0;
			let s = -10;
			for (const t of ctx.foes) if (fresh(t)) s += !ctx.trapped(t) && battle.bench(t.side).length ? 6 : 55;
			for (const x of ctx.ours) if (fresh(x)) s -= escapes(x) ? 8 : 50;
			return s > 0 ? { kind: 'move', move: id, score: s } : null;
		}
		case 'haze': {
			const foeBoosts = ctx.foes.reduce((a, x) => a + Object.values(x.boosts).filter(v => v > 0).reduce((p, q) => p + q, 0), 0);
			const ourBoosts = ctx.ours.reduce((a, x) => a + Object.values(x.boosts).filter(v => v > 0).reduce((p, q) => p + q, 0), 0);
			return { kind: 'move', move: id, score: 14 * (foeBoosts - ourBoosts) };
		}
		case 'lifedew': case 'recover': case 'roost': case 'slackoff': case 'softboiled': case 'moonlight': case 'synthesis': {
			const missing = 100 - m.hpPercent + (id === 'lifedew' && ally ? 100 - ally.hpPercent : 0);
			return { kind: 'move', move: id, score: missing * 0.45 - (th.koBy.length ? 15 : 0) };
		}
		case 'substitute':
			return { kind: 'move', move: id, score: m.volatiles.substitute || m.hpPercent < 40 ? -10 : 6 };
		case 'partingshot': {
			if (!battle.bench(side).length) return null;
			return ctx.foes.filter(t => !prankBlocked(t) && t.ability !== 'goodasgold').map(t => ({ kind: 'move', move: id, target: tgt(t), score: 14 + Math.min(th.max, 120) * 0.3 }));
		}
		case 'encore':
			return ctx.foes.filter(t => t.lastMove && !t.volatiles.encore && !prankBlocked(t) && t.ability !== 'goodasgold').map(t => {
				const last = Dex.move(t.lastMove);
				const s = last.category === 'Status' ? (PROTECT.has(t.lastMove) ? 22 : 40) : 4;
				return { kind: 'move', move: id, target: tgt(t), score: s };
			});
		case 'trick':
			if (!Dex.item(m.item)?.isChoice || m.lastMove) return null;
			return ctx.foes.filter(t => !Dex.item(t.item)?.isChoice && !Dex.item(t.item)?.megaStone && t.ability !== 'goodasgold').map(t => ({ kind: 'move', move: id, target: tgt(t), score: 18 }));
		case 'strengthsap':
			return ctx.foes.map(t => ({ kind: 'move', move: id, target: tgt(t), score: (100 - m.hpPercent) * 0.4 + (t.stats.atk > t.stats.spa ? 12 : 0) }));
		}
		if (WEATHER_MOVES[id]) {
			const w = WEATHER_MOVES[id];
			const benefits = ourAlive.some(x => WEATHER_OF[x.ability] === w || x.moves.includes('weatherball') || x.moves.includes('solarbeam'));
			return f.weather !== w && benefits ? { kind: 'move', move: id, score: 26 } : null;
		}
		if (SETUP.has(id)) {
			const stat = Object.keys(mv.boosts || {})[0];
			const cur = m.boosts[stat] || 0;
			const safe = th.max < 45 && !th.koBy.length;
			let s = (safe ? 32 : th.max < 70 ? 10 : -5) - 12 * cur;
			if (id === 'dragondance' && ctx.foes.some(x => !ctx.faster(m, x))) s += 6;
			if (id === 'clangoroussoul') s = m.hp > m.maxhp / 3 ? s + 8 - (th.max > 40 ? 20 : 0) : -50;
			return { kind: 'move', move: id, score: s };
		}
		// Status-inflicting / stat-dropping moves aimed at foes
		if (mv.status || mv.boosts) {
			const res = [];
			for (const t of ctx.foes) {
				if (prankBlocked(t) || t.ability === 'goodasgold') continue;
				let s = 0;
				const acc = mv.accuracy === true ? 1 : mv.accuracy / 100;
				if (mv.status && !t.status && !t.volatiles.substitute) {
					if (mv.status === 'slp' && !(mv.flags?.powder && t.hasType('Grass'))) s = 34;
					if (mv.status === 'brn' && t.stats.atk > t.stats.spa && !t.hasType('Fire')) s = 30;
					if (mv.status === 'par' && !t.hasType('Electric') && !(mv.type === 'Electric' && t.hasType('Ground')) && !ctx.faster(m, t)) s = 24;
					if ((mv.status === 'psn' || mv.status === 'tox') && !t.hasType('Poison') && !t.hasType('Steel')) s = 14;
				}
				if (mv.boosts) s += 8 * Object.values(mv.boosts).reduce((a, b) => a + Math.abs(b), 0);
				if (s > 0) res.push({ kind: 'move', move: id, target: tgt(t), score: s * acc });
			}
			return res;
		}
		return null;
	}

	// How well `mon` (at current HP) plays into the current foes: positive is good.
	// Speed-aware: under Trick Room (with at least 2 turns left) the slower side moves first.
	matchup(battle, mon, foes) {
		if (!foes.length) return 0;
		const tr = battle.field.trickRoom >= 2;
		let off = 0, def = 0;
		for (const f of foes) {
			const d = battle.speed(mon) - battle.speed(f);
			const first = d === 0 ? 0.5 : (d > 0) !== tr ? 1 : 0;
			off = Math.max(off, (0.75 + 0.25 * first) * Math.min(100, bestExpected(mon, f, battle.calcField(mon, f)).dmg / f.hp * 100));
			def = Math.max(def, (1 - 0.25 * first) * Math.min(100, bestExpected(f, mon, battle.calcField(f, mon)).dmg / mon.hp * 100));
		}
		return off - 0.9 * def + (mon.hpPercent - 50) * 0.2;
	}

	chooseReplacement(battle, sideIdx, slot) {
		const side = battle.sides[sideIdx];
		const bench = battle.bench(side);
		if (!bench.length) return null;
		const foes = battle.actives(battle.foeSide(side));
		let best = null, bestV = -Infinity;
		for (const b of bench) {
			const v = this.matchup(battle, b, foes) + battle.rng.next() * 6 + (b.megaSpecies && b.set === side.plannedMega && !side.megaUsed ? 8 : 0);
			if (v > bestV) { bestV = v; best = b; }
		}
		return best;
	}
}

// --------------------------------------------------------------------------------------
const tgt = mon => ({ side: mon.side.id, slot: mon.slot });

// Trick Room is up, or a side playing for it has a setter on the field.
function trAtStake(battle) {
	return battle.field.trickRoom > 0 || battle.allActive().some(m => isSetterThreat(battle, m));
}

// Is `mon` a Trick Room setter whose side is playing for Trick Room, with the room not up yet?
function isSetterThreat(battle, mon) {
	return !battle.field.trickRoom && mon.side.plan === 'tr' && mon.moves.includes('trickroom') &&
		!mon.volatiles.taunt && mon.item !== 'assaultvest';
}

function accuracyOf(battle, m, t, mv, id) {
	if (mv.accuracy === true || m.ability === 'noguard' || t.ability === 'noguard') return 1;
	const w = battle.field.weather;
	if (id === 'blizzard' && w === 'snow') return 1;
	if (['thunder', 'hurricane'].includes(id) && w === 'rain') return 1;
	return mv.accuracy / 100;
}

// Best expected damage of attacker's damaging moves vs defender.
function bestExpected(att, def, field) {
	let best = { dmg: 0, pct: 0, move: null, priority: 0 };
	for (const id of att.moves.map(toID)) {
		const mv = Dex.move(id);
		if (!mv || mv.category === 'Status' || id === 'fakeout') continue;
		if (['solarbeam', 'solarblade'].includes(id) && field.weather !== 'sun' && att.ability !== 'megasol') continue;
		if (id === 'electroshot' && field.weather !== 'rain') continue;
		let dmg;
		if (mv.damage === 'level') dmg = Dex.effectiveness(mv.type, def.types) === 0 ? 0 : 50;
		else {
			const r = calcDamage(att, def, id, field, { fast: true, faintedAllies: att.side?.fainted || 0 });
			if (r.effectiveness === 0) continue;
			const acc = (mv.accuracy === true || att.ability === 'noguard') ? 1 : mv.accuracy / 100;
			dmg = avg(r.rolls) * acc;
		}
		const hp = def.hp ?? def.stats.hp;
		if (dmg > best.dmg) best = { dmg, pct: dmg / def.stats.hp * 100, move: id, priority: mv.priority || 0 };
		void hp;
	}
	return best;
}


// --------------------------------------------------------------------------------------
// Lookahead AI: takes the heuristic's best K joint actions, simulates the coming
// turn for each against the opponent's M most likely replies (as predicted by the
// heuristic), and picks the action with the best resulting position.
export class SearchAI extends HeuristicAI {
	// blend: weight of the expected value over the opponent's likely replies; the rest goes
	// to the worst case (blend 0 = minimax against the opponent's top m replies).
	constructor({ k = 8, m = 3, samples = 2, blend = 0.7, ...rest } = {}) {
		super({ epsilon: 0, ...rest });
		this.k = k; this.m = m; this.samples = samples; this.blend = blend;
		this.base = new HeuristicAI({ epsilon: 0 });
	}

	chooseActions(battle, sideIdx) {
		const mine = this.rankPairs(battle, sideIdx).slice(0, this.k);
		// Trick Room pays off on the turns after it goes up, so when it is at stake look two
		// turns ahead (the second turn played by the heuristic policy for both sides).
		const depth = trAtStake(battle) ? 2 : 1;
		if (mine.length <= 1) return mine[0]?.acts ?? [null, null];
		const theirs = this.base.rankPairs(battle, 1 - sideIdx).slice(0, this.m);
		const weights = theirs.map((_, i) => [0.5, 0.3, 0.2, 0.1, 0.1][i] ?? 0.1);
		let best = mine[0], bestV = -Infinity;
		for (const cand of mine) {
			let v = 0, wsum = 0, worst = Infinity;
			for (let o = 0; o < Math.max(1, theirs.length); o++) {
				let sum = 0;
				for (let s = 0; s < this.samples; s++) {
					const seed = (battle.rng.next() * 2 ** 32) >>> 0;
					sum += this.rollout(battle, sideIdx, cand.acts, theirs[o]?.acts ?? [null, null], seed, depth);
				}
				const ev = sum / this.samples;
				v += (weights[o] ?? 1) * ev; wsum += weights[o] ?? 1;
				worst = Math.min(worst, ev);
			}
			const score = this.blend * (v / wsum) + (1 - this.blend) * worst;
			if (score > bestV) { bestV = score; best = cand; }
		}
		return best.acts;
	}

	rollout(battle, sideIdx, myActs, theirActs, seed, depth = 1) {
		const fixed = (acts, b) => acts.map(a => a && { ...a, mon: b.mirror(a.mon), to: a.to && b.mirror(a.to) });
		const stub = (idx, acts) => ({
			chooseActions: b => fixed(acts, b),
			chooseReplacement: (b, si, slot, o) => this.base.chooseReplacement(b, si, slot, o),
		});
		const ais = sideIdx === 0 ? [stub(0, myActs), stub(1, theirActs)] : [stub(0, theirActs), stub(1, myActs)];
		const b = battle.clone(seed, ais);
		b.turn();
		b.checkWin();
		if (depth > 1 && b.winner === undefined) {
			b.ais = [this.base, this.base];
			b.turn();
			b.checkWin();
		}
		return evaluate(b, sideIdx);
	}
}

// The pilot pool. Every entry makes a fresh AI; `opts` (e.g. previewNoise) pass through.
export const PILOTS = {
	// The plain heuristic: best-scoring pair of actions, 8% exploration.
	greedy: opts => new HeuristicAI(opts),
	// One-turn lookahead (two when Trick Room is at stake) against the opponent's likely replies.
	lookahead: opts => new SearchAI(opts),
	// Hyper offense: hits harder, rarely Protects, almost never switches, doubles into one
	// target, sets up more readily.
	aggressive: opts => new HeuristicAI({ ...opts, style: { attack: 1.3, protect: 0.35, support: 0.75, setup: 1.4, switchBias: -30, focus: 0.35 } }),
	// Careful: Protects and switches out of bad matchups more, leans on support moves.
	cautious: opts => new HeuristicAI({ ...opts, style: { attack: 0.9, protect: 1.6, support: 1.3, setup: 0.7, switchBias: 15 } }),
	// Lookahead that assumes the opponent finds its best reply (worst case of its top four).
	minimax: opts => new SearchAI({ ...opts, m: 4, blend: 0 }),
	// An average ladder player: picks among the good options in proportion to how good they look.
	erratic: opts => new HeuristicAI({ ...opts, epsilon: 0, style: { temperature: 12 } }),
};
export const POOL = Object.keys(PILOTS);

// Position value from sideIdx's point of view (roughly "Pokémon-equivalents ahead").
export function evaluate(b, sideIdx) {
	if (b.winner === sideIdx) return 100;
	if (b.winner === 1 - sideIdx) return -100;
	const sideValue = side => {
		let v = 0;
		for (const m of side.mons) {
			if (!m.alive) continue;
			let w = 0.35 + 0.65 * m.hp / m.maxhp;
			if (m.status === 'slp' || m.status === 'frz') w -= 0.25;
			else if (m.status === 'brn' && m.stats.atk > m.stats.spa) w -= 0.2;
			else if (m.status === 'par') w -= 0.1;
			else if (m.status) w -= 0.05;
			if (m.isActive && m.volatiles.perish) {
				// counts left before it faints; a trapped Pokémon (or one with nothing to switch
				// to) is worth much less, one that can switch out loses only tempo
				const c = m.volatiles.perish;
				const stuck = !b.canSwitch(m) || !b.bench(side).length;
				w *= stuck ? [0, 0.15, 0.45, 0.7, 0.85][Math.min(4, c)] : [0, 0.75, 0.9, 0.95, 0.97][Math.min(4, c)];
			}
			if (m.isActive) {
				const off = m.stats.atk > m.stats.spa ? 'atk' : 'spa';
				w += 0.08 * Math.max(-2, Math.min(2, m.boosts[off])) + 0.05 * Math.max(-2, Math.min(2, m.boosts.spe));
				w += 0.03 * (Math.min(2, m.boosts.def) + Math.min(2, m.boosts.spd));
			}
			v += w;
		}
		if (!side.megaUsed && side.plannedMega && side.mons.some(m => m.alive && m.set === side.plannedMega)) v += 0.15;
		const alive = side.mons.filter(m => m.alive).length;
		v += 0.05 * (side.cond.tailwind || 0) * alive / 4;
		v += 0.04 * ((side.cond.auroraVeil || 0) + 0.5 * (side.cond.reflect || 0) + 0.5 * (side.cond.lightScreen || 0)) * alive / 4;
		return v;
	};
	let v = sideValue(b.sides[sideIdx]) - sideValue(b.sides[1 - sideIdx]);
	// Trick Room: worth its remaining turns times how much it favours us (share of
	// speed matchups it wins for us; the Pokémon on the field count double).
	if (b.field.trickRoom > 0) {
		let net = 0, n = 0;
		for (const a of b.sides[sideIdx].mons) if (a.alive) for (const c of b.sides[1 - sideIdx].mons) if (c.alive) {
			const w = (a.isActive ? 2 : 1) * (c.isActive ? 2 : 1);
			const sa = b.speed(a), sc = b.speed(c); net += w * (sa < sc ? 1 : sa > sc ? -1 : 0); n += w;
		}
		if (n) v += TR_TURN_VALUE * Math.min(4, b.field.trickRoom) * net / n;
	}
	return v;
}
