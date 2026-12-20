#!/usr/bin/env node
// Validate team pastes against Reg M-D rules: node scripts/validate.mjs teams/*.txt
import { loadSets } from '../src/analysis.mjs';
import { validateTeam } from '../src/team.mjs';

let bad = 0;
for (const file of process.argv.slice(2)) {
	const problems = validateTeam(loadSets(file));
	if (problems.length) {
		bad++;
		console.log(`✗ ${file}`);
		for (const p of problems) console.log(`    ${p}`);
	} else {
		console.log(`✓ ${file}`);
	}
}
process.exit(bad ? 1 : 0);
