#!/usr/bin/env python3
"""eyes.py FILE: reads panel/src/bin/eyes.rs's output (two networks an engine). Ranges resample whole games."""
import sys
import numpy as np
a = np.loadtxt(sys.argv[1], delimiter=','); g = a[:, 0].astype(int)
N = ['n122', 'round 1', 'Salamence battle', 'Salamence preview (wide)']
def mean(x, m):
    s = np.bincount(g[m], x[m], g.max() + 1); n = np.bincount(g[m], minlength=g.max() + 1).astype(float); k = n > 0; s, n = s[k], n[k]; u = s.sum() / n.sum()
    return u, 1.96 * np.sqrt(((s - u * n) ** 2).sum()) / n.sum()
ll = lambda p, z: -(z * np.log(np.clip(p, 1e-4, 1)) + (1 - z) * np.log(np.clip(1 - p, 1e-4, 1)))
z = a[:, 3]; V = [ll(a[:, 4 + i], z) for i in range(4)]; one = a[:, 2] == a[:, 2]
T = [('all', one), ('turn 1', a[:, 1] == 1), ('2-3', (a[:, 1] > 1) & (a[:, 1] < 4)), ('4-5', (a[:, 1] > 3) & (a[:, 1] < 6)), ('6+', a[:, 1] > 5)]
print(len(a), 'decisions,', len(set(g)), 'games; Metagross won %.1f%%' % (100 * np.mean([z[(g == q) & (a[:, 2] == 0)][:1].mean() for q in sorted(set(g))[:5000] if ((g == q) & (a[:, 2] == 0)).any()])))
for t, m in T: print(t, 'n122 %.4f' % mean(V[0], m)[0], *('| %s %+.4f ± %.4f' % (N[i], *mean(V[i] - V[0], m)) for i in (1, 2, 3)), '| mean of n122 and battle %+.4f' % mean(ll((a[:, 4] + a[:, 6]) / 2, z) - V[0], m)[0])
for w in (0, 1):
    print('choices searched by', ['Metagross', 'Salamence'][w])
    for t, m in T:
        m = m & (a[:, 2] == w); print(' ', t, 'entropy %.3f, slots apart at best %.3f' % (a[m, 8].mean(), a[m, 9].mean()), *('| %s %.3f' % (N[i], a[m, 10 + i].mean()) for i in range(4)))
