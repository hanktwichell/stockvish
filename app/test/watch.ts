/**
 * Watching a match: whole games are played in the simulator, each turn is shown to the tracker the way the page reads
 * the spectator's screen (names, HP numbers, icons in an unknown order, conditions), and its board has to match.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Battle, toID, type PokemonSet } from '../src/ps.ts';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory, importTeam, exportTeam, makeRng } from '../src/data/sets.ts';
import { readHp, readCondition, watch, teamFrom, type Reading, type WatchAnswer } from '../src/engine/watch.ts';
import { policyChoice } from '../src/engine/policy.ts';
import { positionLog } from '../src/engine/position-log.ts';
import { handleApi } from '../src/api.ts';
import NAMES from '../src/data/names.json' with { type: 'json' };

const format = 'gen9championsvgc2026regmc', factory = new SetFactory(format, await loadUsage(format)), dex = factory.dex;
const file = (n: string) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), 'utf8');

// ---- numbers and lines, with misreadings that really came up ----
assert.equal(readHp('45', 0.45), 45);
assert.equal(readHp('700', 0.98), 100, '100 read as 700');
assert.equal(readHp('1700', 1), 100);
assert.equal(readHp('', 0.66), 66, 'no number: the bar');
assert.equal(readHp('3', null), 3);
assert.equal(readHp('135', 0.77, 179), 75, 'HP out of a known maximum');
assert.deepEqual(readCondition({ zone: 'field', text: 'Rain (', count: '45' }), { key: 'weather', side: null, what: 'raindance', left: 4 });
assert.deepEqual(readCondition({ zone: 'field', text: 'Grassy Terrain', count: '175' }), { key: 'terrain', side: null, what: 'grassyterrain', left: 1 }, 'the slash read as a 7');
assert.deepEqual(readCondition({ zone: 'left', text: 'お い が が 再 状 態', count: '24' }), { key: 'tailwind', side: 0, what: '', left: 2 }, 'Japanese, as the reader gives it');
assert.deepEqual(readCondition({ zone: 'right', text: 'ひか り の か べ 状 能', count: '475' }), { key: 'lightScreen', side: 1, what: '', left: 4 });
assert.equal(readCondition({ zone: 'field', text: 'SHOW STARTS', count: '15' }), null);

// ---- whole games ----
const names = NAMES as unknown as { langs: string[]; species: Record<string, string[]> };
const mine = importTeam(file('team-mine.txt')), opp = importTeam(file('team-opp.txt'));
const nameOf = (species: string, lang: number) => { const n = names.species[String(dex.species.get(species).num)]; return n[lang] || n[0]; };
const TIMERS: Record<string, [string, number]> = { tailwind: ['Tailwind', 4], reflect: ['Reflect', 5], lightscreen: ['Light Screen', 5], auroraveil: ['Aurora Veil', 5] };
const WEATHER: Record<string, string> = { raindance: 'Rain', sunnyday: 'Harsh Sunlight', sandstorm: 'Sandstorm', snowscape: 'Snow' };

/** The spectator's screen of a battle at a moment of choice. `order`: whose icon is where. */
function screen(battle: any, all: PokemonSet[][], order: number[][], lang: number, flipped: boolean): Reading {
  const sides = flipped ? [1, 0] : [0, 1], pct = (p: any) => Math.max(1, Math.ceil(p.hp / p.maxhp * 100));
  const base = (p: any) => dex.species.get(p.set.species).name;
  return {
    view: 'spectator',
    slots: sides.flatMap(s => [0, 1].map(k => {
      const p = battle.sides[s].active[k];
      return p && !p.fainted && p.hp > 0 ? { name: nameOf(base(p), lang), number: String(pct(p)), bar: p.hp / p.maxhp * 0.98, status: p.status === 'tox' ? 'psn' : p.status || '' } : null;
    })),
    icons: sides.map(s => order[s].map(i => {
      const p = battle.sides[s].pokemon.find((q: any) => base(q) === all[s][i].species);
      const active = !!p && !p.fainted && battle.sides[s].active.includes(p), seen = !!p && (p.previouslySwitchedIn > 0 || p.fainted);
      return { active, fainted: !!p?.fainted, hp: seen ? p.hp / p.maxhp : null, status: seen && !p.fainted ? (p.status === 'tox' ? 'psn' : p.status || '') : '' };
    })),
    conditions: [
      ...(WEATHER[battle.field.weather] ? [{ zone: 'field', text: WEATHER[battle.field.weather], count: `${battle.field.weatherState.duration}/5` }] : []),
      ...(battle.field.terrain ? [{ zone: 'field', text: dex.moves.get(battle.field.terrain).name, count: `${battle.field.terrainState.duration}/5` }] : []),
      ...sides.flatMap((s, k) => Object.entries(battle.sides[s].sideConditions).filter(([id]) => TIMERS[id]).map(([id, c]: any) => ({ zone: k ? 'right' : 'left', text: TIMERS[id][0], count: `${c.duration}/${TIMERS[id][1]}` }))),
    ],
  };
}

