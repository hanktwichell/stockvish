#!/usr/bin/env python3
"""Opponents for `spreadtune`: people's teams from the public open-sheet replays and the teams our bots meet on the ladder.

    tune_field.py OUT.txt [--people 300] [--half 0|1] [--field ../teambuilder/meta/ladder-field.txt] [--seed 1] [--usage data/usage.json]

People's teams are drawn from teams/ladder/regmd-bo3.txt.gz, one half of the players by number (`--half`), so that a test can meet other
people than the tuning did. --field: a team file taken whole. Sheets show natures but no stat points:
each set gets one of its species' spreads with its nature, drawn by how common they are (or the commonest spread of any nature, or 32 in
the attacking stat its moves use and 32 Speed)."""
import collections, gzip, json, os, random, re, sys
here = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
rng = random.Random(int(opt('--seed', 1)))
ident = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
usage = {ident(k): v['spreads'] for k, v in json.load(open(opt('--usage', here + '/data/usage.json')))['species'].items()}
cat = {ident(m['name']): m['category'] for m in json.load(open(here + '/data/dex.json'))['moves']}
STATS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe']


def fill(block):
    ls = [l.rstrip() for l in block.strip().split('\n')]
    species = ident(re.sub(r' \([MF]\)\s*$', '', ls[0].split(' @ ')[0].strip()))
    nature = next((l.split()[0] for l in ls if l.endswith(' Nature')), 'Hardy')
    if any(l.startswith('EVs:') for l in ls) and '--redraw' not in sys.argv:
        return '\n'.join(ls)
    ls = [l for l in ls if not l.startswith('EVs:')]
    have = usage.get(species, [])
    same = [(s.split(':')[1], w) for s, w in have if s.split(':')[0] == nature]
    if same:
        sp = [int(x) for x in rng.choices([s for s, _ in same], [w for _, w in same])[0].split('/')]
    else:
        n = collections.Counter(cat.get(ident(l[2:]), 'Status') for l in ls if l.startswith('- '))
        a = 1 if n['Physical'] >= n['Special'] else 3
        sp = [2, 0, 0, 0, 0, 32]
        if nature in ('Brave', 'Quiet', 'Relaxed', 'Sassy'):
            sp = [32, 0, 1, 0, 1, 0]
        elif nature in ('Bold', 'Impish', 'Calm', 'Careful'):
            sp = [32, 0, 16, 0, 16, 2]
        if sum(sp) < 66:
            sp[a] = min(32, 66 - sum(sp))
    evs = 'EVs: ' + ' / '.join(f'{x} {k}' for x, k in zip(sp, STATS) if x)
    at = next(i for i, l in enumerate(ls) if l.endswith(' Nature')) if nature != 'Hardy' or any(l.endswith(' Nature') for l in ls) else 1
    return '\n'.join(ls[:at] + [evs] + ls[at:])


out = []
half, n = int(opt('--half', 0)), int(opt('--people', 300))
people = {}
for t in re.split(r'(?m)^(?==== )', gzip.open(here + '/teams/ladder/regmd-bo3.txt.gz', 'rt').read()):
    m = re.match(r'=== \[.*?\] ladder#(\d+)', t)
    sets = [b for b in t.split('\n\n')[1:] if b.strip()]
    if m and len(sets) == 6 and int(m[1]) % 2 == half:
        people[m[1]] = sets
for k in rng.sample(sorted(people), min(n, len(people))):
    out.append((f'people#{k}', people[k]))
f = opt('--field', '')
if f:
    for t in re.split(r'(?m)^(?==== )', open(f).read()):
        m = re.match(r'=== \[.*?\] (.*?) ===', t)
        if m:
            out.append((m[1], [b for b in t.split('\n\n')[1:] if b.strip()]))
with open(sys.argv[1], 'w') as fo:
    for name, sets in out:
        fo.write(f'=== [gen9championsvgc2026regmd] {name} ===\n\n' + '\n\n'.join(map(fill, sets)) + '\n\n')
print(len(out), 'teams')
