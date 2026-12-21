#!/usr/bin/env python3
"""Rebuild the ladder's repeat opponents as team lists, from what they revealed in our ladder games.

Usage: python3 -I scripts/ladder-opponents.py [--min-games 30] [--out meta/ladder-repeat]

An opponent is one exact team preview (six species) seen at least --min-games times in ladder/games.
For each Pokémon it takes, over all those games:
  - the mega forme and item seen most often (a Mega's stone from its forme);
  - the ability seen most often, if the base forme can have it (Trace, if it only ever showed ours);
  - the moves seen most often, up to four.
The rest comes from the Engine's usage data (engine/data/usage.json): items not already on the team
(Item Clause), the top ability, the top moves, and the top spread. So spreads are always guessed.
Each file's header gives the games, our record against it and how much was seen rather than filled.
Files are named by archetype (the six species), never by player.
"""
import argparse, collections, glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('--min-games', type=int, default=30)
ap.add_argument('--out', default='meta/ladder-repeat')
ap.add_argument('--games', default=os.path.join(ROOT, '..', 'ladder', 'games'))
args = ap.parse_args()

load = lambda p: json.load(open(os.path.join(ROOT, p)))
SPECIES, ITEMS, ABIL, MOVES = load('data/species.json'), load('data/items.json'), load('data/abilities.json'), load('data/moves.json')
USAGE = json.load(open(os.path.join(ROOT, '..', 'engine', 'data', 'usage.json')))['species']
sid = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
item_name = lambda i: ITEMS.get(sid(i), {}).get('name')
move_name = lambda m: MOVES.get(sid(m), {}).get('name')
abil_name = lambda a: ABIL.get(sid(a), {}).get('name')

teams = collections.defaultdict(list)
for f in glob.glob(os.path.join(args.games, '*.json')):
    d = json.load(open(f))
    prev = tuple(sorted(d['them'].get('preview') or []))
    if len(prev) == 6:
        teams[prev].append(d)

def build(prev, games):
    seen = {s: {'item': collections.Counter(), 'ability': collections.Counter(), 'moves': collections.Counter(), 'mega': collections.Counter()} for s in prev}
    for d in games:
        for r in d['them'].get('revealed') or []:
            s = seen.get(r['species'])
            if s is None:
                continue
            if r.get('item'): s['item'][r['item']] += 1
            if r.get('ability'): s['ability'][r['ability']] += 1
            if r.get('mega'): s['mega'][r['mega']] += 1
            for m in r.get('moves') or []:
                if move_name(m) and sid(m) != 'struggle':
                    s['moves'][move_name(m)] += 1
    used_items, sets, filled = set(), [], 0
    # Pokémon with a revealed item or mega pick first, so Item Clause fills go to the unknowns.
    order = sorted(prev, key=lambda s: -(sum(seen[s]['item'].values()) + sum(seen[s]['mega'].values())))
    for sp in order:
        s, u = seen[sp], USAGE.get(sp, {})
        base = SPECIES.get(sid(sp), {})
        item = None
        if s['mega']:
            item = SPECIES.get(sid(s['mega'].most_common(1)[0][0]), {}).get('requiredItem')
        if not item and s['item']:
            item = s['item'].most_common(1)[0][0]
        if item in used_items:
            item = None
        if not item:
            filled += 1
            item = next((item_name(i) for i, _ in u.get('items', []) if item_name(i) and item_name(i) not in used_items
                         and not ITEMS.get(sid(i), {}).get('megaStone')), None)
        used_items.add(item)
        legal = set((base.get('abilities') or {}).values())
        ability = next((a for a, _ in s['ability'].most_common() if a in legal), None)
        if not ability and 'Trace' in legal and s['ability']:
            ability = 'Trace'  # only abilities it cannot have were seen: it copied ours
        if not ability:
            ability = next((abil_name(a) for a, _ in u.get('abilities', []) if abil_name(a) in legal), None) or sorted(legal)[0]
        moves = [m for m, _ in s['moves'].most_common(4)]
        for m, _ in u.get('moves', []):
            if len(moves) >= 4: break
            n = move_name(m)
            if n and n not in moves:
                moves.append(n); filled += 1
        spread = (u.get('spreads') or [['Hardy:0/0/0/0/0/0']])[0][0]
        nature, evs = spread.split(':')
        ev = ' / '.join(f'{v} {k}' for k, v in zip(['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'], map(int, evs.split('/'))) if v)
        sets.append(f"{sp} @ {item}\nAbility: {ability}\nLevel: 50\nEVs: {ev}\n{nature} Nature\n" + ''.join(f'- {m}\n' for m in moves))
    return sets, filled

os.makedirs(os.path.join(ROOT, args.out), exist_ok=True)
rows = sorted(((p, g) for p, g in teams.items() if len(g) >= args.min_games), key=lambda x: -len(x[1]))
for i, (prev, games) in enumerate(rows, 1):
    sets, filled = build(prev, games)
    w = sum(d['result'] == 'win' for d in games)
    name = f"r{i:02d}-" + '-'.join(sid(s)[:8] for s in prev[:3])
    head = (f"# Ladder repeat opponent: {' / '.join(prev)}\n"
            f"# Rebuilt from {len(games)} ladder games (our record {w}-{len(games) - w}); {filled} of 30 item and move slots filled from usage data, all spreads guessed\n\n")
    open(os.path.join(ROOT, args.out, name + '.txt'), 'w').write(head + '\n'.join(sets))
    print(f"{name}  {len(games)} games, ours {w}-{len(games) - w}, filled {filled}")
