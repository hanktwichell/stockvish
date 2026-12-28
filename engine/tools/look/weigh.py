#!/usr/bin/env python3
"""Which way of valuing a plan at team preview knows best who wins real games between the same two teams?

  OMP_NUM_THREADS=1 python3 -I weigh.py DIR A.tsv B.tsv ... [--from DATE] [--boot 2000]

DIR: `games.py`'s folder. A, B...: `lookcheck`'s tables of those games (made with other settings of the race: turns, player, $VGC_HUMAN, $VGC_EVAL_WEIGHTS, $VGC_POLICY_MIX); column 2
is used, `B.tsv:3` takes another. With DIR/late.tsv (`train.py`'s test) each is also judged beside the trained network, on those games. Every row is compared with A by drawing matchups anew."""
import argparse, os
import numpy as np

ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('tables', nargs='+'); ap.add_argument('--from', dest='start', default=''); ap.add_argument('--boot', type=int, default=2000); A = ap.parse_args()
g = {f[0]: f for f in (l.rstrip('\n').split('\t') for l in open(os.path.join(A.dir, 'games.tsv')))}
logit = lambda p: np.log(p / (1 - p)); V = []
for t in A.tables:
    f, _, c = t.partition(':'); V.append({r[0]: logit(np.clip(float(r[int(c or 2) - 1]), .02, .98)) for r in (l.rstrip('\n').split('\t') for l in open(f))})
late = os.path.join(A.dir, 'late.tsv'); late = {r[0]: float(r[1]) for r in (l.split('\t') for l in open(late))} if os.path.exists(late) else None


def judge(title, extra):
    ids = [k for k in g if g[k][7] >= A.start and all(k in v for v in V) and (extra is None or k in extra)]
    _, m = np.unique([g[k][1] + '|' + g[k][2] for k in ids], return_inverse=True); n = np.bincount(m); inner = lambda a: a - (np.bincount(m, a) / n)[m]
    y = inner(np.array([float(g[k][6]) for k in ids])); X = [np.column_stack([inner(np.array([v[k] for k in ids]))] + ([] if extra is None else [inner(np.array([extra[k] for k in ids]))])) for v in V]
    add = lambda a: np.stack([np.bincount(m, a[:, i], len(n)) for i in range(a.shape[1])], 1)   # sums by matchup: all that least squares needs
    S = [(add(np.einsum('ni,nj->nij', x, x).reshape(len(x), -1)), add(x * y[:, None])) for x in X]; Y = np.bincount(m, y * y)
    def share(w):
        o = []
        for a, b in S: k = b.shape[1]; H, h = (w @ a).reshape(k, k), w @ b; o.append(100 * h @ np.linalg.solve(H, h) / (w @ Y))
        return np.array(o)
    one = np.ones(len(n)); base = share(one); rng = np.random.default_rng(1); B = np.array([share(rng.multinomial(len(n), one / len(n)).astype(float)) for _ in range(A.boot)]); d = B - B[:, :1]
    print(f'{title}: {len(ids)} games, {len(n)} matchups; share of who won explained')
    for i, t in enumerate(A.tables):
        a, b = S[i]; k = b.shape[1]; w = np.linalg.solve(a.sum(0).reshape(k, k), b.sum(0)); lo, hi = np.percentile(d[:, i], [2.5, 97.5])
        print(f'  {t:28} {base[i]:.2f}%' + ('' if i == 0 else f'  against the first {base[i] - base[0]:+.2f} [{lo:+.2f}, {hi:+.2f}]') + '   points of win chance a unit ' + ', '.join(f'{100 * x:.1f}' for x in w))


judge('alone', None)
if late: judge('beside the trained network', late)
