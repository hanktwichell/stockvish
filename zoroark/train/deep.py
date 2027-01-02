"""Adds up `deep` lines (pairs of games). Exit code 1 if the first player has less than 50%."""
import sys, numpy as np
X = np.array([[float(v) for v in l.split()] for p in sys.argv[1:] for l in open(p)]); w = X[:, 1] / 2; m = w.mean(); r = 1.96 * w.std(ddof=1) / len(w) ** .5
c = X[:, 3].sum(); print(f'{100 * m:.1f}% +-{100 * r:.1f} over {2 * len(w)} games; {X[:, 2].mean() / 2:.1f} turns; of {c:.0f} choices made otherwise {100 * X[:, 4].sum() / c:.1f}%, broke off {X[:, 5].sum():.0f}; {X[:, 6].sum() / c / 1e3:.1f} s a choice'); sys.exit(int(m < .5))
