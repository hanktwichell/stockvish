"""luck.py [--pool PAIRS] A.txt ...: scores of `LUCK=NET cl` as played and with the luck of the dice taken out (column L), and how many games the raw score would need for the same interval."""
import sys, math
a = sys.argv[1:]; want = int(a.pop(1)) if a[0] == '--pool' and a.pop(0) else None
r = [(float(w[1]), float(w[-1][1:])) for p in a for w in map(str.split, open(p)) if w and w[0][0] != '#']
assert want in (None, len(r)), f'{len(r)} pairs, not {want}'
def ci(v): n = len(v); m = sum(v) / n; return 100 * m, 196 * math.sqrt(sum((x - m) ** 2 for x in v) / (n - 1) / n)
(m, e), (l, f), (c, g) = ci([x[0] for x in r]), ci([x[1] for x in r]), ci([x[0] - x[1] for x in r])
print(f'{2 * len(r)} games: as played {m:.2f} ± {e:.2f}; luck {l:+.2f} ± {f:.2f}; without luck {c:.2f} ± {g:.2f} [{c - g:.2f}, {c + g:.2f}], worth {(e / g) ** 2:.1f} times the games')
