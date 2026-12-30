/**
 * A battle against a bot, played from its record (types.ts) on Showdown's own simulator with the format's rules: you
 * are p1, the bot is p2. Here are the battle, what each side has seen of it as a log, and the choices open to each.
 * What the page may show of it is in view.ts, which reads the bot's side from your log and nothing else.
 */
import { Battle, Teams, toID, type PokemonSet, type PSBattle, type PSPokemon, type PSSide } from '../ps.ts';
import '../ps-fast.ts';
import { exportTeam } from '../data/sets.ts';
import type { PlayOption, PlayRecord } from './types.ts';

export { viewOf } from './view.ts';

export interface Game {
  battle: PSBattle;
  /** Where in battle.log each decision point's own lines start. */
  marks: number[];
  /** The last choice couldn't be made: the battle is the one before it. */
  error?: string;
}
type Step = PlayRecord['choices'][number];
interface Kept extends Game { head: string; done: string[] }

/** Battles by record, latest first. They're played on in place, so nobody else gets hold of one. */
const kept: Kept[] = [];
const KEEP = 6;

const headOf = (r: PlayRecord) => JSON.stringify([r.format, r.seed, r.teams, r.sheets]);
const stepKey = (c: Step) => `${c.you || ''}/${c.bot || ''}`;

/** Nicknames would only hide who's who, and a set's guessed stat points are no part of it. */
const plainSet = ({ spreads: _, ...s }: PokemonSet): PokemonSet => ({ ...s, name: '', level: 50, moves: [...s.moves], evs: { ...s.evs }, ivs: { ...s.ivs } });

function start(r: PlayRecord): PSBattle {
  const battle: PSBattle = new Battle({ formatid: toID(r.format), seed: r.seed });
  battle.setPlayer('p1', { name: 'You', team: r.teams[0].map(plainSet) });
  battle.setPlayer('p2', { name: 'Opponent', team: r.teams[1].map(plainSet) });
  // As when both players accept open sheets.
  if (r.sheets === 'open') battle.showOpenTeamSheets();
  return battle;
}

/** Takes back a side's choice. Choosing whom to revive already marks the choice as made, so that is put back too. */
function undoer(s: PSSide): () => void {
  const flags = s.active.map((p: PSPokemon) => p?.switchFlag);
  return () => { s.active.forEach((p: PSPokemon, i: number) => { if (p) p.switchFlag = flags[i]; }); if (s.requestState) s.clearChoice(); };
}

/** Makes one decision point's choices, or says why they can't be made and leaves the battle waiting for others. */
function step(battle: PSBattle, c: Step): string | undefined {
  if (battle.ended) return 'The battle is over.';
  let error: string | undefined;
  const sides: PSSide[] = battle.sides, asked = sides.map(s => !!s.requestState), given = [c.you, c.bot], undo = sides.map(undoer);
  for (const i of [0, 1]) {
    if (error || !asked[i]) continue;
    if (!given[i]) error = i ? 'The bot hasn’t chosen yet.' : 'You haven’t chosen yet.';
    // The first to choose only waits; the last sets the turn going.
    else if (!battle.choose(`p${i + 1}`, given[i])) error = (i ? 'The bot’s choice: ' : '') + sides[i].choice.error;
  }
  if (error) for (const u of undo) u();
  return error;
}

/**
 * The record's battle, for reading only. A record that goes on from a known one plays just what's new; one that was
 * shortened (a turn taken back) is played again from the start.
 */
export function gameOf(r: PlayRecord): Game {
  const head = headOf(r), steps = r.choices.map(stepKey);
  const known = kept.filter(k => k.head === head && k.done.length <= steps.length && k.done.every((s, i) => s === steps[i])).sort((a, b) => b.done.length - a.done.length)[0];
  const game: Kept = known || { head, done: [], battle: start(r), marks: [] };
  if (known) kept.splice(kept.indexOf(known), 1);
  for (let i = game.done.length; i < steps.length; i++) {
    const at = game.battle.log.length, error = step(game.battle, r.choices[i]);
    // Showdown has told us something with the refusal (a trap), so this battle isn't kept: without that choice, we wouldn't know.
    if (error) return { battle: game.battle, marks: game.marks, error };
    game.marks.push(at);
    game.done.push(steps[i]);
  }
  kept.unshift(game);
  kept.length = Math.min(kept.length, KEEP);
  if (!r.forfeit || game.battle.ended) return { battle: game.battle, marks: game.marks };
  const battle = copy(game.battle);
  battle.add('-message', 'You forfeited.');
  battle.lose('p1');
  return { battle, marks: game.marks };
}

