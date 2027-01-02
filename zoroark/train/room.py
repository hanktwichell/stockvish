"""How much could better judgement of choices bring? Reads `room` lines. room.py TIMES FILE..., or room.py check TIMES FILE...
For a choice j beside the player's first: its true shortfall is what the player's own figures say of it (a fit) plus an error. The two halves of the games share that error and nothing else,
so the mean product of their remainders is its variance, luck taken out. From that: what a player with the same choices and no error would gain a choice. Ranges: whole games drawn anew."""
import sys, numpy as np
a = sys.argv[1:]; check = a[0] == 'check'; a = a[check:]; T = int(a[0]); R = []
for p in a[1:]:
    for l in open(p):
        v = l.split(); k = int(v[2]); R.append(((p, v[0]), np.array([float(x) for x in v[3:3 + 4 * k]]).reshape(k, 4)))
if check:
    d = np.array([(r[0, 2:].sum() - r[1, 2:].sum()) / 2 / T for _, r in R]) * 100; print(f'{len(d)} positions: rebuilt {100 * np.mean([r[0, 2:].sum() for _, r in R]) / 2 / T:.1f}%, the game itself {100 * np.mean([r[1, 2:].sum() for _, r in R]) / 2 / T:.1f}%, difference {d.mean():+.2f} +-{1.96 * d.std() / len(d) ** .5:.2f}'); sys.exit()
ids = {}; G = [ids.setdefault(g, len(ids)) for g, _ in R]; rows = []; at = []
for i, (_, r) in enumerate(R):
    for j in range(1, len(r)): rows.append((G[i], i, 1, r[0, 1] - r[j, 1], r[0, 0] - r[j, 0], (r[0, 2] - r[j, 2]) / T, (r[0, 3] - r[j, 3]) / T))
X = np.array(rows); g = X[:, 0].astype(int); at = X[:, 1].astype(int); F = X[:, 2:5]; A, B = X[:, 5], X[:, 6]; rng = np.random.default_rng(1); eps = rng.standard_normal((len(R), 1 + 2, 400)) ; num = np.zeros(len(X), int)
for i in range(1, len(X)): num[i] = num[i - 1] + 1 if at[i] == at[i - 1] else 0
def read(w):
    """w: weight of each game"""
    u = w[g]; W = F * u[:, None]; c = np.linalg.lstsq(W.T @ F, W.T @ ((A + B) / 2), rcond=None)[0]; m = F @ c; e2 = (u * (A - m) * (B - m)).sum() / u.sum(); e = max(e2, 0) ** .5
    th = m[:, None] + e / 2 ** .5 * (eps[at, 0] - eps[at, 1 + num]); gain = np.zeros((len(R), 400)); np.maximum.at(gain, at, -th); uu = w[np.array(G)]
    pick = np.zeros(len(R))  # what is had without any model: the best by one half where it beats the fit by enough, judged by the other
    k = max(e2, 0) / max((u * ((A - m) ** 2 + (B - m) ** 2)).sum() / 2 / u.sum(), 1e-9)  # what the games weigh: the error's share of all they stray from the fit
    for a_, b_ in ((A, B), (B, A)):
        s = k * a_ + (1 - k) * m; best = np.zeros(len(R)); np.minimum.at(best, at, s)
        for i in np.where((s < 0) & (s == best[at]))[0]: pick[at[i]] -= b_[i] / 2
    return np.array([c[0] * 100, c[1], c[2] * 100, e2 * 1e4, (uu * gain.mean(1)).sum() / uu.sum() * 100, (uu * pick).sum() / uu.sum() * 100, (u * (A + B) / 2).sum() / u.sum() * 100, k])
n = len(ids); o = read(np.ones(n)); S = np.array([read(np.bincount(rng.integers(0, n, n), minlength=n).astype(float)) for _ in range(300)]); lo, hi = np.percentile(S, [2.5, 97.5], 0)
print(f'{len(R)} choices of {n} games, {len(X)} other choices played out, {2 * T} games each')
for k, t in enumerate(['fit: always', 'fit: a point of its figure', 'fit: all of the share', "variance of its error about a choice, points squared", 'GAIN a choice with no error, points', 'had by choosing with half of the games (no model)', 'first choice over the others, points', 'weight of the games']): print(f'{t:52s} {o[k]:+8.3f}  [{lo[k]:+.3f}, {hi[k]:+.3f}]')

open(a[1] + '.fit', 'w').write(f'{o[7]:.4f},{o[0] / 100:.5f},{o[1]:.5f},{o[2] / 100:.5f}')
sys.exit(int(lo[5] <= 0))
