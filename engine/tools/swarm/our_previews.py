#!/usr/bin/env python3
"""What the lists of a field bring and lead with against one team of ours, for `leads=` (previewbook, teameval, previewduel).

    python3 -I tools/swarm/our_previews.py GAMES.json FIELD/previews.json 'OUR TEAM' [min=8] [k=6] > OUT.json

FIELD/previews.json counts an opponent's leads and picks over its games with all our teams. Regulars answer our six, so against one team
of ours they can play something else altogether. A list with at least `min` games against OUR TEAM (names beginning with it, any engine) gets those
games' counts, and the field's own counts worth `k` games beside them; the others stay as they are. GAMES.json is main's ladder/games.json.
Stderr: a line for each list changed, with the distance between the two (0 the same picks, 1 none in common)."""
import collections, json, os, sys
games, field, name = sys.argv[1:4]
kv = dict(a.split('=') for a in sys.argv[4:]); least, k = int(kv.get('min', 8)), float(kv.get('k', 6))
P = json.load(open(field)); norm = lambda s: ''.join(c for c in s.split('-Mega')[0].lower() if c.isalnum())
by = collections.defaultdict(list)
for g in json.load(open(games))['games']:
    if g['team'].startswith(name) and len(g['oppBrought']) >= 2 and g['oppTeam']:
        by[tuple(sorted(map(norm, g['oppTeam'])))].append(g)
d = os.path.dirname(field); six = {}
for f in P:
    t = open(f'{d}/{f}.txt').read().split('\n')
    six[f] = tuple(sorted(norm(l.split(' @ ')[0].split(' (')[0]) for l in t if ' @ ' in l))
for f, p in P.items():
    G = by.get(six[f], [])
    if len(G) < least: continue
    names = {norm(s): s for s in p['seen']} | {norm(s): s for g in G for s in g['oppTeam']}
    seen, leads = collections.Counter(), collections.Counter()
    for g in G:
        b = [names[norm(s)] for s in g['oppBrought'] if norm(s) in names]
        seen.update(b); leads['+'.join(sorted(b[:2]))] += 1
    n0 = max(1, p['games']); old = {s: p['seen'].get(s, 0) / n0 for s in names.values()}
    far = sum(abs(seen[s] / len(G) - old[s]) for s in old) / 8
    w = k / n0
    for s, c in p['seen'].items(): seen[s] += c * w
    for s, c in p['leads'].items(): leads['+'.join(sorted(s.split('+')))] += c * w
    P[f] = {'games': len(G) + k, 'leads': {a: round(c, 2) for a, c in leads.most_common()}, 'seen': {a: round(c, 2) for a, c in seen.most_common()}}
    won = sum(g['result'] == 'win' for g in G)
    print(f'{f:36} {len(G):4} games, won {won:3}  distance {far:.2f}  {', '.join(f"{a} {c / (len(G) + k):.2f}" for a, c in seen.most_common(6))}', file=sys.stderr)
json.dump(P, sys.stdout, indent=1)
