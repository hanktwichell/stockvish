/**
 * What the page gets for a game: your own side from the battle, and everything about the bot's from the log as you saw
 * it, read by the replay reader (data/replay.ts). So what you haven't been shown can't get out: it isn't looked at.
 */
import { toID, type PokemonSet, type PSBattle, type PSPokemon, type PSSide } from '../ps.ts';
import type { SetFactory } from '../data/sets.ts';
import { parseReplay, type ReplayMonState, type ReplaySideState } from '../data/replay.ts';
import { choicesOf, gameOf, seenLines, shownSheet } from './game.ts';
import MOVES from '../data/play/moves.json' with { type: 'json' };
import type { PlayEvent, PlayMon, PlayMove, PlayRecord, PlaySide, PlayView } from './types.ts';

const bare = (s = '') => s.replace(/^(move|ability|item):\s*/, '').trim();
const tag = (a: string[], name: string) => { const x = a.find(y => y.startsWith(`[${name}]`)); return x?.slice(name.length + 2).trim(); };
const REF = /^p([12])([ab])?: (.+)$/;
const turns = (n: number) => `${n} turn${n === 1 ? '' : 's'}`;
const STAT: Record<string, string> = { atk: 'Attack', def: 'Defense', spa: 'Sp. Atk', spd: 'Sp. Def', spe: 'Speed', accuracy: 'accuracy', evasion: 'evasiveness' };
const WEATHER: Record<string, string> = { sunnyday: 'Sun', raindance: 'Rain', sandstorm: 'Sandstorm', snowscape: 'Snow', snow: 'Snow', hail: 'Hail', desolateland: 'Extremely harsh sun', primordialsea: 'Heavy rain', deltastream: 'Strong winds' };

/**
 * The log with every Illusion that broke taken out from the moment it came in: by then you know who it was. If the one
 * it looks like comes in beside it, that's a second one of the same name.
 */
function unmasked(lines: string[]): string[] {
  const out = [...lines], here: Record<string, { nick: string; since: number } | undefined> = {};
  const rename = (from: number, to: number, slot: string, old: string, now: string) => {
    for (let i = from; i <= to; i++) out[i] = out[i].split('|').map(x => x.replace(/^(\[of\] ?)?(p[12])([ab])?: (.+)$/, (all, of = '', p, l, nick) => (p + (l || slot[2]) === slot && nick === old ? `${of}${p}${l || ''}: ${now}` : all))).join('|');
  };
  const twin: Record<string, string | undefined> = {};
  for (let i = 0; i < out.length; i++) {
    const a = lines[i].split('|').slice(1), m = REF.exec(a[1] || ''), slot = m ? `p${m[1]}${m[2]}` : '';
    if (m && (a[0] === 'switch' || a[0] === 'drag')) {
      const other = slot.slice(0, 2) + (m[2] === 'a' ? 'b' : 'a');
      twin[slot] = here[other]?.nick === m[3] && !twin[other] ? `${m[3]} ` : undefined;
      here[slot] = { nick: m[3], since: i };
    } else if (m && a[0] === 'replace' && here[slot]) {
      const h = here[slot]!;
      rename(h.since, i, slot, twin[slot] || h.nick, m[3]);
      const s = out[h.since].split('|');
      s[3] = a[2].split('|')[0];
      out[h.since] = s.join('|');
      out[i] = '';
      twin[slot] = undefined;
      h.nick = m[3];
      continue;
    } else if (m && a[0] === 'swap') {
      const s = slot.slice(0, 2);
      [here[s + 'a'], here[s + 'b']] = [here[s + 'b'], here[s + 'a']];
      [twin[s + 'a'], twin[s + 'b']] = [twin[s + 'b'], twin[s + 'a']];
    }
    for (const s in twin) if (twin[s] && here[s]) rename(i, i, s, here[s]!.nick, twin[s]!);
  }
  return out;
}

