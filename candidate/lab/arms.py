"""arms.py FILE: reads `bin/arms.rs`. Points are 100 x win chance, 95% intervals from redrawing turns.
1. what the 2nd to 5th move cost against the first. 2. the room: how much better the best of the five is than the first. The best is chosen on four of the eight replies and measured on the other four (both ways), so neither the dice nor the
replies we happened to see flatter it; that is what 32 games can find. With perfect knowledge it would be more: a normal model, whose spread comes from the two halves' agreement, says how much. 3. a learned last step from twelve
features, fitted on other turns (ten folds). 4. kinds of turns on which the second move may be free."""
import sys, numpy as np
rng = np.random.default_rng(1); NB = 2000; T = []
class E: pass
for l in open(sys.argv[1]):
    w = l.split()
    if w[-1] != '.': continue
    e = E(); e.turn, e.v, e.legal, e.kinds, e.left = int(w[2]), float(w[3]), int(w[4]), int(w[5]), int(w[6]) + int(w[7]); a = w[8:-1]; e.name = a[0::5]; e.mix, e.each, e.prior = [np.array(a[i::5], float) for i in (1, 2, 3)]
    e.R = np.array([[{'1': 1.0, '0': 0.0, '5': .5}[c] for c in r] for r in a[4::5]]).reshape(-1, 8, 8)
    if len(e.name) > 1: T.append(e)
def ci(v):
    v = np.asarray(v, float); b = v[rng.integers(0, len(v), (NB, len(v)))].mean(1); return v.mean(), *np.percentile(b, [2.5, 97.5])
pt = lambda x: f'{100 * x[0]:+.2f} [{100 * x[1]:+.2f}, {100 * x[2]:+.2f}]'
print(f'{len(T)} turns; the first move has {100 * np.mean([e.mix[0] for e in T]):.0f}% of the share, the second {100 * np.mean([e.mix[1] for e in T]):.0f}%; eight replies are {np.mean([e.kinds for e in T]):.1f} different ones')
for k in range(1, 5): print(f'move {k + 1} against the first:', pt(ci([e.R[k].mean() - e.R[0].mean() for e in T if len(e.name) > k])), f'(the search says {100 * np.mean([e.each[k] - e.each[0] for e in T if len(e.name) > k]):+.2f})')
A, B = [0, 1, 4, 5], [2, 3, 6, 7]
def found(e):
    a, b = e.R[:, A].mean((1, 2)), e.R[:, B].mean((1, 2)); return ((b[a.argmax()] - b[0]) + (a[b.argmax()] - a[0])) / 2
print('THE ROOM, best move found by 32 games, measured by 32 others:', pt(ci([found(e) for e in T])))
# spread of the true differences to the first move, beyond what the search says: covariance of the two halves
def spread(S):
    x = np.concatenate([(e.R[1:, A].mean((1, 2)) - e.R[0, A].mean()) - (e.each[1:] - e.each[0]) for e in S]); y = np.concatenate([(e.R[1:, B].mean((1, 2)) - e.R[0, B].mean()) - (e.each[1:] - e.each[0]) for e in S]); return x.mean(), np.mean((x - x.mean()) * (y - y.mean()))
z = rng.standard_normal((400, 5))
def room(S):
    m, s2 = spread(S); s = np.sqrt(max(s2, 0) / 2); g = [np.maximum(0, (e.each[1:] - e.each[0] + m + s * (z[:, 1:len(e.name)] - z[:, :1]))).max(1).mean() for e in S]; return np.mean(g), np.sqrt(max(s2, 0))
m = room(T); b = np.array([room([T[i] for i in rng.integers(0, len(T), len(T))]) for _ in range(200)])
print('  with perfect knowledge (model):', pt((m[0], *np.percentile(b[:, 0], [2.5, 97.5]))), '; true differences spread by', pt((m[1], *np.percentile(b[:, 1], [2.5, 97.5]))), 'around what the search says')
for t, f in (('turn 1', lambda e: e.turn <= 1), ('later, 6 or more left', lambda e: e.turn > 1 and e.left > 5), ('later, 5 or fewer left', lambda e: e.turn > 1 and e.left <= 5)):
    S = [e for e in T if f(e)]; print(f'  {t} ({len(S)}): found', pt(ci([found(e) for e in S])), '; second move', pt(ci([e.R[1].mean() - e.R[0].mean() for e in S])))
def feats(e, k):
    n = e.name[k]; p = [x for x in n.split('/')]; lg = lambda x: np.log(x + .01); pr = sum(x[0] == 'p' for x in p); sw = sum(x[0] == 'w' for x in p); at = [x[2] for x in p if x[0] == 'a']
    return np.array([lg(e.mix[k]), 100 * e.each[k], lg(e.prior[k]), pr, sw, sum(x[0] == 'n' for x in p), sum(x[0] == 's' for x in p), 'M' in n, len(at) == 2 and at[0] == at[1], pr * (e.turn <= 1), pr * (e.v - .5), sw * (e.v - .5)], float)
FN = ['share', 'win chance', 'first guess', 'Protects', 'switches', 'moves without damage', 'moves that hit both', 'Mega Evolves', 'both at one target', 'Protects on turn 1', 'Protects when ahead', 'switches when ahead']
X = [np.array([feats(e, k) - feats(e, 0) for k in range(1, len(e.name))]) for e in T]; Y = [e.R[1:].mean((1, 2)) - e.R[0].mean() for e in T]; sd = np.concatenate(X).std(0) + 1e-9
def fit(ix, lam=30.0): x = np.concatenate([X[i] for i in ix]) / sd; y = np.concatenate([Y[i] for i in ix]); return np.linalg.solve(x.T @ x + lam * np.eye(12), x.T @ y)
fold = np.arange(len(T)) % 10; gain = np.zeros(len(T)); ch = 0
for f in range(10):
    w = fit(np.flatnonzero(fold != f))
    for i in np.flatnonzero(fold == f):
        q = X[i] / sd @ w; k = q.argmax()
        if q[k] > 0: gain[i] = Y[i][k]; ch += 1
print(f'A LEARNED LAST STEP: plays another move on {100 * ch / len(T):.0f}% of the turns, gains a turn', pt(ci(gain)))
w = fit(range(len(T))); bw = np.array([fit(rng.integers(0, len(T), len(T))) for _ in range(300)]); print('  weights, points for one standard deviation:', '; '.join(f'{n} {100 * a:+.2f} ± {196 * s:.2f}' for n, a, s in zip(FN, w, bw.std(0))))
g = lambda e, k: any(x[0] == 'p' for x in e.name[k].split('/')); print('IS THE SECOND MOVE FREE? (its cost, on that kind of turn)')
for t, f in (('its share is at least half of the first', lambda e: e.mix[1] >= e.mix[0] / 2), ('the first has under 60%', lambda e: e.mix[0] < .6), ('the first protects', lambda e: g(e, 0)), ('the second protects', lambda e: g(e, 1)), ('only one of them protects', lambda e: g(e, 0) != g(e, 1)),
             ('the search sees under half a point between them', lambda e: abs(e.each[0] - e.each[1]) < .005), ('turn 1', lambda e: e.turn <= 1), ('5 or fewer left', lambda e: e.left <= 5)):
    S = [e for e in T if f(e)]; print(f'  {t}: {100 * len(S) / len(T):.0f}% of turns,', pt(ci([e.R[1].mean() - e.R[0].mean() for e in S])) if len(S) > 9 else '-')
