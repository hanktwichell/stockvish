"""shadow.py SPECS JUDGES FILE...: what each SPEC of `SHADOW=... cl` would win or lose against the seats' own spec, in points of win chance a game, summed over the decisions of games that spec plays against
itself; by each judge. SPECS and JUDGES: names, with commas. 95% intervals over pairs. The seats' own spec, given as a SPEC, must come out at 0."""
import sys, math
names, eyes = sys.argv[1].split(','), sys.argv[2].split(','); d = {}
for f in sys.argv[3:]:
    for l in open(f):
        w = l.split()
        if len(w) == 6 + len(eyes): d.setdefault(int(w[3]), {}).setdefault((f, w[0]), {})[w[1], w[2]] = (int(w[4]), float(w[5]), [float(x) for x in w[6:]])
def ci(v): m = sum(v) / len(v); return m, 1.96 * math.sqrt(sum((x - m) ** 2 for x in v) / max(1, len(v) - 1) / len(v))
for q, name in enumerate(names):
    p = {k: x for k, x in d[q].items() if len(x) == 4}; n = sum(y[0] for x in p.values() for y in x.values()); m = sum(y[1] for x in p.values() for y in x.values())
    s = f'{name:22s} {4 * len(p)} seats of {len(p)} pairs, {n / 4 / len(p):.1f} choices a game, {100 * m / n:.0f}% differ;'
    for i, e in enumerate(eyes): s += ' %s %+.2f ± %.2f;' % (e, *ci([sum(y[2][i] for y in x.values()) / 4 for x in p.values()]))
    print(s)
