#!/usr/bin/env python3
"""Adds the real tournament teams' sets (teams/real/*.txt) to a set pool: real_pool.py POOL OUT [--ladder FILE --min-count N].
Sets with no stat points (no EVs line in the paste) are left out; repeats (species, item, ability, nature, moves) once.
A real set's weight is the share of real teams that have its species.
--ladder adds the sets of a ladder team file (tools/logs/replay_teams.js, spreads filled by tools/logs/fill_spreads.py)
played on at least N teams (default 3), each weighted by its species' share of the ladder teams."""
import glob, re, sys

def blocks(text):
    out, cur, head = [], [], None
    for line in text.splitlines():
        if line.startswith('==='):
            if cur: out.append((head, cur))
            head, cur = line, []
            continue
        cur.append(line.rstrip())
    if cur: out.append((head, cur))
    return out

def sets(lines):
    s, cur = [], []
    for l in lines + ['']:
        if l.strip() == '':
            if cur: s.append(cur); cur = []
        else:
            cur.append(l)
    return s

def key(st):
    first = st[0]
    species = first.split('@')[0].strip()
    rest = sorted(l for l in st[1:] if l.startswith('- '))
    other = [l for l in st[1:] if l.startswith('Ability') or l.endswith('Nature')]
    item = first.split('@')[1].strip() if '@' in first else ''
    return (species, item, tuple(other), tuple(rest))

pool_text = open(sys.argv[1]).read()
seen = set()
for _, b in blocks(pool_text):
    for st in sets(b): seen.add(key(st))
real = []
for f in sorted(glob.glob('teams/real/*.txt')):
    for _, b in blocks(open(f).read()):
        real.append(sets(b))
count = {}
for t in real:
    for sp in {key(st)[0] for st in t}:
        count[sp] = count.get(sp, 0) + 1
out = [pool_text.rstrip() + '\n']
n = 0
for t in real:
    for st in t:
        if not any(l.startswith('EVs:') for l in st): continue
        k = key(st)
        if k in seen: continue
        seen.add(k)
        sp = re.sub(r'[^A-Za-z0-9-]', '', k[0].split('(')[0])
        out.append(f"\n=== [gen9championsvgc2026regmd] {sp}#real{n} {count[k[0]] / len(real):.4f} ===\n\n" + '\n'.join(st) + '\n')
        n += 1
args = sys.argv[3:]
if '--ladder' in args:
    lad = [sets(b) for _, b in blocks(open(args[args.index('--ladder') + 1]).read())]
    minc = int(args[args.index('--min-count') + 1]) if '--min-count' in args else 3
    lcount, scount, first = {}, {}, {}
    for t in lad:
        for sp in {key(st)[0] for st in t}: scount[sp] = scount.get(sp, 0) + 1
        for st in t:
            k = key(st)
            lcount[k] = lcount.get(k, 0) + 1
            first.setdefault(k, st)
    m = 0
    for k, c in sorted(lcount.items(), key=lambda x: (-x[1], x[0])):
        if c < minc or k in seen or not any(l.startswith('EVs:') for l in first[k]): continue
        seen.add(k)
        sp = re.sub(r'[^A-Za-z0-9-]', '', k[0].split('(')[0])
        out.append(f"\n=== [gen9championsvgc2026regmd] {sp}#lad{m} {scount[k[0]] / len(lad):.4f} ===\n\n" + '\n'.join(first[k]) + '\n')
        m += 1
    print(f'{m} ladder sets added from {len(lad)} teams')
open(sys.argv[2], 'w').write(''.join(out))
print(f'{n} real sets added from {len(real)} teams')
