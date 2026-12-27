"""people.py DIR: the count for the rule "(b): do people keep what won?" (LOG.md, Dec 27). DIR/events.txt and DIR/fore.txt from `people_prep.py` and `bin/people.rs`. 95% intervals from redrawing players."""
import sys, collections, numpy as np
D = sys.argv[1]; rng = np.random.default_rng(1); B = 2000
F = {}; plans = None
for l in open(D + '/fore.txt'):
    w = l.split()
    if w[0] == 'plans': plans = [tuple(int(c) for c in x) for x in w[1:]]
    elif len(w) == 92: F[int(w[0])] = np.array(w[2:], float)
lead = np.array([frozenset(p[:2]) for p in plans], dtype=object); full = {(frozenset(p[:2]), frozenset(p[2:])): i for i, p in enumerate(plans)}
class E: pass
X = []
for n, l in enumerate(open(D + '/events.txt')):
    w = l.split(); e = E(); e.pop, e.set, e.k, e.who, e.rate = w[0], w[1], int(w[2]), w[3], int(w[4]); g = lambda a, b: (frozenset(map(int, a.split('+'))), frozenset(map(int, b.split('+'))) - frozenset(map(int, a.split('+'))))
    e.now = g(w[7], w[8]); e.old = [(*g(w[9 + 3 * i], w[10 + 3 * i]), int(w[11 + 3 * i])) for i in range(e.k)]; e.q = F[n] / F[n].sum(); e.won = e.old[-1][2]; e.ip = lambda z: full.get((z[0], z[1])); X.append(e)
    e.i, e.last = e.ip(e.now), e.ip(e.old[-1]); on = [frozenset(p[:2]) for p in plans]
    e.L = float(e.now[0] == e.old[-1][0]); e.pL = sum(e.q[i] for i in range(90) if on[i] == e.old[-1][0]); known = e.i is not None and e.last is not None
    e.F = float(e.i == e.last) if known else None; e.pF = e.q[e.last] if e.last is not None else None
    # unknown backs: could the two plans be the same at all?
    e.hi = e.F if known else float(e.L and len(e.now[1] | e.old[-1][1]) <= 2); e.lo = e.F if known else 0.0
def boot(L, f):
    """mean of f over previews, and with every player counting the same, both with intervals from redrawn players"""
    g = collections.defaultdict(list)
    for e in L: g[e.who].append(f(e))
    s = np.array([sum(v) for v in g.values()]); n = np.array([len(v) for v in g.values()]); m = s / n; ix = rng.integers(0, len(s), (B, len(s))); a = s[ix].sum(1) / n[ix].sum(1); b = m[ix].mean(1)
    return (s.sum() / n.sum(), *np.percentile(a, [2.5, 97.5])), (m.mean(), *np.percentile(b, [2.5, 97.5])), len(L), len(s)
def pc(x): return f'{100 * x[0]:.1f}% [{100 * x[1]:.1f}, {100 * x[2]:.1f}]'
def pt(x): return f'{x[0]:+.2f} [{x[1]:+.2f}, {x[2]:+.2f}]'
# one correction for sharpness, q^b, and the share w for "the same plan after a win", both fitted on the other players' previews
def fit(P):
    K = [e for e in P if e.i is not None]; Q = np.log(np.array([e.q for e in K]) + 1e-9); I = np.array([e.i for e in K]); fold = np.array([int(e.who, 16) % 5 for e in K]); bs = np.arange(.3, 2.01, .05); ll = []
    for b in bs: z = Q * b; z -= np.logaddexp.reduce(z, 1, keepdims=True); ll.append(z[np.arange(len(K)), I])
    ll = np.array(ll); W = np.arange(0, .91, .02); win = np.array([e.won == 1 and e.last is not None for e in K]); hit = np.array([float(e.i == e.last) if e.last is not None else 0 for e in K]); out = []
    for v in range(5):
        tr, te = fold != v, fold == v; bi = ll[:, tr].sum(1).argmax(); q = np.exp(ll[bi]); y = lambda w, m: np.log((1 - w) * q[m] + w * hit[m]); wi = max(range(len(W)), key=lambda i: y(W[i], tr & win).sum()); out.append((bs[bi], W[wi]))
        for n in np.flatnonzero(te):
            e = K[n]; e.b = bs[bi]; z = e.q ** e.b; e.c = z / z.sum(); e.pC = e.c[e.last] if e.last is not None else None; e.l0, e.l1 = np.log(e.q[e.i] + 1e-9), np.log(q[n]); e.l2 = np.log((1 - W[wi]) * q[n] + W[wi] * hit[n]) if win[n] else e.l1
    return out
