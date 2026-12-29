"""pairs.py DIR JOB UNITS: the one look at a match of pairs.sh. DIR holds JOB.U.txz for U = 1 to UNITS. Score of "new" by pairs, 95% interval (the verdict is on all games together); described only: closed and open sheets apart, memories of 50 pairs, program files, faults and slowest answers of both. Refuses when a unit or game is missing or double, a seed comes twice, or units differ in network, settings or teams."""
import sys, json, math, tarfile, collections
D, J, U = sys.argv[1], sys.argv[2], int(sys.argv[3]); R = {}; same = set(); seeds = set(); bad = {s: collections.Counter() for s in ('new', 'old')}; slow = collections.Counter(); moves = 0; T = collections.Counter()
def ci(x): n = len(x); m = sum(x) / n; return 100 * m, 196 * math.sqrt(sum((a - m) ** 2 for a in x) / (n - 1) / n)
def say(name, x, k=2): m, e = ci(x); print(f'{name}: {m:.2f} ± {e:.2f} [{m - e:.2f}, {m + e:.2f}] over {k * len(x)}'); return m, e
for u in range(1, U + 1):
    with tarfile.open(f'{D}/{J}.{u}.txz') as t:
        m = json.load(t.extractfile(f'{u}/match.json')); g = [json.loads(l) for n in t.getnames() if n.startswith(f'{u}/games.') for l in t.extractfile(n).read().decode().splitlines()]
    assert (m['job'], m['unit']) == (J, u) and m['seed'] not in seeds and m['sheets'] == ('cts' if u % 2 else 'ots'), f'unit {u}: another match'; seeds.add(m['seed']); same.add(json.dumps([m['new'][0], m['new'][2], m['old'][0], m['old'][2], m['ms'], m['again'], m['pairs'], m['teams']])); p = {}
    for x in g:
        k = x['pair'], x['g']; assert k not in p, (u, k); p[k] = 0.5 if x['winner'] is None else float(x['winner'] == 'new'); moves += sum(x['moves'])
        for z, s in enumerate(('new', 'old')): bad[s].update(x['trouble'][s]); slow[s] = max(slow[s], x['slow'][z]); slow[s + ' preview'] = max(slow[s + ' preview'], x['slowPv'][z])
    assert sorted(p) == [(a, b) for a in range(m['pairs']) for b in (0, 1)], f'unit {u}: {len(p)} games'; R[u] = m, [(p[a, 0] + p[a, 1]) / 2 for a in range(m['pairs'])]
assert len(same) == 1, 'units differ in networks, settings or teams'
print(f'{moves} moves; trouble new {dict(+bad["new"]) or "none"}, old {dict(+bad["old"]) or "none"}; slowest ms {dict(slow)}')
m, e = say('ALL GAMES, the verdict', [x for r in R.values() for x in r[1]]); print('SHOWN: lower end above 50' if m - e > 50 else 'NOT SHOWN')
for k, w in (('cts', 'closed sheets'), ('ots', 'open sheets')): say('  ' + w, [x for r in R.values() if r[0]['sheets'] == k for x in r[1]])
B = [sum(v) / len(v) for r in R.values() for h in (0, 1) for v in [r[1][h::2][i:i + 50] for i in range(0, len(r[1][h::2]), 50)]]; say('  by memories', B, 1)
for f in sorted({(r[0]['new'][1], r[0]['old'][1]) for r in R.values()}): say(f'  programs {f[0]} and {f[1]}', [x for r in R.values() if (r[0]['new'][1], r[0]['old'][1]) == f for x in r[1]])
