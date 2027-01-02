#!/usr/bin/env python3
"""The opponents' previews.json with what they did against one of our teams only, for `compare.sh` (FIELD=OUT) and `tune.sh`.

    python3 -I tools/swarm/team_previews.py GAMES.json FIELD_DIR OUT 'OUR TEAM' [SINCE]

A list with 30 or more games against OUR TEAM gets their leads and picks from those, scaled to its count over all our teams so the lists' weights
stay the same; the others keep the pooled ones. Regulars answer our six: pooled picks ranked d-00 and the new Team S the wrong way round."""
import collections as C, json, re, shutil, sys
games, field, out, team = sys.argv[1:5]; since = sys.argv[5] if len(sys.argv) > 5 else '2026-12-24'
norm = lambda s: re.sub('[^a-z0-9]', '', re.sub(r'-Mega(-[XYZ])?$', '', s).lower())
by = C.defaultdict(list)
for g in json.load(open(games))['games']:
    if g['team'] == team and g['date'] >= since and g.get('oppTeam') and len(g.get('oppBrought') or []) == 4:
        by[tuple(sorted(map(norm, g['oppTeam'])))].append(g['oppBrought'])
shutil.copytree(field, out, dirs_exist_ok=True)
P = json.load(open(f'{field}/previews.json')); new = {}
for k, v in P.items():
    six = [l.split(' @')[0].strip() for l in open(f'{field}/{k}.txt') if ' @ ' in l]; real = {norm(s): s for s in six}
    b = by.get(tuple(sorted(real)), []); new[k] = v
    if len(b) < 30 or any(norm(p) not in real for x in b for p in x): continue
    f = v['games'] / len(b)
    leads = C.Counter('+'.join(sorted(real[norm(p)] for p in x[:2])) for x in b); seen = C.Counter(real[norm(p)] for x in b for p in x)
    new[k] = {**v, 'leads': {a: round(c * f, 2) for a, c in leads.items()}, 'seen': {a: round(c * f, 2) for a, c in seen.items()}}
    print(f'{k:36} {len(b):4} games', file=sys.stderr)
json.dump(new, open(f'{out}/previews.json', 'w'), indent=1)
