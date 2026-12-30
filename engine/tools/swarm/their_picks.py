#!/usr/bin/env python3
"""How the teams of a field are brought, whole picks with their leads, for `previewtable`.

    python3 -I tools/swarm/their_picks.py GAMES.json THEIRS.txt ['OUR TEAM'] [since=2026-12-24] [top=12] [ours=5] > PICKS.json

GAMES.json is main's ladder/games.json. Only games that showed all four count; those against OUR TEAM (names beginning with it) count `ours` times, as
regulars answer our six. A pick is its lead pair and its back pair, whatever the order. Stderr: games and the share the `top` picks cover, a list."""
import collections, json, re, sys
pos = [a for a in sys.argv[1:] if '=' not in a or a.startswith('/')]; kv = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a and not a.startswith('/'))
since, top, mult = kv.get('since', '2026-12-24'), int(kv.get('top', 12)), float(kv.get('ours', 5)); name = pos[2] if len(pos) > 2 else None
norm = lambda s: re.sub('[^a-z0-9]', '', re.sub(r'-Mega(-[XYZ])?$', '', s).lower())
by = collections.defaultdict(list)
for g in json.load(open(pos[0]))['games']:
    if g['date'] >= since and g['oppTeam'] and len(g['oppBrought']) == 4:
        by[tuple(sorted(map(norm, g['oppTeam'])))].append(g)
out = {}
for part in re.split(r'^=== ', open(pos[1]).read(), flags=re.M)[1:]:
    foe = re.sub(r'^\[[^]]*\]\s*', '', part.split('\n')[0]).replace('===', '').strip()
    six = [re.split(r' @ | \(', l)[0].strip() for l in part.split('\n')[1:] if ' @ ' in l]
    G = by.get(tuple(sorted(map(norm, six))), []); C = collections.Counter()
    for g in G:
        b = list(map(norm, g['oppBrought'])); C[tuple(sorted(b[:2])) + tuple(sorted(b[2:]))] += mult if name and g['team'].startswith(name) else 1
    if not C: continue
    out[foe] = [[list(p), round(c, 2)] for p, c in C.most_common(top)]
    print(f'{foe:36} {len(G):4} games, {len(C):3} picks, the first {top} cover {sum(c for _, c in C.most_common(top)) / sum(C.values()):.2f}', file=sys.stderr)
json.dump(out, sys.stdout)