/** What the replay reader leaves out: types, abilities and moves as they are now, PP, and effects without a turn count. */
interface Extra { base: string; ability: string; types?: string[]; also?: string; uses: Map<string, number>; copied?: { of: string; uses: Map<string, number> }; effects: Map<string, string>; moves: string[] }
const KNOWN_FX = /^(encore|substitute|taunt|disable|confusion|leechseed|saltcure|yawn|throatchop|perish\d|typechange|typeadd|dynamax)$/;
const HOLDS = new Set(['bind', 'clamp', 'firespin', 'infestation', 'magmastorm', 'sandtomb', 'snaptrap', 'thundercage', 'whirlpool', 'wrap']);
const TIMED = new Set(['tailwind', 'reflect', 'lightscreen', 'auroraveil', 'trickroom', 'gravity']);

function extras(dex: any, lines: string[]) {
  const by = new Map<string, Extra>(), sides: Map<string, number>[] = [new Map(), new Map()], field = new Set<string>(), left = [0, 0];
  const of = (ref?: string): Extra | null => {
    const m = REF.exec(ref || '');
    if (!m) return null;
    const key = `${m[1]}${m[3]}`;
    if (!by.has(key)) by.set(key, { base: '', ability: '', uses: new Map(), effects: new Map(), moves: [] });
    return by.get(key)!;
  };
  const forme = (x: Extra, details = '') => {
    const sp = dex.species.get(details.split(',')[0]);
    x.types = x.also = undefined;
    // A Mega's ability is known: it has just the one.
    if (sp.isMega) x.base = x.ability = sp.abilities[0];
  };
  for (const line of lines) {
    const a = line.split('|').slice(1), x = of(a[1]), eff = toID(bare(a[2]));
    const from = tag(a, 'from'), owner = of(tag(a, 'of')) || x;
    if (from?.startsWith('ability:') && owner && !/^ability: (Trace|Receiver|Power of Alchemy)$/.test(from)) { owner.ability = bare(from); owner.base ||= bare(from); }
    if (!x && !['-sidestart', '-sideend', '-swapsideconditions', '-fieldstart', '-fieldend'].includes(a[0])) continue;
    switch (a[0]) {
      case 'switch': case 'drag': x!.effects.clear(); x!.copied = undefined; x!.ability = x!.base; forme(x!, a[2]); break;
      case 'detailschange': case '-formechange': forme(x!, a[2]); break;
      case 'faint': x!.effects.clear(); x!.copied = undefined; left[Number(a[1][1]) - 1]++; break;
      case '-heal': if (from === 'move: Revival Blessing') left[Number(a[1][1]) - 1]--; break;
      case '-transform': x!.copied = { of: a[2], uses: new Map() }; break;
      case 'move': {
        // Called by another move or a partner's Dancer: not one of its own, or not paid for.
        if (from && !/lockedmove/i.test(from)) break;
        const id = toID(a[2]);
        if (id === 'struggle' || id === 'recharge') break;
        if (!x!.copied && !x!.moves.includes(id)) x!.moves.push(id);
        const uses = (x!.copied || x!).uses;
        if (!from) uses.set(id, (uses.get(id) || 0) + 1);
        break;
      }
      // The one named is who has the ability, not who couldn't move.
      case 'cant': if (/^ability:/.test(a[2] || '')) { x!.ability = bare(a[2]); x!.base ||= x!.ability; } break;
      case '-ability': x!.ability = a[2]; if (!from) x!.base ||= a[2]; else if (/Trace|Receiver|Power of Alchemy/.test(from)) { x!.base ||= bare(from); if (tag(a, 'of') && owner) owner.base ||= owner.ability = a[2]; } break;
      case '-endability': x!.ability = ''; break;
      case '-start':
        if (eff === 'typechange') { const t = a[3]?.startsWith('[') ? null : a[3]?.split('/'); if (t) x!.types = t; x!.also = undefined; }
        else if (eff === 'typeadd') x!.also = a[3];
        else if (!KNOWN_FX.test(eff)) x!.effects.set(eff.replace(/\d$/, ''), effectName(a[2]));
        break;
      case '-end': x!.effects.delete(eff.replace(/\d$/, '')); for (const k of x!.effects.keys()) if (/^(protosynthesis|quarkdrive)$/.test(eff) && k.startsWith(eff)) x!.effects.delete(k); break;
      case '-singlemove': if (eff === 'destinybond') x!.effects.set('destinybond', 'Destiny Bond'); break;
      case '-activate':
        if (/^ability:/.test(a[2] || '')) { x!.ability = bare(a[2]); x!.base ||= x!.ability; }
        if (HOLDS.has(eff)) x!.effects.set(eff, `Held by ${bare(a[2])}`);
        if (eff === 'skillswap' && a[3] && !a[3].startsWith('[') && owner) { x!.ability = a[4]; owner.ability = a[3]; }
        break;
      case '-sidestart': case '-sideend': {
        const s = sides[Number(a[1][1]) - 1];
        if (TIMED.has(eff)) break;
        if (a[0] === '-sideend') s.delete(bare(a[2])); else s.set(bare(a[2]), (s.get(bare(a[2])) || 0) + 1);
        break;
      }
      case '-swapsideconditions': sides.reverse(); break;
      case '-fieldstart': if (!TIMED.has(toID(bare(a[1]))) && !/Terrain$/.test(a[1])) field.add(bare(a[1])); break;
      case '-fieldend': field.delete(bare(a[1])); break;
    }
  }
  return { by, sides, field, gone: left };
}
/** "protosynthesisspe" and "stockpile2", as people write them. */
function effectName(raw = ''): string {
  const s = bare(raw), p = /^(protosynthesis|quarkdrive)(\w+)$/.exec(s), n = /^([a-z]+)(\d)$/.exec(s);
  if (p) return `${p[1] === 'quarkdrive' ? 'Quark Drive' : 'Protosynthesis'} (${STAT[p[2]] || p[2]})`;
  return n ? `${n[1][0].toUpperCase()}${n[1].slice(1)} ${n[2]}` : s;
}

