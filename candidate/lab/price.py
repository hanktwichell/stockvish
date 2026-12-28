"""price.py FILE ...: reads the price of drawing (`swarm/price.sh`; rule in LOG.md, "The price of drawing"): 20,000 pairs, all four kinds against none. Refuses an incomplete run."""
import sys, numpy as np
w = [l.split() for f in sys.argv[1:] for l in open(f) if l.endswith(' .\n') and len(l.split()) == 10]
if len(w) != 20000 or {int(x[0]) for x in w} != set(range(20000)): sys.exit(f'{len(w)} of 20000 pairs: not complete, nothing is read')
assert all(int(x[1], 16) == 0x07800000 and int(x[2], 16) == 0 for x in w)
y = np.array([float(x[3]) for x in w]) * 50 - 50; m, e = y.mean(), 1.96 * y.std(ddof=1) / len(y) ** .5
print(f'drawing on all four kinds: {m:+.2f} [{m - e:+.2f}, {m + e:+.2f}] points over {2 * len(y)} games:', 'OUT' if m < -1 else 'CHEAP ENOUGH' if m - e > -1 else 'BETWEEN')