/** An independent copy, log and all (state.ts's cloneBattle empties the log of both). */
const copy = (battle: PSBattle): PSBattle => Battle.fromJSON(JSON.stringify(battle.toJSON()));

/** The battle at the end of the record, yours to do with as you like. Throws if one of its choices can't be made. */
export function playBattle(r: PlayRecord): PSBattle {
  const { battle, error } = gameOf(r);
  if (error) throw new Error(error);
  return copy(battle);
}

/** Why a side can't make this choice now, or null if it can. A hidden trap is only found this way. Give it a battle of your own (playBattle): Showdown remembers having said no. */
export function refusal(battle: PSBattle, side: 0 | 1, choice: string): string | null {
  const s: PSSide = battle.sides[side];
  if (!s.requestState) return 'Nothing to choose.';
  const undo = undoer(s), ok = s.choose(choice) && s.isChoiceDone(), why = s.choice.error || `Incomplete choice: ${choice}`;
  undo();
  return ok ? null : why;
}

// ---- what a side has seen ----

/** Lines that say nothing of the battle: the clock, and the buttons for open sheets. */
const NOISE = /^\|(t:|uhtml|uhtmlchange|inactive|inactiveoff|debug)\|/;

/** The log as one side saw it (0 you, 1 the bot, null a spectator), each line with its place in battle.log. */
export function seenLines(battle: PSBattle, side: 0 | 1 | null): { at: number; line: string }[] {
  const out: { at: number; line: string }[] = [], log: string[] = battle.log;
  for (let i = 0; i < log.length; i++) {
    let line = log[i], at = i;
    // "|split|p1", what p1 sees, what the others see.
    if (line.startsWith('|split|')) { line = log[i + (line.slice(7) === `p${side! + 1}` ? 1 : 2)]; i += 2; if (!line) continue; }
    if (!NOISE.test(line)) out.push({ at, line });
  }
  return out;
}

export const sideLog = (battle: PSBattle, side: 0 | 1): string => seenLines(battle, side).map(l => l.line).join('\n');

/** The battle as Showdown would have saved it: HP in percent, and the sheets only if they were open. */
export function showdownLog(r: PlayRecord, bot = 'Opponent'): string {
  const name = bot.replace(/[|\n]/g, ' ').trim() || 'Opponent';
  return seenLines(gameOf(r).battle, null).map(l => l.line.replace(/^(\|player\|p2\||\|win\|)Opponent(?=\||$)/, (_, x) => x + name)).join('\n');
}

const NO_POINTS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
/** The sheet a side showed in the log, if it did: no stat points, as nobody sees those. */
export function shownSheet(lines: string[], side: 0 | 1): PokemonSet[] | null {
  const head = `|showteam|p${side + 1}|`, l = lines.find(x => x.startsWith(head));
  return l ? Teams.unpack(l.slice(head.length)).map((s: PokemonSet) => ({ ...s, name: s.species, nature: s.nature || '', evs: { ...NO_POINTS }, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 } })) : null;
}

export interface EngineView { log: string; request: any; sheets: 'open' | 'closed'; teams: [string, string] }
/**
 * A side's position as the Engine's worker takes it, for either side: it reads whose turn it is from the request, and
 * wants `teams` as [p1's, p2's]. The other side's is its sheet if that was open, else ''.
 */
export function engineView(battle: PSBattle, side: 0 | 1): EngineView {
  const log = sideLog(battle, side), s: PSSide = battle.sides[side], sheet = shownSheet(log.split('\n'), side ? 0 : 1);
  const own = exportTeam(s.team), theirs = sheet ? exportTeam(sheet) : '';
  return { log, request: s.activeRequest && JSON.parse(JSON.stringify(s.activeRequest)), sheets: sheet ? 'open' : 'closed', teams: side ? [theirs, own] : [own, theirs] };
}

// ---- what a side can choose ----

/** How a Pokémon looks to everyone: an Illusion is who it seems to be, a transformed Ditto still a Ditto. */
export const looksLike = (p: PSPokemon): string => { const q = p.illusion || p; return (q.transformed ? q.baseSpecies : q.species).name; };

/**
 * Every play a side can pick, from its request alone: what Showdown's client would offer. A trap or a disabled move it
 * hasn't been told of is still on offer, and refused when it's tried.
 */
