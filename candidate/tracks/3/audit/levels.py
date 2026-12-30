#!/usr/bin/env python3
"""levels.py NAME=AUDIT.out ...: for each build after the first, the games and records whose rebuilt position differs from the build before."""
import json, sys, collections
prev = None
for a in sys.argv[1:]:
    name, path = a.split('=', 1); rows = [json.loads(l) for l in open(path)]
    if prev:
        g = collections.Counter(x['game'] for x, y in zip(rows, prev) if x['sig'] != y['sig'])
        assert len(rows) == len(prev) and all((x['game'], x['turn'], x['view'], x['kind']) == (y['game'], y['turn'], y['view'], y['kind']) for x, y in zip(rows, prev))
        print(f'{name}: {sum(g.values())} of {len(rows)} rebuilt positions differ, in {len(g)} games: {" ".join(str(k) for k in sorted(g))}')
    prev = rows
