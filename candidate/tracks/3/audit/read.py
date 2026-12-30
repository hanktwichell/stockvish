#!/usr/bin/env python3
"""read.py AUDIT.out [CASES]: side-turns off (move steps, with a following replacement step counted to the same turn), 95% interval by games, causes; static differences beside."""
import json, sys, re, collections, math
rows = [json.loads(l) for l in open(sys.argv[1])]
turns, off, causes, static = collections.defaultdict(int), collections.defaultdict(set), collections.defaultdict(set), collections.Counter()
for r in rows:
    k = (r['game'], r['turn'], r['view'])
    for s in set(r['static']): static[r['kind'], s] += 1
    if r['kind'] == 'mid': continue
    turns[k] = 1
    for c in r['off']:
        off[r['game']].add(k)
        c = re.sub(r'mon \d \S+ ', 'mon ', c); c = re.sub(r'side \d ', 'side ', c); c = c.split(':')[0]
        causes[c].add(k)
games = collections.Counter(g for g, _, _ in turns)
N, X, G = sum(games.values()), sum(len(v) for v in off.values()), len(games)
p = X / N
se = math.sqrt(G / (G - 1) * sum((len(off[g]) - p * n) ** 2 for g, n in games.items())) / N
print(f'games {G}, side-turns {N}, off {X} = {100*p:.2f} in 100 [{100*(p-1.96*se):.2f}, {100*(p+1.96*se):.2f}]')
print('what differed (side-turns):'); [print(f'  {len(v):5} {c}') for c, v in sorted(causes.items(), key=lambda x: -len(x[1]))]
print('static differences before the step (records):'); [print(f'  {n:5} {k} {s}') for (k, s), n in static.most_common(40)]
