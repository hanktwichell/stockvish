#!/usr/bin/env python3
"""Blends the real tournament teams (teams/real/*.txt, Reg M-D) into the usage priors:
data/usage_chaos.json (Smogon's Reg M-C ladder stats) -> data/usage.json.
For a species seen in n real teams, each distribution (abilities, items, moves, spreads, teammates) becomes
(1-w)*chaos + w*real with w = 0.6*n/(n+3); a species with no chaos entry takes the real one alone.
Sets with no EVs line count for everything but the spread.

    blend_real.py [--ladder FILE...] [--out PATH]

--ladder adds open-sheet ladder teams (tools/logs/replay_teams.js) to the real teams' counts; --out writes
elsewhere than data/usage.json."""
import glob, json, re, sys

ARGS = sys.argv[1:]
OUT = 'data/usage.json'
LADDER = []
while ARGS:
    a = ARGS.pop(0)
    if a == '--out': OUT = ARGS.pop(0)
    elif a == '--ladder':
        while ARGS and not ARGS[0].startswith('--'): LADDER.append(ARGS.pop(0))

def to_id(s): return re.sub(r'[^a-z0-9]', '', s.lower())

def teams():
    for f in sorted(glob.glob('teams/real/*.txt')) + LADDER:
        for block in re.split(r'^===.*===\s*$', open(f).read(), flags=re.M):
            sets = [s.strip().splitlines() for s in re.split(r'\n\s*\n', block) if s.strip()]
            if sets: yield sets

STAT = {'HP': 0, 'Atk': 1, 'Def': 2, 'SpA': 3, 'SpD': 4, 'Spe': 5}
def parse(st):
    head = st[0]
    name = head.split('@')[0].strip()
    name = re.sub(r'\s*\((M|F)\)\s*$', '', name)
    m = re.match(r'.*\((.+)\)$', name)
    if m: name = m.group(1)
    item = to_id(head.split('@')[1]) if '@' in head else ''
    ab = nat = None; sp = None; moves = []
    for l in st[1:]:
        if l.startswith('Ability:'): ab = to_id(l[8:])
        elif l.endswith('Nature'): nat = l.split()[0]
        elif l.startswith('EVs:'):
            sp = [0] * 6
            for part in l[4:].split('/'):
                v, s = part.split()
                sp[STAT[s]] = int(v)
        elif l.startswith('- '): moves.append(to_id(l[2:]))
    return name.strip(), item, ab, nat or 'Serious', sp, moves

chaos = json.load(open('data/usage_chaos.json'))
real = {}
allteams = list(teams())
for t in allteams:
    sets = [parse(s) for s in t]
    names = [s[0] for s in sets]
    for name, item, ab, nat, sp, moves in sets:
        r = real.setdefault(name, {'n': 0, 'abilities': {}, 'items': {}, 'moves': {}, 'spreads': {}, 'teammates': {}, 'nsp': 0})
        r['n'] += 1
        if ab: r['abilities'][ab] = r['abilities'].get(ab, 0) + 1
        if item: r['items'][item] = r['items'].get(item, 0) + 1
        for m in moves: r['moves'][m] = r['moves'].get(m, 0) + 1
        if sp and sum(sp) > 0:
            k = nat + ':' + '/'.join(map(str, sp))
            r['spreads'][k] = r['spreads'].get(k, 0) + 1; r['nsp'] += 1
        for o in names:
            if o != name: r['teammates'][o] = r['teammates'].get(o, 0) + 1

def norm(d, n): return {k: v / n for k, v in d.items()} if n else {}

species = chaos['species']
by_id = {to_id(k): k for k in species}
for name, r in real.items():
    key = by_id.get(to_id(name))
    n = r['n']
    rd = {'abilities': norm(r['abilities'], n), 'items': norm(r['items'], n), 'moves': norm(r['moves'], n),
          'spreads': norm(r['spreads'], r['nsp']), 'teammates': norm(r['teammates'], n)}
    share = n / len(allteams)
    if key is None:
        species[name] = {'usage': share, 'raw': n, **{k: sorted(v.items(), key=lambda x: (-x[1], x[0])) for k, v in rd.items()}}
        continue
    w = 0.6 * n / (n + 3)
    e = species[key]
    for f, d in rd.items():
        if not d: continue
        old = dict(e[f])
        keys = set(old) | set(d)
        e[f] = sorted(((k, (1 - w) * old.get(k, 0) + w * d.get(k, 0)) for k in keys), key=lambda x: (-x[1], x[0]))
    e['usage'] = 0.5 * e['usage'] + 0.5 * share
chaos['source']['blended'] = (f'{len(allteams)} real Reg M-D teams (teams/real' + (' and ' + ', '.join(LADDER) if LADDER else '')
                              + '), w = 0.6 n/(n+3)')
json.dump(chaos, open(OUT, 'w'), separators=(',', ':'))
print(len(allteams), 'teams,', len(real), 'species;', 'new:', [k for k in real if to_id(k) not in by_id])
