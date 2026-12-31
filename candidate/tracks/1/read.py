"""read.py DIR: the one look at the ceiling test, by the rule in PAGE.md. Files DIR/CONDITION.FOE.ARM.txt; every arm of a condition met the same teams and seats, so the difference is taken run by run (a run is one memory; games inside are linked)."""
import sys
RUNS = {'change': 30, 'same': 24}; FOES = ('n76', 'a64'); ARMS = {'change': ('told',), 'same': ('learn', 'full')}
def load(f, runs):
    g = {}
    for l in open(f): v = l.split(); r, i = int(v[0]), int(v[1]); assert (r, i) not in g, (f, r, i); g[r, i] = float(v[2])
    assert sorted(g) == [(r, i) for r in range(runs) for i in range(100)], f'{f}: games missing'
    return g
T = {11: 2.201, 23: 2.069, 29: 2.045, 47: 2.012, 59: 2.001}
def mean(v): n = len(v); m = sum(v) / n; return m, T.get(n - 1, 2.05) * (sum((x - m) ** 2 for x in v) / (n - 1) / n) ** .5
def show(name, v): m, h = mean(v); print(f'  {name}: {m:+.2f} ± {h:.2f} [{m - h:.2f}, {m + h:.2f}]'); return m, h
d = sys.argv[1]
for c, runs in RUNS.items():
    base = {f: load(f'{d}/{c}.{f}.twin.txt', runs) for f in FOES}; best = -99
    print(f'{c}: twin', ', '.join('%s %.2f ± %.2f' % ((f,) + mean([sum(g[r, i] for i in range(100)) for r in range(runs)])) for f, g in base.items()))
    for a in ARMS[c]:
        g = {f: load(f'{d}/{c}.{f}.{a}.txt', runs) for f in FOES}; diff = lambda f, r, lo, hi: 100 * sum(g[f][r, i] - base[f][r, i] for i in range(lo, hi)) / (hi - lo)
        print(f' {a} less twin'); m, h = show('both engines, all 50 pairs (THE NUMBER)', [diff(f, r, 0, 100) for f in FOES for r in range(runs)]); best = max(best, m)
        show('first 10 pairs', [diff(f, r, 0, 20) for f in FOES for r in range(runs)]); show('last 25 pairs', [diff(f, r, 50, 100) for f in FOES for r in range(runs)])
        for f in FOES: show(f, [diff(f, r, 0, 100) for r in range(runs)])
        for n, k in (('open', (0, 1)), ('closed', (2, 3))): show(n, [diff(f, r, 0, 100) for f in FOES for r in range(runs) if r % 4 in k])
    need = {'change': 2, 'same': 3}[c]; print(f' {c}: best middle {best:+.2f}, needed {need}:', 'GOES ON' if best >= need else 'CLOSED')
