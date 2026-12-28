// A battle against a bot: whole games through what the page gets, and nothing in it the player hasn't been shown. npm run test (or npx tsx test/play-game.ts).
import assert from 'node:assert/strict';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory, importTeam, makeRng, validateTeam } from '../src/data/sets.ts';
import { parseReplay } from '../src/data/replay.ts';
import { handleApi } from '../src/api.ts';
import { choicesOf, engineView, gameOf, playBattle, refusal, seenLines, showdownLog, sideLog, viewOf } from '../src/play/game.ts';
import type { PlayRecord, PlayView } from '../src/play/types.ts';
import { toID, type PokemonSet } from '../src/ps.ts';

const F = 'gen9championsvgc2026regmd', factory = new SetFactory(F, await loadUsage(F)), began = performance.now();
const popular = [...factory.usage!.entries].sort((a, b) => b.usage - a.usage).slice(0, 110).map(e => e.species);
type Rng = () => number;
const any = <T>(xs: T[], r: Rng) => xs[Math.floor(r() * xs.length)];
/** Six different Pokémon with six different items, sometimes the ones that make trouble. */
const TROUBLE = ['Zoroark-Hisui', 'Ditto', 'Pawmot', 'Tatsugiri', 'Dondozo', 'Gengar', 'Whimsicott', 'Politoed'];
function team(r: Rng): PokemonSet[] {
  const out: PokemonSet[] = [], items = new Set<string>(), nums = new Set<number>();
  for (let n = 0; out.length < 6 && n < 400; n++) {
    const sp = factory.dex.species.get(r() < 0.15 ? any(TROUBLE, r) : any(popular, r));
    if (nums.has(sp.num) || !factory.isLegalSpecies(sp.name)) continue;
    let set: PokemonSet;
    try { set = factory.sampleSet(sp.name, r, {}, items); } catch { continue; }
    if (!set.moves.length || items.has(toID(set.item))) continue;
    if (set.item) items.add(toID(set.item));
    nums.add(sp.num); out.push(set);
  }
  return out;
}
const preview = (r: Rng) => `team ${[1, 2, 3, 4, 5, 6].map(x => [r(), x]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]).join('')}`;
const record = (teams: PlayRecord['teams'], sheets: PlayRecord['sheets'], seed = 1): PlayRecord => ({ format: F, seed: [seed, seed * 7 + 1, 77, 131], bot: 'test', teams, sheets, choices: [] });
const paste = (names: string, extra: Record<string, Partial<PokemonSet>> = {}) => {
  const items = new Set(Object.values(extra).map(x => toID(x.item)));
  return names.split(', ').map(n => { const s = { ...factory.likelySet(n, {}, extra[n] ? new Set() : items), ...extra[n] }; items.add(toID(s.item)); return s; });
};
const plus = (r: PlayRecord, you?: string, bot?: string): PlayRecord => ({ ...r, choices: [...r.choices, { ...(you ? { you } : {}), ...(bot ? { bot } : {}) }] });

