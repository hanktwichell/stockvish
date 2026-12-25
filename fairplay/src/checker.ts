/**
 * The checker: a process of its own that reads logs and runs the detector from ../app. It is the only part that
 * parses battles, so a log that breaks it can't take the dashboard down, and the server can stop it when it hangs.
 * One JSON message in, one out, over the IPC channel; `check` also sends progress.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkFairPlay, fairStudy, scoreOf, tail, type FairPerson } from '../../app/src/engine/fairplay.ts';
import { RustHost } from '../../app/src/engine/rust-host.ts';
import { getFormat, listVgcFormats } from '../../app/src/data/formats.ts';
import { loadUsage } from '../../app/src/data/usage.ts';
import { SetFactory } from '../../app/src/data/sets.ts';
import { parseReplay } from '../../app/src/data/replay.ts';
import { matchKey } from './match.ts';
import { corrected, type Look } from './looks.ts';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../app');
const ENGINE = process.env.VGC_ENGINE_DIST || path.join(APP, 'site/engine');
/** Changes whenever the detector does: its model, its code or the engine that judges. */
const version = `${fairStudy.made}-${['src/engine/fairplay-model.json', 'src/engine/fairplay.ts', 'src/engine/decisions.ts', 'src/engine/spread-evidence.ts'].map(f => path.join(APP, f)).concat(path.join(ENGINE, 'vgc.wasm')).filter(existsSync)
  .reduce((h, f) => h.update(readFileSync(f)), createHash('sha256')).digest('hex').slice(0, 8)}`;

let engine: RustHost | null = null;
const factories = new Map<string, Promise<SetFactory>>();
const factoryFor = (id: string) => {
  if (!factories.has(id)) { const p = loadUsage(id).then(u => new SetFactory(id, u)); p.catch(() => factories.delete(id)); factories.set(id, p); }
  return factories.get(id)!;
};
/** The regulations in the study's data, as the model file lists them. Others are refused until they are measured, even where the engine can play them. */
const MEASURED: string[] = fairStudy.formats;
const formatOf = (id: string) => { try { return getFormat(id.replace(/bo3$/, '')); } catch { return null; } };

export interface GameIn { id: string; log: string; format?: string }

/** What a battle is, and why it can't be checked if so. */
function read({ log, format }: { log: string; format?: string }) {
  const r = parseReplay(log, { formatId: format ? format.toLowerCase().replace(/[^a-z0-9]/g, '') : undefined }), f = formatOf(r.formatId);
  const why = !f ? `${r.formatName || r.formatId || 'this format'} was never measured` : !MEASURED.includes(f.id) ? `${f.name} was never measured`
    : !r.sets[0] || !r.sets[1] ? 'closed team sheets: the check was only measured on open ones' : !r.turns.length ? 'the battle has no turns' : '';
  return { format: r.formatName || r.formatId, formatId: r.formatId, players: r.players, winner: r.winner, playedAt: r.playedAt ?? null, turns: r.turns.length, best: /bo3$/i.test(r.formatId) || /\(Bo3\)/i.test(r.formatName) ? 3 : 1, key: matchKey(r.players, r.teams), why };
}

async function check(id: number, { games }: { games: GameIn[] }) {
  engine ||= new RustHost(ENGINE);
  // Usage statistics are downloaded once. Without them nothing can be checked, so this fails as a whole and is tried again.
  for (const g of games) { const f = formatOf(parseReplay(g.log, { formatId: g.format }).formatId); if (f && MEASURED.includes(f.id)) await factoryFor(f.id); }
  const load = (g: GameIn) => async () => {
    const replay = parseReplay(g.log, { id: g.id, formatId: g.format }), f = formatOf(replay.formatId);
    if (!f || !MEASURED.includes(f.id)) throw new Error('this format was never measured');
    replay.formatId = f.id;
    return { replay, factory: await factoryFor(f.id) };
  };
  return checkFairPlay(engine, games.map(g => ({ id: g.id, load: load(g) })), undefined, (msg, frac) => process.send!({ id, progress: { msg, frac } }));
}

/** A turn's board, for the viewer. */
function view({ log, format, turn }: { log: string; format?: string; turn: number }) {
  const r = parseReplay(log, { formatId: format }), t = r.turns[turn - 1];
  if (!t) throw new Error('that turn is not in the battle');
  return {
    turn, turns: r.turns.length, players: r.players, winner: r.winner, field: t.field, events: t.events,
    sides: t.sides.map((s, i) => ({
      tailwind: s.tailwind, reflect: s.reflect, lightScreen: s.lightScreen, auroraVeil: s.auroraVeil,
      mons: s.mons.map(m => { const set = r.sets[i]?.find(x => x.species === m.species); return { species: m.species, forme: m.forme, slot: m.slot, hp: m.hp, status: m.status, boosts: m.boosts, fainted: m.fainted, brought: m.brought, lastMove: m.lastMove || '', item: m.itemConsumed ? '' : m.swapped || set?.item || m.known.item, ability: set?.ability || m.known.ability, moves: set?.moves || m.known.moves }; }),
    })),
  };
}

/** How lopsided a turn's evidence is for honest people (looks.ts): 1.49 over 4,915 turns of 249 people, measured by the App project on 25 December 2026. */
const SKEW = (fairStudy.people as { skew?: number }).skew ?? 1.49;
/** An account's score over all its matches: as it stands, and corrected for having looked after every match. */
function account({ looks, seed }: { looks: Look[]; seed: string }) {
  const { phi, tau } = fairStudy.people, last = looks.at(-1), now = scoreOf(last?.excess ?? 0, last?.variance ?? 0, last?.decisions ?? 0);
  const z = corrected(looks, { phi, tau, seed, tail, skew: SKEW });
  // scoreOf() on a player whose score is exactly z gives the "one in" that goes with it.
  const oneIn = z === null ? 1 : scoreOf(z, 1 / phi, 1e-9).oneIn;
  return { z: now.z, corrected: z, oneIn, caught: now.caught, followed: now.followed };
}

const ops: Record<string, (m: any, id: number) => unknown> = {
  hello: () => ({ version, study: fairStudy, formats: listVgcFormats().filter(f => MEASURED.includes(f.id)).map(f => f.name) }),
  read, view, account, check: (m, id) => check(id, m),
};
process.on('message', async (m: any) => {
  try { process.send!({ id: m.id, ok: await ops[m.op](m, m.id) }); } catch (e: any) { process.send!({ id: m.id, error: String(e?.message || e).slice(0, 300) }); }
});
process.on('disconnect', () => { engine?.close(); process.exit(0); });
process.send!({ ready: true });
export type { FairPerson };
