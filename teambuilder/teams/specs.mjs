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
		summary: 'The source list, played as published (Dec 2026 Engine check): Fake Out + No Guard Zap Cannon/Focus Blast pressure, Mega Salamence Tailwind mode, White Herb Fake Out Sneasler, Calm Mind Primarina, Heatran and Rillaboom.',
		members: [
			{
				set: { species: 'Raichu', item: 'Raichunite Y', ability: 'Lightning Rod', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Zap Cannon', 'Focus Blast', 'Fake Out', 'Protect'] },
				notes: 'Why the team is back to its source list: our tuned build (Specs Gholdengo for Primarina, Grassy Seed Sneasler, Dragon Pulse Salamence) beat this list in this simulator, but in the Engine (a Showdown-accurate simulator whose ratings track real tournament results) it lost to it: 41.1% vs 64.5% on 22 lists neither was tuned on, 49.4% vs 61.9% on the 8 online M-D lists. One change at a time on 30 unseen lists (results/engine/raichu-ablation.md): Gholdengo for Primarina 65.3% → 54.3%, Dragon Pulse for Draco Meteor → 58.0%, the Grassy Seed Sneasler → 64.0%, our Raichu spread → 66.7% (noise). No Guard makes 120 BP Zap Cannon (100% paralysis) and Focus Blast never miss; Lightning Rod before Mega-evolving draws Regieleki\'s Electric attacks.',
			},
			{
				set: { species: 'Sneasler', item: 'White Herb', ability: 'Unburden', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Close Combat', 'Dire Claw', 'Fake Out', 'Protect'] },
				notes: 'Second Fake Out. White Herb restores the Close Combat drops and triggers Unburden.',
			},
			{
				set: { species: 'Salamence', item: 'Salamencite', ability: 'Intimidate', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Hyper Voice', 'Draco Meteor', 'Tailwind', 'Protect'] },
				notes: 'Draco Meteor, not Dragon Pulse: the Engine rated the Dragon Pulse version 7 points lower.',
			},
			{
				set: { species: 'Primarina', item: 'Leftovers', ability: 'Liquid Voice', nature: 'Modest',
					sps: { hp: 32, spa: 32, spd: 2 }, moves: ['Hyper Voice', 'Moonblast', 'Calm Mind', 'Protect'] },
				notes: 'Liquid Voice turns Hyper Voice into a Water spread move; Calm Mind wins long games. Worth 11 points over Specs Gholdengo in the Engine.',
			},
			{
				set: { species: 'Rillaboom', item: 'Assault Vest', ability: 'Grassy Surge', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Fake Out', 'Grassy Glide', 'Wood Hammer', 'High Horsepower'] },
			},
			{
				set: { species: 'Heatran', item: 'Shuca Berry', ability: 'Flash Fire', nature: 'Modest',
					sps: { hp: 32, spa: 32, spd: 2 }, moves: ['Heat Wave', 'Earth Power', 'Flash Cannon', 'Protect'] },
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
		summary: 'Rebuilt (Dec 2026) from Ryan Loseto\'s VR December Challenge #1 top-4 list (9-2 of 280): Mega Tyranitar Dragon Dance + Sand Rush Excadrill, Mega Salamence Tailwind, Fake Out Rillaboom, with Specs Gholdengo over Primarina and the Grassy Seed Sneasler over White Herb Coaching.',
		members: [
			{
				set: { species: 'Tyranitar', item: 'Tyranitarite', ability: 'Sand Stream', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Rock Slide', 'Knock Off', 'Dragon Dance', 'Protect'] },
				notes: 'Why the rebuild: the previous Sand team (Staraptor / Dragapult / Sneasler around Tyranitar, Excadrill and Gholdengo) rated 63.2% against the gauntlet it was tuned on but 45.4% against eight newer online M-D lists, so it was overfit. Two member searches (from it and from this list) ranked swaps on the gauntlet plus those eight lists; the four best builds were then tested on 22 lists neither search used (official top cuts and top 16s, VR December Challenge and Maddo\'s Cup; 72 games x 3 seeds, pilot pool): this build 59.7%, the old team 58.1%, the two Mega Golisopod builds 57.2% and 58.2%. It is the only build at or near the top on every set: 63.1% gauntlet, 60.2% online lists, 59.7% unseen (results/members/sand-from-q09.md, results/candidates/sand-final2.md). The source list is one of the 22 unseen lists; this build scores 58% against it. Spreads on the source-list members are guessed (no Stat Points published).',
			},
			{
				set: { species: 'Salamence', item: 'Salamencite', ability: 'Intimidate', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Hyper Voice', 'Draco Meteor', 'Tailwind', 'Protect'] },
				notes: 'Special Mega Salamence (Aerilate Hyper Voice) with Tailwind, from the source list. Intimidate plus Tailwind covers the slow Tyranitar outside sand.',
			},
			{
				set: { species: 'Excadrill', item: 'Focus Sash', ability: 'Sand Rush', nature: 'Adamant',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['High Horsepower', 'Iron Head', 'Rock Slide', 'Protect'] },
			},
			{
				set: { species: 'Gholdengo', item: 'Choice Specs', ability: 'Good as Gold', nature: 'Modest',
					sps: { hp: 21, def: 8, spa: 32, spd: 3, spe: 2 }, moves: ['Make It Rain', 'Shadow Ball', 'Power Gem', 'Trick'] },
				notes: 'Replaced Primarina (Dec 2026 member search, results/members/sand-from-q09.md). Steel/Ghost is immune to Fake Out and Close Combat and Make It Rain answers Mega Floette and Mega Froslass. The previous Sand team\'s benchmark spread (survives Heatran Heat Wave, outspeeds uninvested Rillaboom).',
			},
			{
				set: { species: 'Sneasler', item: 'Grassy Seed', ability: 'Unburden', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Close Combat', 'Dire Claw', 'Rock Slide', 'Protect'] },
				notes: 'The Floette team\'s set over the source list\'s White Herb Coaching Sneasler: Rillaboom\'s Grassy Terrain fires the seed on turn 1 (+1 Def, Unburden doubles Speed 140 -> 280). Together with Gholdengo: 53.0% -> 63.1% against the gauntlet and 52.8% -> 60.2% against the online lists on fresh seeds.',
			},
			{
				set: { species: 'Rillaboom', item: 'Assault Vest', ability: 'Grassy Surge', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Wood Hammer', 'Grassy Glide', 'High Horsepower', 'Fake Out'] },
			},
		],
	},
// ---------------------------------------------------------------------------------
	{
		id: 'salamence-kingambit-arcanine',
		name: 'Mega Salamence / Kingambit / Arcanine-Hisui',
		summary: 'Built from the highest-WR Reg M-D list on Pikalytics (75.4%, 52-17): Fake Out + Intimidate pressure, Mega Salamence Tailwind spread damage, Kingambit and Arcanine-H as priority cleaners; Annihilape over the source list\'s Sneasler, Brick Break on Kingambit and bulkier Arcanine and Rillaboom; the source list\'s Mega Raichu-Y and Draco Meteor Salamence, which our simulator had replaced, are back after the Engine check (Dec 20).',
		members: [
			{
				set: { species: 'Salamence', item: 'Salamencite', ability: 'Intimidate', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Hyper Voice', 'Draco Meteor', 'Tailwind', 'Protect'] },
				notes: 'The source list\'s set. Dragon Pulse (Dec 2026 move search in this simulator) was undone after the Engine check: one change at a time on 30 unseen lists, Dragon Pulse took the source list from 60.7% to 56.7% (results/engine/kingambit-ablation.md), and the Raichu team showed the same.',
			},
			{
				tune: true,
				set: { species: 'Annihilape', item: 'Sitrus Berry', ability: 'Defiant', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Rage Fist', 'Drain Punch', 'Bulk Up', 'Protect'] },
				notes: 'Replaced Fake Out Sneasler (Dec 2026 member search, results/members/salamence-kingambit-arcanine.md): against the strongest half of the gauntlet 58.9% → 64.7%, then 59.3% → 62.0% on fresh seeds (pilot pool; all 17 lists 58.6% → 62.4% and 59.0% → 60.7%). Fighting/Ghost is immune to Fake Out and Extreme Speed, a second Defiant punishes Intimidate, and Rage Fist grows every time it is hit. Set from the Latios / Annihilape veil list.',
			},
			{
				set: { species: 'Raichu', item: 'Raichunite Y', ability: 'Lightning Rod', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Zap Cannon', 'Focus Blast', 'Fake Out', 'Protect'] },
				notes: 'The source list\'s Mega Raichu-Y, back in place of Specs Gholdengo after the Engine check (Dec 20). In this simulator Gholdengo had won 49.5% → 57.2%; in the Engine (Showdown-accurate, and its ratings track real results) it cost 6 points on 30 unseen lists and 23 on the 8 online M-D lists (results/engine/kingambit-ablation.md). The final build (this list plus Annihilape, Brick Break and our Arcanine and Rillaboom spreads) scored 68.8% against the source list\'s 65.5% on a fresh seed (results/engine/kingambit-confirm.md). No Guard Zap Cannon and Focus Blast never miss; Fake Out with Rillaboom.',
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
				notes: 'Defiant punishes Intimidate; Sucker Punch picks off Mega Froslass and weakened attackers. Brick Break (over Iron Head) shatters Aurora Veil before it hits and gives Fighting coverage for opposing Kingambit; It raised the head-to-head against the source list from 48% to 57% (10 preparation seeds, pilot pool).',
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
	// ---------------------------------------------------------------------------------
	{
		id: 'raichu-staraptor-tailwind',
		name: 'Mega Raichu-Y / Mega Staraptor Tailwind (Pereira)',
		summary: 'Samuel Pereira\'s LAIC 2027 top-4 team (4th of 652 Masters, 10-2 Swiss; the same six also placed 8th at LAIC and 3rd at the Buenos Aires Special), played as published: Mega Staraptor Tailwind and Intimidate, No Guard Mega Raichu-Y, Rock Head Arcanine-H, Nasty Plot Gholdengo, Competitive Milotic and Fake Out Rillaboom. Added Dec 20 after an Engine screen of seven strong real lists to replace the Sun team.',
		members: [
			{
				set: { species: 'Raichu', item: 'Raichunite Y', ability: 'Lightning Rod', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Zap Cannon', 'Focus Blast', 'Fake Out', 'Protect'] },
				notes: 'Why this team: in the Engine (the Showdown-accurate simulator whose ratings track real results) it won 66.2% against all 47 lists in this project, the best of seven strong real lists screened and 27 points above the Sun team it replaces (39.1%; results/engine/sun-replacements.md). Played as published; the open team list has no Stat Points, so the spreads are the usual guesses. No Guard Zap Cannon and Focus Blast never miss.',
			},
			{
				set: { species: 'Staraptor', item: 'Staraptite', ability: 'Intimidate', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Close Combat', 'Brave Bird', 'Tailwind', 'Protect'] },
				notes: 'Intimidate on entry, then Mega Staraptor sets Tailwind and hits with Close Combat and Brave Bird.',
			},
			{
				set: { species: 'Arcanine-Hisui', item: 'Focus Sash', ability: 'Rock Head', nature: 'Adamant',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Flare Blitz', 'Head Smash', 'Extreme Speed', 'Protect'] },
			},
			{
				set: { species: 'Gholdengo', item: 'Life Orb', ability: 'Good as Gold', nature: 'Modest',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Protect'] },
			},
			{
				set: { species: 'Milotic', item: 'Leftovers', ability: 'Competitive', nature: 'Calm',
					sps: { hp: 32, def: 2, spd: 32 }, moves: ['Muddy Water', 'Hypnosis', 'Coil', 'Protect'] },
				notes: 'Competitive punishes Intimidate with +2 SpA.',
			},
			{
				set: { species: 'Rillaboom', item: 'Miracle Seed', ability: 'Grassy Surge', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Wood Hammer', 'Grassy Glide', 'High Horsepower', 'Fake Out'] },
			},
		],
	},
	// ---------------------------------------------------------------------------------
	{
		id: 'zard-aerodactyl-hybrid',
		name: 'Mega Charizard-Y / Mega Aerodactyl Sun, Tailwind and Trick Room (Quiroga)',
		summary: 'Bruno Quiroga\'s Buenos Aires Special 2027 runner-up (2nd of 128, 7-2 Swiss); the same six also placed 9th at Stuttgart (11-1) and 29th at LAIC. Played as published: two Megas (Charizard-Y sun, Aerodactyl Tailwind), Farigiraf Trick Room as a second speed mode, Sylveon, Kingambit and Garchomp. Added Dec 20 from an Engine screen.',
		members: [
			{
				set: { species: 'Charizard', item: 'Charizardite Y', ability: 'Blaze', nature: 'Modest',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Heat Wave', 'Weather Ball', 'Protect', 'Solar Beam'] },
				notes: 'Why this team: in the Engine it won 57.7% against all 47 lists at full search (56.6% in an earlier screen), well above our Gardevoir TR (52.3%) and Froslass veil (48.7%) in the same run (results/engine/tr-confirm.md). Played as published; spreads are guessed (no Stat Points in the open team list).',
			},
			{
				set: { species: 'Aerodactyl', item: 'Aerodactylite', ability: 'Unnerve', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Dual Wingbeat', 'Rock Slide', 'Protect', 'Tailwind'] },
			},
			{
				set: { species: 'Sylveon', item: 'Fairy Feather', ability: 'Pixilate', nature: 'Modest',
					sps: { hp: 32, spa: 32, spd: 2 }, moves: ['Hyper Voice', 'Moonblast', 'Protect', 'Yawn'] },
			},
			{
				set: { species: 'Farigiraf', item: 'Sitrus Berry', ability: 'Armor Tail', nature: 'Bold',
					sps: { hp: 32, def: 32, spd: 2 }, moves: ['Psychic Noise', 'Protect', 'Trick Room', 'Helping Hand'] },
			},
			{
				set: { species: 'Kingambit', item: 'Focus Sash', ability: 'Defiant', nature: 'Adamant',
					sps: { hp: 32, atk: 32, def: 2 }, moves: ['Kowtow Cleave', 'Iron Head', 'Sucker Punch', 'Low Kick'] },
			},
			{
				set: { species: 'Garchomp', item: 'Life Orb', ability: 'Rough Skin', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Dragon Claw', 'Stomping Tantrum', 'Protect', 'Earthquake'] },
			},
		],
	},
	// ---------------------------------------------------------------------------------
	{
		id: 'delphox-floette-balance',
		name: 'Mega Delphox / Mega Floette Balance (Vasquez)',
		summary: 'Benny Vasquez\'s Las Vegas Regional 2027 top 8 (5th of about 984 Masters, 10-2 Swiss); the same six also placed 14th at LAIC. Played as published: Mega Delphox and Mega Floette, Sinistcha, Incineroar, Kingambit and Sneasler. Added Dec 20 from an Engine screen.',
		members: [
			{
				set: { species: 'Delphox', item: 'Delphoxite', ability: 'Blaze', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Heat Wave', 'Psychic', 'Nasty Plot', 'Protect'] },
				notes: 'Why this team: in the Engine it won 58.9% against all 47 lists at full search, above our Gardevoir TR (52.3%) and Froslass veil (48.7%) in the same run (results/engine/tr-confirm.md). Played as published; spreads are guessed (no Stat Points in the open team list).',
			},
			{
				set: { species: 'Floette-Eternal', item: 'Floettite', ability: 'Flower Veil', nature: 'Modest',
					sps: { hp: 32, spa: 32, spd: 2 }, moves: ['Moonblast', 'Dazzling Gleam', 'Calm Mind', 'Protect'] },
			},
			{
				set: { species: 'Sinistcha', item: 'Colbur Berry', ability: 'Hospitality', nature: 'Bold',
					sps: { hp: 32, def: 32, spd: 2 }, moves: ['Matcha Gotcha', 'Rage Powder', 'Trick Room', 'Protect'] },
			},
			{
				set: { species: 'Incineroar', item: 'Sitrus Berry', ability: 'Intimidate', nature: 'Careful',
					sps: { hp: 32, def: 2, spd: 32 }, moves: ['Flare Blitz', 'Throat Chop', 'Fake Out', 'Parting Shot'] },
			},
			{
				set: { species: 'Kingambit', item: 'Life Orb', ability: 'Defiant', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Kowtow Cleave', 'Sucker Punch', 'Swords Dance', 'Protect'] },
			},
			{
				set: { species: 'Sneasler', item: 'Focus Sash', ability: 'Poison Touch', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Close Combat', 'Poison Jab', 'Fake Out', 'Quick Guard'] },
			},
		],
	},
	// ---------------------------------------------------------------------------------
	{
		id: 'garchomp-z-offense',
		name: 'Mega Garchomp-Z Offense (Rillaboom / Lucario / Basculegion)',
		summary: 'Our best team with Mega Garchomp-Z as its only Mega, built by Engine search on Dec 21. Start: William Brown\'s Baltimore Regional list (28th of 1081, 10-3), the best of 45 real Garchomp-Z lists and 6 of our own teams rebuilt around it. Changes: Earth Power over Power Gem on Garchomp-Z, and a plain Choice Scarf Lucario (it held Lucarionite Z in the source). Fake Out and Grassy Glide from Rillaboom, Intimidate and Parting Shot from Incineroar, Unburden Sneasler and Last Respects Basculegion.',
		members: [
			{
				set: { species: 'Sneasler', item: 'Grassy Seed', ability: 'Unburden', nature: 'Adamant',
					sps: { atk: 32, spd: 2, spe: 32 }, moves: ['Close Combat', 'Rock Tomb', 'Protect', 'Dire Claw'] },
				notes: 'Why this team: Engine, all 47 lists at full search: 62.3% (940 games; the round-1 build with the source\'s Lucario moves scored 63.8% over 1880 games, a tie). On 19 fresh December lists held out of the search: 64.5%. A Floette-based Garchomp-Z build scored higher on the 47 (65%) but dropped to about 53% on the held-out lists, so it was not chosen. Spreads are guessed: the open team list has no Stat Points. Full log: results/engine/chompz-*.md.',
			},
			{
				set: { species: 'Garchomp', item: 'Garchompite Z', ability: 'Rough Skin', nature: 'Modest',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Draco Meteor', 'Flamethrower', 'Earth Power', 'Protect'] },
			},
			{
				set: { species: 'Rillaboom', item: 'Miracle Seed', ability: 'Grassy Surge', nature: 'Adamant',
					sps: { hp: 32, atk: 15, spd: 19 }, moves: ['Fake Out', 'Grassy Glide', 'Wood Hammer', 'High Horsepower'] },
			},
			{
				set: { species: 'Lucario', item: 'Choice Scarf', ability: 'Inner Focus', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Aura Sphere', 'Flash Cannon', 'Dark Pulse', 'Vacuum Wave'] },
			},
			{
				set: { species: 'Incineroar', item: 'Sitrus Berry', ability: 'Intimidate', nature: 'Careful',
					sps: { hp: 32, def: 2, spd: 32 }, moves: ['Parting Shot', 'Helping Hand', 'Flare Blitz', 'Fake Out'] },
			},
			{
				set: { species: 'Basculegion', item: 'Life Orb', ability: 'Adaptability', nature: 'Adamant',
					sps: { hp: 15, atk: 32, def: 3, spd: 2, spe: 14 }, moves: ['Wave Crash', 'Protect', 'Aqua Jet', 'Last Respects'] },
			},
		],
	},
	// ---------------------------------------------------------------------------------
	{
		id: 'garchomp-z-floette',
		name: 'Mega Garchomp-Z / Mega Floette (Dragapult)',
		summary: 'Our best team with Mega Garchomp-Z and a second Mega, built by Engine search on Dec 21. It is our Mega Floette Goodstuff team with three changes: Dragon Pulse over Draco Meteor on Garchomp-Z, Chople Berry over Sitrus Berry on Incineroar, and Life Orb Dragapult in place of Choice Scarf Basculegion. The game chooses which of Floette and Garchomp-Z mega-evolves.',
		members: [
			{
				set: { species: 'Floette-Eternal', item: 'Floettite', ability: 'Flower Veil', nature: 'Modest',
					sps: { hp: 24, def: 10, spa: 32 }, moves: ['Dazzling Gleam', 'Moonblast', 'Calm Mind', 'Protect'] },
				notes: 'Why this team: Engine, all 47 lists at full search, pooled over three runs: 71.5% (2350 games), the highest of any of our teams; our unchanged Floette team pools to about 65.5% over its runs. On 19 fresh December lists held out of the search: 69.7% (950 games). Each change was confirmed on fresh seeds: Chople +2.7, Dragapult +2.0 on top of it. Search log: results/engine/chompz-summary.md.',
			},
			{
				set: { species: 'Incineroar', item: 'Chople Berry', ability: 'Intimidate', nature: 'Adamant',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Fake Out', 'Flare Blitz', 'Parting Shot', 'Throat Chop'] },
			},
			{
				set: { species: 'Rillaboom', item: 'Assault Vest', ability: 'Grassy Surge', nature: 'Adamant',
					sps: { hp: 29, atk: 32, def: 5 }, moves: ['Fake Out', 'Grassy Glide', 'Wood Hammer', 'High Horsepower'] },
			},
			{
				set: { species: 'Sneasler', item: 'Grassy Seed', ability: 'Unburden', nature: 'Adamant',
					sps: { hp: 32, atk: 32, spd: 2 }, moves: ['Close Combat', 'Dire Claw', 'Rock Slide', 'Protect'] },
			},
			{
				set: { species: 'Dragapult', item: 'Life Orb', ability: 'Clear Body', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Shadow Ball', 'Draco Meteor', 'Will-O-Wisp', 'Protect'] },
			},
			{
				set: { species: 'Garchomp', item: 'Garchompite Z', ability: 'Rough Skin', nature: 'Timid',
					sps: { def: 1, spa: 32, spd: 1, spe: 32 }, moves: ['Dragon Pulse', 'Earth Power', 'Power Gem', 'Protect'] },
			},
		],
	},
];
