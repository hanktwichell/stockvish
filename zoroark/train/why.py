"""Reads `why` lines: why.py TIMES FILE. Points gained a changed choice under each condition; ranges by whole games drawn anew."""
import sys, numpy as np
T = int(sys.argv[1]); L = [l.split() for l in open(sys.argv[2])]; D = [v for v in L if v[2] == '1']; ids = {}; g = np.array([ids.setdefault(v[0], len(ids)) for v in D]); n = len(ids)
W = np.array([[float(x) for x in v[3:]] for v in D]).reshape(-1, 5, 2); d = (W[:, :, 0] - W[:, :, 1]) / np.array([T, T, T, T, (T + 1) // 2]) * 100; rng = np.random.default_rng(1)
S = np.array([[(w[g][:, None] * d).sum(0) / w[g].sum()][0] for w in (np.bincount(rng.integers(0, n, n), minlength=n) for _ in range(1000))]); lo, hi = np.percentile(S, [2.5, 97.5], 0)
print(f'{len(L)} choices, {len(D)} made otherwise, of {n} games')
for i, t in enumerate(['a guessed sets, quick foe replies', 'b the true game, quick foe', 'c guessed sets, 1.6 replies', 'd the true game, 1.6 replies', 'e the true game, 1.6 to the end']): print(f'{t:36s} {d[:, i].mean():+6.2f} [{lo[i]:+.2f}, {hi[i]:+.2f}]')
for i, j, t in ((1, 0, 'b less a: wrong guesses'), (2, 0, 'c less a: the reply'), (3, 0, 'd less a: both'), (4, 3, 'e less d: the play after')): q = S[:, i] - S[:, j]; print(f'{t:36s} {(d[:, i] - d[:, j]).mean():+6.2f} [{np.percentile(q, 2.5):+.2f}, {np.percentile(q, 97.5):+.2f}]')
