"""preview_room.py MATRICES NETS PAIRINGS DRAWS SEED: how many points a better picture of the preview board could be worth, by calculation. The network's 90 x 90 win chances (`pvmat`) are taken as what a
player starts from; the truth is drawn around them with the errors Salamence measured (`preview::KERN`: how a 40-step search differs from the network, what of it is shared between plans, and one search's noise).
Players then prepare as Salamence does: searches where both sides' mixes put weight, what they say spread to related plans (`learn`), the game solved, the likeliest plan taken. Every kind meets every other on the
same truth from both seats. `sN`: N searches; `eF:sN`: starts from a board whose errors are F times as large; `true`: knows the truth."""
import sys, numpy as np
from itertools import combinations
from concurrent.futures import ProcessPoolExecutor
V = np.array([0.016, 0.017, 0.018, 0.049, 0.022, 0.022, 0.030, 0.031]) ** 2
O = [(a, b, c, d) for a, b in combinations(range(6), 2) for c, d in combinations(range(6), 2) if not {a, b} & {c, d}]; K = len(O)
F = np.array([[len(set(x) & set(y)) / 2 - 1 for y in O] for x in O]); L = np.array([[len(set(x[:2]) & set(y[:2])) / 2 for y in O] for x in O])
def root(A): w, U = np.linalg.eigh(A); return U * np.sqrt(np.clip(w, 0, None))
RF, RL, RQ = root(F), root(L), root(L * L)
def error(r):
    n = lambda: r.standard_normal((K, K)); one = lambda: r.standard_normal(K)
    return (np.sqrt(V[0]) * r.standard_normal() + np.sqrt(V[1]) * ((RF @ one())[:, None] + (RF @ one())[None]) + np.sqrt(V[2]) * ((RL @ one())[:, None] + (RL @ one())[None])
            + np.sqrt(V[3]) * RQ @ n() @ RQ.T + np.sqrt(V[4]) * (RF @ n() @ RL.T + RL @ n() @ RF.T) + np.sqrt(V[5]) * RF @ n() @ RF.T + np.sqrt(V[6]) * n())
def solve(m, its, reg=None):
    """regret matching plus, both sides, the mean mix weighted towards the end"""
    ra, rb = reg if reg else (np.zeros(K), np.zeros(K)); a, b = np.zeros(K), np.zeros(K); u = np.full(K, 1 / K)
    for t in range(its):
        p = ra / ra.sum() if ra.sum() > 0 else u; q = rb / rb.sum() if rb.sum() > 0 else u
        x = m @ q; y = -(p @ m); ra = np.maximum(ra + x - p @ x, 0); rb = np.maximum(rb + y - q @ y, 0); a += (t + 1) * p; b += (t + 1) * q
    return a / a.sum(), b / b.sum(), (ra * .5, rb * .5)
def near(m, p, q): x = m @ q; y = -(p @ m); return np.clip(1 + (x - p @ x) / .05, 0, 1) * .1, np.clip(1 + (y - q @ y) / .05, 0, 1) * .1
def prepare(raw, truth, searches, scale, r):
    """the mixes after `searches` searches, starting from `raw`, whose errors are `scale` times the usual"""
    v = V * scale ** 2; v[7] = V[7]; m = raw; p, q, reg = solve(m, 600); done = np.zeros((K, K)); tot = np.zeros((K, K))
    for s in range(1, searches + 1):
        e = r.integers(4); ap, aq = p, q
        if e < 2: np_, nq = near(m, p, q)
        if e == 0: ap = .3 * p + .7 * np_
        if e == 1: aq = .3 * q + .7 * nq
        c = np.argmax(np.outer(ap, aq) / (1 + 4 * done)); i, j = divmod(c, K); done[i, j] += 1; tot[i, j] += truth[i, j] + np.sqrt(V[7]) * r.standard_normal()
        if s % 4 == 0 or s == searches:
            I, J = np.nonzero(done); n = done[I, J]; d = tot[I, J] / n - raw[I, J]
            fi, li, fj, lj = F[:, I], L[:, I], F[:, J], L[:, J]
            C = (v[0] + v[1] * (F[np.ix_(I, I)] + F[np.ix_(J, J)]) + v[2] * (L[np.ix_(I, I)] + L[np.ix_(J, J)]) + v[3] * (L[np.ix_(I, I)] * L[np.ix_(J, J)]) ** 2
                 + v[4] * (F[np.ix_(I, I)] * L[np.ix_(J, J)] + L[np.ix_(I, I)] * F[np.ix_(J, J)]) + v[5] * F[np.ix_(I, I)] * F[np.ix_(J, J)] + np.diag(v[6] + v[7] / n))
            w = np.linalg.solve(C, d)
            D = v[0] * w.sum() + v[1] * ((fi @ w)[:, None] + (fj @ w)[None]) + v[2] * ((li @ w)[:, None] + (lj @ w)[None]) + v[3] * (li ** 2 * w) @ (lj ** 2).T + v[4] * ((fi * w) @ lj.T + (li * w) @ fj.T) + v[5] * (fi * w) @ fj.T
            np.add.at(D, (I, J), v[6] * w); m = np.clip(raw + D, 0, 1); p, q, reg = solve(m, 200 if s < searches else 600, reg)
    return p, q
def job(a):
    M, kinds, seed = a; r = np.random.default_rng(seed); T = np.clip(M + error(r), .01, .99); E = T - M; out = []
    for k in kinds:
        pre = [x for x in k.split(':')]; sc = 1.0; n = 0
        for x in pre:
            if x[0] == 'e': sc = float(x[1:])
            if x[0] == 's': n = int(x[1:])
        if k == 'true': p, q, _ = solve(T, 2000)
        else: raw = M if sc == 1 else np.clip(T - sc * E, 0, 1); p, q = prepare(raw, T, n, sc, r)
        out.append((int(np.argmax(p)), int(np.argmax(q)), p, q))
    n = len(kinds); W = np.zeros((n, n)); X = np.zeros(n)
    for x in range(n):
        for y in range(n): W[x, y] = (T[out[x][0], out[y][1]] + 1 - T[out[y][0], out[x][1]]) / 2      # the likeliest plan of each, both seats
        X[x] = (T[out[x][0]].min() + 1 - T[:, out[x][1]].max()) / 2
    return W, X
if __name__ == '__main__':
    path, nets, pairs, draws, seed = sys.argv[1], *map(int, sys.argv[2:6]); kinds = sys.argv[6].split(',')
    M = np.fromfile(path, '<f4').reshape(-1, nets, K, K)[:pairs, 0].astype(float)
    with ProcessPoolExecutor(4) as ex: R = list(ex.map(job, [(M[i], kinds, seed + 1000 * i + d) for i in range(pairs) for d in range(draws)], chunksize=4))
    W = np.array([x[0] for x in R]).reshape(pairs, draws, len(kinds), len(kinds)).mean(1); se = W.std(0, ddof=1) / np.sqrt(pairs)
    print('points of the row over 50 against the column (95%)'); print(' ' * 12 + ''.join(f'{k:>14}' for k in kinds))
    for i, k in enumerate(kinds): print(f'{k:>12}' + ''.join(f'{100 * W.mean(0)[i, j] - 50:+7.1f} ± {196 * se[i, j]:.1f}' for j in range(len(kinds))))
