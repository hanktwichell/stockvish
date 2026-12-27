/**
 * Copies the Teams project's guide writer and its common tournament teams into the app (npm run guide), so that the
 * desktop app and the web build have them without teambuilder/ beside them. build-web runs it first.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { TEAMBUILDER_DIR } from '../src/data/curated.ts';

const OUT = path.join(import.meta.dirname, '../src/data/guide');

export function syncGuide(): boolean {
  const from = path.join(TEAMBUILDER_DIR, 'src/guide.mjs'), meta = path.join(TEAMBUILDER_DIR, 'guides/meta'), md = path.join(TEAMBUILDER_DIR, 'docs/TEAMS.md');
  if (!existsSync(from) || !existsSync(path.join(meta, 'index.json'))) return false;
  const regulation = existsSync(md) ? /Reg(?:ulation)? (M-[A-Z])/.exec(readFileSync(md, 'utf8'))?.[1] : undefined;
  if (!regulation) return false;
  const teams = (JSON.parse(readFileSync(path.join(meta, 'index.json'), 'utf8')) as { id: string; name: string; share: number; mons: string[] }[])
    .map(t => ({ id: t.id, name: t.name, share: t.share, species: t.mons, paste: readFileSync(path.join(meta, `${t.id}.txt`), 'utf8').split('\n').filter(l => !l.startsWith('#')).join('\n').trim() }))
    .sort((a, b) => b.share - a.share);
  mkdirSync(OUT, { recursive: true });
  copyFileSync(from, path.join(OUT, 'guide.mjs'));
  writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify({ regulation, teams }, null, 1) + '\n');
  return true;
}

if (process.argv[1] === import.meta.filename) console.log(syncGuide() ? 'The guide writer and its teams are up to date.' : 'teambuilder/ has no guide here: nothing copied.');
