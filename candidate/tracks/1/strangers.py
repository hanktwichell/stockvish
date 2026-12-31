"""strangers.py OUT STAGE: the one look at a stage, by the rule in STRANGERS.md. Learn less twin on the same games; the interval counts pairs of runs (both on the same two teams) as one."""
import sys
d, s = sys.argv[1:3]; R, G, first = {'drawer': (200, 100, 0), 'copy': (200, 100, 0), 'switcher': (1200, 20, 3)}[s]
def load(a):
    g = {}
    for l in open(f'{d}/{s}.{a}.txt'): v = l.split(); k = int(v[0]), int(v[1]); assert k not in g; g[k] = float(v[2]), int(v[4])
    assert sorted(g) == [(r, i) for r in range(R) for i in range(G)], 'games missing'; return g
t, l = load('twin'), load('learn')
def show(name, lo, hi, runs):
    v = [100 * sum(l[r + e, i][0] - t[r + e, i][0] for e in (0, 1) for i in range(lo, hi)) / (2 * (hi - lo)) for r in runs]; n = len(v); m = sum(v) / n; h = (1.99 if n < 200 else 1.965) * (sum((x - m) ** 2 for x in v) / (n - 1) / n) ** .5
    print(f'  {name}: {m:+.2f} ± {h:.2f} [{m - h:.2f}, {m + h:.2f}]'); return m - h
al = range(0, R, 2); score = lambda g: 100 * sum(g[r, i][0] for r in range(R) for i in range(first, G)) / (R * (G - first)); print(f'{s}: twin {score(t):.2f}, learn {score(l):.2f}, {R * (G - first)} games a side counted')
low = show('learn less twin (THE NUMBER)', first, G, al); print(f' lower end {low:.2f}, needed -1:', 'HOLDS' if low >= -1 else 'DROPPED')
for n, a, b in ([('games 1 to 3, the engine', 0, 3), ('games 4 to 8', 3, 8), ('games 9 to 20', 8, 20)] if first else [('first 20 games', 0, 20), ('last 50 games', 50, 100)]): show(n, a, b, al)
show('open', first, G, range(0, R, 4)); show('closed', first, G, range(2, R, 4)); w = [l[r, i][1] for r in range(R) for i in range(first, G)]; print('  games by way (0 no lean, 7 all):', [w.count(x) for x in range(8)])
