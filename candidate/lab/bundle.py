"""bundle.py FILE BITS: which of the switches BITS (say 7,8,10,14) are best together? Fits every switch and each pair of BITS on the pairs of a run of `bin/many.rs`; prints what every set is worth against none, 95% intervals from the fit's own spread, best first. Not corrected for time. A lead only: the best of many sets always looks too good."""
import sys, itertools as it, numpy as np
P = [int(x) for x in sys.argv[2].split(',')]; w = [l.split() for l in open(sys.argv[1]) if l.endswith(' .\n') and len(l.split()) == 10]; Q = list(it.combinations(P, 2))
A, B = [np.array([[int(x[k], 16) >> i & 1 for i in range(32)] for x in w], float) for k in (1, 2)]; f = lambda M: np.c_[M, np.array([M[:, i] * M[:, j] for i, j in Q]).T]; X = f(A) - f(B); y = np.array([float(x[3]) for x in w]) * 50 - 50
u = np.abs(X).sum(0) > 0; Z = X[:, u]; G = np.linalg.inv(Z.T @ Z); b = G @ Z.T @ y; V = G * (y - Z @ b).var(); out = []
for k in range(1, len(P) + 1):
    for s in it.combinations(P, k): m = np.zeros((1, 32)); m[0, list(s)] = 1; v = f(m)[0, u]; out.append((v @ b, 1.96 * (v @ V @ v) ** .5, s))
for m, d, s in sorted(out, reverse=True): print(f'{m:+.2f} +- {d:.2f}', *s)
