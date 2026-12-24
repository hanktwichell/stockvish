/**
 * The lines the game writes, read off the video: whole games are played in the simulator, their messages written out
 * in every language (battle-lines.ts) with the slips a text reader makes, and the tracker's board has to match in what
 * only those messages tell. First, lines really read from still pictures of battles.
 */
import assert from 'node:assert/strict';
import { Battle, toID, type PokemonSet } from '../src/ps.ts';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory, exportTeam, makeRng } from '../src/data/sets.ts';
import { watch, type Reading, type WatchAnswer } from '../src/engine/watch.ts';
import { readLine, readLines, type Named, type Said } from '../src/engine/battle-text.ts';
import { completeSet } from '../src/engine/worlds.ts';
import { policyChoice } from '../src/engine/policy.ts';
import { LANGS, speciesNames } from '../src/data/team-image.ts';
import NAMES from '../src/data/names.json' with { type: 'json' };
import { linesOf, smudge } from './battle-lines.ts';

const format = 'gen9championsvgc2026regmc', factory = new SetFactory(format, await loadUsage(format)), dex = factory.dex;

// ---- as read from real pictures ----
const read = (script: string, left: string[], right: string[], text: string, at?: 'left' | 'right') => {
  const mons: Named[] = [left, right].flatMap((t, side) => t.map((species, i) => ({ side: side as 0 | 1, i, species, names: speciesNames(factory, species, script) })));
  const h = readLine(factory, script, { text, at }, mons);
  return h && [h.kind, h.who && [left, right][h.who.side][h.who.i], h.who?.side, h.move || h.ability || h.item || h.stats?.join() || ''];
};
assert.deepEqual(read('eng', ['Metagross'], ['Armarouge', 'Metagross'], 'The opposing Armarouge fainted! vy - - 3'), ['faint', 'Armarouge', 1, '']);
assert.deepEqual(read('eng', ['Metagross'], ['Armarouge', 'Metagross'], 'Metagross fainted! Sai'), ['faint', 'Metagross', 0, '']);
assert.deepEqual(read('eng', ['Regigigas'], ['Gengar'], 'Regigigas used Drain Punch!'), ['move', 'Regigigas', 0, 'drainpunch']);
assert.deepEqual(read('eng', ['Gengar'], ['Manectric'], 'Gengar used Protect! — ~ LER'), ['move', 'Gengar', 0, 'protect']);
assert.deepEqual(read('eng', ['Manectric'], ['Gengar'], 'Manectric protected itself!'), ['protect', 'Manectric', 0, '']);
assert.deepEqual(read('eng', ['Kingambit'], ['Rillaboom'], 'Rillaboom’s Grassy Surge', 'right'), ['ability', 'Rillaboom', 1, 'grassysurge']);
assert.deepEqual(read('jpn', ['Delphox'], ['Metagross'], 'マフ ォ ク シー の ね つっ ぷう /'), ['move', 'Delphox', 0, 'heatwave']);
assert.equal(read('eng', ['Kingambit'], ['Rillaboom'], 'Grass grew to cover the battlefield!')![0], 'none');
for (const x of ['GENES ON NERTWESY', 'Empo leon dal amence', '— | sev semem—']) assert.equal(read('eng', ['Kingambit', 'Empoleon'], ['Rillaboom'], x)?.[0] || 'none', 'none', x);
// One message caught while it's written and again after; the same one again after a pause; two that differ by a word.
const story = (texts: Said[]) => readLines(factory, 'eng', texts, [{ side: 0, i: 0, species: 'Gholdengo', names: ['gholdengo'] }]).map(h => [h.kind, h.stats?.join() || h.move || '', h.n || 0].join(' '));
assert.deepEqual(story([{ text: 'Gholde' }, { text: 'Gholdengo used Pro' }, { text: 'Gholdengo used Protect! |' }, { text: 'Gholdengo used Protect' }]), ['move protect 0']);
assert.deepEqual(story([{ text: "Gholdengo's Sp. Atk rose!" }, { text: "Gholdengo's Sp. Atk rose sharply!" }, { text: "Gholdengo's Sp. Atk rose sharply!", gap: true }]), ['boost spa 2', 'boost spa 2']);
assert.deepEqual(story([{ text: "Gholdengo's Sp. Atk fell!" }, { text: "Gholdengo's Sp. Def fell!" }, { text: "Gholdengo's Sp. Def fell! ." }]), ['boost spa -1', 'boost spd -1']);

