import { existsSync, readFileSync } from 'node:fs';
import type { Db } from './db.ts';
import type { Service } from './service.ts';
/** Fills an empty database with the made-up tournament in demo/. */
export async function seedDemo(db: Db, service: Service) {
  if (db.get('SELECT 1 FROM users')) return;
  db.run("INSERT INTO users (name,pass,role,created) VALUES ('Demo','x:x','admin',?)", Date.now());
  const file = new URL('../demo/demo.json', import.meta.url);
  if (existsSync(file)) await service.seed(JSON.parse(readFileSync(file, 'utf8')));
}