function effectsOf(m: ReplayMonState | undefined, x: Extra | undefined): string[] {
  if (!m || m.slot === null || m.hp <= 0) return [];
  const f = m.fx, out: string[] = [];
  const add = (on: unknown, text: string) => { if (on) out.push(text); };
  add(f.subHp, 'Substitute');
  add(m.protectedLastTurn, 'Protected last turn');
  add(f.encoreMove, `Encore: ${f.encoreMove}`);
  add(f.taunt, 'Taunt');
  add(f.disabledMove, `Disabled: ${f.disabledMove}`);
  add(f.perish, `Perish ${f.perish}`);
  add(f.drowsy, 'Drowsy');
  add(f.confused, 'Confused');
  add(f.leechSeeded, 'Leech Seed');
  add(f.saltCured, 'Salt Cure');
  add(f.throatChopped, 'Throat Chop');
  add(f.chargingMove, `Charging ${f.chargingMove}`);
  add(f.recharging, 'Must recharge');
  add(m.transformed, 'Transformed');
  add(m.commanding, 'Inside Dondozo');
  return [...out, ...(x?.effects.values() || [])];
}

export function viewOf(r: PlayRecord, factory: SetFactory): PlayView {
  const { battle, marks, error } = gameOf(r), dex = factory.dex, [me, foe] = battle.sides as [PSSide, PSSide];
  const seen = seenLines(battle, 0), lines = seen.map(l => l.line), plain = unmasked(lines);
  // The reader takes stock at every |turn|: one more line, and it does so now.
  const now = parseReplay([...plain, `|turn|${battle.turn + 1}`].join('\n'), { formatId: r.format }).turns.at(-1)!;
  const more = extras(dex, plain), sheet = shownSheet(lines, 1);
  const { events, starts } = eventsOf(dex, lines);

  const move = (id: string, used: number, disabled: boolean, few = false): PlayMove => {
    const m = dex.moves.get(id), maxpp = few ? Math.min(5, m.pp) : m.noPPBoosts ? m.pp : battle.calculatePP(m, 3);
    return { id: m.id, name: m.name, type: m.type, category: m.category, power: m.basePower, accuracy: m.accuracy, pp: Math.max(0, maxpp - used), maxpp, disabled, desc: (MOVES as Record<string, string>)[m.id] || '' };
  };
  const readOf = (s: 0 | 1, p: ReplayMonState) => { const base = dex.species.get(p.species.trim()).baseSpecies; return more.by.get(`${s + 1}${base}`); };
  const nonZero = (b: Record<string, number>) => Object.fromEntries(Object.entries(b).filter(([, v]) => v));

  const mine = (p: PSPokemon, i: number): PlayMon => {
    const slot = me.requestState !== 'teampreview' && me.active[i] === p ? i as 0 | 1 : null, req = me.activeRequest?.active?.[i];
    const read = slot === null ? undefined : now.sides[0].mons.find(m => m.slot === slot);
    const effects = effectsOf(read, read && readOf(0, read));
    if (p.illusion && slot !== null) effects.push(`Looks like ${p.illusion.species.name}`);
    return {
      species: (p.transformed ? p.baseSpecies : p.species).name,
      hp: p.fainted ? 0 : Math.ceil(100 * p.hp / p.maxhp), now: p.fainted ? 0 : p.hp, max: p.maxhp,
      fainted: !!p.fainted, status: p.fainted ? '' : p.status, slot, boosts: slot === null ? {} : nonZero(p.boosts), effects,
      mega: !!p.species.isMega, ...(p.terastallized ? { tera: p.terastallized } : {}), types: p.getTypes(),
      item: dex.items.get(p.item || p.set.item).name || '', ...(!p.item && p.set.item ? { itemLost: true } : {}), ability: dex.abilities.get(p.ability).name,
      moves: p.moveSlots.map((m: any) => {
        // What the request says, and not more: a move the bot has sealed shows as one you can pick.
        const asked = slot !== null ? req?.moves : undefined, there = asked?.find((x: any) => x.id === m.id);
        return { ...move(m.id, 0, !!asked && (!there || !!there.disabled)), pp: m.pp, maxpp: m.maxpp };
      }),
    };
  };
  const theirs = (m: ReplayMonState): PlayMon => {
    const x = readOf(1, m), set = sheet?.find(s => dex.species.get(s.species).baseSpecies === dex.species.get(m.species.trim()).baseSpecies);
    const forme = dex.species.get(m.forme.trim()), out = m.hp <= 0, active = m.slot !== null && !out;
    const tera = m.tera ? m.known.tera : '', item = m.known.item || set?.item, ability = (x && (active && x.ability || x.base)) || set?.ability;
    let ids = [...new Set([...(set?.moves || []).map(toID), ...(x?.moves || [])])].slice(0, 4), uses = x?.uses;
    const like = active ? x?.copied : undefined, target = like && REF.exec(like.of);
    // A Ditto has the moves of the one it copied. Yours you know; its partner's, as far as they were seen.
    if (like && target) { uses = like.uses; ids = target[1] === '1' ? (me.pokemon as PSPokemon[]).find(p => p.name === target[3])?.baseMoveSlots.map((s: any) => s.id) || [] : more.by.get(`2${target[3]}`)?.moves || []; }
    return {
      species: forme.name, hp: m.hp, fainted: out, status: out ? '' : m.status, slot: m.slot, boosts: active ? nonZero(m.boosts) : {}, effects: effectsOf(m, x),
      mega: m.mega, ...(tera ? { tera } : {}), types: tera ? [tera] : [...(active && x?.types || forme.types), ...(active && x?.also ? [x.also] : [])],
      ...(item ? { item: dex.items.get(item).name } : {}), ...(m.itemConsumed ? { itemLost: true } : {}), ...(ability ? { ability: dex.abilities.get(ability).name } : {}),
      moves: ids.map(id => move(id, uses?.get(id) || 0, active && toID(m.fx.disabledMove) === id, !!like)),
    };
  };
  const conditions = (s: ReplaySideState, i: 0 | 1) => [
    ...([['Tailwind', s.tailwind], ['Reflect', s.reflect], ['Light Screen', s.lightScreen], ['Aurora Veil', s.auroraVeil]] as const).filter(x => x[1]).map(([n, t]) => `${n} (${turns(t)})`),
    ...[...more.sides[i]].map(([n, k]) => (k > 1 ? `${n} ×${k}` : n)),
  ];
  const f = now.field, brought = Math.min(battle.ruleTable.pickedTeamSize || 6, r.teams[1].length);
  const you: PlaySide = { mons: me.pokemon.map(mine), conditions: conditions(now.sides[0], 0), left: me.pokemon.filter((p: PSPokemon) => !p.fainted).length };
  const bot: PlaySide = {
    mons: now.sides[1].mons.filter(m => m.brought).sort((a, b) => (a.slot ?? 2) - (b.slot ?? 2)).map(theirs),
    conditions: conditions(now.sides[1], 1), left: Math.max(0, brought - more.gone[1]),
  };
  const needs = (s: PSSide): PlayView['needs']['you'] => (s.requestState === 'teampreview' ? 'preview' : s.requestState || null);
  return {
    needs: { you: needs(me), bot: needs(foe) }, turn: battle.turn, you, bot,
    preview: {
      you: r.teams[0],
      bot: lines.filter(l => l.startsWith('|poke|p2|')).map((l, i) => { const species = l.split('|')[3].split(',')[0].replace(/-\*$/, ''); return { species, ...(sheet ? { set: sheet[i] as PokemonSet } : {}) }; }),
    },
    field: [
      ...(f.weather ? [WEATHER[f.weather] + (f.weatherTurns ? ` (${turns(f.weatherTurns)})` : '')] : []),
      ...(f.terrain ? [`${dex.moves.get(f.terrain).name} (${turns(f.terrainTurns)})`] : []),
      ...(f.trickRoom ? [`Trick Room (${turns(f.trickRoom)})`] : []), ...(f.gravity ? [`Gravity (${turns(f.gravity)})`] : []), ...more.field,
    ],
    ...choicesOf(battle, 0),
    events,
    from: marks.map(at => starts[seen.findIndex(l => l.at >= at)] ?? events.length),
    ...(battle.ended ? { winner: battle.winner === me.name ? 'you' : battle.winner === foe.name ? 'bot' : 'tie' } : {}),
    // What the bot tried is its own business.
    ...(error ? { error: error.startsWith('The bot’s choice:') ? 'The bot’s choice couldn’t be made.' : error } : {}),
  };
}