/** Nothing about the bot that your log doesn't say. */
function checkLeaks(r: PlayRecord, v: PlayView) {
  const { battle } = gameOf(r), foe = battle.sides[1], log = sideLog(battle, 0), flat = toID(log), sheet = r.sheets === 'open';
  const seen = new Set([...log.matchAll(/^\|(?:switch|drag|replace)\|p2[ab]: ([^|]+)/gm)].map(m => m[1]));
  assert.ok(v.bot.mons.length <= seen.size + 1, 'only those that came out');
  for (const [i, l] of (battle.log as string[]).entries()) if (l === '|split|p2' && battle.log[i + 1] !== battle.log[i + 2]) assert.ok(!seenLines(battle, 0).some(x => x.at === i + 1), 'the bot’s own line');
  const under = foe.active.map((p: any) => p?.illusion && !p.fainted && v.bot.mons.some(m => m.slot === p.position) ? p : null);
  // Your own of the same kind may be named.
  const yours = (p: any) => r.teams[0].some(s => factory.dex.species.get(s.species).baseSpecies === p.species.baseSpecies);
  for (const p of under) if (p && !seen.has(p.name) && !yours(p)) assert.ok(!JSON.stringify([v.bot, v.events, v.options]).includes(p.species.baseSpecies), 'an Illusion’s real name');
  for (const m of v.bot.mons) {
    assert.ok(m.now === undefined && m.max === undefined && m.hp <= 100, 'the bot’s HP in percent only');
    if (sheet) continue;
    for (const x of m.moves || []) assert.ok(flat.includes(x.id) || m.effects.includes('Transformed'), `${m.species}: ${x.name} was never shown`);
    if (m.item) assert.ok(flat.includes(toID(m.item)), `${m.species}: ${m.item} was never shown`);
    if (m.ability) assert.ok(m.mega || flat.includes(toID(m.ability)), `${m.species}: ${m.ability} was never shown`);
  }
  if (!sheet) assert.ok(v.preview.bot.every(x => !x.set));
  else assert.ok(v.preview.bot.every(x => x.set && Object.values(x.set.evs).every(e => !e)), 'a sheet has no stat points');
}

