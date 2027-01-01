"""fit.py FILE of bin/pvdata: how good first guesses and searches of preview cells are, and how far a search of one cell corrects others.
Correction = Gaussian process on (search - guess): variance shared by all cells of a pairing, by cells with our same plan, their same plan,
the same leads (each side, both), the same four (each side), and the cell's own. Fitted on the even pairings, scored on the odd ones."""
import sys, numpy as np
from scipy.optimize import minimize
d = np.loadtxt(sys.argv[1]); g = d[:, 0].astype(int); P = d[:, 1:9].astype(int); pr, raw, s1, s2, y = d[:, 9:].T
rm = lambda x: 100 * np.sqrt(np.mean(x ** 2))
print(len(d), 'cells,', len(set(g)), 'pairings; points of win chance, root mean square against the yardstick')
hot = pr > 0
for n, m in (('all cells', pr >= 0), ('cells the first table leans on', hot)):
    print(f'{n} ({m.sum()}): guess {rm((raw-y)[m]):.2f}, one search {rm((s1-y)[m]):.2f}, two {rm(((s1+s2)/2-y)[m]):.2f}, search against search {rm((s1-s2)[m]):.2f}')
    print('   one search blended with the guess at weight w: ' + ', '.join(f'{w}: {rm(((s1+w*raw)/(1+w)-y)[m]):.2f}' for w in (0, .1, .2, .3, .5, 1)))
def feats(p):
    L1, B1, L2, B2 = p[:, :2], p[:, 2:4], p[:, 4:6], p[:, 6:8]
    e = lambda a: (np.sort(a, 1)[:, None] == np.sort(a, 1)[None]).all(2).astype(float)
    ov = lambda a: (a[:, None, :, None] == a[None, :, None, :]).any(3).mean(2)   # share of names in common
    l1, l2, f1, f2 = e(L1), e(L2), e(p[:, :4]), e(p[:, 4:])
    p1, p2 = l1 * e(B1), l2 * e(B2)
    return np.stack([np.ones_like(l1), p1, p2, l1, l2, l1 * l2, f1, f2, ov(L1), ov(L2), ov(p[:, :4]), ov(p[:, 4:]), ov(L1) * ov(L2), p1 * p2])
NAMES = 'all plan1 plan2 leads1 leads2 leads12 four1 four2 ~leads1 ~leads2 ~four1 ~four2 ~leads12 own'.split()
G = {k: np.where(g == k)[0] for k in sorted(set(g))}; K = {k: feats(P[i]) for k, i in G.items()}
tr, te = [k for k in G if k % 2 == 0], [k for k in G if k % 2]
def nll(t):
    v = np.exp(t); s = 0
    for k in tr:
        i = G[k]; r = (s1 - raw)[i] * 100; C = np.tensordot(v[:-1], K[k], 1) + v[-1] * np.eye(len(i)); L = np.linalg.cholesky(C + 1e-6 * np.eye(len(i))); a = np.linalg.solve(L, r)
        s += .5 * a @ a + np.log(np.diag(L)).sum()
    # own and noise can't be told apart from one search a cell: the noise is held at what two searches of a cell differ by
    return s / len(tr) + 50 * (t[-1] - np.log(np.mean((s1 - s2) ** 2) * 5e3)) ** 2
o = minimize(nll, np.full(15, 1.0), method='L-BFGS-B', bounds=[(-6, 7)] * 15); v = np.exp(o.x)
print('variances (points²): ' + ', '.join(f'{n} {x:.2f}' for n, x in zip(NAMES + ['noise'], v)))
rng = np.random.default_rng(1)
for n in (10, 30, 60, 90):
    A, B, R, O = [], [], [], []
    for k in te:
        i = G[k]; q = rng.permutation(len(i)); a, b = q[:n], q[n:]; C = np.tensordot(v[:-1], K[k], 1); r = (s1 - raw)[i]
        w = np.linalg.solve(C[np.ix_(a, a)] + v[-1] * np.eye(len(a)), r[a]); f = raw[i] + C[:, a] @ w
        A += list((f - y[i])[a]); B += list((f - y[i])[b]); R += list((raw[i] - y[i])[b]); O += list(((s1[i] + raw[i]) / 2 - y[i])[a])
    print(f'{n} cells searched of a pairing: searched cells now {rm(np.array(O)):.2f}, corrected {rm(np.array(A)):.2f}; the others guess {rm(np.array(R)):.2f}, corrected {rm(np.array(B)):.2f}')