// ---- the log in words ----

const STATUS: Record<string, string> = { brn: 'was burned', par: 'was paralyzed', slp: 'fell asleep', psn: 'was poisoned', tox: 'was badly poisoned', frz: 'was frozen' };
const CANT: Record<string, string> = { flinch: 'flinched', slp: 'is asleep', par: 'is paralyzed and can’t move', frz: 'is frozen', recharge: 'has to recharge', attract: 'is in love and can’t move', focuspunch: 'lost its focus', truant: 'is loafing around' };
const SOURCE: Record<string, string> = { brn: 'burn', psn: 'poison', tox: 'poison', confusion: 'hit itself in confusion' };
const STARTS: Record<string, string> = { confusion: 'became confused', yawn: 'grew drowsy', leechseed: 'was seeded', substitute: 'put up a substitute', taunt: 'was taunted', encore: 'got an Encore', saltcure: 'is being salt cured', throatchop: 'can’t use sound moves' };
const ENDS: Record<string, string> = { confusion: 'is no longer confused', substitute: '’s substitute faded', taunt: 'is no longer taunted', encore: '’s Encore ended', disable: 'can use the disabled move again', leechseed: 'is free of Leech Seed' };
/** Noise, or said by another line. */
const QUIET = new Set(['', 'upkeep', '-hint', 'player', 'poke', 'teampreview', 'teamsize', 'gametype', 'gen', 'tier', 'rule', 'clearpoke', 'start', 'showteam', '-anim', 'detailschange', '-formechange', '-hitcount', '-mustrecharge', 'done', 'debug', '-notarget', '-burst', '-nothing', 'rated']);