// ---- whole games ----
const GAMES = 240, many = { turns: 0, steps: 0, forced: 0, alone: 0, waits: 0, illusions: 0, revived: 0, refused: 0, ended: { you: 0, bot: 0, tie: 0 } as Record<string, number> };
const times: number[] = [], kinds = new Set<string>();
for (let g = 1; g <= GAMES; g++) {
  const r = makeRng(g * 7919), sheets = g % 2 ? 'open' : 'closed';
  let rec = record([team(r), team(r)], sheets, g);
  const views: string[] = [];
  let v = viewOf(rec, factory);
  for (let k = 0; !v.winner; k++) {
    assert.ok(k < 400, 'the game ends');
    const { battle } = gameOf(rec);
    if (k % 3 === 0) checkLeaks(rec, v);
    if (g % 24 === 0) views.push(JSON.stringify(v));
    if (v.needs.you === 'move' || v.needs.you === 'switch') {
      assert.ok(v.legal.length, 'something to choose');
      const combos = new Set(v.options[0].flatMap(a => v.options[1].map(b => `${a.choice}, ${b.choice}`)));
      assert.ok(v.legal.every(c => combos.has(c)), 'plays are made of the slots’ options');
      if (v.needs.you === 'switch') { many.forced++; if (v.needs.bot) many.waits++; else many.alone++; }
    }
    const you = v.needs.you === 'preview' ? preview(r) : v.needs.you ? any(v.legal, r) : undefined;
    let bot = v.needs.bot === 'preview' ? preview(r) : v.needs.bot ? any(choicesOf(battle, 1).legal, r) : undefined;
    if (you && you.startsWith('team') === false && r() < 0.1) for (const c of v.legal) {
      // Every play on offer works, unless Showdown was hiding something.
      const why = refusal(playBattle(rec), 0, c);
      if (why) assert.match(why, /trapped|disabled/, `${c}: ${why}`);
      if (r() < 0.9) break;
    }
    let next = plus(rec, you, bot), after = performance.now(), nv = viewOf(next, factory);
    times.push(performance.now() - after);
    for (let tries = 0; nv.error && tries < 60; tries++) {
      many.refused++;
      assert.match(nv.error, /trapped|disabled|^The bot’s choice couldn’t be made\.$/, nv.error);
      assert.deepEqual([nv.turn, nv.needs, nv.events.length], [v.turn, v.needs, v.events.length], 'still at the same place');
      bot = v.needs.bot && bot ? any(choicesOf(battle, 1).legal, r) : bot;
      nv = viewOf(next = plus(rec, v.needs.you === 'move' ? any(nv.legal, r) : you, bot), factory);
    }
    assert.ok(!nv.error, nv.error);
    assert.equal(nv.from.length, next.choices.length);
    assert.ok(nv.from.every((x, i) => x <= nv.events.length && x >= (nv.from[i - 1] || 0)), 'the events of each choice in order');
    rec = next; v = nv; many.steps++;
  }
  for (const e of v.events) { kinds.add(e.kind); assert.ok(e.text && !/undefined|NaN|\[|\bp[12][ab]?:/.test(e.text), e.text); }
  many.turns += v.turn; many.ended[v.winner!]++;
  const log = showdownLog(rec, 'Rocky');
  if (/\|-end\|p2[ab]: [^|]+\|Illusion/.test(log)) many.illusions++;
  if (log.includes('Revival Blessing')) many.revived++;
  // The finished game goes into the review.
  const replay = parseReplay(log);
  assert.equal(replay.formatId, F); assert.equal(replay.turns.length, v.turn); assert.deepEqual(replay.players, ['You', 'Rocky']);
  assert.equal(replay.winner, v.winner === 'you' ? 'You' : v.winner === 'bot' ? 'Rocky' : null);
  assert.equal(!!replay.sets[1], sheets === 'open'); assert.equal(replay.teams[1].length, 6);
  if (views.length) {
    // Turns taken back, one by one, and the same game a second time.
    const end = JSON.stringify(v);
    for (const i of [views.length - 1, views.length >> 1, 0]) assert.equal(JSON.stringify(viewOf({ ...rec, choices: rec.choices.slice(0, i) }, factory)), views[i], 'a turn taken back');
    for (let s = 50; s < 58; s++) viewOf(record(rec.teams, sheets, s), factory);
    assert.equal(JSON.stringify(viewOf(JSON.parse(JSON.stringify(rec)), factory)), end, 'the same record is the same game');
    assert.equal(showdownLog(rec, 'Rocky'), log);
  }
}
assert.ok(many.forced > 100 && many.alone > 50 && many.waits > 5, `forced switches: ${JSON.stringify(many)}`);
assert.ok(many.illusions && many.revived, `rare things came up: ${JSON.stringify(many)}`);
for (const k of ['turn', 'move', 'damage', 'heal', 'faint', 'switch', 'status', 'field', 'end', 'other']) assert.ok(kinds.has(k), k);

// ---- what's hidden changes nothing ----
const mine = paste('Incineroar, Garchomp, Rillaboom, Kingambit, Whimsicott, Primarina');
const his = paste('Charizard, Sylveon, Sneasler, Gholdengo, Farigiraf, Basculegion', { Charizard: { item: 'Charizardite Y', ability: 'Blaze' } });
for (const t of [mine, his]) assert.deepEqual(validateTeam(F, t).filter(x => /clause|item/i.test(x)), []);
const at = (rec: PlayRecord) => { const v = viewOf(rec, factory); assert.ok(!v.error, v.error); return JSON.stringify(v); };
for (const sheets of ['open', 'closed'] as const) {
  const base = record([mine, his], sheets), lead = (r: PlayRecord, back: string) => plus(r, 'team 1234', `team 12${back}`);
  assert.equal(at(lead(base, '34')), at(lead(base, '65')), 'who else it brought');
  const bulk = his.map(s => ({ ...s, evs: { hp: 32, atk: 0, def: 32, spa: 0, spd: 2, spe: 0 } })), other = { ...base, teams: [mine, bulk] as PlayRecord['teams'] };
  assert.equal(at(base), at(other), 'stat points in preview');
  assert.equal(at(lead(base, '34')).replace(/"events".*/, ''), at(lead(other, '34')).replace(/"events".*/, ''), 'stat points on turn 1');
  const items = his.map((s, i) => (i ? { ...s, item: ['Leftovers', 'Lum Berry', 'Sitrus Berry', 'Mental Herb', 'Shell Bell'][i - 1], moves: ['Protect'] } : s)), odd = { ...base, teams: [mine, items] as PlayRecord['teams'] };
  if (sheets === 'closed') { assert.equal(at(base), at(odd)); assert.equal(at(lead(base, '34')), at(lead(odd, '34')), 'unshown items and moves'); } else assert.notEqual(at(base), at(odd), 'an open sheet does show them');
}
// Exact HP only for yours; a lone choice says nothing of the other's.
{
  const r = plus(record([mine, his], 'closed'), 'team 1234', 'team 1234'), v = viewOf(r, factory);
  assert.ok(v.you.mons.length === 4 && v.you.mons[0].max! > 100 && v.bot.mons.length === 2 && v.bot.left === 4);
  assert.equal(viewOf(plus(r, v.legal[0]), factory).error, 'The bot hasn’t chosen yet.');
  assert.match(viewOf(plus(r, 'move 9 1, move 1', 'default'), factory).error!, /Can't move/);
  const { error: _, ...stuck } = viewOf(plus(r, 'move 9 1, move 1', 'default'), factory);
  assert.deepEqual(stuck, v, 'a choice that can’t be made leaves the game as it was');
  assert.throws(() => playBattle(plus(r, 'move 9 1, move 1', 'default')));
  // The battle handed out is a copy.
  playBattle(r).makeChoices('default', 'default');
  assert.deepEqual(viewOf(r, factory), v);
  // Giving up, now and before the first turn.
  const quit = viewOf({ ...r, forfeit: true }, factory);
  assert.equal(quit.winner, 'bot'); assert.deepEqual(quit.needs, { you: null, bot: null }); assert.equal(quit.events.at(-1)!.kind, 'end');
  assert.equal(viewOf({ ...record([mine, his], 'open'), forfeit: true }, factory).winner, 'bot');
  assert.deepEqual(viewOf(r, factory), v, 'and thinking better of it');
}
// A hidden trap: Shadow Tag is only found out by trying. Told, the other plays are still there.
{
  const trap = paste('Gengar, Sylveon, Sneasler, Gholdengo, Farigiraf, Basculegion', { Gengar: { item: 'Gengarite', ability: 'Cursed Body', moves: ['Protect', 'Shadow Ball', 'Sludge Bomb', 'Will-O-Wisp'] } });
  let r = plus(record([mine, trap], 'closed'), 'team 1234', 'team 1234');
  r = plus(r, 'default', 'move 1 mega, default');
  const v = viewOf(r, factory);
  assert.equal(v.bot.mons.find(m => m.slot === 0)?.ability, 'Shadow Tag');
  // Showdown only keeps quiet about the one on the right.
  const out = v.legal.find(c => c.includes(', switch'))!;
  assert.ok(v.needs.you === 'move' && out, 'a switch is on offer');
  const e = viewOf(plus(r, out, 'default, default'), factory);
  assert.match(e.error!, /trapped/); assert.ok(e.legal.length && !e.legal.some(c => c.includes('switch')), 'and gone once refused');
  assert.equal(JSON.stringify(viewOf(r, factory)), JSON.stringify(v), 'the game itself is as it was');
}
// Illusion: a Zoroark looks like the last of the four until it's hit, and then it always was one.
{
  const fox = paste('Zoroark-Hisui, Sylveon, Sneasler, Gholdengo, Farigiraf, Basculegion', { 'Zoroark-Hisui': { item: 'Focus Sash', ability: 'Illusion' } });
  const hit = paste('Kingambit, Garchomp, Rillaboom, Incineroar, Whimsicott, Primarina', { Kingambit: { moves: ['Kowtow Cleave', 'Protect', 'Iron Head', 'Sucker Punch'], item: 'Black Glasses' }, Garchomp: { moves: ['Protect', 'Rock Slide', 'Earthquake', 'Dragon Claw'], item: 'Lum Berry' } });
  const r = plus(record([hit, fox], 'closed', 3), 'team 1234', 'team 1234'), v = viewOf(r, factory);
  assert.equal(v.bot.mons.find(m => m.slot === 0)!.species, 'Gholdengo');
  assert.ok(!JSON.stringify([v.bot, v.events, v.options]).includes('Zoroark') && v.options[0].some(o => / → Gholdengo/.test(o.label)));
  // Rock Slide hits both.
  const after = [1, 2, 3, 4, 5, 6].map(seed => { const q = { ...r, seed: [seed, 5, 6, 7] as PlayRecord['seed'] }; return viewOf(plus(q, 'move 2, move 2', 'default, default'), factory); }).find(x => x.events.some(e => /all along/.test(e.text)))!;
  assert.ok(after && !after.error, 'the Illusion breaks');
  assert.ok(after.bot.mons.some(m => m.species === 'Zoroark-Hisui') && !after.bot.mons.some(m => m.species === 'Gholdengo'), 'no Gholdengo was ever there');
}
// What the engines get: each side's own log, HP in points only for its own, the sheet only if it's open.
for (const sheets of ['open', 'closed'] as const) for (const side of [0, 1] as const) {
  const b = playBattle(plus(plus(record([mine, his], sheets), 'team 1234', 'team 1234'), 'default', 'default')), e = engineView(b, side), them = side ? 0 : 1;
  assert.equal(e.request.side.id, `p${side + 1}`); assert.equal(e.sheets, sheets); assert.equal(!!e.teams[them], sheets === 'open');
  assert.ok(!/EVs/.test(e.teams[them]) && importTeam(e.teams[side]).some(s => s.evs.spe));
  for (const m of e.log.matchAll(/^\|(?:switch|-damage)\|p([12])[ab]: [^|]+\|(?:[^|]+\|)?\d+\/(\d+)/gm)) if (Number(m[1]) - 1 === them) assert.equal(m[2], '100');
}
// The page's way in.
{
  const post = async (what: string, body: unknown) => { const r = await handleApi('POST', `/api/play/${what}`, new URLSearchParams(), body); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body as any; };
  const { bots } = (await handleApi('GET', '/api/play/cast', new URLSearchParams())).body as any;
  assert.ok(bots.length > 10 && bots.every((b: any) => b.id && b.teams.length));
  let rec: PlayRecord = { ...record([mine, importTeam(bots[0].teams[0].paste)], 'closed', 9), bot: bots[0].id }, v: PlayView = await post('view', { record: rec });
  for (let k = 0; !v.winner && k < 200; k++) {
    assert.equal((await post('ask', { record: rec })).msg, null, 'a beginner needs no engine');
    const bot = v.needs.bot ? (await post('decide', { record: rec })).choice : undefined;
    v = await post('view', { record: rec = plus(rec, v.needs.you === 'preview' ? 'team 1234' : v.legal[k % v.legal.length], bot) });
    if (v.error) { assert.match(v.error, /trapped|disabled/); rec = { ...rec, choices: rec.choices.slice(0, -1) }; }
  }
  assert.ok(v.winner);
  const { log } = await post('log', { record: rec });
  assert.ok(log.includes(`|player|p2|${bots[0].name}|`) && !log.includes('|showteam|'));
  assert.equal(((await handleApi('POST', '/api/import-replay', new URLSearchParams(), { source: log })).body as any).turns.length, v.turn, 'the log can be reviewed');
}
times.sort((a, b) => a - b);
const took = (performance.now() - began) / 1000, ms = (q: number) => times[Math.floor(q * (times.length - 1))].toFixed(0);
assert.ok(Number(ms(0.5)) < 100, `a view takes ${ms(0.5)} ms`);
console.log(`Play: ${GAMES} games, ${many.turns} turns, ${many.steps} choices, ${many.forced} forced switches (${many.alone} with the bot waiting), ${many.illusions} Illusions, ${many.revived} revivals, ${many.refused} refused; next view ${ms(0.5)} ms (99%: ${ms(0.99)}); ${took.toFixed(0)} s.`);
process.exit(0);
