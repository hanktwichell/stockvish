/**
 * Enumerating the legal joint actions (one action per active Pokémon) for a side.
 */
import { toID, type PSBattle, type PSPokemon } from '../ps.ts';
import { isSpread } from './calc.ts';

export interface MonAction {
  kind: 'move' | 'switch' | 'pass';
  /** Position on the field of the acting Pokémon (0 or 1). */
  pos: number;
  moveIndex?: number;
  moveId?: string;
  /** Showdown target location: 1/2 foe slots, -1/-2 ally slots. */
  target?: number;
  mega?: boolean;
  tera?: boolean;
  /** 1-based index into side.pokemon. */
  switchTo?: number;
}

export interface JointAction {
  actions: MonAction[];
  choice: string;
}

/** Abilities that make it worthwhile to aim a move of this type at your own partner. */
const ALLY_ABSORB: Record<string, string[]> = {
  Water: ['waterabsorb', 'stormdrain', 'dryskin'],
  Electric: ['voltabsorb', 'lightningrod', 'motordrive'],
  Grass: ['sapsipper'],
  Fire: ['flashfire', 'wellbakedbody'],
  Ground: ['eartheater'],
  Dark: ['justified'],
};
/** Status moves that are aimed at the partner. */
const ALLY_STATUS = new Set(['decorate', 'instruct', 'healpulse', 'floralhealing', 'pollenpuff', 'skillswap', 'afteryou', 'acupressure', 'coaching', 'beatup']);

function monChoiceString(a: MonAction): string {
  if (a.kind === 'pass') return 'pass';
  if (a.kind === 'switch') return `switch ${a.switchTo}`;
  let s = `move ${a.moveIndex}`;
  if (a.target !== undefined) s += ` ${a.target}`;
  if (a.mega) s += ' mega';
  if (a.tera) s += ' terastallize';
  return s;
}

export function jointChoiceString(actions: MonAction[]): string {
  return actions.map(monChoiceString).join(', ');
}

/** Per-Pokémon legal options for a side in a 'move' request. */
export function monOptions(battle: PSBattle, sideIdx: number, opts: { allowSwitch?: boolean } = {}): MonAction[][] {
  const side = battle.sides[sideIdx];
  const foe = battle.sides[1 - sideIdx];
  const req = side.activeRequest;
  const out: MonAction[][] = [];
  const allowSwitch = opts.allowSwitch !== false;
  for (let pos = 0; pos < side.active.length; pos++) {
    const p: PSPokemon = side.active[pos];
    const r = req?.active?.[pos];
    // A Tatsugiri inside its Dondozo has nothing to choose.
    if (!p || p.fainted || p.volatiles.commanding || !r || req.forceSwitch) {
      out.push([{ kind: 'pass', pos }]);
      continue;
    }
    const list: MonAction[] = [];
    // Locked into a move (two-turn charge, recharge, Outrage...): one option, target already set.
    const locked = p.getLockedMove?.();
    if (locked) {
      out.push([{ kind: 'move', pos, moveIndex: 1, moveId: locked === 'recharge' ? 'recharge' : locked }]);
      continue;
    }
    const ally: PSPokemon | undefined = side.active[1 - pos];
    const allyAlive = ally && !ally.fainted;
    const foeTargets = [1, 2].filter(t => foe.active[t - 1] && !foe.active[t - 1].fainted);
    const variants: { mega?: boolean; tera?: boolean }[] = [{}];
    if (r.canMegaEvo || r.canMegaEvoX || r.canMegaEvoY) variants.push({ mega: true });
    if (r.canTerastallize) variants.push({ tera: true });
    r.moves.forEach((m: any, i: number) => {
      if (m.disabled) return;
      const move = battle.dex.moves.get(m.id);
      const target: string = m.target || move.target;
      let targets: (number | undefined)[];
      if (['normal', 'any', 'adjacentFoe'].includes(target)) {
        targets = [...foeTargets];
        if (allyAlive) {
          const allyLoc = -(2 - pos); // ally at position 1-pos -> loc -(1-pos+1)
          const absorbs = (ALLY_ABSORB[move.type] || []).some(a => toID(ally.ability) === a);
          if (ALLY_STATUS.has(move.id) || (move.category !== 'Status' && absorbs)) targets.push(allyLoc);
        }
        if (!targets.length) targets = [undefined];
      } else if (target === 'adjacentAlly') {
        if (!allyAlive) return;
        targets = [-(2 - pos)];
      } else if (target === 'adjacentAllyOrSelf') {
        targets = allyAlive ? [-(pos + 1), -(2 - pos)] : [-(pos + 1)];
      } else {
        targets = [undefined];
      }
      for (const t of targets) {
        for (const v of variants) {
          list.push({ kind: 'move', pos, moveIndex: i + 1, moveId: m.id, target: t, ...v });
        }
      }
    });
    if (!list.length) list.push({ kind: 'move', pos, moveIndex: 1, moveId: 'struggle' });
    if (allowSwitch && !r.trapped) {
      side.pokemon.forEach((bp: PSPokemon, i: number) => {
        if (i < side.active.length || bp.fainted) return;
        list.push({ kind: 'switch', pos, switchTo: i + 1 });
      });
    }
    out.push(list);
  }
  return out;
}

