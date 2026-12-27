#!/usr/bin/env python3
"""Rebuild the ladder's repeat opponents as team lists, from what they revealed in our ladder games.

Usage: python3 -I scripts/ladder-opponents.py [--min-games 30] [--out meta/ladder-repeat]
       python3 -I scripts/ladder-opponents.py --min-games 20 --split meta/ladder-fit,meta/ladder-hold

An opponent is one exact team preview (six species) seen at least --min-games times in ladder/games.
For each Pokémon it takes, over all those games:
  - the mega forme and item seen most often (a Mega's stone from its forme);
  - the ability seen most often, if the base forme can have it (Trace, if it only ever showed ours);
  - the moves seen most often, up to four.
The rest comes from the Engine's usage data (engine/data/usage.json): items not already on the team
(Item Clause), the top ability, the top moves, and the top spread. So spreads are always guessed;
a spread that invests in the attack stat none of the moves use is skipped.
Each file's header gives the games, our record against it and how much was seen rather than filled.
Files are named by archetype (the six species), never by player.

--split A,B writes the lists to two folders instead: one a team search may use, one it must not. Opponents that
share 5 or more species are one group and stay on the same side; groups go, biggest first, to the smaller side.

--field OUT --since ISO-DATE [--top 50] writes the "ladder field" instead: the teams met most often since that
date, rebuilt from every game ever played against them, and OUT/weights.json with each one's share of those games.
A win rate averaged with these weights estimates the ladder, where a few opponents make up most games.
It also writes previews.json: how often each team really led each pair, and how often each Pokémon was seen in battle.
"""
import argparse, collections, glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('--min-games', type=int, default=30)
ap.add_argument('--out', default='meta/ladder-repeat')
ap.add_argument('--games', default=os.path.join(ROOT, '..', 'ladder', 'games'))
ap.add_argument('--split', default=None)
ap.add_argument('--field', default=None)
ap.add_argument('--since', default=None)
ap.add_argument('--top', type=int, default=50)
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

def pick_spread(spreads, moves):
    """Most used spread that does not invest in the attacking stat the moves never use (Garchomp with four physical moves
    is not the special set). Falls back to the top spread."""
    cats = {MOVES.get(sid(m), {}).get('category') for m in moves}
    def fits(x):
        _, atk, _, spa, _, _ = map(int, x.split(':')[1].split('/'))
        if 'Physical' in cats and 'Special' not in cats: return atk >= spa
        if 'Special' in cats and 'Physical' not in cats: return spa >= atk
        return True
    return next((x for x in spreads if fits(x)), spreads[0])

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
            # no Choice item or Assault Vest on a set that showed a status move
            status = any(MOVES[sid(m)].get('category') == 'Status' for m in s['moves'])
            item = next((item_name(i) for i, _ in u.get('items', []) if item_name(i) and item_name(i) not in used_items
                         and not ITEMS.get(sid(i), {}).get('megaStone')
                         and not (status and (sid(i).startswith('choice') or sid(i) == 'assaultvest'))), None)
        used_items.add(item)
        legal = set((base.get('abilities') or {}).values())
        ability = next((a for a, _ in s['ability'].most_common() if a in legal), None)
        if not ability and 'Trace' in legal and s['ability']:
            ability = 'Trace'  # only abilities it cannot have were seen: it copied ours
        if not ability:
            ability = next((abil_name(a) for a, _ in u.get('abilities', []) if abil_name(a) in legal), None) or (sorted(legal) or ['?'])[0]
        moves = [m for m, _ in s['moves'].most_common(4)]
        for m, _ in u.get('moves', []):
            if len(moves) >= 4: break
            n = move_name(m)
            if MOVES.get(sid(m), {}).get('category') == 'Status' and (sid(item or '').startswith('choice') or sid(item or '') == 'assaultvest'): continue
            if n and n not in moves:
                moves.append(n); filled += 1
        spread = pick_spread([x for x, _ in u.get('spreads') or []] or ['Hardy:0/0/0/0/0/0'], moves)
        nature, evs = spread.split(':')
        ev = ' / '.join(f'{v} {k}' for k, v in zip(['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'], map(int, evs.split('/'))) if v)
        sets.append(f"{sp} @ {item}\nAbility: {ability}\nLevel: 50\nEVs: {ev}\n{nature} Nature\n" + ''.join(f'- {m}\n' for m in moves))
    return sets, filled

