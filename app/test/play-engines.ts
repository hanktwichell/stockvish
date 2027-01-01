// The engine builds of Play (web/engines): each loads, and answers team preview, turns and forced switches of a real game with legal choices, in
// about the time it's given, with the team sheets it says it plays with. npx tsx test/play-engines.ts [id or family...]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { importTeam } from '../src/data/sets.ts';
import { choicesOf, engineView, playBattle, refusal } from '../src/play/game.ts';
import type { EngineReply, PlayRecord } from '../src/play/types.ts';

const DIR = path.join(import.meta.dirname, '../web/engines'), HOST = path.join(import.meta.dirname, '../engines-src/host.cjs');
const index = JSON.parse(readFileSync(path.join(DIR, 'index.json'), 'utf8')) as { id: string; name: string; bytes: number; dir: string; sheets: ('open' | 'closed')[]; preview: boolean }[];
const team = (f: string) => importTeam(readFileSync(path.join(import.meta.dirname, 'fixtures', f), 'utf8'));
const teams: PlayRecord['teams'] = [team('team-mine.txt'), team('team-opp.txt')], MS = 200;

type Reply = EngineReply & { op: string; fallback?: string; sheets?: string };
class Host {
  waiting: ((r: Reply) => void)[] = []; child;
  constructor(id: string) {
    this.child = spawn(process.execPath, [HOST, id], { stdio: ['pipe', 'pipe', 'inherit'] });
    readline.createInterface({ input: this.child.stdout }).on('line', l => this.waiting.shift()?.(JSON.parse(l)));
    this.child.on('exit', c => this.waiting.splice(0).forEach(f => f({ op: 'exit', error: `the host stopped (${c})` })));
  }
  next() { return new Promise<Reply>(r => this.waiting.push(r)); }
  ask(msg: object) { const r = this.next(); this.child.stdin.write(JSON.stringify(msg) + '\n'); return r; }
}

const wanted = process.argv.slice(2);
let slow = 0;
const list = index.filter(e => !wanted.length || wanted.some(w => e.id === w || e.id.startsWith(w + '-')));
assert.ok(list.length, 'no such build');
async function check(e: typeof index[number]) {
  const build = JSON.parse(readFileSync(path.join(DIR, e.dir, 'build.json'), 'utf8'));
  const parts = [build.wasm, ...build.scripts, ...Object.values(build.files)].map(f => path.join(DIR, e.dir, f as string));
  assert.ok(parts.every(existsSync), `${e.id}: a file is missing`);
  assert.equal(parts.reduce((a, f) => a + statSync(f).size, 0), e.bytes, `${e.id}: its size`);
  const host = new Host(e.id), told = await host.next();
  assert.ok(told.op === 'loaded' && !told.error, `${e.id}: ${told.error}`);
  const says: string[] = [];
  for (const sheets of e.sheets) {
    const count = { preview: 0, turn: 0, forced: 0, valued: 0 }, times: number[] = [];
    // you play the first legal choice that attacks: things soon fall
    let r: PlayRecord = { format: 'gen9championsvgc2026regmd', seed: [11, 22, 33, 44], bot: e.id, teams, sheets, choices: [] };
    for (let n = 0; n < 24; n++) {
      const battle = playBattle(r), [you, bot] = battle.sides;
      if (battle.ended || (count.turn >= 3 && count.forced)) break;
      const c: PlayRecord['choices'][number] = {};
      if (you.requestState) { const { legal } = choicesOf(battle, 0), hit = legal.filter(x => /^move \d( [12])?( mega)?, move \d( [12])?$/.test(x)); c.you = you.activeRequest.teamPreview ? 'team 1234' : (hit[(n * 7) % hit.length] ?? legal[0]); }
      if (bot.requestState) {
        const v = engineView(battle, 1), at = performance.now(), a = await host.ask({ op: 'best', id: n, ...v, ms: MS, top: 400, seed: n + 1 }), took = performance.now() - at;
        const kind = v.request.teamPreview ? 'preview' : v.request.forceSwitch ? 'forced' : 'turn', where = `${e.id}, ${sheets} sheets, ${kind} ${battle.turn}`;
        assert.ok(!a.error && a.choice, `${where}: ${a.error}`);
        assert.ok(!a.fallback, `${where}: not its own answer (${a.fallback})`);
        assert.equal(a.sheets, sheets);
        assert.equal(refusal(battle, 1, a.choice!), null, `${where}: ${a.choice}`);
        if (kind === 'turn') { const legal = new Set(choicesOf(battle, 1).legal); for (const [x] of a.values ?? []) assert.ok(legal.has(x), `${where}: values has ${x}`); }
        for (const [, x] of a.values ?? []) assert.ok(x >= 0 && x <= 1, `${where}: a value of ${x}`);
        if (a.values?.length) count.valued++;
        count[kind]++; times.push(took); c.bot = a.choice;
        if (process.env.SHOW) console.log(where, Math.round(took), a.choice, a.value, JSON.stringify(a.values?.slice(0, 3)), JSON.stringify(a.policy?.slice(0, 2)), (a as any).info?.at(-1)?.slice(0, 150));
      }
      r = { ...r, choices: [...r.choices, c] };
    }
    assert.ok(count.preview && count.turn >= 3 && count.forced, `${e.id}: the game was too short (${JSON.stringify(count)})`);
    const worst = Math.max(...times.slice(1)); slow = Math.max(slow, worst);
    says.push(`${sheets}: ${count.turn} turns, ${count.forced} forced switches, ${count.valued} with values, ${Math.round(times[0])} ms for team preview, then ${Math.round(times.slice(1).reduce((a, x) => a + x, 0) / (times.length - 1))} (at most ${Math.round(worst)})`);
  }
  host.child.stdin.end();
  console.log(`${e.id} (${(e.bytes / 1e6).toFixed(1)} MB): ${says.join('; ')}`);
}
// two at a time
await Promise.all([0, 1].map(async () => { for (let e; (e = list.shift());) await check(e); }));
assert.ok(slow < 30 * MS, `an answer took ${Math.round(slow)} ms`);
process.exit(0);
