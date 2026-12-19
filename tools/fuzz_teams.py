#!/usr/bin/env python3
"""Random legal teams for the differential test, weighted toward what the other test teams never use.

    python3 tools/fuzz_teams.py N SEED > teams.txt
    ./target/release/difftrace teams.txt GAMES SEED F | node tools/difftest.js

Each team has six different species (Champions' learnsets and abilities from data/dex.json), different items, four
moves each. Moves, abilities and items that appear in none of teams/real, teams/sample, teams/pool and
teams/recommended are picked COVER times as often, so a few hundred games reach the rarely played mechanics.
FOCUS=name,name,... (species, moves, abilities or items) picks those FOCUS_W times as often, to aim the fuzz at a mechanic.
"""
import glob
import json
import os
import random
import re
import sys

COVER = 6
FOCUS = {re.sub('[^a-z0-9]', '', f.lower()) for f in os.environ.get('FOCUS', '').split(',') if f.strip()}
FOCUS_W = 400
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
STATS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe']
NATURES = ['Adamant', 'Bold', 'Brave', 'Calm', 'Careful', 'Hardy', 'Impish', 'Jolly', 'Lonely', 'Mild', 'Modest',
           'Naive', 'Quiet', 'Rash', 'Relaxed', 'Sassy', 'Timid', 'Hasty', 'Lax', 'Gentle', 'Naughty', 'Docile',
           'Bashful', 'Quirky', 'Serious']


def tid(s):
    return re.sub('[^a-z0-9]', '', s.lower())


def used_names():
    moves, abilities, items = set(), set(), set()
    files = glob.glob(os.path.join(ROOT, 'teams', 'real', '*.txt')) + [
        os.path.join(ROOT, 'teams', p) for p in ('sample/generated.txt', 'pool/pool.txt', 'recommended.txt')]
    for f in files:
        if not os.path.exists(f):
            continue
        for line in open(f):
            if line.startswith('- '):
                moves.add(tid(line[2:]))
            elif line.startswith('Ability:'):
                abilities.add(tid(line[8:]))
            elif ' @ ' in line:
                items.add(tid(line.split(' @ ', 1)[1]))
    return moves, abilities, items


def weighted(rng, options, used):
    w = [FOCUS_W if tid(o) in FOCUS else COVER if tid(o) not in used else 1 for o in options]
    return rng.choices(options, weights=w)[0]


def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 100
    rng = random.Random(int(sys.argv[2]) if len(sys.argv) > 2 else 1)
    d = json.load(open(os.path.join(ROOT, 'data', 'dex.json')))
    moves = {m['id']: m for m in d['moves']}
    um, ua, ui = used_names()
    species = [s for s in d['species'] if not s['isMega'] and not s.get('battleOnly') and s['id'] in d['learnsets']]
    stones = {}
    for it in d['items']:
        for base in (it.get('megaStone') or {}):
            stones.setdefault(tid(base), []).append(it['name'])
    plain_items = [it['name'] for it in d['items'] if not it.get('megaStone')]
    for t in range(n):
        print(f'=== [gen9championsvgc2026regmd] fuzz{t} ===\n')
        if any(sp['id'] in FOCUS for sp in species):
            # focused species are picked FOCUS_W times as often (without repeats)
            pool = list(species)
            team = []
            while len(team) < 6:
                sp = rng.choices(pool, weights=[FOCUS_W if x['id'] in FOCUS else 1 for x in pool])[0]
                pool.remove(sp)
                team.append(sp)
        else:
            team = rng.sample(species, 6)
        held = set()
        for sp in team:
            ability = weighted(rng, sp['abilities'], ua)
            learn = [m for m in d['learnsets'][sp['id']] if m in moves and m != 'struggle']
            ms = []
            while len(ms) < min(4, len(learn)):
                m = weighted(rng, [moves[x]['name'] for x in learn if moves[x]['name'] not in ms], um)
                ms.append(m)
            my_stones = [s for s in stones.get(tid(sp['name']), []) if s not in held]
            if my_stones and rng.random() < 0.5:
                item = rng.choice(my_stones)
            else:
                item = weighted(rng, [i for i in plain_items if i not in held], ui)
            held.add(item)
            sp_pts, left = [0] * 6, 66
            for _ in range(40):
                i = rng.randrange(6)
                add = min(rng.randint(1, 16), left, 32 - sp_pts[i])
                sp_pts[i] += add
                left -= add
            evs = ' / '.join(f'{v} {STATS[i]}' for i, v in enumerate(sp_pts) if v)
            # an unset gender is a random one in Showdown, drawn from the battle's PRNG: write it out
            g = '' if sp.get('gender') else f" ({rng.choice('MF')})"
            print(f"{sp['name']}{g} @ {item}\nAbility: {ability}\nLevel: 50")
            if evs:
                print(f'EVs: {evs}')
            print(f'{rng.choice(NATURES)} Nature')
            for m in ms:
                print(f'- {m}')
            print()


if __name__ == '__main__':
    main()
