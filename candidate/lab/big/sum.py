"""sum.py FILE...: adds up match files (lines "... NN.N% ± N.N over N games"): the first network's score, 95% interval, games, and how far the parts differ from each other (chi-square per part, about 1 when only luck differs)."""
import sys, re
R = [tuple(map(float, m)) for f in sys.argv[1:] for m in re.findall(r': ([\d.]+)% ± ([\d.]+) over (\d+) games', open(f).read())]
n = sum(r[2] for r in R); p = sum(r[0] * r[2] for r in R) / n; e = sum((r[1] * r[2]) ** 2 for r in R) ** .5 / n; c = sum(((r[0] - p) / (r[1] / 1.96)) ** 2 for r in R) / max(1, len(R) - 1)
print(f'{p:.2f}% ± {e:.2f} over {n:.0f} games in {len(R)} parts; parts differ {c:.2f} times as much as luck alone')
