/**
 * A faster event lookup for Showdown's simulator, with the same results.
 *
 * For every event the simulator asks every effect on each Pokémon on the field (ability, item,
 * status, species, volatiles) for handlers named "onAlly" + event, "onAny" + event and so on.
 * Nearly all have none, and looking for a property that isn't there is slow: it was nearly half the
 * time of a simulated game. Here each effect's handler names are listed once, and a Pokémon with
 * nothing for an event is passed over. test/ps-fast.ts plays the same games both ways.
 *
 * findEventHandlers below follows Showdown's own (sim/battle.ts): MIT License, Copyright (c) 2011-2026
 * Guangcong Luo and other contributors; the licence is in node_modules/pokemon-showdown/LICENSE.
 *
 * Importing this module turns it on. Whatever makes battles does (calc.ts, state.ts), so it's on in
 * the browser build too, which has its own ps.ts (web-src/ps-web.ts).
 */
import { Battle, Pokemon, Side } from './ps.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
interface Names { on: string; ally: string; any: string; foe: string; source: string; prefixed: boolean }
const NAMES = new Map<string, Names>();
/** As a property name, so the engine keeps one hashed copy. */
const intern = (s: string) => Object.keys({ [s]: 0 })[0];
const namesFor = (event: string): Names => {
  let n = NAMES.get(event);
  if (!n) {
    NAMES.set(event, n = {
      on: intern(`on${event}`), ally: intern(`onAlly${event}`), any: intern(`onAny${event}`), foe: intern(`onFoe${event}`), source: intern(`onSource${event}`),
      prefixed: !['BeforeTurn', 'Update', 'Weather', 'WeatherChange', 'TerrainChange'].includes(event),
    });
  }
  return n;
};

const HANDLERS = new WeakMap<object, Set<string>>();
/** Names of an effect's handlers. Showdown freezes its effects, so the list can't go stale. */
const handlersOf = (effect: any): Set<string> => {
  let set = HANDLERS.get(effect);
  if (!set) {
    set = new Set();
    for (const k in effect) if (k.startsWith('on') && effect[k] !== undefined) set.add(k);
    HANDLERS.set(effect, set);
  }
  return set;
};
/** The handler names of a Pokémon's lasting effects together, until one of them changes. */
interface Lasting { ability: string; item: string; status: string; species: any; names: Set<string> }
const LASTING = new WeakMap<object, Lasting>();
function lastingOf(p: any): Set<string> {
  const c = LASTING.get(p);
  if (c && c.ability === p.ability && c.item === p.item && c.status === p.status && c.species === p.baseSpecies) return c.names;
  const names = new Set([p.getAbility(), p.getItem(), p.getStatus(), p.baseSpecies].flatMap(e => [...handlersOf(e)]));
  LASTING.set(p, { ability: p.ability, item: p.item, status: p.status, species: p.baseSpecies, names });
  return names;
}
/** Adds a Pokémon's handlers of this name, if it has any. "onSwitchIn" falls back to onStart, so it's always asked. */
function ask(battle: any, handlers: any[], p: any, name: string): void {
  let any = name === 'onSwitchIn' || lastingOf(p).has(name);
  if (!any) {
    const conditions = battle.dex.conditions;
    for (const id in p.volatiles) if (handlersOf(conditions.getByID(id)).has(name)) { any = true; break; }
    if (!any) for (const id in p.side.slotConditions[p.position]) if (handlersOf(conditions.getByID(id)).has(name)) { any = true; break; }
  }
  if (any) handlers.push(...battle.findPokemonEventHandlers(p, name));
}

/** The same for one side's effects (Tailwind, screens), and for the weather, terrain and rooms. */
function askSide(battle: any, handlers: any[], side: any, name: string): void {
  for (const id in side.sideConditions) {
    if (handlersOf(battle.dex.conditions.getByID(id)).has(name)) { handlers.push(...battle.findSideEventHandlers(side, name)); return; }
  }
}
function askField(battle: any, handlers: any[], name: string): void {
  const { field } = battle;
  let any = handlersOf(field.getWeather()).has(name) || handlersOf(field.getTerrain()).has(name);
  for (const id in field.pseudoWeather) any ||= handlersOf(battle.dex.conditions.getByID(id)).has(name);
  if (any) handlers.push(...battle.findFieldEventHandlers(field, name));
}

const proto = Battle.prototype;
if (!proto.slowFindEventHandlers) {
  proto.slowFindEventHandlers = proto.findEventHandlers;
  proto.findEventHandlers = function (this: any, target: any, eventName: string, source: any): any[] {
    if (Array.isArray(target)) {
      const all: any[] = [];
      target.forEach((pokemon, i) => {
        for (const h of this.findEventHandlers(pokemon, eventName, source)) { h.target = pokemon; h.index = i; all.push(h); }
      });
      return all;
    }
    const n = namesFor(eventName), handlers: any[] = [];
    const down = target instanceof Side;
    if (target instanceof Pokemon && (target.isActive || source?.isActive)) {
      ask(this, handlers, target, n.on);
      if (n.prefixed) {
        for (const p of target.alliesAndSelf()) { ask(this, handlers, p, n.ally); ask(this, handlers, p, n.any); }
        for (const p of target.foes()) { ask(this, handlers, p, n.foe); ask(this, handlers, p, n.any); }
      }
      target = target.side;
    }
    if (source && n.prefixed) ask(this, handlers, source, n.source);
    if (target instanceof Side) {
      for (const side of this.sides) {
        const own = side === target || side === target.allySide;
        if (down) {
          for (const p of side.active) {
            if (own) ask(this, handlers, p, n.on); else if (n.prefixed) ask(this, handlers, p, n.foe);
            if (n.prefixed) ask(this, handlers, p, n.any);
          }
        }
        if (side.n < 2 || !side.allySide) {
          if (own) askSide(this, handlers, side, n.on);
          else if (n.prefixed) askSide(this, handlers, side, n.foe);
          if (n.prefixed) askSide(this, handlers, side, n.any);
        }
      }
    }
    askField(this, handlers, n.on);
    if (this.events || handlersOf(this.format).has(n.on)) handlers.push(...this.findBattleEventHandlers(n.on));
    return handlers;
  };
}
