/** Two made-up teams with everything a reader of hits has to follow, and usage in which each Pokémon runs one of six spreads. For the stat point tests. */
import type { PokemonSet } from '../src/ps.ts';
import { parseSpread } from '../src/data/sets.ts';
import type { UsageData } from '../src/data/usage.ts';

export const formatId = 'gen9championsvgc2026regmd', zero = parseSpread('', true).evs;
// Speed control, weather, spread moves, screens, Helping Hand, a resist berry, Focus Sash, Unburden and three Megas: what the reader has to follow.
const set = (species: string, item: string, ability: string, nature: string, moves: string[]): PokemonSet => ({ name: species, species, item, ability, nature, moves, gender: '', evs: zero, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, level: 50 });
export const sheets: [PokemonSet[], PokemonSet[]] = [[
  set('Charizard', 'Charizardite Y', 'Blaze', 'Modest', ['Heat Wave', 'Weather Ball', 'Protect', 'Air Slash']), set('Whimsicott', 'Focus Sash', 'Prankster', 'Timid', ['Moonblast', 'Tailwind', 'Helping Hand', 'Encore']),
  set('Kingambit', 'Chople Berry', 'Defiant', 'Adamant', ['Sucker Punch', 'Iron Head', 'Kowtow Cleave', 'Protect']), set('Garchomp', 'Choice Scarf', 'Rough Skin', 'Jolly', ['Earthquake', 'Dragon Claw', 'Rock Slide', 'Poison Jab']),
  set('Farigiraf', 'Sitrus Berry', 'Armor Tail', 'Quiet', ['Psychic', 'Trick Room', 'Helping Hand', 'Hyper Voice']), set('Rillaboom', 'Assault Vest', 'Grassy Surge', 'Adamant', ['Fake Out', 'Grassy Glide', 'Wood Hammer', 'U-turn']),
], [
  set('Tyranitar', 'Tyranitarite', 'Sand Stream', 'Adamant', ['Rock Slide', 'Knock Off', 'Low Kick', 'Protect']), set('Sneasler', 'White Herb', 'Unburden', 'Adamant', ['Close Combat', 'Dire Claw', 'Fake Out', 'Protect']),
  set('Milotic', 'Leftovers', 'Competitive', 'Bold', ['Muddy Water', 'Icy Wind', 'Recover', 'Ice Beam']), set('Raichu', 'Raichunite Y', 'Lightning Rod', 'Timid', ['Thunderbolt', 'Fake Out', 'Nuzzle', 'Protect']),
  set('Sylveon', 'Fairy Feather', 'Pixilate', 'Modest', ['Hyper Voice', 'Quick Attack', 'Light Screen', 'Shadow Ball']), set('Incineroar', 'Rocky Helmet', 'Intimidate', 'Careful', ['Flare Blitz', 'Fake Out', 'Parting Shot', 'Knock Off']),
]];
export const POINTS = ['2/32/0/32/0/32', '32/32/0/32/2/0', '32/0/32/0/2/0', '32/2/0/2/32/0', '32/4/6/4/4/20', '14/20/6/20/6/20'], SHARES = [0.4, 0.2, 0.15, 0.1, 0.1, 0.05];
export const usage: UsageData = {
  formatId, statsId: '', month: '', rating: 0, battles: 0,
  entries: sheets.flat().map(s => ({ species: /ite( Y)?$/.test(s.item) ? `${s.species}-Mega${s.item.endsWith(' Y') ? '-Y' : ''}` : s.species, usage: 0.1, abilities: [], items: [], moves: [], teras: [], teammates: [], spreads: [...POINTS.map((p, i) => [`${s.nature}:${p}`, 0.9 * SHARES[i]] as [string, number]), ['Hardy:11/11/11/11/11/11', 0.1]] })),
};
