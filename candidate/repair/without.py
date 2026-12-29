"""without.py DIR JOB UNITS: after the one look (../match/pairs.py, which checks the match and gives the verdict), the same score without the pairs in which either side had a fault. Only described. A fault is what docs/STRENGTH_TEST.md calls one: any trouble but a choice refused for something hidden ("trapped"), or a turn over 3 s."""
import sys, json, math, tarfile
D, J, U = sys.argv[1], sys.argv[2], int(sys.argv[3]); P = {}; bad = {}
for u in range(1, U + 1):
    with tarfile.open(f'{D}/{J}.{u}.txz') as t:
        for x in (json.loads(l) for n in t.getnames() if n.startswith(f'{u}/games.') for l in t.extractfile(n).read().decode().splitlines()):
            k = u, x['pair']; P.setdefault(k, []).append(0.5 if x['winner'] is None else float(x['winner'] == 'new'))
            for z, s in enumerate(('new', 'old')):
                f = {a: b for a, b in x['trouble'][s].items() if a != 'trapped'}
                if x['slow'][z] > 3000: f['slowest ms'] = x['slow'][z]
                if f: bad.setdefault(k, []).append(f'game {x["g"]}, {s}: {f}')
assert all(len(v) == 2 for v in P.values()), 'a pair without two games'
def say(name, x): n = len(x); m = sum(x) / n; e = 196 * math.sqrt(sum((a - m) ** 2 for a in x) / (n - 1) / n); print(f'{name}: {100 * m:.2f} ± {e:.2f} [{100 * m - e:.2f}, {100 * m + e:.2f}] over {2 * n}')
print(f'pairs with a fault: {len(bad)} of {len(P)}'); [print(f'  unit {k[0]} pair {k[1]}: ' + '; '.join(v)) for k, v in sorted(bad.items())]
say('all pairs', [sum(v) / 2 for v in P.values()]); say('without those pairs', [sum(v) / 2 for k, v in P.items() if k not in bad])
