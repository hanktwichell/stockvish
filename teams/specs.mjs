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
				set: { species: 'Incineroar', item: 'Sitrus Berry', ability: 'Intimidate',
					moves: ['Fake Out', 'Flare Blitz', 'Parting Shot', 'Throat Chop'] },
				optimize: {
					natures: ['Careful', 'Impish'], vary: ['hp', 'def', 'spd'], objective: bulk,
					benches: [
						{ survive: { attacker: T('Sneasler'), move: 'Close Combat' } },
						{ survive: { attacker: T('Primarina'), move: 'Hyper Voice', opts: { spreadHit: false } } },
						{ survive: { attacker: T('Garchomp-MegaZ'), move: 'Earth Power' } },
					],
				},
				notes: 'Throat Chop over Darkest Lariat: it silences Liquid Voice Primarina and Aerilate Salamence, two of the most common spread attackers.',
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
				set: { species: 'Sneasler', item: 'Grassy Seed', ability: 'Unburden', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Close Combat', 'Dire Claw', 'Rock Slide', 'Protect'] },
				notes: 'Grassy Seed fires on our own Rillaboom\'s terrain: +1 Def and Unburden doubles Speed (378) from turn 1.',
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
		summary: 'Fake Out + No Guard Zap Cannon/Focus Blast pressure, Mega Salamence Tailwind mode, Heatran/Rillaboom/Primarina core.',
		members: [
			{
				set: { species: 'Raichu', item: 'Raichunite Y', ability: 'Lightning Rod', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Fake Out', 'Zap Cannon', 'Focus Blast', 'Protect'] },
				notes: 'No Guard makes 120 BP Zap Cannon (100% paralysis) and Focus Blast never miss. Lightning Rod before Mega-evolving protects Primarina.',
			},
			{
				set: { species: 'Salamence', item: 'Salamencite', ability: 'Intimidate', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Hyper Voice', 'Draco Meteor', 'Tailwind', 'Protect'] },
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
				set: { species: 'Sneasler', item: 'White Herb', ability: 'Unburden', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Close Combat', 'Dire Claw', 'Rock Slide', 'Protect'] },
				notes: 'White Herb restores Close Combat drops and triggers Unburden.',
			},
			{
				set: { species: 'Primarina', item: 'Sitrus Berry', ability: 'Liquid Voice',
					moves: ['Hyper Voice', 'Moonblast', 'Calm Mind', 'Protect'] },
				optimize: {
					natures: ['Modest'], vary: ['hp', 'def', 'spa', 'spd'], objective: 'spa',
					benches: [
						{ survive: { attacker: T('Sneasler'), move: 'Dire Claw' } },
						{ survive: { attacker: T('Regieleki'), move: 'Thunderbolt' } },
						{ survive: { attacker: T('Rillaboom'), move: 'Grassy Glide', field: GRASSY } },
					],
				},
			},
		],
	},
	// ---------------------------------------------------------------------------------
	{
		id: 'sun-psyterrain-tailwind',
		name: 'Charizard-Y / Metagross Psychic Terrain Tailwind',
		summary: 'Indeedee-F Psychic Terrain shuts off Fake Out and Grassy Glide; Whimsicott Tailwind; Mega Charizard-Y or Mega Metagross + Regidrago Dragon Energy.',
		members: [
			{
				set: { species: 'Charizard', item: 'Charizardite Y', ability: 'Blaze', nature: 'Timid',
					sps: { hp: 2, spa: 32, spe: 32 }, moves: ['Heat Wave', 'Weather Ball', 'Solar Beam', 'Protect'] },
			},
			{
				set: { species: 'Metagross', item: 'Metagrossite', ability: 'Clear Body', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Psychic Fangs', 'Iron Head', 'Stomping Tantrum', 'Protect'] },
			},
			{
				set: { species: 'Regidrago', item: 'Life Orb', ability: "Dragon's Maw",
					moves: ['Dragon Energy', 'Draco Meteor', 'Earth Power', 'Protect'] },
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
				set: { species: 'Whimsicott', item: 'Focus Sash', ability: 'Prankster', nature: 'Timid',
					sps: { hp: 32, def: 2, spe: 32 }, moves: ['Tailwind', 'Moonblast', 'Encore', 'Protect'] },
				notes: 'Encore is itself blocked by our own Psychic Terrain against grounded targets; use it on turns without terrain or into Flying/Levitate foes.',
			},
			{
				set: { species: 'Sneasler', item: 'Psychic Seed', ability: 'Unburden', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Close Combat', 'Dire Claw', 'Rock Slide', 'Protect'] },
				notes: 'Psychic Seed on Indeedee\'s terrain: +1 SpD and Unburden from turn 1.',
			},
		],
	},
	// ---------------------------------------------------------------------------------
	{
		id: 'tyranitar-sand',
		name: 'Mega Tyranitar Sand',
		summary: 'Mega Tyranitar sand + Sand Rush Excadrill, Mega Staraptor Tailwind, Sinistcha redirection, Milotic punishes Intimidate.',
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
				set: { species: 'Excadrill', item: 'Focus Sash', ability: 'Sand Rush', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['High Horsepower', 'Iron Head', 'Rock Slide', 'Protect'] },
			},
			{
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
				set: { species: 'Milotic', item: 'Leftovers', ability: 'Competitive',
					moves: ['Scald', 'Ice Beam', 'Icy Wind', 'Protect'] },
				optimize: {
					natures: ['Bold', 'Modest'], vary: ['hp', 'def', 'spa', 'spd'], objective: bulk,
					benches: [
						{ survive: { attacker: T('Rillaboom'), move: 'Grassy Glide', field: GRASSY } },
						{ survive: { attacker: T('Raichu'), move: 'Zap Cannon' } },
					],
				},
			},
			{
				set: { species: 'Sinistcha', item: 'Sitrus Berry', ability: 'Hospitality',
					moves: ['Matcha Gotcha', 'Rage Powder', 'Life Dew', 'Protect'] },
				optimize: {
					natures: ['Bold', 'Calm'], vary: ['hp', 'def', 'spd'], objective: bulk,
					benches: [
						{ survive: { attacker: T('Heatran'), move: 'Heat Wave', opts: { spreadHit: false } } },
						{ survive: { attacker: T('Froslass'), move: 'Shadow Ball' } },
						{ survive: { attacker: T('Salamence'), move: 'Hyper Voice' } },
					],
				},
			},
			{
				set: { species: 'Staraptor', item: 'Staraptite', ability: 'Intimidate', nature: 'Jolly',
					sps: { hp: 2, atk: 32, spe: 32 }, moves: ['Brave Bird', 'Close Combat', 'Tailwind', 'Protect'] },
				notes: 'Mega Staraptor has Contrary: Close Combat raises its Def/SpD instead of lowering them.',
			},
		],
	},
];
