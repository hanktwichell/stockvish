// How to play a team: turns six sets, and what was found about its openings, into a guide in plain words.
// No DOM, network or Node calls, so the app can use it as it is. Returns structured text, never HTML.
//
//   teamGuide({ team, dex, matchups = [], opponents = [], damage })
//   team       [{ species, item, ability, nature, evs (stat points, 32 at most) | sps, moves: ['Heat Wave', ...] }] x 6
//   dex        { species, moves, items, abilities }, each with .get(name), in the shapes of Showdown's dex
//   matchups   [{ id?, name, share, lead: [2 species], back: [2], win, margin, theirLeads?: [{ lead, share, win }], weakLead?, alt? }]
//   opponents  [{ id?, name, share, team }]: their full teams, for the lists of knockouts (needs damage)
//   damage     (attacker set, defender set, move name) => [min, max] in percent of the defender's HP; optional
// Returns { style, plan: [text], pokemon: [{ species, name, role, where, tips: [text], beats: [name], fears: [name] }],
//           speeds: [{ name, speed, how }], rules: [text], matchups: [{ ...matchup, tip }] }
const id = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const list = a => (a.length < 2 ? a.join('') : a.length === 2 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const NATURE = { adamant: ['atk', 'spa'], bold: ['def', 'atk'], brave: ['atk', 'spe'], calm: ['spd', 'atk'], careful: ['spd', 'spa'], gentle: ['spd', 'def'], hasty: ['spe', 'def'], impish: ['def', 'spa'], jolly: ['spe', 'spa'], lax: ['def', 'spd'], lonely: ['atk', 'def'], mild: ['spa', 'def'], modest: ['spa', 'atk'], naive: ['spe', 'spd'], naughty: ['atk', 'spd'], quiet: ['spa', 'spe'], rash: ['spa', 'spd'], relaxed: ['def', 'spe'], sassy: ['spd', 'spe'], timid: ['spe', 'atk'] };
const BOOSTS = ['swordsdance', 'nastyplot', 'dragondance', 'bulkup', 'calmmind', 'quiverdance', 'coil', 'irondefense', 'shellsmash', 'agility'];
const PIVOTS = ['uturn', 'voltswitch', 'flipturn', 'partingshot', 'teleport', 'batonpass', 'chillyreception'];
const FULLHP = ['dragonenergy', 'eruption', 'waterspout'];
const WEATHER = { drought: 'sun', drizzle: 'rain', sandstream: 'sand', snowwarning: 'snow', orichalcumpulse: 'sun' };
const TERRAIN = { grassysurge: 'Grassy Terrain', psychicsurge: 'Psychic Terrain', electricsurge: 'Electric Terrain', mistysurge: 'Misty Terrain', hadronengine: 'Electric Terrain' };
const RUNNERS = { sun: ['chlorophyll'], rain: ['swiftswim'], sand: ['sandrush'], snow: ['slushrush'] };

export function readTeam(team, dex) {
	return team.map(s => {
		const item = dex.items.get(s.item), stone = item?.megaStone, base = dex.species.get(s.species);
		const target = stone && (typeof stone === 'string' ? stone : stone[base.name] ?? Object.values(stone)[0]);
		const form = target ? dex.species.get(target) : base, pts = s.evs ?? s.sps ?? {}, [up, down] = NATURE[id(s.nature)] ?? [];
		const stat = k => { const b = form.baseStats[k]; return k === 'hp' ? b + 75 + (pts.hp ?? 0) : Math.floor((b + 20 + (pts[k] ?? 0)) * (k === up ? 1.1 : k === down ? 0.9 : 1)); };
		const ab = target ? Object.values(form.abilities)[0] : s.ability;
		const mega = target ? target.replace(/^(.+?)-(?:Eternal-)?Mega(-\w)?$/, 'Mega $1$2') : null;
		const moves = s.moves.map(m => dex.moves.get(m)).filter(Boolean).map(m => ({ ...m, id: m.id || id(m.name) }));
		const m = { set: s, species: s.species, name: mega ?? s.species.replace('-Eternal', ''), mega, item: item?.name ?? s.item, ability: id(ab), first: id(s.ability), types: form.types, moves,
			stats: Object.fromEntries(['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(k => [k, stat(k)])) };
		m.has = (...x) => x.some(k => moves.some(v => v.id === k));
		m.move = k => moves.find(v => v.id === k)?.name;
		m.attacks = moves.filter(v => v.category !== 'Status');
		m.spread = m.attacks.filter(v => ['allAdjacent', 'allAdjacentFoes'].includes(v.target));
		m.priority = m.attacks.filter(v => v.priority > 0 && v.id !== 'fakeout');
		m.speed = Math.floor(m.stats.spe * (id(m.item) === 'choicescarf' ? 1.5 : 1));
		m.locked = /^choice/.test(id(m.item));
		return m;
	});
}

export function teamGuide({ team, dex, matchups = [], opponents = [], damage = null }) {
	const T = readTeam(team, dex), by = f => T.filter(f), names = a => list(a.map(m => m.name)), one = f => T.find(f);
	const tail = by(m => m.has('tailwind')), room = by(m => m.has('trickroom')), fake = by(m => m.has('fakeout')), follow = by(m => m.has('followme', 'ragepowder'));
	const veil = by(m => m.has('auroraveil')), perish = by(m => m.has('perishsong')), megas = by(m => m.mega), slow = by(m => m.stats.spe <= 90);
	const sky = by(m => WEATHER[m.ability] ?? WEATHER[m.first]).map(m => [m, WEATHER[m.ability] ?? WEATHER[m.first]]), land = one(m => TERRAIN[m.ability]);
	const runner = w => by(m => RUNNERS[w]?.includes(m.ability) || RUNNERS[w]?.includes(m.first));
	const lr = one(m => m.has('lastrespects')), prio = by(m => m.priority.length);

	// ---------- the plan ----------
	const plan = [];
	const style = perish.length && by(m => m.ability === 'shadowtag').length ? 'Trap and Perish Song' : room.length && slow.length >= 3 ? 'Trick Room' : room.length && tail.length ? 'Tailwind with a Trick Room option'
		: sky.length > 1 ? 'Two weathers' : sky.length && runner(sky[0][1]).length ? `${sky[0][1][0].toUpperCase()}${sky[0][1].slice(1)} offense` : veil.length ? 'Aurora Veil offense' : tail.length ? 'Tailwind offense' : room.length ? 'Balance with a Trick Room option' : 'Balance';
	if (style.startsWith('Trap')) plan.push(`${perish[0].name} sings Perish Song, ${names(by(m => m.ability === 'shadowtag'))} keeps them from switching, and everyone who can stalls with Protect and Fake Out until the count runs out. Keep two Pokémon in the back so your side can leave before it hits you.`);
	if (style === 'Trick Room') plan.push(`Get Trick Room up on turn 1 or 2 with ${names(room)}, then hit hard for the four turns it leaves you. Your slow attackers move first while it is up: ${names(slow.filter(m => m.attacks.length).slice(0, 4))}.`);
	else if (room.length) plan.push(`${names(room)} can set Trick Room. Use it to undo their Tailwind, or when most of your four are the slower side. Don't use it on the turns your fast Pokémon need.`);
	if (tail.length) plan.push(`${names(tail)} can set Tailwind: four turns, counting the one you set it, with your side at double speed. ${fake.length ? `Fake Out from ${names(fake)} buys the turn.` : follow.length ? `${names(follow)} can draw the attacks that turn.` : 'Set it when their most dangerous attacker has to protect itself or can\'t knock the setter out.'} Count the turns, and trade knockouts while it lasts.`);
	for (const [m, w] of sky.slice(0, 2)) {
		const r = runner(w).filter(x => x !== m);
		const why = { sun: 'Fire moves hit 50% harder and Water moves half as hard', rain: 'Water moves hit 50% harder and Fire moves half as hard, and Hurricane never misses', sand: 'Rock types gain 50% Special Defense and most others lose a little HP each turn', snow: 'Ice types gain 50% Defense and Blizzard never misses' }[w];
		plan.push(`${m.name} brings ${w}${m.mega && WEATHER[m.ability] && !WEATHER[m.first] ? ' when it Mega Evolves' : ' when it enters'}: ${why}.${r.length ? ` ${names(r)} ${r.length > 1 ? 'are' : 'is'} twice as fast in it.` : ''} Against another weather team, the one that comes in last wins the weather, so keep the option of bringing ${m.name} back in.`);
	}
	if (veil.length) plan.push(`Aurora Veil (${names(veil)}) cuts damage by about a third for the whole side and only works in snow. Set it before you trade hits.`);
	if (land) plan.push(`${land.name}'s ${TERRAIN[land.ability]} ${land.ability === 'psychicsurge' ? 'blocks priority moves aimed at your grounded Pokémon (Fake Out, Sucker Punch, Extreme Speed, Grassy Glide). It blocks your own priority into their grounded Pokémon too' : land.ability === 'grassysurge' ? 'heals grounded Pokémon a little each turn, gives Grassy Glide priority and halves Earthquake and Bulldoze. Replace theirs by entering after them' : 'is part of the plan: enter after theirs to replace it'}.`);
	if (lr) plan.push(`${lr.name} is the finisher. Last Respects starts at 50 power and gains 50 for every fainted teammate, so it belongs in the back until one or two of your Pokémon are down. Early losses are not wasted.`);
	if (!plan.length) plan.push(`No speed control: win with good trades. ${fake.length ? `Use Fake Out from ${names(fake)} to give a partner a free turn, and ` : ''}switch to keep your best attacker healthy.`);
	if (megas.length > 1) plan.push(`Only one Pokémon can Mega Evolve in a game. ${names(megas)} compete for it, so decide at team preview which one you need and usually bring only that one.`);

	// ---------- knockouts ----------
	const foes = new Map();
	for (const o of opponents) for (const s of o.team) { const [m] = readTeam([s], dex), k = `${m.name}@${m.item}`, f = foes.get(k); if (f) f.share += o.share; else foes.set(k, { m, share: o.share }); }
	const F = [...foes.values()].sort((a, b) => b.share - a.share), hit = new Map();
	const best = (a, b) => { // the attack of a that does most to b: [name, min, max]
		const k = `${a.name}|${a.item}|${b.name}|${b.item}`; if (hit.has(k)) return hit.get(k);
		let r = null; for (const v of a.attacks) { if (v.id === 'lastrespects' || v.id === 'fakeout') continue; const [lo, hi] = damage(a.set, b.set, v.name); if (!r || lo > r[1]) r = [v.name, lo, hi, v]; }
		hit.set(k, r); return r;
	};
	const label = m => m.name + (id(m.item) === 'choicescarf' ? ' with Choice Scarf' : '');
	const uniq = a => { const seen = new Set(); return a.filter(x => !seen.has(x.name) && seen.add(x.name)); };
	const beats = new Map(), fears = new Map();
	if (damage && F.length) for (const m of T) {
		beats.set(m, uniq(F.map(f => ({ f, r: best(m, f.m) })).filter(x => x.r && x.r[1] >= 100).map(x => ({ name: x.f.m.name, move: x.r[0] }))).slice(0, 7));
		fears.set(m, uniq(F.map(f => ({ f, r: best(f.m, m) })).filter(x => x.r && x.r[1] >= 100 && id(m.item) !== 'focussash').map(x => ({ name: x.f.m.name, move: x.r[0], first: x.f.m.speed > m.speed || x.r[3].priority > 0 }))).slice(0, 6));
	}

	// ---------- each Pokémon ----------
	const W = matchups.reduce((a, x) => a + (x.share || 1), 0), rate = (m, k) => matchups.filter(x => (x[k] ?? []).includes(m.species)).reduce((a, x) => a + (x.share || 1), 0) / (W || 1);
	const pokemon = T.map(m => {
		const tips = [], lead = rate(m, 'lead'), back = rate(m, 'back'), partner = f => names(T.filter(x => x !== m && f(x)).slice(0, 2));
		const sash = id(m.item) === 'focussash', role = [];
		if (m.mega) role.push('Mega attacker'); else if (m.attacks.length >= 3 || m.locked) role.push('attacker');
		if (m.has('tailwind')) role.push('Tailwind'); if (m.has('trickroom')) role.push('Trick Room'); if (WEATHER[m.ability] ?? WEATHER[m.first]) role.push(WEATHER[m.ability] ?? WEATHER[m.first]);
		if (m.has('followme', 'ragepowder')) role.push('redirection'); if (m.has('fakeout')) role.push('Fake Out'); if (m.ability === 'intimidate' || m.first === 'intimidate') role.push('Intimidate');
		if (m.has('lastrespects')) role.push('late-game finisher'); if (m.has('auroraveil')) role.push('Aurora Veil'); if (!role.length) role.push('support');
		// moves and items
		const strong = m.attacks.filter(v => m.types.includes(v.type)).sort((a, b) => (b.basePower ?? 0) - (a.basePower ?? 0))[0];
		if (m.attacks.some(v => FULLHP.includes(v.id))) { const v = m.attacks.find(v => FULLHP.includes(v.id)); tips.push(`${v.name} is strongest at full HP (150 power) and fades as it takes damage. Get it in without being hit: lead it, or bring it in after a knockout, and attack at once.`); }
		if (id(m.item) === 'choicescarf') tips.push(`Choice Scarf: ${m.speed} Speed, but locked into the first move it picks until it switches. Choose the move for this turn and the next, and switch out when it is stuck in a bad one. Check first that nothing they can switch in is immune to it.`);
		else if (m.locked) tips.push(`${m.item} locks it into one move until it switches, so plan the switch as well as the attack.`);
		if (m.spread.length) tips.push(`${list([...new Set(m.spread.map(v => v.name))])} ${m.spread.length > 1 ? 'hit' : 'hits'} both opponents at 75% power each. Best early, when both slots are filled.${m.spread.some(v => v.target === 'allAdjacent') ? ` ${list(m.spread.filter(v => v.target === 'allAdjacent').map(v => v.name))} also hits your partner.` : ''}`);
		if (m.has('fakeout')) tips.push('Fake Out only works on the turn it enters. Use it to give the partner a free turn, then attack or switch out so you can use it again later. It fails against Ghost types and, for grounded targets, in Psychic Terrain.');
		if (m.has('followme', 'ragepowder')) tips.push(`${m.move('followme') ?? m.move('ragepowder')} draws single-target moves for a turn. Click it when the partner sets up or needs one safe attack. It doesn't stop spread moves.`);
		if (m.has('trickroom')) tips.push('Trick Room moves last in the turn, so cover it: Fake Out, redirection, a Focus Sash or their attack going elsewhere. Using it again while it is up ends it.');
		if (m.has('tailwind') && !m.has('fakeout')) tips.push(`Set Tailwind when ${m.name} is not about to be knocked out, or trade it for the Tailwind if the two in the back profit from it.`);
		const boost = BOOSTS.find(b => m.has(b)); if (boost) tips.push(`${m.move(boost)} needs a free turn: next to ${partner(x => x.has('fakeout', 'followme', 'ragepowder')) || 'a partner they must answer'}, or when they are likely to protect or switch.`);
		if (m.priority.length) { const sp = m.priority.find(v => v.id === 'suckerpunch'), rest = m.priority.filter(v => v !== sp).map(v => v.name); tips.push(`${rest.length ? `${list(rest)} ${rest.length > 1 ? 'go' : 'goes'} before faster Pokémon: use ${rest.length > 1 ? 'them' : 'it'} to finish weakened targets.${rest.includes('Grassy Glide') ? ' Grassy Glide needs Grassy Terrain for that.' : ''} ` : ''}${sp ? 'Sucker Punch only works if the target attacks that turn. Mix in the other attack once they start using Protect or status moves.' : ''}`.trim()); }
		if (m.ability === 'defiant' || m.ability === 'competitive') tips.push(`${m.ability === 'defiant' ? 'Defiant: Attack' : 'Competitive: Special Attack'} rises two stages whenever an opponent lowers its stats. Bring it against Intimidate, Parting Shot and Icy Wind, and try to be on the field when Intimidate enters.`);
		if (m.ability === 'supremeoverlord') tips.push('Supreme Overlord: it hits 10% harder for each fainted teammate when it enters, so it is a good last or second-last Pokémon.');
		if (m.ability === 'intimidate' || m.first === 'intimidate') tips.push(`Intimidate lowers both opponents' Attack each time it enters${m.mega && m.ability !== 'intimidate' ? ' (before it Mega Evolves)' : ''}. Avoid that into Defiant and Competitive (Kingambit, Milotic).`);
		if (m.ability === 'contrary') tips.push(`Contrary turns stat drops around: ${m.has('closecombat') ? 'Close Combat raises both its defenses instead of lowering them, so it gets harder to knock out with every use. ' : ''}Intimidate raises its Attack. Mega Evolve on the first turn it can.`);
		if (m.ability === 'unburden') tips.push(`Unburden doubles its Speed once its ${m.item} is used up${/seed/i.test(m.item) ? ', which happens as soon as the terrain is there: bring it in with the terrain setter' : id(m.item) === 'whiteherb' ? ', for example by Close Combat\'s own stat drops or Intimidate' : ''}. Switching out ends that.`);
		if (m.ability === 'lightningrod') tips.push('Lightning Rod draws Electric moves away from the partner and raises its Special Attack.');
		if (m.ability === 'flashfire') tips.push('Flash Fire: it is immune to Fire moves and its own get stronger after one. Switch it in on Heat Wave or Flare Blitz.');
		if (m.ability === 'armortail') tips.push('Armor Tail: the opponents can\'t use priority moves on your side while it is out. No Fake Out, Sucker Punch or Grassy Glide.');
		if (m.ability === 'shadowtag') tips.push('Shadow Tag: they can\'t switch out while it is on the field (Ghost types can). Once a bad matchup is in front of it, keep it there.');
		if (m.ability === 'prankster') tips.push('Prankster gives its status moves priority. Dark types are immune to the ones aimed at them.');
		if (m.has('allyswitch')) tips.push('Ally Switch swaps places with the partner, so their attacks hit the wrong one. Use it when you know which slot they want, and don\'t repeat it: it often fails the second time in a row.');
		if (m.has('encore')) tips.push('Encore after a Protect, Tailwind or Fake Out locks the target into it. You need to move after they did, or on the next turn before them.');
		if (m.has('hypnosis', 'sleeppowder', 'spore')) tips.push(`${m.move('hypnosis') ?? m.move('sleeppowder') ?? m.move('spore')} takes a Pokémon out for a turn or more${m.has('spore') ? '' : ', but it can miss, so don\'t need it to hit'}.`);
		if (m.has('taunt')) tips.push('Taunt stops Trick Room, Tailwind, Follow Me and Protect. Aim it at the setter.');
		const piv = PIVOTS.filter(p => m.has(p)).map(p => m.move(p)); if (piv.length) tips.push(`${list(piv)} lets it leave safely: use it to bring in an attacker${m.has('fakeout') || m.ability === 'intimidate' ? ', then come back for another round of ' + (m.has('fakeout') ? 'Fake Out' : 'Intimidate') : ''}.`);
		if (m.has('wideguard')) tips.push('Wide Guard blocks spread moves for both of you: click it into Heat Wave, Rock Slide, Hyper Voice or Dazzling Gleam.');
		if (m.has('helpinghand')) tips.push('Helping Hand adds 50% to the partner\'s attack. Use it when that turns a near miss into a knockout.');
		if (m.has('snarl', 'icywind', 'electroweb', 'strugglebug')) tips.push(`${list(['snarl', 'icywind', 'electroweb', 'strugglebug'].filter(x => m.has(x)).map(x => m.move(x)))} weakens both opponents even when the damage is small. Don't use it next to a Defiant or Competitive opponent.`);
		if (m.has('perishsong')) tips.push('Perish Song counts for everyone on the field, your own included. Switch your singers out before the count ends.');
		if (sash) tips.push(`Focus Sash: it survives any single hit from full HP, so it can always make one move. Sand, a spread hit first or two attackers break it${m.has('fakeout') ? '' : ', so don\'t switch it into attacks'}.`);
		if (id(m.item) === 'assaultvest') tips.push('Assault Vest: 50% more Special Defense and no status moves, so it can\'t protect itself. Switch instead when both opponents aim at it.');
		if (m.has('protect', 'detect', 'spikyshield')) { if (m.mega) tips.push('Use Protect on the turn they are most likely to double into it, or to run out their Tailwind or Trick Room.'); }
		if (tips.length < 2 && strong) tips.push(`${strong.name} is its main attack. Aim it at whatever can't switch in a resistance.`);
		let where;
		if (m.has('lastrespects')) where = 'Keep it in the back and bring it in once one or two teammates have fainted.';
		else if (matchups.length && lead + back < 0.25) where = `A specialist: our tests bring it into few matchups.${lead + back > 0 ? ' See the table for which.' : ''}`;
		else if (matchups.length && lead > 1.5 * back) where = `Usually lead it${m.has('fakeout') ? ' and use Fake Out on turn 1' : ''}.`;
		else if (matchups.length && back > 1.5 * lead) where = 'Usually keep it in the back and bring it in on a free switch: after a knockout, or while the partner protects.';
		else if (matchups.length) where = 'It works both as a lead and from the back, depending on the opponent.';
		else where = m.has('fakeout', 'tailwind', 'trickroom', 'followme') ? 'A natural lead.' : 'Lead it when the opponent has little that threatens it, otherwise keep it in the back.';
		const next = (() => { const c = new Map(); for (const x of matchups) { const g = [x.lead, x.back].find(g => g?.includes(m.species)); if (g && g === x.lead) for (const s of g) if (s !== m.species) c.set(s, (c.get(s) ?? 0) + (x.share || 1)); } return [...c].sort((a, b) => b[1] - a[1])[0]?.[0]; })();
		if (next && lead > 0.1) where += ` Best next to ${T.find(x => x.species === next)?.name ?? next}.`;
		const r = role.join(', ');
		return { species: m.species, name: m.name, item: m.item, role: r[0].toUpperCase() + r.slice(1), where, tips: tips.filter(Boolean), beats: (beats.get(m) ?? []).map(x => `${x.name} (${x.move})`), fears: (fears.get(m) ?? []).map(x => `${x.name} (${x.move}${x.first ? '' : ', but you move first'})`), lead, back };
	});

	// ---------- speed, rules, opponents ----------
	const speeds = T.map(m => ({ name: m.name, speed: m.speed, how: [id(m.item) === 'choicescarf' ? 'with Choice Scarf' : '', m.ability === 'unburden' ? `${m.speed * 2} after Unburden` : ''].filter(Boolean).join(', '), ...(F.length ? { under: uniq(F.filter(f => f.m.speed > m.speed).map(f => ({ name: label(f.m) }))).slice(0, 6).map(x => x.name) } : {}) })).sort((a, b) => b.speed - a.speed);
	const rules = ['Before each turn, ask what they knock out if you do nothing. If they threaten both your Pokémon, protect or switch one and trade with the other.'];
	if (prio.length) rules.push(`You have priority (${list(uniq(prio.map(m => ({ name: m.priority[0].name }))).map(x => x.name))}). It cleans up weakened targets at the end, so chip damage early is worth it.`);
	if (T.filter(m => m.locked).length) rules.push('A Choice item tells them your next move. Expect a switch or Protect on the second turn.');
	rules.push('Stay two against two as long as you can. A switch that saves a healthy Pokémon is usually better than a small hit.');
	const M = matchups.map(x => {
		const o = opponents.find(o => (o.id && o.id === x.id) || o.name === x.name); if (!o) return { ...x, tip: '' };
		const them = readTeam(o.team, dex), four = T.filter(m => [...(x.lead ?? []), ...(x.back ?? [])].includes(m.species)), t = [];
		if (them.some(m => m.has('trickroom'))) t.push(`${names2(them.filter(m => m.has('trickroom')))} can set Trick Room: ${fake.some(m => four.includes(m)) ? 'Fake Out it or ' : ''}attack it with both on turn 1${slow.some(m => four.includes(m)) ? `, or let ${names2(four.filter(m => slow.includes(m)))} use the room` : ''}.`);
		else if (them.some(m => m.has('tailwind'))) t.push(`Expect Tailwind from ${names2(them.filter(m => m.has('tailwind')).slice(0, 2))}.`);
		if (damage) {
			const danger = them.map(b => ({ b, n: four.filter(a => { const r = best(b, a); return r && r[1] >= 100; }).length })).sort((p, q) => q.n - p.n).filter(d => d.n >= 2).slice(0, 2);
			for (const d of danger.slice(0, 1)) { const ans = four.map(a => ({ a, r: best(a, d.b) })).filter(z => z.r).sort((p, q) => q.r[1] - p.r[1])[0]; t.push(`${d.b.name} is the biggest threat: it knocks out ${names2(four.filter(a => best(d.b, a)?.[1] >= 100))} in one hit.${ans && ans.r[1] >= 50 ? ` ${ans.a.name}'s ${ans.r[0]} ${ans.r[1] >= 100 ? 'knocks it out' : ans.r[1] + ans.r[2] >= 200 ? 'usually knocks it out' : `does about ${Math.round((ans.r[1] + ans.r[2]) / 2)}%`}.` : ''}`); }
		}
		if (them.some(m => (m.ability === 'intimidate' || m.first === 'intimidate')) && four.some(m => m.ability === 'defiant')) t.push(`Their Intimidate raises ${names2(four.filter(m => m.ability === 'defiant'))}'s Attack.`);
		return { ...x, tip: t.join(' ') };
	});
	return { style, plan, pokemon, speeds, rules, matchups: M };
	function names2(a) { return list(a.map(m => m.name)); }
}
