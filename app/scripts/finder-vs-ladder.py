# Reads finder-vs-ladder.ts's table: does each estimate predict who won, beyond the ratings?
# "coef" is the log-odds of us winning per standard deviation of the estimate, in a logistic regression with
# the controls named; the range is 95% from resampling opposing teams (they repeat, so games aren't independent).
import json, sys
import numpy as np
rows = json.load(open(sys.argv[1]))
rng = np.random.default_rng(1)
win = np.array([r['win'] for r in rows], float)
opp = np.array([','.join(r['opp']) for r in rows]); ours = np.array([r['team'] for r in rows]); arm = np.array([f"{r['v']}/{r['arm']}" for r in rows])
diff = np.array([(r['r'] - r['or']) / 400 for r in rows])
z = lambda x: (x - x.mean()) / x.std()
dummies = lambda a, least=1: np.column_stack([(a == u).astype(float) for u in np.unique(a) if (a == u).sum() >= least])
def fit(X, y, w, l2=1e-2, pen=None):
    b = np.zeros(X.shape[1]); P = np.full(X.shape[1], l2) if pen is None else pen
    for _ in range(12):
        p = 1 / (1 + np.exp(-np.clip(X @ b, -30, 30))); g = X.T @ (w * (y - p)) - P * b
        H = (X * (w * p * (1 - p))[:, None]).T @ X + np.diag(P); s = np.linalg.solve(H, g); b += s
        if abs(s).max() < 1e-6: break
    return b
teams, inv = np.unique(opp, return_inverse=True)
print(len(rows), 'games,', len(teams), 'opposing teams,', len(np.unique(ours)), 'of ours; we win', round(100 * win.mean(), 1), '%')
def report(name, x, controls, pens=None, reps=100):
    X = np.column_stack([z(x)] + controls); pen = np.concatenate([[1e-2]] + [np.full(c.shape[1] if c.ndim > 1 else 1, p) for c, p in zip(controls, pens or [1e-2] * len(controls))])
    b = fit(X, win, np.ones(len(win)), pen=pen)[0]
    bs = [fit(X, win, np.bincount(rng.integers(0, len(teams), len(teams)), minlength=len(teams))[inv].astype(float), pen=pen)[0] for _ in range(reps)]
    lo, hi = np.percentile(bs, [2.5, 97.5]); print(f'  {name:<10} {b:+.3f}  [{lo:+.3f}, {hi:+.3f}]{"  *" if lo > 0 or hi < 0 else ""}')
est = {k: np.array([r[k] for r in rows], float) for k in ('heur', 'fit', 'sim', 'usage', 'lift') if rows[0].get(k) is not None}
if 'sim' in est: est['sim+heur'] = z(est['sim']) + z(est['heur'])
O, A = dummies(ours), dummies(arm)
one = np.ones((len(win), 1))
print('all games; controls: our team, engine version'); [report(k, v, [O, A]) for k, v in est.items()]
print('... and the rating difference'); [report(k, v, [O, A, diff[:, None]]) for k, v in est.items()]
# Within one opposing team: linear, with everything else projected out once, so it's quick.
print('same opposing team, different teams of ours (points of win rate per standard deviation)')
C = np.column_stack([O, A, diff[:, None], dummies(opp)]); Q, R = np.linalg.qr(C + 1e-9 * rng.standard_normal(C.shape)); res = lambda v: v - Q @ (Q.T @ v)
y = res(win)
for k, v in est.items():
    if k in ('usage', 'lift'): continue
    x = res(z(v)); a, b = np.bincount(inv, x * y), np.bincount(inv, x * x)
    bs = [a[i].sum() / b[i].sum() for i in (rng.integers(0, len(teams), len(teams)) for _ in range(2000))]
    lo, hi = np.percentile(bs, [2.5, 97.5]); print(f'  {k:<10} {100 * a.sum() / b.sum():+.1f}  [{100 * lo:+.1f}, {100 * hi:+.1f}]{"  *" if lo > 0 or hi < 0 else ""}')
