"""truth.py FILE [NAME...]: what `truth` found. Squared distance of each figure from the true win chance, luck taken out, in points (root), and what mixing two figures would give."""
import sys, numpy as np
R = [l.split() for l in open(sys.argv[1])]; k = 2 * len(sys.argv[2:]); names = [f'{n} {w}' for n in sys.argv[2:] for w in ('net', 'search')]
D = np.array([[float(x) for x in l] for l in R if len(l) == len(R[0])]); P, r, n = D[:, 3:3 + k], D[:, 3 + k:], D.shape[1] - 3 - k
def miss(p, r=r):  # unbiased for (truth - p)^2, one figure a position
    s = r - p[:, None]; return (s.sum(1) ** 2 - (s ** 2).sum(1)) / (n * (n - 1))
def show(name, x): m, e = x.mean(), 1.96 * x.std() / len(x) ** .5; print(f'{name:28s} {1e4 * m:7.1f} +- {1e4 * e:5.1f}   root {100 * max(m, 0) ** .5:4.1f} points')
print(len(D), 'positions,', n, 'results each; squared points'); base = miss(np.full(len(D), .5)); show('half always', base)
for i, q in enumerate(names): show(q, miss(P[:, i]))
for i in range(1, k): show(f'{names[i]} less {names[0]}', miss(P[:, i]) - miss(P[:, 0]))
t = D[:, 1] / D[:, 2]
for lo, hi in ((0, .34), (.34, .67), (.67, 1.01)):
    s = (t >= lo) & (t < hi); print(f'part of the game {lo}-{hi}: {s.sum()}'); [show('  ' + names[i], miss(P[:, i])[s]) for i in range(k)]
