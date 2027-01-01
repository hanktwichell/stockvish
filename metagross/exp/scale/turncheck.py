"""turncheck.py FILE: `turn` on the first of each pair must give the second, options in any order."""
import os, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(here, '../../train'), here]
from model import REC
from turn import turn
m = np.fromfile(sys.argv[1], REC); a, b = m[::2], m[1::2]; i = np.arange(len(a)) % 4
t = turn(a, np.stack([i & 1, 0 * i, i >> 1, 0 * i], 1)); bad = np.zeros(len(a), int)
for n in ('x', 'g', 'ids', 'nopt'): e = np.abs(t[n].astype(float) - b[n].astype(float)).reshape(len(a), -1).max(1) > 1e-3; bad |= e; print(n, e.mean())
rows = lambda r, q, s: sorted(map(tuple, np.concatenate([r['omv'][q, s, :, None], r['otgt'][q, s, :, None], r['of'][q, s].round(3)], 1)[:r['nopt'][q, s]].tolist()))
o = np.array([any(rows(t, q, s) != rows(b, q, s) for s in range(4)) for q in range(len(a))]); print('options', o.mean()); bad |= o
c = turn(turn(a, np.ones((len(a), 4))), np.ones((len(a), 4))); print('twice is once:', all((c[n] == a[n]).all() for n in ('x', 'g', 'ids', 'omv', 'otgt', 'of')))
for k in range(4): print('kind', k, 'different', bad[i == k].mean())
q = np.flatnonzero(bad)[:3]
for u in q: print(u, u % 4, [(int(p), int(f), float(t['x'][u, p, f]), float(b['x'][u, p, f])) for p, f in np.argwhere(np.abs(t['x'][u] - b['x'][u]) > 1e-3)[:6]])