// ---- whole games ----
const SCRIPT = ['eng', 'eng', 'eng', 'eng', 'eng', 'eng', 'jpn', 'kor', 'chi_tra', 'chi_sim'], names = NAMES as unknown as { species: Record<string, string[]> };
// Not the ones that pass for another Pokémon.
const popular = factory.usage!.entries.map(e => dex.species.get(e.species)).filter(s => !s.isMega && !/Zoroark|Ditto/.test(s.name)).slice(0, 45).map(s => s.name);
const STATS = ['atk', 'def', 'spa', 'spd', 'spe', 'accuracy', 'evasion'];
type Count = Record<string, [number, number]>;
function play(games: number, lang: number, slips: number, missed: number, closed: boolean, seed = 0): Count {
  const count: Count = {}, tally = (k: string, ok: boolean) => { const c = (count[k] ??= [0, 0]); c[1]++; if (ok) c[0]++; };
  for (let g = seed; g < seed + games; g++) {
    const rng = makeRng(g + 1), flipped = g % 2 === 1, order = flipped ? [1, 0] : [0, 1];
    const teams = [0, 1].map(() => {
      const t: string[] = [], used = new Set<string>();
      while (t.length < 6) { const n = popular[Math.floor(rng() * popular.length)]; if (!t.some(x => dex.species.get(x).num === dex.species.get(n).num)) t.push(n); }
      return t.map(n => { const s = factory.sampleSet(n, rng, { team: t }, used); used.add(toID(s.item)); return completeSet({ ...s, species: n, name: '' } as PokemonSet, factory); });
    });
    const battle: any = new Battle({ formatid: format as any, seed: [g + 1, 2, 3, 4] });
    teams.forEach((t, s) => battle.setPlayer(s ? 'p2' : 'p1', { name: `P${s}`, team: t.map(x => ({ ...x })) }));
    if (battle.requestState === 'teampreview') battle.makeChoices('team 1234', 'team 1234');
    const sheets = order.map(s => (closed ? teams[s].map(x => x.species).join('\n') : exportTeam(teams[s]))) as [string, string];
    let last: WatchAnswer | null = null, at = 0, turn = 0, said: Said[] = [];
    /** What each Pokémon was told to do this turn: "0 Sneasler": move and who it's aimed at, or a switch. */
    let orders: Record<string, { move?: string; target?: string; to?: string; mega?: boolean }> = {};
    for (let k = 0; k < 40 && !battle.ended; k++) {
      const log = battle.log.slice(at).filter((_: string, i: number, a: string[]) => !a[i - 2]?.startsWith('|split')); // the owner's exact HP comes twice
      said.push(...smudge(linesOf(log, dex, LANGS[lang], flipped).filter(() => rng() >= missed), rng, slips));
      at = battle.log.length;
      if (battle.requestState === 'move' && battle.turn !== turn) {
        turn = battle.turn;
        const status = (p: any) => (p.status === 'tox' ? 'psn' : p.status || '');
        const reading: Reading = {
          view: 'spectator',
          slots: order.flatMap(s => [0, 1].map(i => { const p = battle.sides[s].active[i]; return p && !p.fainted ? { name: names.species[String(dex.species.get(p.set.species).num)][lang], number: String(Math.max(1, Math.ceil(p.hp / p.maxhp * 100))), bar: p.hp / p.maxhp, status: status(p) } : null; })),
          icons: order.map(s => teams[s].map(t => { const p = battle.sides[s].pokemon.find((q: any) => dex.species.get(q.set.species).name === t.species), active = !!p && !p.fainted && p.isActive; return { active, fainted: !!p?.fainted, hp: p && (active || p.fainted || p.previouslySwitchedIn > 0) ? p.hp / p.maxhp : null, status: '' }; })),
          conditions: [],
        };
        last = watch(factory, { format, script: SCRIPT[lang], teams: sheets, state: last?.state || null, was: last?.teams, met: last?.met, reading, said });
        said = [];
        assert.deepEqual(last.unknown, []);
        for (const d of (turn > 1 && last.story?.did) || []) {
          const o = orders[`${d.side} ${d.species}`];
          if (!o || d.kind === 'cant') continue;
          tally('plays known', d.kind !== 'unknown');
          if (d.kind === 'unknown') continue;
          if (d.kind === 'move') tally('Mega turns right', !!d.mega === !!o.mega);
          tally('plays right', d.kind === 'switch' ? d.to === o.to : d.move === o.move);
          if (o.target && d.move === o.move) { tally('targets known', !!d.target); if (d.target) tally('targets right', d.target.species === o.target); }
        }
        const down = last.story?.clauses.filter(c => / fainted/.test(c.text)) || [];
        for (const c of down) tally('faints explained', / to /.test(c.text));
        // A turn in which nothing on the screen changed still counts, by its messages.
        tally('turns', last.state!.turn === turn);
        if (!last.boards) continue;
        battle.sides.forEach((side: any, s: number) => {
          const b = last!.boards![0][(s === 1) !== flipped ? 'opp' : 'mine'];
          for (const p of side.active) {
            if (!p || p.fainted) continue;
            const m = b.mons.find(x => x.species === dex.species.get(p.set.species).name)!, v = p.volatiles;
            if (dex.items.get(p.set.item).exists && !dex.items.get(p.set.item).megaStone) tally('items', !!m.itemConsumed === !p.item);
            if (closed) { tally('guessed items', toID(m.set!.item) === toID(p.set.item)); count['guessed moves'] ??= [0, 0]; count['guessed moves'][1] += 4; count['guessed moves'][0] += m.set!.moves.filter(x => p.set.moves.map(toID).includes(toID(x))).length; }
            if (turn === 1) { assert.deepEqual(m.boosts, {}, 'the engine plays out what the leads do'); continue; }
            tally('stat changes', STATS.every(k => ((m.boosts as any)?.[k] || 0) === p.boosts[k]));
            tally('Megas', !!m.mega === !!p.species.isMega);
            const lasting = [[m.taunted || 0, v.taunt?.duration || 0], [m.encore?.turns || 0, v.encore?.duration || 0], [m.disabled?.turns || 0, v.disable?.duration || 0], [!!m.protectedLastTurn, !!v.stall], [!!m.substituteHp, !!v.substitute], [m.perishCount || 0, v.perishsong?.duration || 0], [!!m.confused, !!v.confusion], [!!m.leechSeeded, !!v.leechseed], [!!m.drowsy, !!v.yawn], ...(closed ? [] : [[toID(m.lockedMove || ''), v.choicelock?.move || '']])];
            for (const [got, want] of lasting) if (got || want) tally('other effects', got === want);
          }
        });
      }
      const written = battle.log.length, choices = [0, 1].map(s => (battle.sides[s].requestState || (battle.sides[s].activeRequest && !battle.sides[s].activeRequest.wait) ? policyChoice(battle, s, rng) : ''));
      battle.log.length = written; // the policy's damage estimates write there too
      if (battle.requestState === 'move') {
        orders = {};
        battle.sides.forEach((side: any, s: number) => choices[s].split(', ').forEach((c: string, i: number) => {
          const p = side.active[i], [what, n, ...more] = c.split(' '), seen = (x: any) => dex.species.get(x.set.species).name, aim = Number(more.find(x => /^[-+]?\d$/.test(x)));
          if (!p || p.fainted) return;
          const key = `${(s === 1) !== flipped ? 1 : 0} ${seen(p)}`;
          if (what === 'switch') orders[key] = { to: seen(side.pokemon[Number(n) - 1]) };
          else if (what === 'move') { const on = aim > 0 ? battle.sides[1 - s].active[aim - 1] : null; orders[key] = { move: side.activeRequest.active[i].moves[Number(n) - 1]?.id || toID(n), mega: more.includes('mega'), ...(on && !on.fainted ? { target: seen(on) } : {}) }; }
        }));
      }
      battle.makeChoices(...choices);
    }
  }
  return count;
}
const show = (c: Count) => Object.entries(c).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(', ');
const share = (c: Count, k: string) => (c[k] ? c[k][0] / c[k][1] : 1);

