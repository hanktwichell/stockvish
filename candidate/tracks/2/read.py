"""read.py [--fake X] SET...: the ceiling test of track 2. A SET is TRUTH,REPS,PLAYERS,MEGAS: a truth file of `truth`/`truth2` (REPS games by each of PLAYERS players) and what `megas` says of the same positions.
Error: squared distance of r8's win chance from the share of games won, the dice of those games taken out.
(a) boards where both sides can still Mega Evolve against boards where none can, compared only inside the same set, turn (1, 2, 3, 4 and 5, 6 and later) and kind (whole turn, replacement).
(c) the LAST set alone, boards where a side can still evolve: does knowing the evolved facts foretell the games better than r8's number? Logistic fit without a constant, tenfold, tested on the tenth left out.
95% intervals from 2,000 redraws of the positions (for (c) of the left-out predictions). --fake X: made-up outcomes in which a share X of what the evolved facts change in r8's answer is true, to test this program."""
import sys, numpy as np
a = sys.argv[1:]; fake = None
if a[0] == '--fake': fake = float(a[1]); a = a[2:]
R = np.random.default_rng(1); sig = lambda x: 1 / (1 + np.exp(-x)); X = []
for q, s in enumerate(a):
    t, reps, pl, m = s.split(','); reps, pl = int(reps), int(pl); M = {int(w[0]): [float(x) for x in w[1:]] for w in map(str.split, open(m))}; n = 0
    for w in map(str.split, open(t)):
        g = int(w[0]); f = M.get(g)
        if f is None: continue
        assert int(w[2]) == f[0], g; y = np.array([float(x) / reps for x in w[3:3 + pl]])
        if fake is not None: y = R.binomial(reps, sig(f[4] + fake * (f[6] - f[4])), pl) / reps
        X.append([q, f[0], f[1], (f[2] > 0) + (f[3] > 0), (f[2] == 2) + (f[3] == 2), y.mean(), (y * (1 - y)).sum() / max(1, reps - 1) / pl ** 2, *f[4:]]); n += 1
    print(f'{t}: {n} positions with both files')
X = np.array(X, float); Q, turn, rep, able, front, y, dice, L, both, Lf, Le = X[:, :11].T; F = X[:, 11:]
e = (sig(L) - y) ** 2 - dice; print(f'r8 on all: typical error {100 * np.sqrt(max(0, e.mean())):.2f} points; its squared error x 10,000: {1e4 * e.mean():.1f}')
print(f'both seats: squared error {1e4 * (((sig(both) - y) ** 2 - dice).mean() - e.mean()):+.4f}')
T = np.digitize(turn, [2, 3, 4, 6]); cell = (Q * 100 + T * 10 + rep).astype(int)
def excess(ix, hi, lo):
    c, k, v = cell[ix], able[ix], e[ix]; m = 1000; h = k == hi; l = k == lo
    nh, nl = np.bincount(c[h], minlength=m), np.bincount(c[l], minlength=m); ok = (nh > 0) & (nl > 0); W = np.where(ok, nh * nl / np.maximum(nh + nl, 1), 0)
    A, B = np.bincount(c[h], v[h], m) / np.maximum(nh, 1), np.bincount(c[l], v[l], m) / np.maximum(nl, 1); return (W * A).sum() / W.sum(), (W * B).sum() / W.sum()
def line(name, sel, hi, lo):
    i = np.flatnonzero(sel); A, B = excess(i, hi, lo); z = []
    for _ in range(2000): p, q = excess(i[R.integers(0, len(i), len(i))], hi, lo); z.append(p / q - 1)
    u, v = np.percentile(z, [2.5, 97.5]); print(f'(a) {name}: {hi} able {1e4 * A:.1f}, {lo} able {1e4 * B:.1f}: {100 * (A / B - 1):+.1f}% [{100 * u:+.1f}, {100 * v:+.1f}]')
al = np.ones(len(e), bool); print('positions by sides still able to evolve (0, 1, 2), rows turn 1, 2, 3, 4-5, 6+:', [[int(((T == t) & (able == k)).sum()) for k in range(3)] for t in range(5)])
line('ALL, decides', al, 2, 0); line('one side against none', al, 1, 0)
for q, s in enumerate(a): line('only ' + s.split(',')[0].split('/')[-1], Q == q, 2, 0)
line('turn 1', T == 0, 2, 0); line('turn 2 and later', T > 0, 2, 0)
# how hard the board is: r8's own p(1-p), so that "able" isn't only another word for "still open"
h = sig(L) * (1 - sig(L)); D = np.column_stack([np.eye(3)[np.zeros(len(e), int)][:, :1], h, h * h, able == 1, able == 2] + [cell == c for c in np.unique(cell)[1:]]).astype(float)
co = lambda i: np.linalg.lstsq(D[i], e[i], rcond=None)[0][4] / e[i][able[i] == 0].mean(); z = [co(R.integers(0, len(e), len(e))) for _ in range(500)]
print(f'(a) with the closeness of the game held equal too, information only: two able cost {100 * co(np.arange(len(e))):+.1f}% of the error with none [{100 * np.percentile(z, 2.5):+.1f}, {100 * np.percentile(z, 97.5):+.1f}]')
def fit(Z, y):
    w = np.zeros(Z.shape[1])
    for _ in range(30): p = sig(Z @ w); w += np.linalg.solve((Z * (p * (1 - p))[:, None]).T @ Z + 1e-3 * np.eye(len(w)), Z.T @ (y - p) - 1e-3 * w)
    return w
i = np.flatnonzero((Q == Q.max()) & (able > 0)); fold = R.permutation(len(i)) % 10; Y = y[i]
sets = {'r8 stretched': [L], 'r8 told the evolved facts': [L, Lf - L], 'r8 shown the evolved board': [L, Le - L], 'ALL SEVEN, decides': [L, Lf - L, Le - L, *F.T]}; P = {}
for k, v in sets.items():
    Z = np.column_stack(v)[i]; p = np.zeros(len(i))
    for f in range(10): p[fold == f] = sig(Z[fold == f] @ fit(Z[fold != f], Y[fold != f]))
    P[k] = p; print(f'    weights, {k}: {np.round(fit(Z, Y), 3).tolist()}')
P['r8 told, no fit'] = sig(Lf[i]); P['r8 shown, no fit'] = sig(Le[i]); b0 = (P['r8 stretched'] - Y) ** 2 - dice[i]; J = R.integers(0, len(i), (2000, len(i)))
print(f'(c) {len(i)} positions; r8 as it is {1e4 * e[i].mean():.1f}, stretched {1e4 * b0.mean():.1f}')
for k, p in P.items():
    if k == 'r8 stretched': continue
    d = b0 - ((p - Y) ** 2 - dice[i]); z = d[J].mean(1) / b0[J].mean(1); print(f'(c) {k}: squared error lower by {100 * d.mean() / b0.mean():+.1f}% [{100 * np.percentile(z, 2.5):+.1f}, {100 * np.percentile(z, 97.5):+.1f}]')
