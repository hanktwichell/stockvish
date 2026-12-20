// Team specifications: base sets + the benchmarks their Stat Point spreads are
// optimized for. `node scripts/build-teams.mjs` turns these into teams/*.txt.
//
// Benchmarks reference the meta threat library (meta/threats.txt), i.e. the
// most common Reg M-D sets with standard offensive spreads.
import path from 'node:path';
import { loadSets, battleForm } from '../src/analysis.mjs';
import { toID } from '../src/dex.mjs';

const THREATS = loadSets(path.resolve(import.meta.dirname, '../meta/threats.txt'));
const T = (name, patch = {}) => {
	const set = THREATS.find(s => toID(s.name || s.species) === toID(name));
	if (!set) throw new Error(`threat ${name} not found`);
	const mon = battleForm(set);
	Object.assign(mon.boosts, patch.boosts || {});
	return mon;
};
const GRASSY = { terrain: 'grassy' };
const SUN = { weather: 'sun' };
const bulk = s => s.hp * s.def * s.spd / 1e4;
const intimidated = name => T(name, { boosts: { atk: -1 } });

export const TEAMS = [
	// ---------------------------------------------------------------------------------
	{
		id: 'floette-goodstuff',
		name: 'Mega Floette Goodstuff',
		summary: 'Double Fake Out + Intimidate balance; Mega Floette or Mega Garchomp-Z as the win condition, Basculegion cleans late.',
		members: [
			{
				set: { species: 'Floette-Eternal', item: 'Floettite', ability: 'Flower Veil',
					moves: ['Dazzling Gleam', 'Moonblast', 'Calm Mind', 'Protect'] },
				optimize: {
					natures: ['Modest'], vary: ['hp', 'def', 'spa'], objective: 'spa',
					benches: [
						{ survive: { attacker: T('Sneasler'), move: 'Dire Claw' } },
						{ survive: { attacker: T('Rillaboom'), move: 'Wood Hammer', field: GRASSY } },
						{ ko: { defender: T('Garchomp'), move: 'Dazzling Gleam' } },
						{ ko: { defender: T('Salamence'), move: 'Dazzling Gleam' } },
					],
				},
			},
			{
				set: { species: 'Incineroar', item: 'Sitrus Berry', ability: 'Intimidate', nature: 'Adamant',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Fake Out', 'Flare Blitz', 'Parting Shot', 'Throat Chop'] },
				notes: 'Fast spread chosen by simulation (Dec 2026 spread search, results/spreads/floette-goodstuff.md): with Speed 112 it outspeeds uninvested Rillaboom (105), Heatran, Primarina and Kingambit, so its Fake Out goes first in Fake Out wars against them, and Parting Shot lands before their attacks. Whole team, three fresh seeds, pilot pool (with the bulky Sneasler below): 60.4% → 64.3% against the strongest half of the gauntlet and 63.1% → 67.5% against the weakest. The standard bulky build (Careful 32 HP / 17 Def / 17 SpD) was the worst tested (55.4% / 61.1%), and the old Adamant 32 HP / 32 Atk sits between. 183 Atk Flare Blitz OHKOs AV Rillaboom, Gholdengo and Mega Raichu-Y; Throat Chop over Darkest Lariat silences Liquid Voice Primarina and Aerilate Salamence.'
			},
			{
				set: { species: 'Rillaboom', item: 'Assault Vest', ability: 'Grassy Surge',
					moves: ['Fake Out', 'Grassy Glide', 'Wood Hammer', 'High Horsepower'] },
				optimize: {
					natures: ['Adamant'], vary: ['hp', 'atk', 'def', 'spe'], objective: 'atk',
					benches: [
						{ survive: { attacker: T('Heatran'), move: 'Heat Wave' } },
						{ survive: { attacker: T('Salamence'), move: 'Hyper Voice' } },
						{ survive: { attacker: T('Sneasler'), move: 'Dire Claw' } },
					],
				},
			},
			{
				set: { species: 'Sneasler', item: 'Grassy Seed', ability: 'Unburden', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Close Combat', 'Dire Claw', 'Rock Slide', 'Protect'] },
				notes: 'Grassy Seed fires on our own Rillaboom\'s terrain: +1 Def and Unburden doubles Speed from turn 1. With Unburden, uninvested Speed (140 → 280) still outspeeds the whole meta, so the Speed points go to HP and Adamant (Dec 2026 spread search: +2.2 for the team on its own, +3.9 against the strongest half together with the fast Incineroar). Without the seed it is slow (140): lead it with Rillaboom.',
			},
			{
				set: { species: 'Basculegion', item: 'Choice Scarf', ability: 'Adaptability',
					moves: ['Last Respects', 'Wave Crash', 'Aqua Jet', 'Flip Turn'] },
				optimize: {
					natures: ['Jolly', 'Adamant'], vary: ['hp', 'atk', 'spe'], objective: 'atk',
					benches: [{ outspeed: 200, label: 'max Speed Timid Mega Raichu-Y' }],
				},
				notes: 'Only 24 Spe is needed: Jolly Scarf 201 clears Mega Raichu-Y (200), Sneasler (189), Mega Froslass (189) and Whimsicott (184); the spare points go to HP.',
			},
			{
				tune: true,
				set: { species: 'Garchomp', item: 'Garchompite Z', ability: 'Rough Skin', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Draco Meteor', 'Earth Power', 'Power Gem', 'Protect'] },
				notes: 'Mega Garchomp-Z (Dragon, Levitate, 223 Speed) is the second Mega option for Heatran/Raichu/Floette-mirror-heavy teams.',
			},
		],
	},
	// ---------------------------------------------------------------------------------
	{
		id: 'raichu-salamence-offense',
		name: 'Mega Raichu-Y / Mega Salamence Offense',
		summary: 'Fake Out + No Guard Zap Cannon/Focus Blast pressure, Mega Salamence Tailwind mode, Heatran/Rillaboom/Gholdengo core.',
		members: [
			{
				tune: true,
				set: { species: 'Raichu', item: 'Raichunite Y', ability: 'Lightning Rod', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Fake Out', 'Zap Cannon', 'Focus Blast', 'Protect'] },
				notes: 'No Guard makes 120 BP Zap Cannon (100% paralysis) and Focus Blast never miss. Lightning Rod before Mega-evolving draws Regieleki\'s Electric attacks.',
			},
			{
				tune: true,
				set: { species: 'Salamence', item: 'Salamencite', ability: 'Intimidate', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Hyper Voice', 'Dragon Pulse', 'Tailwind', 'Protect'] },
				notes: 'Dragon Pulse over Draco Meteor (Dec 2026 move and item search, results/edits/raichu-salamence-offense.md): +0.7 on the screen and +1.4 on confirmation, then against the strongest half of the gauntlet 60.9% → 61.4% and against the weakest 62.0% → 66.3% on fresh seeds. Draco Meteor\'s −2 SpA cost the spread Hyper Voices that are this set\'s real job.',
			},
			{
				set: { species: 'Rillaboom', item: 'Assault Vest', ability: 'Grassy Surge',
					moves: ['Fake Out', 'Grassy Glide', 'Wood Hammer', 'High Horsepower'] },
				optimize: {
					natures: ['Adamant'], vary: ['hp', 'atk', 'def', 'spe'], objective: 'atk',
					benches: [
						{ survive: { attacker: T('Heatran'), move: 'Heat Wave' } },
						{ survive: { attacker: T('Salamence'), move: 'Hyper Voice' } },
						{ survive: { attacker: T('Sneasler'), move: 'Dire Claw' } },
					],
				},
			},
			{
				set: { species: 'Heatran', item: 'Shuca Berry', ability: 'Flash Fire',
					moves: ['Heat Wave', 'Earth Power', 'Flash Cannon', 'Protect'] },
				optimize: {
					natures: ['Modest'], vary: ['hp', 'spa', 'spd', 'spe'], objective: 'spa',
					benches: [
						{ survive: { attacker: T('Rillaboom'), move: 'High Horsepower', field: GRASSY } },
						{ survive: { attacker: T('Primarina'), move: 'Hyper Voice' } },
						{ survive: { attacker: T('Garchomp-MegaZ'), move: 'Earth Power' } },
						{ outspeed: 97, label: 'uninvested Heatran (mirror)' },
					],
				},
			},
			{
				set: { species: 'Sneasler', item: 'Grassy Seed', ability: 'Unburden', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Close Combat', 'Dire Claw', 'Rock Slide', 'Protect'] },
				notes: 'The Floette team\'s set (Dec 2026 member search, results/members/raichu-salamence-offense.md). Our Rillaboom\'s Grassy Terrain fires the seed on turn 1: +1 Def and Unburden doubles its Speed (140 → 280), so the Speed points go to HP. Over the Jolly White Herb set, against the strongest half of the gauntlet 53.5% → 62.2%, then 53.9% → 58.1% on fresh seeds (all 17 lists 58.3% → 62.3% and 56.0% → 59.6%). Lead it with Rillaboom.',
			},
			{
				set: { species: 'Gholdengo', item: 'Choice Specs', ability: 'Good as Gold', nature: 'Modest',
					sps: { hp: 32, spa: 32, spe: 2 }, moves: ['Make It Rain', 'Shadow Ball', 'Power Gem', 'Trick'] },
				notes: 'Replaced Primarina after simulation: Steel/Ghost is immune to Fake Out and Close Combat and resists Ice, Good as Gold blocks Encore, Parting Shot and status, and Make It Rain / Shadow Ball hit Mega Froslass super-effectively. Modest 32 HP / 32 SpA (the most-used Zard / Whimsicott list\'s spread) over the 15 HP / 12 Def / 32 SpA / 7 SpD benchmark spread: positive in all three tests of the Dec 2026 member search, and with the Grassy Seed Sneasler the team went from 56.0% to 62.3% on fresh seeds (strongest half 53.9% → 60.4%, weakest 57.8% → 64.0%).',
			},
		],
	},
	// ---------------------------------------------------------------------------------
	{
		id: 'sun-psyterrain-tailwind',
		name: 'Charizard-Y / Kingambit Psychic Terrain Tailwind',
		summary: 'Indeedee-F Psychic Terrain shuts off Fake Out and Grassy Glide; Whimsicott Tailwind; Mega Charizard-Y + Regidrago Dragon Energy, with Kingambit over the source list\'s Mega Metagross.',
		members: [
			{
				set: { species: 'Charizard', item: 'Charizardite Y', ability: 'Blaze', nature: 'Modest',
					sps: { hp: 32, spa: 32, spd: 2 }, moves: ['Heat Wave', 'Weather Ball', 'Solar Beam', 'Protect'] },
				notes: 'Modest 32 HP / 32 SpA over Timid max Speed: on a Tailwind team Speed points are wasted once Tailwind is up, and Modest sun Heat Wave hits much harder. +3.3 for the team on its own, the biggest single gain in the Dec 2026 spread search (results/spreads/sun-psyterrain-tailwind.md); with the other three bulky changes the team went from 42.4% to 48.3% against the strongest half of the gauntlet and from 53.4% to 60.1% against the weakest (whole-team test, three fresh seeds, pilot pool).',
			},
			{
				set: { species: 'Kingambit', item: 'Black Glasses', ability: 'Supreme Overlord', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Protect'] },
				notes: 'Replaced Mega Metagross (Dec 2026 member search, results/members/sun-psyterrain-tailwind.md): against the strongest half of the gauntlet 52.0% → 55.1%, then 49.4% → 51.8% on fresh seeds; against the weakest half 61.0% → 64.2% and 58.7% → 63.8% (pilot pool). Charizard-Y is now the only Mega. Kowtow Cleave never misses and hits the Ghosts and Psychics that Metagross walled itself against; Supreme Overlord grows as our side falls. Sucker Punch fails into grounded foes under our own Psychic Terrain, so it is for Flying targets and after the terrain ends. Set from the Whimsicott / Floette / Zard list.',
			},
			{
				set: { species: 'Regidrago', item: 'Sitrus Berry', ability: "Dragon's Maw",
					moves: ['Dragon Energy', 'Draco Meteor', 'Earth Power', 'Protect'] },
				notes: 'Sitrus Berry over Life Orb (Dec 2026 move and item search, results/edits/sun-psyterrain-tailwind.md): +1.6 on the screen and +3.1 on confirmation, then against the strongest half of the gauntlet 50.0% → 53.0% and against the weakest 62.0% → 64.7% in a whole-team test on fresh seeds. Dragon Energy\'s power depends on its own HP, so staying healthy matters more than the Life Orb boost, which also cost it 10% per attack.',
				optimize: {
					natures: ['Modest'], vary: ['hp', 'def', 'spa', 'spd'], objective: 'spa',
					benches: [
						{ survive: { attacker: T('Sneasler'), move: 'Close Combat' } },
						{ survive: { attacker: T('Rillaboom'), move: 'Wood Hammer', field: GRASSY } },
					],
				},
			},
			{
				set: { species: 'Indeedee-F', item: 'Rocky Helmet', ability: 'Psychic Surge',
					moves: ['Follow Me', 'Helping Hand', 'Psychic', 'Protect'] },
				optimize: {
					natures: ['Bold', 'Calm'], vary: ['hp', 'def', 'spd'], objective: bulk,
					benches: [
						{ survive: { attacker: T('Sneasler'), move: 'Close Combat' } },
						{ survive: { attacker: T('Incineroar'), move: 'Throat Chop' } },
						{ survive: { attacker: T('Charizard'), move: 'Heat Wave', field: SUN } },
					],
				},
				notes: 'Psychic Terrain blocks priority into our grounded Pokémon: Fake Out, Grassy Glide, Sucker Punch, Aqua Jet and Prankster Encore all fail.',
			},
			{
				set: { species: 'Whimsicott', item: 'Focus Sash', ability: 'Prankster', nature: 'Calm',
					sps: { hp: 32, def: 17, spd: 17 }, moves: ['Tailwind', 'Moonblast', 'Encore', 'Protect'] },
				notes: 'Encore is itself blocked by our own Psychic Terrain against grounded targets; use it on turns without terrain or into Flying/Levitate foes. No Speed: Prankster Tailwind goes first anyway, so the points go to bulk (Calm 32 HP / 17 Def / 17 SpD, Dec 2026 spread search (results/spreads/sun-psyterrain-tailwind.md); with the other three bulky changes the team went from 42.4% to 48.3% against the strongest half of the gauntlet and from 53.4% to 60.1% against the weakest (whole-team test, three fresh seeds, pilot pool).)',
			},
			{
				set: { species: 'Sneasler', item: 'Psychic Seed', ability: 'Unburden', nature: 'Adamant',
					sps: { hp: 32, atk: 32, def: 2 }, moves: ['Close Combat', 'Dire Claw', 'Rock Slide', 'Protect'] },
				notes: 'Psychic Seed on Indeedee\'s terrain: +1 SpD and Unburden from turn 1, so uninvested Speed (140 → 280) is enough and the points go to HP with an Adamant nature (Dec 2026 spread search (results/spreads/sun-psyterrain-tailwind.md); with the other three bulky changes the team went from 42.4% to 48.3% against the strongest half of the gauntlet and from 53.4% to 60.1% against the weakest (whole-team test, three fresh seeds, pilot pool).)',
			},
		],
	},
	// ---------------------------------------------------------------------------------
	{
		id: 'tyranitar-sand',
		name: 'Mega Tyranitar Sand',
		summary: 'Mega Tyranitar sand + Sand Rush Excadrill, Mega Staraptor Tailwind, Fake Out Sneasler and Life Orb Dragapult (Will-O-Wisp) against the physical attackers that wall sand.',
		members: [
			{
				set: { species: 'Tyranitar', item: 'Tyranitarite', ability: 'Sand Stream',
					moves: ['Rock Slide', 'Knock Off', 'Dragon Dance', 'Protect'] },
				optimize: {
					natures: ['Adamant', 'Jolly'], vary: ['hp', 'atk', 'spd', 'spe'], objective: 'atk',
					benches: [
						{ survive: { attacker: T('Primarina'), move: 'Moonblast', field: { weather: 'sand' } } },
						{ survive: { attacker: T('Garchomp-MegaZ'), move: 'Earth Power', field: { weather: 'sand' } } },
						{ outspeed: 133, label: '133 (so +1 Speed beats max Speed Mega Raichu-Y at 200)' },
					],
				},
			},
			{
				tune: { minSpe: 139 },  // Sand Rush: 2x Speed must beat Regieleki (277)
				set: { species: 'Excadrill', item: 'Focus Sash', ability: 'Sand Rush', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['High Horsepower', 'Iron Head', 'Rock Slide', 'Protect'] },
			},
			{
				tune: true,
				set: { species: 'Gholdengo', item: 'Choice Specs', ability: 'Good as Gold',
					moves: ['Make It Rain', 'Shadow Ball', 'Power Gem', 'Trick'] },
				optimize: {
					natures: ['Modest'], vary: ['hp', 'spa', 'spd', 'spe'], objective: 'spa',
					benches: [
						{ survive: { attacker: T('Heatran'), move: 'Heat Wave' } },
						{ outspeed: 105, label: 'uninvested Adamant Rillaboom' },
					],
				},
			},
			{
				set: { species: 'Sneasler', item: 'White Herb', ability: 'Unburden', nature: 'Adamant',
					sps: { hp: 32, def: 32, spd: 2 }, moves: ['Fake Out', 'Close Combat', 'Dire Claw', 'Protect'] },
				notes: 'Replaced Milotic (Dec 2026), together with Dragapult over Sinistcha: against the eight strongest gauntlet lists the team went from 44.5% / 43.1% to 58.2% / 57.8% (two independent pairs of seeds, pilot pool). Fake Out and Close Combat answer the Rillaboom, Heatran and Kingambit that walled the old team; White Herb resets the Close Combat drops and fires Unburden. Spread: Adamant 32 HP / 32 Def by simulation (see Staraptor): it lives to Fake Out and Close Combat more than once, and after White Herb fires Unburden doubles its uninvested 140 Speed.',
			},
			{
				set: { species: 'Dragapult', item: 'Life Orb', ability: 'Clear Body', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Shadow Ball', 'Draco Meteor', 'Will-O-Wisp', 'Protect'] },
				notes: 'Replaced Sinistcha (Dec 2026, see Sneasler). Immune to Fake Out and Close Combat, burns the physical attackers (Sneasler, Rillaboom, Kingambit, Arcanine) that beat Tyranitar and Excadrill, and outspeeds the meta at 213.',
			},
			{
				set: { species: 'Staraptor', item: 'Staraptite', ability: 'Intimidate', nature: 'Adamant',
					sps: { hp: 32, def: 17, spd: 17 }, moves: ['Brave Bird', 'Close Combat', 'Tailwind', 'Protect'] },
				notes: 'Mega Staraptor has Contrary: Close Combat raises its Def/SpD instead of lowering them, so bulk compounds. Adamant 32 HP / 17 Def / 17 SpD over Jolly max offense by simulation (Dec 2026 spread search, results/spreads/tyranitar-sand.md): every bulky spread scored +2.5 to +3.0 for the team; with the bulky Sneasler the team went from 59.7% to 62.5% against the strongest half of the gauntlet and from 59.1% to 62.0% against the weakest (whole-team test, three fresh seeds, pilot pool). It sets Tailwind, so its own Speed matters less.',
			},
		],
	},
// ---------------------------------------------------------------------------------
	{
		id: 'salamence-kingambit-arcanine',
		name: 'Mega Salamence / Kingambit / Arcanine-Hisui',
		summary: 'Built from the highest-WR Reg M-D list on Pikalytics (75.4%, 52-17): Fake Out + Intimidate pressure, Mega Salamence Tailwind spread damage, Kingambit and Arcanine-H as priority cleaners; Specs Gholdengo and Annihilape over the source list\'s Mega Raichu-Y and Sneasler.',
		members: [
			{
				tune: true,
				set: { species: 'Salamence', item: 'Salamencite', ability: 'Intimidate', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Hyper Voice', 'Dragon Pulse', 'Tailwind', 'Protect'] },
				notes: 'Dragon Pulse over Draco Meteor (Dec 2026 move and item search, results/edits/salamence-kingambit-arcanine.md): every replacement for Draco Meteor screened positive, and in a whole-team test on fresh seeds Dragon Pulse went 59.5% → 62.5% against the strongest half and 61.2% → 62.3% against the weakest (Brick Break: 62.9% / 59.4%). The Raichu team\'s Salamence made the same change.',
			},
			{
				tune: true,
				set: { species: 'Annihilape', item: 'Sitrus Berry', ability: 'Defiant', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Rage Fist', 'Drain Punch', 'Bulk Up', 'Protect'] },
				notes: 'Replaced Fake Out Sneasler (Dec 2026 member search, results/members/salamence-kingambit-arcanine.md): against the strongest half of the gauntlet 58.9% → 64.7%, then 59.3% → 62.0% on fresh seeds (pilot pool; all 17 lists 58.6% → 62.4% and 59.0% → 60.7%). Fighting/Ghost is immune to Fake Out and Extreme Speed, a second Defiant punishes Intimidate, and Rage Fist grows every time it is hit. Set from the Latios / Annihilape veil list.',
			},
			{
				set: { species: 'Gholdengo', item: 'Choice Specs', ability: 'Good as Gold', nature: 'Modest',
					sps: { hp: 32, def: 2, spa: 32 }, moves: ['Make It Rain', 'Shadow Ball', 'Power Gem', 'Trick'] },
				notes: 'Replaced Mega Raichu-Y after simulation (Dec 2026): against the 16 other gauntlet lists 49.5% → 57.2% (greedy pilot) and 53.0% → 56.7% (pilot pool), where the source list scores 48.2% / 52.5%. Steel/Ghost is immune to Fake Out and Close Combat, and Make It Rain answers Mega Floette and Mega Froslass. Modest 32 HP / 32 SpA over the 15 HP / 12 Def / 32 SpA / 7 SpD benchmark spread (Dec 2026 spread search with Annihilape in, results/spreads/salamence-kingambit-arcanine.md): +1.3 on confirmation, then against the strongest half 57.7% → 62.7% in a whole-team test on fresh seeds (weakest half 61.1% → 61.2%).',
			},
			{
				set: { species: 'Arcanine-Hisui', item: 'Focus Sash', ability: 'Rock Head', nature: 'Adamant',
					sps: { hp: 32, atk: 32, def: 2 }, moves: ['Flare Blitz', 'Extreme Speed', 'Head Smash', 'Protect'] },
				notes: 'Rock Head removes Head Smash and Flare Blitz recoil; Sash guarantees a hit. Adamant 32 HP / 32 Atk over Jolly max Speed by simulation (Dec 2026 spread search, results/spreads/salamence-kingambit-arcanine.md): +2.1 on the screen, +1.6 on confirmation and +1.1 in a whole-team test on fresh seeds. Small but positive every time: its job is Extreme Speed and Head Smash, which want power, and the extra HP keeps it healthier after Sash breaks.',
			},
			{
				set: { species: 'Kingambit', item: 'Life Orb', ability: 'Defiant',
					moves: ['Kowtow Cleave', 'Sucker Punch', 'Brick Break', 'Protect'] },
				optimize: {
					natures: ['Adamant'], vary: ['hp', 'atk', 'def', 'spd'], objective: 'atk',
					benches: [
						{ survive: { attacker: T('Heatran'), move: 'Heat Wave' } },
						{ survive: { attacker: T('Garchomp'), move: 'Stomping Tantrum' } },
						{ ko: { defender: T('Froslass'), move: 'Sucker Punch', minChance: 0.5 } },
					],
				},
				notes: 'Defiant punishes Intimidate; Sucker Punch picks off Mega Froslass and weakened attackers. Brick Break (over Iron Head) shatters Aurora Veil before it hits and gives Fighting coverage for opposing Kingambit; Gholdengo covers the Fairies Iron Head was for. It raised the head-to-head against the source list from 48% to 57% (10 preparation seeds, pilot pool).',
			},
			{
				set: { species: 'Rillaboom', item: 'Assault Vest', ability: 'Grassy Surge',
					moves: ['Fake Out', 'Grassy Glide', 'Wood Hammer', 'High Horsepower'] },
				optimize: {
					natures: ['Adamant'], vary: ['hp', 'atk', 'def', 'spe'], objective: 'atk',
					benches: [
						{ survive: { attacker: T('Heatran'), move: 'Heat Wave' } },
						{ survive: { attacker: T('Salamence'), move: 'Hyper Voice' } },
						{ survive: { attacker: T('Sneasler'), move: 'Dire Claw' } },
					],
				},
			},
		],
	},
	// ---------------------------------------------------------------------------------
	{
		id: 'gardevoir-trickroom',
		name: 'Mega Gardevoir / Indeedee Trick Room',
		summary: 'Based on AdityaKS\'s 13-1 list: Indeedee-F Follow Me + Trick Room under Psychic Terrain, Mega Gardevoir Pixilate Hyper Voice / Expanding Force, Fake Out Sneasler and Intimidate Incineroar over the source list\'s Terrakion and Talonflame.',
		members: [
			{
				set: { species: 'Gardevoir', item: 'Gardevoirite', ability: 'Trace',
					moves: ['Hyper Voice', 'Expanding Force', 'Trick Room', 'Protect'] },
				optimize: {
					natures: ['Quiet'], vary: ['hp', 'def', 'spa', 'spd'], objective: 'spa',
					benches: [
						{ survive: { attacker: T('Sneasler'), move: 'Dire Claw' } },
						{ survive: { attacker: T('Heatran'), move: 'Flash Cannon' } },
						{ ko: { defender: T('Garchomp'), move: 'Hyper Voice', opts: { spreadHit: true } } },
					],
				},
				notes: 'Quiet 0 Spe: moves first under Trick Room. Pixilate Hyper Voice hits both foes; Expanding Force becomes a 120 BP spread move in Psychic Terrain.',
			},
			{
				set: { species: 'Indeedee-F', item: 'Rocky Helmet', ability: 'Psychic Surge',
					moves: ['Follow Me', 'Helping Hand', 'Trick Room', 'Protect'] },
				optimize: {
					natures: ['Relaxed', 'Sassy'], vary: ['hp', 'def', 'spd'], objective: bulk,
					benches: [
						{ survive: { attacker: T('Kingambit'), move: 'Iron Head' } },
						{ survive: { attacker: T('Sneasler'), move: 'Dire Claw' } },
						{ survive: { attacker: T('Heatran'), move: 'Heat Wave', opts: { spreadHit: false } } },
					],
				},
				notes: 'Second Trick Room setter plus Follow Me. Psychic Terrain blocks Fake Out on the grounded Gardevoir.',
			},
			{
				set: { species: 'Regidrago', item: 'Life Orb', ability: "Dragon's Maw",
					moves: ['Dragon Energy', 'Draco Meteor', 'Earth Power', 'Protect'] },
				optimize: {
					natures: ['Quiet', 'Modest'], vary: ['hp', 'def', 'spa', 'spd'], objective: 'spa',
					benches: [{ survive: { attacker: T('Primarina'), move: 'Moonblast' } }],
				},
			},
			{
				set: { species: 'Incineroar', item: 'Sitrus Berry', ability: 'Intimidate', nature: 'Adamant',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Fake Out', 'Flare Blitz', 'Parting Shot', 'Throat Chop'] },
				notes: 'Replaced Talonflame (Dec 2026 member search, second round): against all 17 gauntlet lists 52.5% → 55.9%, then 51.1% → 56.2% on fresh seeds (pilot pool). Intimidate and Parting Shot protect the Trick Room turn better than a Tailwind mode the team rarely used. Same fast set as the Floette team\'s: a bulky Careful Incineroar did worse here too (51.5% on the same fresh seeds).',
			},
			{
				set: { species: 'Sneasler', item: 'White Herb', ability: 'Unburden', nature: 'Adamant',
					sps: { hp: 32, def: 32, spd: 2 }, moves: ['Fake Out', 'Close Combat', 'Dire Claw', 'Protect'] },
				notes: 'Replaced Terrakion (Dec 2026 member search, results/members/gardevoir-trickroom.md): against all 17 gauntlet lists 42.5% → 50.8% (three seeds, pilot pool), 39.7% → 50.0% against the strongest half. Fake Out covers the Trick Room turn on leads without Indeedee (our own Psychic Terrain blocks it into grounded foes once Indeedee is in), and after White Herb fires Unburden doubles its 140 Speed, so it is fast outside Trick Room and still useful inside it. Same set as the Sand team\'s.',
			},
			{
				tune: true,
				set: { species: 'Gengar', item: 'Gengarite', ability: 'Cursed Body', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Shadow Ball', 'Sludge Bomb', 'Icy Wind', 'Protect'] },
				notes: 'Second Mega option: Shadow Tag traps the opposing pair.',
			},
		],
	},
	// ---------------------------------------------------------------------------------
	{
		id: 'froslass-eleki-veil',
		name: 'Mega Froslass / Regieleki Aurora Veil',
		summary: 'Started from the Pikalytics Froslass / Regieleki / Garchomp veil list (gauntlet g02), the strongest list out of sample: Mega Froslass sets Aurora Veil in Snow Warning snow and spreads Blizzard, Regieleki Electrowebs for speed control, Rillaboom Fake Out and Grassy Glide.',
		members: [
			{
				set: { species: 'Froslass', item: 'Froslassite', ability: 'Cursed Body', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Blizzard', 'Shadow Ball', 'Aurora Veil', 'Protect'] },
				notes: 'Mega Froslass sets snow on entry, so Aurora Veil works and Blizzard never misses.',
			},
			{
				set: { species: 'Regieleki', item: 'Focus Sash', ability: 'Transistor', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Electroweb', 'Volt Switch', 'Thunderbolt', 'Protect'] },
				notes: 'Electroweb slows both foes; Volt Switch pivots to bring Froslass back in for another Veil.',
			},
			{
				set: { species: 'Garchomp', item: 'Life Orb', ability: 'Rough Skin', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Dragon Claw', 'Rock Slide', 'Stomping Tantrum', 'Protect'] },
			},
			{
				set: { species: 'Rillaboom', item: 'Assault Vest', ability: 'Grassy Surge', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Fake Out', 'Grassy Glide', 'Wood Hammer', 'High Horsepower'] },
			},
			{
				set: { species: 'Primarina', item: 'Leftovers', ability: 'Liquid Voice', nature: 'Modest',
					sps: { hp: 32, spa: 32, spd: 2 }, moves: ['Hyper Voice', 'Moonblast', 'Calm Mind', 'Protect'] },
			},
			{
				set: { species: 'Heatran', item: 'Shuca Berry', ability: 'Flash Fire', nature: 'Modest',
					sps: { hp: 32, spa: 32, spd: 2 }, moves: ['Heat Wave', 'Earth Power', 'Flash Cannon', 'Protect'] },
			},
		],
	},
];