export function choicesOf(battle: PSBattle, side: 0 | 1): { options: PlayOption[][]; legal: string[] } {
  const me: PSSide = battle.sides[side], foe: PSSide = battle.sides[1 - side], req = me.activeRequest;
  if (!me.requestState || req.teamPreview) return { options: [], legal: [] };
  const mons: PSPokemon[] = me.pokemon, own = (i: number) => (mons[i].transformed ? mons[i].baseSpecies : mons[i].species).name;
  const benched = mons.map((_, i) => i).filter(i => i >= me.active.length && !mons[i].fainted);
  const pass: PlayOption = { choice: 'pass', kind: 'pass', label: 'Nothing to choose' };
  const into = (i: number, label = `Switch to ${own(i)}`): PlayOption => ({ choice: `switch ${i + 1}`, kind: 'switch', label, switchTo: i + 1 });
  const options: PlayOption[][] = me.active.map((p: PSPokemon, pos: number) => {
    if (req.forceSwitch) {
      if (!req.forceSwitch[pos]) return [pass];
      const back = req.side.pokemon[pos].reviving, list = back ? mons.flatMap((q, i) => (q.fainted ? [into(i, `Revive ${own(i)}`)] : [])) : benched.map(i => into(i));
      // Two to replace and one left: either of them can be the one who isn't.
      return back || list.length >= req.forceSwitch.filter(Boolean).length ? list : [...list, { ...pass, label: 'Leave it empty' }];
    }
    const r = req.active[pos], ally: PSPokemon = me.active[1 - pos];
    if (!r || p.fainted || req.side.pokemon[pos].commanding) return [pass];
    const list: PlayOption[] = [], there = ally && !ally.fainted, foes = [0, 1].filter(t => foe.active[t] && !foe.active[t].fainted);
    const at = (t: number) => ({ target: t + 1, to: ` → ${looksLike(foe.active[t])}` }), partner = { target: pos - 2, to: there ? ` → ally ${own(1 - pos)}` : '' };
    const extras: { word: string; name: string; mega?: boolean; tera?: boolean }[] = [{ word: '', name: '' }];
    if (r.canMegaEvo) extras.push({ word: ' mega', name: ' (Mega)', mega: true });
    if (r.canTerastallize) extras.push({ word: ' terastallize', name: ` (Tera ${r.canTerastallize})`, tera: true });
    r.moves.forEach((m: any, i: number) => {
      if (m.disabled) return;
      // A move it's locked into has no target to choose.
      let to: { target?: number; to: string }[] = [{ to: '' }];
      if (['normal', 'any', 'adjacentFoe'].includes(m.target)) to = [...foes.map(at), ...(there && m.target !== 'adjacentFoe' ? [partner] : [])];
      else if (m.target === 'adjacentAlly') to = there ? [partner] : [];
      else if (m.target === 'adjacentAllyOrSelf') to = [{ target: -(pos + 1), to: ' → itself' }, ...(there ? [partner] : [])];
      const name = m.id === 'recharge' ? 'Recharge' : battle.dex.moves.get(m.id).name;
      // Nobody left to aim at, and still it's a move: Showdown wants some target.
      if (!to.length) to = [m.target === 'adjacentAlly' ? { ...partner, to: '' } : { target: 1, to: '' }];
      for (const t of to) for (const x of extras) list.push({ choice: `move ${i + 1}${t.target === undefined ? '' : ` ${t.target}`}${x.word}`, kind: 'move', label: name + t.to + x.name, move: m.id, ...(t.target === undefined ? {} : { target: t.target }), ...(x.mega ? { mega: true } : {}), ...(x.tera ? { tera: true } : {}) });
    });
    if (!r.trapped) list.push(...benched.map(i => into(i)));
    return list;
  });
  const legal: string[] = [];
  const fits = (parts: PlayOption[]) => {
    const to = parts.flatMap(o => o.switchTo ?? []);
    if (new Set(to).size !== to.length || parts.filter(o => o.mega).length > 1 || parts.filter(o => o.tera).length > 1) return false;
    // Nothing is hidden in who comes in, so Showdown can say itself how many places may stay empty.
    return !req.forceSwitch || !refusal(battle, side, parts.map(o => o.choice).join(', '));
  };
  const pick = (k: number, parts: PlayOption[]) => { if (k < options.length) for (const o of options[k]) pick(k + 1, [...parts, o]); else if (fits(parts)) legal.push(parts.map(o => o.choice).join(', ')); };
  pick(0, []);
  return { options, legal };
}