for pop, name in (('P', 'PEOPLE AGAINST PEOPLE'), ('B', 'PEOPLE AGAINST OUR BOTS')):
    P = [e for e in X if e.pop == pop]
    if not P: continue
    print(f'\n{name}: {len(P)} previews, {len({e.set for e in P})} sets, {len({e.who for e in P})} players'); h = fit(P); print('correction for sharpness, share for "the same after a win", by fold:', ', '.join(f'{b:.2f}/{w:.2f}' for b, w in h))
    for t, L in (('AFTER A WIN', [e for e in P if e.won == 1]), ('AFTER A LOSS', [e for e in P if e.won == 0])):
        K = [e for e in L if e.F is not None]; print(t + ':')
        for z, M, f, q in (('same leads', L, lambda e: e.L, lambda e: e.pL), ('same full plan', K, lambda e: e.F, lambda e: e.pF)):
            a, b, n, m = boot(M, f); c, d, *_ = boot(M, q); x, y, *_ = boot(M, lambda e: f(e) - q(e)); print(f'  {z} ({n} previews, {m} players): {pc(a)}, v1.4 expects {100 * c[0]:.1f}%, difference {pc(x)}; every player the same: {pc(b)}, v1.4 {100 * d[0]:.1f}%, difference {pc(y)}')
        print(f'  full plan with unknown backs all changed / all kept: {pc(boot(L, lambda e: e.lo)[0])} / {pc(boot(L, lambda e: e.hi)[0])}')
        C = [e for e in K if hasattr(e, 'pC')]; x, y, *_ = boot(C, lambda e: e.F - e.pC); print(f'  full plan against the corrected forecast ({100 * np.mean([e.pC for e in C]):.1f}%): {pc(x)}; every player the same {pc(y)}')
        x, *_ = boot(C, lambda e: e.l1 - e.l0); y, *_ = boot(C, lambda e: e.l2 - e.l1); print(f'  log chance of the real plan: v1.4 {np.mean([e.l0 for e in C]):.3f}; the correction {pt(x)}' + (f'; and knowing "the same after a win" {pt(y)}' if t == 'AFTER A WIN' else ''))
        if t == 'AFTER A WIN':
            a, b, *_ = boot(K, lambda e: 7.6 * (e.F - e.pF)); print(f'  E, points a preview: {pt(a)}; every player the same {pt(b)}')
            for i, (u, v) in enumerate(((4.8, 2.0), (4.5, 2.1))): a, b, *_ = boot(K, lambda e: u * e.F - v * (1 - e.F)); print(f'  G, judge {i + 1}: {pt(a)}; every player the same {pt(b)}')
    for t, w in (('won game 1, lost game 2', (1, 0)), ('lost game 1, won game 2', (0, 1))):
        L = [e for e in P if e.k == 2 and (e.old[0][2], e.old[1][2]) == w and e.i is not None and None not in (e.ip(e.old[0]), e.ip(e.old[1]))]
        if len(L) < 5: continue
        print(f'GAME 3, {t} ({len(L)} previews):', '; '.join(f'{z} {pc(boot(L, f)[0])}, v1.4 expects {100 * np.mean([q(e) for e in L]):.1f}%' for z, f, q in (('plan of game 1', lambda e: float(e.i == e.ip(e.old[0])), lambda e: e.q[e.ip(e.old[0])]), ('plan of game 2', lambda e: float(e.i == e.ip(e.old[1])), lambda e: e.q[e.ip(e.old[1])]))))
        for z, M in (('changed after game 1', [e for e in L if e.ip(e.old[0]) != e.ip(e.old[1])]), ('same plan in games 1 and 2', [e for e in L if e.ip(e.old[0]) == e.ip(e.old[1])])):
            if len(M) > 4: print(f'  of those who {"had " if z[0] == "c" else "played the "}{z} ({len(M)}): plan of game 1 {pc(boot(M, lambda e: float(e.i == e.ip(e.old[0])))[0])}, v1.4 expects {100 * np.mean([e.q[e.ip(e.old[0])] for e in M]):.1f}%')
    # how much players differ beyond chance: each player's sets split into odd and even
    g = collections.defaultdict(lambda: ([], []))
    for t, f in (('kept or not', lambda e: e.F), ("kept less v1.4's chance", lambda e: e.F - e.pF)):
        g.clear(); order = {}
        for e in P:
            if e.won == 1 and e.F is not None: order.setdefault(e.who, {}).setdefault(e.set, []).append(f(e))
        U = []
        for v in order.values():
            s = sorted(v)
            if len(s) > 1: a, b = [sum((v[z] for z in s[i::2]), []) for i in (0, 1)]; U.append((np.mean(a), np.mean(b), min(len(a), len(b))))
        if len(U) < 5: continue
        U = np.array(U); mu = np.average(U[:, :2].mean(1), weights=U[:, 2]); c = lambda V: np.average((V[:, 0] - mu) * (V[:, 1] - mu), weights=V[:, 2]); z = [c(U[rng.integers(0, len(U), len(U))]) for _ in range(B)]; sd = lambda x: 100 * np.sign(x) * np.sqrt(abs(x))
        print(f'PLAYERS differ beyond chance after a win, {t}: spread {sd(c(U)):.0f} points [{sd(np.percentile(z, 2.5)):.0f}, {sd(np.percentile(z, 97.5)):.0f}] ({len(U)} players with two sets or more)')
