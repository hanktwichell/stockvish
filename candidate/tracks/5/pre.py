"""pre.py FILE: reads `draw rec`. A line per choice of moves; for E = 0.005, 0.01, 0.02 and share floor 0.15 and 0: candidates, gain in worst case. Intervals by pairs."""
import sys, numpy as np
w = [l.split() for l in open(sys.argv[1]) if l.endswith(' .\n') and len(l.split()) == 16]; p = np.array([int(x[0]) for x in w]); v = np.array([[float(y) for y in x[3:15]] for x in w]); ids = np.unique(p)
print(len(ids), 'pairs,', len(w), 'choices')
def share(b):
    s = np.array([b[p == i].sum() for i in ids]); n = np.array([(p == i).sum() for i in ids]); m = s.sum() / n.sum(); d = 1.96 * ((s - m * n).std(ddof=1) / n.mean()) / len(ids) ** .5; return f'{100 * m:5.1f} ± {100 * d:.1f}'
for i, e in enumerate((0.005, 0.01, 0.02)):
    for j, f in enumerate((0.15, 0)):
        c, g = v[:, i * 4 + j * 2], v[:, i * 4 + j * 2 + 1]
        print(f'E {e:<5} floor {f:<4}: two candidates or more {share(c > 1)}%, a worst case 5 points better {share(g >= 0.05)}%, 2 points better {share(g >= 0.02)}%, mean gain in worst case {100 * g.mean():.2f} points')