let turns = 0, megas = 0, megaRight = 0, atk = 0, atkRight = 0, out = 0, outRight = 0;
const SCRIPT = ['eng', 'eng', 'eng', 'eng', 'eng', 'eng', 'jpn', 'kor'];
for (let g = 0; g < 24; g++) {
  const rng = makeRng(g + 1), flipped = g % 3 === 1, lang = g % 8, all = [mine, opp];
  const pick = all.map(t => t.map((_, i) => i).sort(() => rng() - 0.5).slice(0, 4)), order = all.map(t => t.map((_, i) => i).sort(() => rng() - 0.5));
  const battle = new Battle({ formatid: format as any, seed: [g + 1, 2, 3, 4] });
  all.forEach((t, s) => battle.setPlayer(s ? 'p2' : 'p1', { name: `P${s}`, team: t.map(x => ({ ...x })) }));
  if (battle.requestState === 'teampreview') battle.makeChoices(...pick.map(p => 'team ' + p.map(i => i + 1).join('')));
  let last: WatchAnswer | null = null, shownTurn = 0, seenTurns = 0, before = '';
  const teams: [string, string] = [exportTeam(mine), exportTeam(opp)];
  for (let guard = 0; guard < 80 && !battle.ended; guard++) {
    if (battle.requestState === 'move' && battle.turn !== shownTurn) {
      shownTurn = battle.turn;
      const reading = screen(battle, all, order, lang, flipped);
      // A turn after which everything looks the same can't be told from the same turn.
      if (JSON.stringify(reading) !== before) seenTurns++;
      before = JSON.stringify(reading);
      last = watch(factory, { format, script: SCRIPT[lang], teams, state: last?.state || null, reading });
      const at = `game ${g} turn ${battle.turn}`;
      assert.deepEqual(last.unknown, [], at);
      // The same picture again (the camera cut away and came back) is no new turn.
      const again: WatchAnswer = watch(factory, { format, script: SCRIPT[lang], teams, state: last.state, reading });
      assert.equal(again.change, 'same', at);
      assert.ok(last.boards, at);
      const [left, right] = last.boards!;
      assert.deepEqual(left.mine.mons.map(m => m.species), right.opp.mons.map(m => m.species), 'the same position from both sides');
      battle.sides.forEach((side: any, s: number) => {
        const b = (flipped ? 1 - s : s) ? left.opp : left.mine;
        for (const p of side.pokemon) {
          const m = b.mons.find(x => x.species === dex.species.get(p.set.species).name)!, who = `${at}: ${m.species}`;
          const seen = p.previouslySwitchedIn > 0 || p.fainted;
          assert.equal(m.slot, !p.fainted && side.active.includes(p) ? side.active.indexOf(p) : null, who + ' slot');
          assert.equal(!!m.fainted, !!p.fainted, who + ' fainted');
          if (!seen) continue;
          assert.ok(p.fainted || Math.abs(m.hp - p.hp / p.maxhp * 100) <= 11, `${who} HP ${m.hp} for ${p.hp}/${p.maxhp}`);
          if (!p.fainted) assert.equal(m.status || '', p.status === 'tox' ? 'psn' : p.status || '', who + ' status');
          if (m.slot !== null) {
            out++; if (!!m.notFirstTurn === p.activeTurns > 1) outRight++; // wrong when one left and came back in one turn
            if (dex.items.get(p.set.item).megaStone && battle.turn > 1) { megas++; if (!!m.mega === !!p.species.isMega) megaRight++; }
            if (battle.turn > 1) { atk++; if ((m.boosts?.atk || 0) === p.boosts.atk) atkRight++; }
          }
        }
        assert.equal(b.tailwind || 0, side.sideConditions.tailwind?.duration || 0, at + ' Tailwind');
        assert.equal(b.reflect || 0, side.sideConditions.reflect?.duration || 0, at + ' Reflect');
      });
      assert.equal(toID(left.field.weather), toID(battle.field.weather), at + ' weather');
      assert.equal(left.field.terrain, battle.field.terrain, at + ' terrain');
      assert.equal(last.state!.turn, seenTurns, at + ' turn');
      turns++;
      if (turns % 9 === 0) for (const b of last.boards!) assert.ok(positionLog(b, factory).log.includes('|turn|'), at + ': the engine takes it');
    }
    battle.makeChoices(...[0, 1].map(s => (battle.sides[s].requestState || battle.sides[s].activeRequest && !battle.sides[s].activeRequest.wait ? policyChoice(battle, s, rng) : '')));
  }
  // The next game of the set starts from full HP.
  const again = new Battle({ formatid: format as any, seed: [9, 9, 9, g] });
  all.forEach((t, s) => again.setPlayer(s ? 'p2' : 'p1', { name: `P${s}`, team: t.map(x => ({ ...x })) }));
  again.makeChoices(...pick.map(p => 'team ' + p.map(i => i + 1).join('')));
  if (battle.ended && last) {
    const next = watch(factory, { format, script: SCRIPT[lang], teams, state: last.state, reading: screen(again, all, order, lang, flipped) });
    assert.equal(next.change, 'game', `after game ${g}`);
    assert.ok(next.boards![0].leadTurn);
  }
}
// ---- no teams given: learned from the screen, and a new match starts them afresh ----
{
  const show = (names: string[], hp = 100): Reading => ({ view: 'spectator', slots: names.map(name => ({ name, number: String(hp), bar: hp / 100, status: '' })), icons: [null, null], conditions: [] });
  let last: WatchAnswer | null = null;
  const see = (r: Reading, named?: { side: 0 | 1; name: string; species: string }[]) => (last = watch(factory, { format, script: 'eng', teams: ['', ''], state: last?.state ?? null, met: last?.met, ...(last ? { was: last.teams } : {}), reading: r, named }));
  assert.equal(see(show(['Garchomp', 'Incineroar', 'Pelipper', 'Archaludon'])).change, 'game');
  assert.deepEqual(last!.guessed, [true, true]);
  assert.equal(last!.boards![0].opp.mons.length, 4, 'usual teammates make up the four');
  assert.equal(see(show(['Garchomp', 'Rillaboom', 'Pelipper', 'Archaludon'], 60)).change, 'turn');
  assert.deepEqual(last!.met, [['Garchomp', 'Incineroar', 'Rillaboom'], ['Pelipper', 'Archaludon']]);
  // Incineroar is now on the other side; that isn't the same match the other way round.
  assert.equal(see(show(['Volcarona', 'Salamence', 'Incineroar', 'Sneasler'], 70)).change, 'game');
  assert.deepEqual(last!.met, [['Volcarona', 'Salamence'], ['Incineroar', 'Sneasler']]);
  assert.equal(last!.state!.turn, 1);
  // A nickname: nobody, until the viewer says who it is.
  assert.deepEqual(see(show(['Volcarona', 'Mr. Whiskers', 'Incineroar', 'Sneasler'], 50)).unknown.map(u => [u.side, u.species]), [[0, null]]);
  see(show(['Volcarona', 'Mr. Whiskers', 'Incineroar', 'Sneasler'], 50), [{ side: 0, name: 'Mr. Whiskers', species: 'Rillaboom' }]);
  assert.deepEqual([last!.change, last!.met[0]], ['turn', ['Volcarona', 'Salamence', 'Rillaboom']]);
  // The sheet turns up mid-game, in its own order: HP and turn stay with their Pokémon, and the sets are no longer guesses.
  const sheet = 'Sneasler @ White Herb\nAbility: Unburden\n- Close Combat\n- Fake Out\n- Protect\n- Dire Claw\n\nIncineroar @ Sitrus Berry\nAbility: Intimidate\n- Fake Out\n- Parting Shot\n- Flare Blitz\n- Throat Chop';
  const now: WatchAnswer = watch(factory, { format, script: 'eng', teams: ['', sheet], state: last!.state, met: last!.met, was: last!.teams });
  assert.deepEqual([now.guessed, now.state!.turn, now.shown![1].map(m => [m.species, m.slot, m.hp])], [[true, false], 2, [['Sneasler', 1, 50], ['Incineroar', 0, 50]]]);
}
assert.ok(outRight / out > 0.97 && megaRight / megas > 0.85, 'first turns out and Megas');
console.log(`Watch: ${turns} turns of 24 games followed; Mega right ${megaRight}/${megas}, first turn out ${outRight}/${out}, Attack stage right ${atkRight}/${atk}.`);

