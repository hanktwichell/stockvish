import { availableParallelism, networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Auth, token } from './auth.ts';
import { Checker } from './checkers.ts';
import { Db } from './db.ts';
import { seedDemo } from './demo.ts';
import { makeServer } from './server.ts';
import { Service } from './service.ts';
import { Webhooks } from './webhooks.ts';

const arg = (name: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] || '' : undefined; };
const HERE = path.dirname(fileURLToPath(import.meta.url)), demo = process.argv.includes('--demo');
const DATA = path.join(path.resolve(arg('data') || process.env.FAIRPLAY_DATA || path.join(HERE, '../data')), demo ? 'demo' : '');
const PORT = Number(arg('port') || process.env.PORT || 4010), HOST = arg('host') || process.env.HOST || '127.0.0.1';
/** Where people reach it, for the links it prints. */
const ADDRESS = (process.env.FAIRPLAY_URL || `http://localhost:${PORT}`).replace(/\/$/, '');

const db = new Db(DATA), auth = new Auth(db);
const lost = arg('new-password');
if (lost !== undefined) {
  const u = db.get('SELECT * FROM users WHERE name=?', lost);
  if (!u) { console.error(lost ? `Nobody here is called "${lost}".` : 'Say whose: npm run new-password -- "Their name"', `Names: ${db.all('SELECT name FROM users').map(x => x.name).join(', ') || 'none yet'}`); process.exit(1); }
  console.log(`\n  Open this within 3 days to choose a new password for ${u.name}:\n  ${ADDRESS}/#invite=${auth.invite(u.role, u.name, 'terminal', u.id as number)}\n`);
  process.exit(0);
}
const workers = Math.max(1, Math.min(16, Number(process.env.FAIRPLAY_CHECKERS) || Math.floor(availableParallelism() / 2)));
const service = new Service(db, Array.from({ length: workers }, () => new Checker(path.join(DATA, 'cache')))), hooks = new Webhooks(db, service);
const pass = demo ? token() : '';
if (demo) { auth.setup = ''; await seedDemo(db, service); }
const server = makeServer({ db, service, auth, hooks, demo: pass });
server.on('error', (e: any) => { console.error(e.code === 'EADDRINUSE' ? `\n  Port ${PORT} is taken. Is it running already? Or pick another: npm start -- --port ${PORT + 1}\n` : e); process.exit(1); });
server.listen(PORT, HOST, () => {
  console.log(`\n  Stockvish Fair Play is running at ${ADDRESS}   (Ctrl+C stops it)`);
  if (demo) console.log(`\n  This is the demo: every player in it is made up. Open this link:\n\n  ${ADDRESS}/#demo=${pass}\n`);
  else if (auth.setup) console.log(`\n  First time here? Open this link to choose your name and password:\n\n  ${ADDRESS}/#setup=${auth.setup}\n\n  Only whoever sees this terminal can do that.\n`);
  if (!['127.0.0.1', 'localhost', '::1'].includes(HOST)) console.log(`  Other computers can reach it${Object.values(networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => ` at http://${a!.address}:${PORT}`).join('')}. Use HTTPS in front of it outside your own network: docs/SETUP.md.\n`);
});
void service.start().then(() => { if (service.trouble) console.error(`  The checker isn't ready: ${service.trouble}`); });
for (const s of ['SIGINT', 'SIGTERM'] as const) process.once(s, () => { service.stop(); hooks.stop(); server.close(); server.closeAllConnections(); db.sql.close(); process.exit(0); });
