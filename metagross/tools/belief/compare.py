#!/usr/bin/env python3
"""Two beliefs on the same decisions (score.py --rows of each): the mean difference B - A with a 95% interval from
resampling whole teams 2,000 times, since the Pokémon of one team are not independent.   compare.py A.tsv B.tsv"""
import sys, random, collections

a, b = [[l.rstrip('\n').split('\t') for l in open(f)] for f in sys.argv[1:3]]
assert len(a) == len(b) and all(x[0] == y[0] for x, y in zip(a, b)), 'not the same decisions'
names = ['chance on the true set (item, ability, moves)', 'chance on the true set with nature and points', 'log loss of the set (lower is better)']
teams = collections.defaultdict(list)
for x, y in zip(a, b):
    teams[x[0]].append([float(y[k]) - float(x[k]) for k in (1, 2, 3)])
keys = sorted(teams)
r = random.Random(1)
print(f'{len(a)} Pokémon of {len(keys)} teams')
for k, name in enumerate(names):
    mean = sum(d[k] for t in keys for d in teams[t]) / len(a)
    boot = []
    for _ in range(2000):
        pick = [teams[r.choice(keys)] for _ in keys]
        boot.append(sum(d[k] for t in pick for d in t) / sum(len(t) for t in pick))
    boot.sort()
    print(f'{name:50s} {mean:+.4f}  [{boot[49]:+.4f}, {boot[1949]:+.4f}]')