/** All legal joint actions for a side, validated against Showdown's choice parser. */
export function jointActions(battle: PSBattle, sideIdx: number, opts: { allowSwitch?: boolean } = {}): JointAction[] {
  const per = monOptions(battle, sideIdx, opts);
  const side = battle.sides[sideIdx];
  const out: JointAction[] = [];
  const rec = (i: number, acc: MonAction[]) => {
    if (i === per.length) {
      const megas = acc.filter(a => a.mega).length;
      const teras = acc.filter(a => a.tera).length;
      if (megas > 1 || teras > 1) return;
      const sw = acc.filter(a => a.kind === 'switch').map(a => a.switchTo);
      if (new Set(sw).size !== sw.length) return;
      out.push({ actions: [...acc], choice: jointChoiceString(acc) });
      return;
    }
    for (const a of per[i]) { acc.push(a); rec(i + 1, acc); acc.pop(); }
  };
  rec(0, []);
  // Validate with Showdown (catches edge cases such as Encore / Assault Vest / Gigaton Hammer).
  const valid = out.filter(j => {
    const ok = side.choose(j.choice);
    side.clearChoice();
    return ok;
  });
  return valid.length ? valid : out.slice(0, 1);
}

/** Is Showdown asking this slot whom Revival Blessing brings back, rather than who comes in for it? */
export const isReviving = (side: any, pos: number): boolean => !!side.slotConditions?.[pos]?.revivalblessing;

/**
 * Choices for a forced switch (after a KO): every way to fill the empty slots. After Revival
 * Blessing the "switch" names a fainted teammate instead, on the bench or next to the user.
 */
export function forcedSwitchChoices(battle: PSBattle, sideIdx: number): string[] {
  const side = battle.sides[sideIdx];
  const req = side.activeRequest;
  if (!req?.forceSwitch) return [];
  const bench = side.pokemon.map((p: PSPokemon, i: number) => ({ p, i })).filter(({ p, i }: any) => i >= side.active.length && !p.fainted).map(({ i }: any) => i + 1);
  const fallen = side.pokemon.map((p: PSPokemon, i: number) => (p.fainted ? i + 1 : 0)).filter(Boolean);
  const slots: number[] = req.forceSwitch.map((f: boolean, i: number) => (f ? i : -1)).filter((i: number) => i >= 0);
  const results: string[] = [];
  const rec = (k: number, used: number[], parts: string[]) => {
    if (k === req.forceSwitch.length) { results.push(parts.join(', ')); return; }
    if (!req.forceSwitch[k]) { rec(k + 1, used, [...parts, 'pass']); return; }
    const avail = (isReviving(side, k) ? fallen : bench).filter((b: number) => !used.includes(b));
    if (!avail.length) { rec(k + 1, used, [...parts, 'pass']); return; }
    for (const b of avail) rec(k + 1, [...used, b], [...parts, `switch ${b}`]);
  };
  if (slots.length) rec(0, [], []);
  return results.length ? results : ['pass'];
}

export function describeAction(battle: PSBattle, sideIdx: number, a: MonAction): string {
  const side = battle.sides[sideIdx];
  const foe = battle.sides[1 - sideIdx];
  const user = side.active[a.pos];
  const who = user?.species?.name || '?';
  if (a.kind === 'pass') return `${who}: —`;
  if (a.kind === 'switch') return `${who}: switch to ${side.pokemon[a.switchTo! - 1].species.name}`;
  if (a.moveId === 'recharge') return `${who}: must recharge`;
  const move = battle.dex.moves.get(a.moveId);
  let s = `${who}: ${a.mega ? 'Mega Evolve + ' : ''}${a.tera ? 'Terastallize + ' : ''}${move.name}`;
  if (a.target !== undefined) {
    const t = a.target > 0 ? foe.active[a.target - 1] : side.active[-a.target - 1];
    s += a.target > 0 ? ` → ${t?.species?.name}` : ` → ally ${t?.species?.name}`;
  } else if (isSpread(move.target)) s += ' (spread)';
  return s;
}
