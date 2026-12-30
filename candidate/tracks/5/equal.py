"""equal.py FILE PAIRS: reads `draw copy` at RULE=0. The exploiter's points by how far it trusts its copy, and what reading gains (mean of trusts 0.5, 0.75, 1 less trust 0), 95% by pairs. Refuses an incomplete run."""
import sys, numpy as np
w = [l.split() for l in open(sys.argv[1]) if l.endswith(' .\n') and len(l.split()) == 10]; want = int(sys.argv[2])
if len(w) != want or len({x[0] for x in w}) != want: sys.exit(f'{len(w)} of {want} pairs: not complete, nothing is read')
c = {t: np.array([float(x[2]) * 50 for x in w if x[1] == t]) for t in ('0', '50', '75', '100')}; V = {t: v.var(ddof=1) / len(v) for t, v in c.items()}
for t, v in c.items():
    r = [x for x in w if x[1] == t]; print(f'trust {t:>3}: {v.mean():.2f} ± {1.96 * V[t] ** .5:.2f} ({len(v)} pairs; the copy agrees with itself {np.mean([float(x[4]) for x in r]):.0f}%, is right on {np.mean([float(x[5]) for x in r]):.0f}% of the turns)')
g = np.mean([c[t].mean() for t in ('50', '75', '100')]) - c['0'].mean(); d = 1.96 * (sum(V[t] for t in ('50', '75', '100')) / 9 + V['0']) ** .5
print(f'{2 * len(w)} games; what reading gains: {g:.2f} [{g - d:.2f}, {g + d:.2f}]')