rows = sorted(((p, g) for p, g in teams.items() if len(g) >= args.min_games), key=lambda x: (-len(x[1]), x[0]))
if args.field:
    if not args.since: ap.error('--field needs --since')
    recent = {p: n for p, n in ((p, sum(d['date'] >= args.since for d in g)) for p, g in teams.items()) if n}
    total = sum(recent.values())
    os.makedirs(os.path.join(ROOT, args.field), exist_ok=True)
    weights, previews = {}, {}
    for i, p in enumerate(sorted(recent, key=lambda p: (-recent[p], p))[:args.top], 1):
        sets, filled = build(p, teams[p])
        name = f"f{i:02d}-" + '-'.join(sid(s)[:8] for s in p[:3])
        head = (f"# Ladder field: {' / '.join(p)}\n# {recent[p]} of {total} games since {args.since}; rebuilt from {len(teams[p])} games; "
                f"{filled} of 30 item and move slots filled from usage data, all spreads guessed\n\n")
        open(os.path.join(ROOT, args.field, name + '.txt'), 'w').write(head + '\n'.join(sets))
        weights[name] = round(recent[p] / total, 5)
        # how they really open: lead pairs, and how often each Pokémon was seen in battle
        since = [d['them'] for d in teams[p] if d['date'] >= args.since]
        leads = collections.Counter('+'.join(sorted(t['leads'])) for t in since if len(t.get('leads') or []) == 2)
        brought = collections.Counter(x for t in since for x in set(t.get('brought') or []))
        previews[name] = {'games': sum(leads.values()), 'leads': dict(sorted(leads.items(), key=lambda x: (-x[1], x[0]))),
                          'seen': dict(sorted(brought.items(), key=lambda x: (-x[1], x[0])))}
    json.dump({'since': args.since, 'games': total, 'teams': len(recent), 'covered': round(sum(weights.values()), 3), 'weights': weights},
              open(os.path.join(ROOT, args.field, 'weights.json'), 'w'), indent=1)
    json.dump(previews, open(os.path.join(ROOT, args.field, 'previews.json'), 'w'), indent=1)
    print(f"{len(weights)} of {len(recent)} teams, {100 * sum(weights.values()):.1f}% of {total} games")
    raise SystemExit
side = {}
if args.split:
    group = {p: p for p, _ in rows}
    def root(p):
        while group[p] != p: p = group[p]
        return p
    for i, (p, _) in enumerate(rows):
        for q, _ in rows[:i]:
            if len(set(p) & set(q)) >= 5: group[root(p)] = root(q)
    groups = collections.defaultdict(list)
    for p, _ in rows: groups[root(p)].append(p)
    outs, count = args.split.split(','), collections.Counter()
    for g in sorted(groups.values(), key=lambda g: (-len(g), g[0])):
        o = min(outs, key=lambda o: (count[o], outs.index(o)))
        count[o] += len(g)
        for p in g: side[p] = o
for o in (args.split.split(',') if args.split else [args.out]):
    os.makedirs(os.path.join(ROOT, o), exist_ok=True)
for i, (prev, games) in enumerate(rows, 1):
    sets, filled = build(prev, games)
    w = sum(d['result'] == 'win' for d in games)
    name = f"r{i:02d}-" + '-'.join(sid(s)[:8] for s in prev[:3])
    head = (f"# Ladder repeat opponent: {' / '.join(prev)}\n"
            f"# Rebuilt from {len(games)} ladder games (our record {w}-{len(games) - w}); {filled} of 30 item and move slots filled from usage data, all spreads guessed\n\n")
    out = side.get(prev, args.out)
    open(os.path.join(ROOT, out, name + '.txt'), 'w').write(head + '\n'.join(sets))
    print(f"{name}  {len(games)} games, ours {w}-{len(games) - w}, filled {filled}" + (f"  -> {out}" if side else ''))
