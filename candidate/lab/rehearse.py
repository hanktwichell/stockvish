"""rehearse.py FILE... [--games 24] [--first 1 --last 600]: reads bin/rehearse.rs by the rule in LOG.md ("Rehearsing our plans at preview"). For every pairing with two plans or more: a plan's score = a * logit(WIDE's look) + b * logit(share won in the first DECIDE quick games with drawn moves, what fits into a preview), a and b >= 0 fitted by least squares
to the true results inside pairings, on nine tenths of the pairings; in the last tenth the plan with the best score replaces today's (place 0). Gain in points a game over ALL pairings (one plan: 0). 95% intervals from redrawn pairings and from redrawn teams of either side (1,000 redraws), the widest decides. Refuses missing or double pairings."""
import sys, collections
import numpy as np
a = sys.argv[1:]; opt = lambda k, d: int(a[a.index(k) + 1]) if k in a else d; G, F, L = opt('--games', 24), opt('--first', 1), opt('--last', 600); files = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or not a[i - 1].startswith('--'))]; P = collections.defaultdict(list)
for f in files:
    here = collections.defaultdict(list)
    for l in open(f): x = l.split(); assert len(x) == 15, l; here[int(x[0])].append(x)
    for k, v in here.items(): assert k not in P, f'pairing {k} twice'; assert [int(x[3]) for x in v] == list(range(len(v))), k; P[k] = v
assert sorted(P) == list(range(F, L + 1)), f'{len(P)} pairings'; K = sorted(P); lg = lambda p: np.log(np.clip(p, .01, .99) / (1 - np.clip(p, .01, .99)))
D = {k: np.array([[lg(float(x[6])), lg(float(x[7])), lg(float(x[8])), lg(float(x[9])), float(x[10]) / G, float(x[11]) / G, lg(float(x[13]))] for x in P[k]]) for k in K}; T = {k: (int(P[k][0][1]), int(P[k][0][2])) for k in K}; many = [k for k in K if len(D[k]) > 1]
def fit(ks, cols):
    X = np.concatenate([D[k][:, cols] - D[k][:, cols].mean(0) for k in ks]); y = np.concatenate([(t := D[k][:, 4:6].mean(1)) - t.mean() for k in ks]); w = np.linalg.lstsq(X, y, rcond=None)[0]
    while (w < 0).any(): keep = w > 0; w2 = np.zeros(len(w)); w2[keep] = np.linalg.lstsq(X[:, keep], y, rcond=None)[0] if keep.any() else 0; w = w2 if (w2 >= 0).all() else np.maximum(w2, 0)
    return w
def gains(cols):
    g = {k: np.zeros(3) for k in K}; other = 0
    for q in range(10):
        w = fit([k for k in many if k % 10 != q], cols)
        for k in many:
            if k % 10 == q: i = int(np.argmax(D[k][:, cols] @ w)) if w.any() else 0; t = np.column_stack([D[k][:, 4:6].mean(1), D[k][:, 4:6]]); g[k] = 100 * (t[i] - t[0]); other += i > 0
    return np.array([g[k] for k in K]), other
def ci(g):
    R = np.random.default_rng(1); n = len(g); e = [1.96 * np.std([g[R.integers(0, n, n)].mean() for _ in range(1000)])]
    for s in (0, 1):
        by = collections.defaultdict(list); [by[T[k][s]].append(x) for k, x in zip(K, g)]; v = [(sum(x), len(x)) for x in by.values()]; v = np.array(v); z = [(q := v[R.integers(0, len(v), len(v))].sum(0))[0] / q[1] for _ in range(1000)]; e.append(1.96 * np.std(z))
    return g.mean(), max(e)
C = np.concatenate([[(D[k][i] - D[k][j])[4:6] for i in range(len(D[k])) for j in range(i)] for k in many]); sh = (C[:, 0] * C[:, 1]).mean(); print(f'{len(K)} pairings, {len(many)} with two plans or more, {sum(len(D[k]) for k in many)} plans; two plans truly differ by {100 * max(sh, 0) ** .5:.1f} points (standard deviation, shared by both opponents)')
for name, c in (('RULE: wide and rehearsal, drawn moves, as many as fit', [0, 6]), ('described: the same with all 2,000', [0, 2]), ('described: rehearsal alone, drawn', [2]), ('described: wide and rehearsal, likeliest moves', [0, 3]), ('described: wide alone', [0]), ('described: wide and narrow', [0, 1])):
    g, o = gains(c); m, e = ci(g[:, 0]); print(f'{name}: {m:+.2f} ± {e:.2f} points a game, another plan in {o} of {len(K)} pairings, weights {np.round(fit(many, c), 3)}' + (f' -> {"GOES ON" if m >= 1 and m - e > 0 else "DROPPED"}' if name[0] == 'R' else ''))
    if name[0] == 'R': print('  apart: ' + ', '.join(f'{n} {ci(g[:, j])[0]:+.2f} ± {ci(g[:, j])[1]:.2f}' for j, n in ((1, 'v1.4 kind of preview'), (2, 'Metagross'))))
b = [100 * ((D[k][np.argmax(D[k][:, 4]), 5] - D[k][0, 5]) + (D[k][np.argmax(D[k][:, 5]), 4] - D[k][0, 4])) / 2 if len(D[k]) > 1 else 0.0 for k in K]; m, e = ci(np.array(b)); print(f'not reachable, the room: picking by {G} true games of one opponent, scored in the other\'s: {m:+.2f} ± {e:.2f}')
m, e = ci(gains([0, 6])[0][:, 0] - gains([0])[0][:, 0]); print(f'the corrected choice minus the look alone, paired by pairing: {m:+.2f} ± {e:.2f} -> the rehearsal {"has shown something" if m >= .5 else "is NOT SHOWN (needs +0.5), whatever the rule line says"}')
q = {k: int(P[k][0][14]) for k in K}; h = [k for k in K if q[k] >= 0]; m, e = ci(np.array([100 * (D[k][q[k], 4:6].mean() - D[k][0, 4:6].mean()) if q[k] >= 0 and len(D[k]) > 1 else 0.0 for k in K])); print(f'described: a preview of 3.8 s plays another plan in {sum(v != 0 for v in q.values())} pairings, in {len(K) - len(h)} one that is not in the list (counted 0): {m:+.2f} ± {e:.2f}')
