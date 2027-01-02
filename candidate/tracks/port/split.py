#!/usr/bin/env python3
"""split.py FACTOR SPARE SPEEDS...: which free machine plays which spare runs of `switcher2`, in which order. SPARE: minutes a free machine needs for 16 runs of `copy2`; FACTOR and SPEEDS as in plan.py, the same sums. Tries every end between 8 and 14 hours and takes the first at which four free machines have each job done 30 minutes before the slower part wants it (run.sh looks once at the start of a chunk which runs are there). Prints only; the orders are mine."""
import sys
F, Q, S = float(sys.argv[1]), float(sys.argv[2]), [float(x) for x in sys.argv[3:]]; assert len(S) == 10; N, C, M, EARLY = 472, 92, 4, .5
h = lambda s: s / 16 / 5 * F / 60
def jobs(H):
    for k, s in enumerate(S):
        own = min(N, int(H / h(s)) // 4 * 4); own = N if N - own < 24 else own
        if own < N: yield min(own // C, 4) * C * h(s) - EARLY, k, N * k + own, N * (k + 1)
def fit(J, at, got):
    if not J: return got
    d, k, a, e = J[0]; seen = set()
    for m in range(M):
        t = at[m] + (e - a) * h(Q)
        if t > d or at[m] in seen: continue
        seen.add(at[m]); r = fit(J[1:], at[:m] + [t] + at[m + 1:], got + [(m, k, a, e, t, d)])
        if r: return r
for H in (x / 10 for x in range(80, 141)):
    J = sorted(jobs(H)); r = fit(J, [0.] * M, [])
    if r: break
else: sys.exit('no plan')
ends = [min(N, int(H / h(s)) // 4 * 4) * h(s) for s in S]; print(f'all parts done after {H:.1f} h')
for m, k, a, e, t, d in sorted(r, key=lambda x: (x[0], x[4])): print(f'free machine {m}: part {k}, runs {a} to {e - 1} ({e - a}), played after {t:.1f} h, to be in by {d:.1f} h')
