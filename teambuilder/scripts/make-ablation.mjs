#!/usr/bin/env node
// Spread ablation: writes results/ablation/<id>-naive.txt for every team in teams/,
// with the same Pokémon, items, moves and natures but "standard" Stat Point spreads
// (the convention of meta/threats.txt) instead of the benchmark-optimized ones:
//   attackers: 2 HP / 32 attacking stat / 32 Spe
//   slow attackers (base Spe < 70 or minus-Speed nature): 32 HP / 32 attacking stat / 2 SpD
//   support (≤1 attacking move): 32 HP / 32 SpD / 2 Def
import fs from 'node:fs';
import path from 'node:path';
import { parseTeam, exportSet, validateTeam } from '../src/team.mjs';
import { Dex, NATURES, toID } from '../src/dex.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'results/ablation');
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'teams')).filter(f => f.endsWith('.txt'))) {
	const sets = parseTeam(fs.readFileSync(path.join(ROOT, 'teams', f), 'utf8'));
	const naive = sets.map(s => {
		const mvs = s.moves.map(m => Dex.move(m)).filter(Boolean);
		const phys = mvs.filter(m => m.category === 'Physical').length, spec = mvs.filter(m => m.category === 'Special').length;
		const atk = phys > spec ? 'atk' : 'spa';
		const sp = Dex.species(s.species);
		const minusSpe = NATURES[toID(s.nature)]?.minus === 'spe';
		let sps;
		if (phys + spec <= 1) sps = { hp: 32, spd: 32, def: 2 };
		else if (sp.baseStats.spe < 70 || minusSpe) sps = { hp: 32, [atk]: 32, spd: 2 };
		else sps = { hp: 2, [atk]: 32, spe: 32 };
		return { ...s, sps };
	});
	const problems = validateTeam(naive);
	if (problems.length) throw new Error(`${f}: ${problems.join('; ')}`);
	const id = path.basename(f, '.txt');
	const changed = naive.filter((s, i) => JSON.stringify(s.sps) !== JSON.stringify(Object.fromEntries(Object.entries(sets[i].sps).filter(([, v]) => v)))).length;
	fs.writeFileSync(path.join(OUT, `${id}-naive.txt`), `# Ablation of teams/${f}: same team, standard (non-optimized) spreads (${changed} of 6 sets differ)\n\n` + naive.map(exportSet).join('\n\n') + '\n');
	console.log(`${id}-naive: ${changed} sets changed`);
}
