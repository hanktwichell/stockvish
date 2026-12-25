import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { Db } from './db.ts';
import type { Service } from './service.ts';
/** The made-up tournament in demo/: real checks of bots' matches under made-up names (demo/make.mjs). */
export const demoData = () => { const f = new URL('../demo/demo.json.gz', import.meta.url); return existsSync(f) ? JSON.parse(gunzipSync(readFileSync(f)).toString()) : null; };
/** Fills an empty database with it. */
export async function seedDemo(db: Db, service: Service) {
  if (db.get('SELECT 1 FROM users')) return;
  // No password fits this: the only way in is the link in the terminal.
  db.run("INSERT INTO users (name,pass,role,created) VALUES ('Demo','','admin',?)", Date.now());
  const d = demoData();
  if (d) await service.seed(d);
}