/** What happened, line by line, from your log. `starts[i]`: how many events there were before line i. */
function eventsOf(dex: any, lines: string[]): { events: PlayEvent[]; starts: number[] } {
  const events: PlayEvent[] = [], starts: number[] = [], hp = new Map<string, number>(), here = new Map<string, string>();
  const forme = new Map<string, string>();
  for (const line of lines) {
    starts.push(events.length);
    const a = line.split('|').slice(1), cmd = a[0], m = REF.exec(a[1] || '');
    const side = m ? Number(m[1]) - 1 as 0 | 1 : undefined, slot = m?.[2] ? (m[2] === 'a' ? 0 : 1) as 0 | 1 : undefined;
    const name = (ref?: string, first = false) => { const x = REF.exec(ref || ''); if (!x) return bare(ref); return `${x[1] === '1' ? (first ? 'Your' : 'your') : first ? 'Their' : 'their'} ${forme.get(x[1] + x[3]) || x[3]}`; };
    const who = name(a[1], true), key = m ? m[1] + m[3] : '', eff = bare(a[2]), id = toID(eff);
    const src = tag(a, 'from'), why = src && !/^(lockedmove|move: Revival Blessing)$/i.test(src) ? ` (${SOURCE[src] || bare(src)})` : '';
    const say = (kind: PlayEvent['kind'], text: string, now?: number) => events.push({ kind, text, ...(side !== undefined ? { side } : {}), ...(slot !== undefined ? { slot } : {}), ...(m ? { species: forme.get(key) || m[3] } : {}), ...(now !== undefined ? { hp: now } : {}) });
    const health = (s = '') => { if (/fnt/.test(s)) return 0; const [x, y] = s.split(' ')[0].split('/').map(v => parseInt(v, 10)); return y ? Math.ceil(100 * x / y) : x || 0; };
    const does = (what: string) => who + (what.startsWith('’') ? what : ` ${what}`);
    if (QUIET.has(cmd)) {
      if (m && (cmd === 'detailschange' || cmd === '-formechange')) forme.set(key, a[2].split(',')[0]);
      continue;
    }
    switch (cmd) {
      case 'turn': events.push({ kind: 'turn', text: `Turn ${a[1]}` }); break;
      case 'switch': case 'drag': {
        const spot = m![1] + m![2], out = here.get(spot), n = health(a[3]);
        forme.set(key, a[2].split(',')[0]);
        here.set(spot, a[1]); hp.set(key, n);
        say('switch', out && out !== a[1] && (hp.get(REF.exec(out)![1] + REF.exec(out)![3]) || 0) > 0 ? `${name(a[1], true)} came in for ${name(out)}` : `${name(a[1], true)} came in`, n);
        break;
      }
      case 'replace': {
        const spot = m![1] + m![2], old = here.get(spot), n = old ? hp.get(REF.exec(old)![1] + REF.exec(old)![3]) || 0 : 100;
        forme.set(key, a[2].split(',')[0]); hp.set(key, n); here.set(spot, a[1]);
        say('other', `${name(old, true)} was ${forme.get(key)} all along`, n);
        break;
      }
      case 'move': {
        const to = a[3] && REF.test(a[3]) && a[3] !== a[1] && !a.some(x => x.startsWith('[spread]')) ? ` on ${name(a[3])}` : '';
        say('move', `${who} used ${a[2]}${to}${src && !/lockedmove/i.test(src) ? why : ''}`);
        break;
      }
      case '-damage': case '-heal': case '-sethp': {
        const n = health(a[2]), was = hp.get(key) ?? 100;
        hp.set(key, n);
        if (src === 'move: Revival Blessing') say('heal', `${who} was revived with ${n}% HP`, n);
        else if (n < was || cmd === '-damage') say('damage', `${who} ${n ? `lost ${Math.max(was - n, 0) || 'under 1'}%, ${n}% left` : `lost its last ${was}%`}${why}`, n);
        else if (n > was || cmd === '-heal') say('heal', `${who} recovered to ${n}%${why}`, n);
        break;
      }
      case 'faint': hp.set(key, 0); say('faint', `${who} fainted`, 0); break;
      case '-crit': say('other', `Critical hit on ${name(a[1])}`); break;
      case '-supereffective': say('other', `Super effective on ${name(a[1])}`); break;
      case '-resisted': say('other', `Not very effective on ${name(a[1])}`); break;
      case '-immune': say('other', `It doesn’t affect ${name(a[1])}${why}`); break;
      case '-miss': say('other', a[2] && REF.test(a[2]) ? `${who} missed ${name(a[2])}` : `${who} missed`); break;
      case '-fail': say('other', a[2] === 'unboost' ? `${who}’s stats weren’t lowered${why}` : m ? `It failed for ${name(a[1])}` : 'It failed'); break;
      case '-block': say('other', `${who} was protected (${eff})`); break;
      case '-boost': case '-unboost': {
        const n = Number(a[3]), up = cmd === '-boost', stat = `${who}’s ${STAT[a[2]] || a[2]}`;
        say('status', n ? `${stat} ${up ? 'rose' : 'fell'}${n > 1 ? ` by ${n}` : ''}${why}` : `${stat} can’t go ${up ? 'higher' : 'lower'}`);
        break;
      }
      case '-setboost': say('status', `${who}’s ${STAT[a[2]] || a[2]} is now ${Number(a[3]) > 0 ? '+' : ''}${a[3]}${why}`); break;
      case '-clearboost': say('status', `${who}’s stat changes were removed`); break;
      case '-clearnegativeboost': say('status', `${who}’s lowered stats were restored`); break;
      case '-clearallboost': say('status', 'All stat changes were removed'); break;
      case '-invertboost': say('status', `${who}’s stat changes were turned around`); break;
      case '-copyboost': case '-swapboost': case '-clearpositiveboost': say('status', `${who}’s stat changes ${cmd === '-swapboost' ? 'were swapped with' : cmd === '-copyboost' ? 'now match those of' : 'were taken by'} ${name(a[2])}`); break;
      case '-status': say('status', `${does(STATUS[a[2]] || `has ${a[2]}`)}${why}`); break;
      case '-curestatus': if (!a.includes('[silent]')) say('status', `${who} ${a[2] === 'slp' ? 'woke up' : `was cured of its ${({ brn: 'burn', par: 'paralysis', psn: 'poison', tox: 'poison', frz: 'freeze' } as Record<string, string>)[a[2]] || 'status'}`}${why}`); break;
      case '-cureteam': say('status', `${who}’s side was cured`); break;
      case 'cant':
        // Stopped by someone's ability: the line names its owner first.
        if (tag(a, 'of') && /^ability:/.test(a[2])) say('other', `${name(tag(a, 'of'), true)} couldn’t use ${a[3]} (${eff}, ${name(a[1])})`);
        else say('other', CANT[id] && !/^move: /.test(a[2]) ? `${who} ${CANT[id]}` : `${who} couldn’t ${a[3] && !a[3].startsWith('[') ? `use ${a[3]}` : 'move'} (${eff})`); break;
      case '-weather': {
        const w = toID(a[1]);
        if (!a.includes('[upkeep]')) say('field', w === 'none' || !w ? 'The weather cleared' : `${WEATHER[w] || a[1]} started${why}`);
        break;
      }
      case '-fieldstart': say('field', `${bare(a[1])} started${why}`); break;
      case '-fieldend': say('field', `${bare(a[1])} ended`); break;
      case '-fieldactivate': say('field', id || a[1] ? `${bare(a[1])}` : ''); break;
      case '-sidestart': case '-sideend': { const s = a[1].startsWith('p1') ? 0 : 1; events.push({ kind: 'field', side: s, text: `${eff} ${cmd === '-sidestart' ? 'is up on' : 'ended on'} ${s ? 'their' : 'your'} side` }); break; }
      case '-swapsideconditions': say('field', 'The two sides’ conditions were swapped'); break;
      case '-mega': say('other', `${m![1] === "1" ? "Your" : "Their"} ${m![3]} Mega Evolved`); break;
      case '-primal': say('other', `${who} went back to its primal form`); break;
      case '-terastallize': say('other', `${who} Terastallized (${a[2]})`); break;
      case '-transform': say('other', `${who} transformed into ${name(a[2])}`); break;
      case '-prepare': say('move', `${who} is charging ${a[2]}`); break;
      case '-start':
        if (a.includes('[silent]') || id === 'dynamax') break;
        say('status', id === 'typechange' ? `${who} is now ${a[3] && !a[3].startsWith('[') ? `${a[3]} type` : 'of another type'}${why}` : id === 'typeadd' ? `${who} is ${a[3]} type as well`
          : /^perish\d$/.test(id) ? `${who}: Perish ${id.slice(6)}` : id === 'disable' ? `${who} can’t use ${a[3]}${why}` : STARTS[id] ? does(STARTS[id]) + why : `${who}: ${effectName(a[2])}${why}`);
        break;
      case '-end': if (!a.includes('[silent]') && id !== 'illusion') say('status', ENDS[id] ? does(ENDS[id]) : `${who}: ${effectName(a[2])} ended`); break;
      case '-singleturn': case '-singlemove':
        if (a.includes('[silent]') || id === 'roost') break;
        say('other', id === 'helpinghand' ? `${name(tag(a, 'of'), true)} is helping ${name(a[1])}` : /^(followme|ragepowder|spotlight)$/.test(id) ? `${who} draws the attention` : /guard|shield/.test(id) ? `${eff} protects ${side ? 'their' : 'your'} side`
          : id === 'protect' ? `${who} protected itself` : id === 'endure' ? `${who} braced itself` : `${who}: ${eff}`);
        break;
      case '-activate':
        if (!a[2]) break;
        say('other', /^(protect|maxguard)$/.test(id) ? `${who} was protected` : id === 'confusion' ? `${who} is confused` : id === 'trapped' ? `${who} can no longer escape` : id === 'substitute' ? `${who}’s substitute took the hit`
          : HOLDS.has(id) ? `${who} is held by ${eff}` : id === 'commander' ? `${who} is commanding from inside Dondozo` : `${who}: ${eff}`);
        break;
      case '-ability': say('other', `${who}’s ${a[2]}${why}`); break;
      case '-endability': say('other', `${who} lost its ability`); break;
      case '-item': say('other', src && /Frisk/.test(src) ? `${who} holds ${a[2]} (Frisk)` : `${who} has ${a[2]}${why}`); break;
      case '-enditem': if (!a.includes('[weaken]')) say('other', a.includes('[eat]') ? `${who} ate its ${a[2]}` : src && /Knock Off|Thief|Covet|Pickpocket|Magician|Corrosive Gas|Bug Bite|Pluck|Incinerate/.test(src) ? `${who} lost its ${a[2]}${why}` : `${who} used up its ${a[2]}`); break;
      case 'swap': say('switch', `${who} swapped places with its partner`); { const s = m![1], x = here.get(s + 'a'), y = here.get(s + 'b'); if (x && y) { here.set(s + 'a', y); here.set(s + 'b', x); } } break;
      case '-zpower': break;
      case '-message': case 'message': if (a[1]) events.push({ kind: a[1] === 'You forfeited.' ? 'end' : 'other', text: a[1].replace(/\.$/, '') }); break;
      case 'win': events.push({ kind: 'end', text: a[1] === 'You' ? 'You win' : 'You lose' }); break;
      case 'tie': events.push({ kind: 'end', text: 'It’s a tie' }); break;
    }
  }
  return { events, starts };
}