// ---- the built-in search drops turns nobody watches any more, so they don't hold up the current one ----
{
  const call = async (method: string, path: string, body?: unknown) => (await handleApi(method, path, new URLSearchParams(), body)).body as any;
  const board = watch(factory, { format, script: 'eng', teams: [file('team-mine.txt'), file('team-opp.txt')], state: null, reading: { view: 'spectator', slots: ['Charizard', 'Incineroar', 'Whimsicott', 'Farigiraf'].map(name => ({ name, number: '100', bar: 1, status: '' })), icons: [null, null], conditions: [] } }).boards![0];
  const ids: string[] = [];
  for (let i = 0; i < 4; i++) ids.push((await call('POST', '/api/jobs/move', { board, quality: i === 3 ? 'fast' : 'deep' })).id);
  while ((await call('GET', `/api/jobs/${ids[0]}`)).status !== 'running') await new Promise(r => setTimeout(r, 20));
  const t0 = Date.now();
  for (const id of ids.slice(0, 3)) await call('POST', `/api/jobs/${id}/cancel`, {});
  let last: any;
  do { await new Promise(r => setTimeout(r, 50)); last = await call('GET', `/api/jobs/${ids[3]}`); } while (last.status === 'queued' || last.status === 'running');
  assert.equal(last.status, 'done', last.error);
  for (const id of ids.slice(0, 3)) assert.equal((await call('GET', `/api/jobs/${id}`)).error, 'Cancelled');
  console.log(`Three searches cancelled; the one still wanted answered ${((Date.now() - t0) / 1000).toFixed(1)} s later.`);
}
process.exit(0);