const clean = play(14, 0, 0, 0, false);
console.log(`Text, English: ${show(clean)}.`);
// What the screen never tells: a play nobody got to see (it fainted first), whom a move that showed no effect was aimed at.
const UNTOLD: Record<string, number> = { 'plays known': 0.85, 'targets known': 0.55, 'targets right': 0.98, 'faints explained': 0.85 };
for (const k of Object.keys(clean)) if (!UNTOLD[k]) assert.equal(clean[k][0], clean[k][1], `${k}, with every message read exactly`);
for (const [k, floor] of Object.entries(UNTOLD)) assert.ok(share(clean, k) >= floor, `${k}: ${show(clean)}`);

const rough = play(12, 0, 0.02, 0.06, true), silent = play(12, 0, 0, 1, true);
console.log(`Text, English, misread and some missed, closed sheets: ${show(rough)}.\n  Without the text: ${show(silent)}.`);
assert.equal(share(rough, 'turns'), 1);
for (const k of ['plays right', 'targets right']) assert.ok(share(rough, k) > 0.97, `${k}: what's told has to be so`);
for (const k of ['stat changes', 'items', 'Megas']) assert.ok(share(rough, k) > 0.93, k);
for (const k of ['stat changes', 'items', 'guessed items', 'guessed moves']) assert.ok(share(rough, k) > share(silent, k), `${k}: the text helps`);

const rest: Count = {};
for (let lang = 1; lang < LANGS.length; lang++) {
  if (LANGS[lang] === 'es-419') continue;
  const c = play(3, lang, 0.01, 0, false, 40);
  for (const k of ['stat changes', 'items', 'Megas', 'turns']) assert.ok(share(c, k) > 0.88, `${LANGS[lang]}: ${show(c)}`);
  for (const [k, [a, b]] of Object.entries(c)) { const x = (rest[k] ??= [0, 0]); x[0] += a; x[1] += b; }
}
console.log(`Text, the other eight languages, some letters misread: ${show(rest)}.`);
assert.ok(share(rest, 'stat changes') > 0.96);
for (const k of ['plays right', 'targets right']) assert.ok(share(rest, k) > 0.95, k);
process.exit(0);
