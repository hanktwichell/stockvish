"""tell.py FILE...: reads bin/tell.rs by the rule in LOG.md ("Can we tell an engine in time?"). SPEC 0 Metagross's search, 1 Salamence's search with c64, 2 the copy of ladder players drawing, 3 c64's first guess drawn, 4 the copy playing its likeliest move.
Log odds "engine that answers can be staked on" against "somebody else" grow turn by turn by a logistic score of the turn's five numbers (E M P S and whether it was the likeliest). Fitted on the even games of 0 (engine) and 2 (not); the bar for leaning is chosen there too: the lowest at which at most 2% of the turns of 2 are leaned on.
Read on the odd games of all five; 1, 3 and 4 were never fitted. A turn is leaned on by what the turns before it showed. `known K`: the odds carried on over K games of the same opponent before."""
import sys, collections, numpy as np
R = collections.defaultdict(lambda: collections.defaultdict(list))
for f in sys.argv[1:]:
    for l in open(f): x = l.split(); assert len(x) == 10, l; R[int(x[0])][int(x[1])].append([int(x[2])] + [float(v) for v in x[5:10]] + [float(x[3])])
X = lambda t: np.column_stack([t[:, 1:6], np.ones(len(t))]); G = {k: {g: np.array(sorted(v)) for g, v in d.items()} for k, d in R.items()}
for k in G: assert all((t[:, 0] == np.arange(len(t))).all() for t in G[k].values()), k
A = np.concatenate([X(G[0][g]) for g in G[0] if g % 2 == 0]); B = np.concatenate([X(G[2][g]) for g in G[2] if g % 2 == 0]); Z = np.concatenate([A, B]); y = np.r_[np.ones(len(A)), np.zeros(len(B))]; s = np.r_[np.full(len(A), .5 / len(A)), np.full(len(B), .5 / len(B))]; w = np.zeros(6)
for _ in range(50): p = 1 / (1 + np.exp(-Z @ w)); w -= np.linalg.solve((Z * (s * p * (1 - p))[:, None]).T @ Z + 1e-6 * np.eye(6), Z.T @ (s * (p - y)) + 1e-6 * w)
def odds(t, start=0.0): return start + np.r_[0, np.cumsum(X(t) @ w)[:-1]]
even = np.sort(np.concatenate([odds(G[2][g]) for g in G[2] if g % 2 == 0]))[::-1]; bar = max(1e-9, even[int(.02 * len(even))] + 1e-9); print('weights', np.round(w, 3), f'bar {bar:.2f} (log odds)'); name = ['Metagross search', 'Salamence search', 'copy of people, draws', 'c64 guess, draws', 'copy of people, likeliest']; RNG = np.random.default_rng(1); res = {}
for K in (0, 1, 3):
    print(f'known {K} games before:')
    for k in sorted(G):
        gs = [g for g in sorted(G[k]) if g % 2]; v = []
        for i, g in enumerate(gs): st = sum((X(G[k][h]) @ w).sum() for h in (gs[(i + j) % len(gs)] for j in range(1, K + 1))); o = odds(G[k][g], st); v.append([(o > bar).sum(), len(o), (o > bar)[:4].sum(), min(4, len(o))])
        v = np.array(v, float); z = [(q := v[RNG.integers(0, len(v), len(v))].sum(0))[0] / q[1] for _ in range(1000)]; m = v.sum(0); lo, hi = np.percentile(z, [2.5, 97.5]); res[K, k] = m[0] / m[1]
        print(f'  {name[k]}: {len(gs)} games, leaned on in {100 * m[0] / m[1]:.0f}% [{100 * lo:.0f}, {100 * hi:.0f}] of the turns, {100 * m[2] / m[3]:.0f}% of the first four; likeliest move {100 * np.concatenate([G[k][g][:, 5] for g in gs]).mean():.0f}%')
e, p, q = min(res[3, 0], res[3, 1]), max(res[K, 2] for K in (0, 1, 3)), max(res[K, 3] for K in (0, 1, 3)); print(f'after three games engines are leaned on in at least {100 * e:.0f}% of turns (needs 75), the copy of people never in more than {100 * p:.0f}% (allowed 3), c64\'s drawn guess in {100 * q:.0f}% (allowed 10) ->', 'GOES ON' if e >= .75 and p <= .03 and q <= .1 else 'DROPPED')
