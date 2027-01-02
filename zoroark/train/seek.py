"""Reads `seek` lines: seek.py TIMES FILE. Do games rebuilt with the true sets end as the true ones, position by position? Luck drops out of the product of two separate differences. Exit code 1 if not.
(The average over all positions hides it: what hurts both players alike cancels out there.)"""
import sys, numpy as np
T = int(sys.argv[1]); L = [l.split('#')[0].split() for l in open(sys.argv[2])]; ids = {}; g = np.array([ids.setdefault(v[0], len(ids)) for v in L]); W = np.array([[float(x) for x in v[3:7]] for v in L]) / T * 100
q = (W[:, 2] - W[:, 0]) * (W[:, 3] - W[:, 1]); d = (W[:, 2:].sum(1) - W[:, :2].sum(1)) / 2; n = len(ids); rng = np.random.default_rng(1); S = []
for _ in range(2000): w = np.bincount(rng.integers(0, n, n), minlength=n)[g]; S.append(((w * q).sum() / w.sum(), (w * d).sum() / w.sum()))
lo, hi = np.percentile(S, [2.5, 97.5], 0); r = lambda v: np.sign(v) * abs(v) ** .5
print(f'{len(L)} positions of {n} games: rebuilt less true {d.mean():+.1f} [{lo[1]:+.1f}, {hi[1]:+.1f}] on average; apart by {r(q.mean()):.1f} points a position beyond luck [{r(lo[0]):.1f}, {r(hi[0]):.1f}]'); sys.exit(int(lo[0] > 0 or r(q.mean()) > 8))
