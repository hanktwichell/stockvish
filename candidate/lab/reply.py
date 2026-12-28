"""reply.py DIR SEED:MG:PEOPLE ...: reads the test of "answer their likeliest reply" once (rule in LOG.md). DIR holds reply.{mg,people}.{1,0}.SEED.txt of every machine. Nothing is read unless every pair is there with and without. The gain is taken pair by pair."""
import sys, numpy as np
d, *m = sys.argv[1:]; m = [tuple(map(int, x.split(':'))) for x in m]
def rows(f, r, s, n):
    w = [l.split() for l in open(f'{d}/reply.{f}.{r}.{s}.txt') if l[0] != '#']; v = {int(x[0]): float(x[1]) for x in w}
    if sorted(v) != list(range(n)) or len(w) != n: sys.exit(f'{f} {r} seed {s}: {len(v)} of {n} pairs, not complete, nothing is read')
    return np.array([v[i] for i in range(n)]) * 100
got = {f: [np.concatenate([rows(f, r, s, (a, b)[k]) for s, a, b in m]) for r in (1, 0)] for k, f in enumerate(('mg', 'people'))}
ci = lambda y: (y.mean(), 1.96 * y.std(ddof=1) / len(y) ** .5); g = {}
for f, (a, b) in got.items():
    g[f] = ci(a - b); print(f'{f}: {len(a)} pairs each; with {ci(a)[0]:.2f} ± {ci(a)[1]:.2f}, without {ci(b)[0]:.2f} ± {ci(b)[1]:.2f}; gain {g[f][0]:+.2f} ± {g[f][1]:.2f}, agreement of the halves {np.corrcoef(a, b)[0, 1]:.2f}')
ok = g['mg'][0] - g['mg'][1] > 0, g['people'][0] >= -1 and sum(g['people']) >= 0
print('against Metagross\'s search clear of zero:', ok[0], '| against the copy of people not clearly worse:', ok[1], '|', 'GOES ON' if all(ok) else 'DROPPED')
