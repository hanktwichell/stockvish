#!/usr/bin/env node
// One-off damage calc between sets from paste files.
//   node scripts/calc.mjs <file>:<name> <file>:<name> "<Move>" [--weather sun] [--terrain grassy]
//        [--spread|--single] [--hh] [--screen] [--crit] [--atk-boost N] [--def-boost N] [--no-mega-att] [--no-mega-def]
import { loadSets } from '../src/analysis.mjs';
import { makePokemon, calcDamage } from '../src/damage.mjs';
import { Dex, toID } from '../src/dex.mjs';

const argv = process.argv.slice(2);
const flag = f => { const i = argv.indexOf(f); if (i < 0) return undefined; const v = argv[i + 1]; return v && !v.startsWith('--') ? v : true; };
function pick(ref, noMega) {
	const [file, name] = ref.split(':');
	const set = loadSets(file).find(s => toID(s.name || s.species) === toID(name) || toID(s.species) === toID(name));
	if (!set) throw new Error(`No ${name} in ${file}`);
	return makePokemon({ ...set, mega: !noMega && !!Dex.item(set.item)?.megaStone });
}
const att = pick(argv[0], flag('--no-mega-att'));
const def = pick(argv[1], flag('--no-mega-def'));
if (flag('--atk-boost')) { const b = Number(flag('--atk-boost')); att.boosts.atk = att.boosts.spa = b; }
if (flag('--def-boost')) { const b = Number(flag('--def-boost')); def.boosts.def = def.boosts.spd = b; }
const field = {
	weather: flag('--weather'), terrain: flag('--terrain'),
	attackerSide: { helpingHand: !!flag('--hh') },
	defenderSide: { auroraVeil: !!flag('--screen') },
};
const opts = { crit: !!flag('--crit') };
if (flag('--spread')) opts.spreadHit = true;
if (flag('--single')) opts.spreadHit = false;
console.log(calcDamage(att, def, argv[2], field, opts).desc);
