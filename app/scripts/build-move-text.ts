/**
 * Builds src/data/play/moves.json: a line on what each move does, from Showdown's own text, for playing against the
 * bots. The web build leaves Showdown's text files out. Run it again after updating Showdown: npx tsx scripts/build-move-text.ts
 */
import { writeFileSync } from 'node:fs';
import { Dex } from '../src/ps.ts';

const dex = Dex.mod('champions'), text = dex.loadTextData('en').Moves, out: Record<string, string> = {};
for (const m of [...dex.moves.all()].sort((a: any, b: any) => (a.id < b.id ? -1 : 1))) if (!m.isZ && !m.isMax && !m.realMove && text[m.id]?.shortDesc) out[m.id] = text[m.id].shortDesc;
writeFileSync(new URL('../src/data/play/moves.json', import.meta.url), JSON.stringify(out, null, 0).replaceAll('","', '",\n"') + '\n');
console.log(`${Object.keys(out).length} moves`);
