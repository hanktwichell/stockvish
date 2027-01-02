"""ceiling.py DIR: the one look at the check of README.md. Seen less twin on the same teams, seats and first dice; two runs on the same two teams count as one."""
import sys, os, lzma
d, R = sys.argv[1], 40; STAGE = {'n76': 'ceil1', 'a64': 'ceil2'}; FOES = ('n76', 'a64')
T = {19: 2.093, 39: 2.023}
def load(f, arm):
    g = {}; log = {}
    for l in (l for k in range(10) for p in [f'{d}/{STAGE[f]}.{k}.{arm}.txt'] for l in (open(p) if os.path.exists(p) else lzma.open(p + '.xz', 'rt'))): a = l.split(' | '); v = a[0].split(); k = int(v[0]), int(v[1]); assert k not in g, (f, k); g[k] = float(v[2]), int(v[4]); log[k] = [int(x) for x in a[2].split()]
    assert sorted(g) == [(r, i) for r in range(R) for i in range(100)], f'{f} {arm}: games missing'; return g, log
def show(name, v): n = len(v); m = sum(v) / n; h = T[n - 1] * (sum((x - m) ** 2 for x in v) / (n - 1) / n) ** .5; print(f'  {name}: {m:+.2f} ± {h:.2f} [{m - h:.2f}, {m + h:.2f}] ({n})'); return m
D = {(f, a): load(f, a) for f in FOES for a in ('twin', 'seen')}
def diff(f, p, lo=0, hi=100): return sum(D[f, 'seen'][0][r, i][0] - D[f, 'twin'][0][r, i][0] for r in (2 * p, 2 * p + 1) for i in range(lo, hi)) * 100 / (2 * (hi - lo))
P = range(R // 2)
for f in FOES: print(f, *('%s %.2f' % (a, 100 * sum(x[0] for x in D[f, a][0].values()) / (100 * R)) for a in ('twin', 'seen')))
m = show('seen less twin, both engines (THE NUMBER)', [diff(f, p) for f in FOES for p in P]); print(f' needed +3 in the middle:', 'GOES ON' if m >= 3 else 'CLOSED')
print(' deciding nothing:')
for f in FOES: show(f, [diff(f, p) for p in P])
show('open', [diff(f, p) for f in FOES for p in P if p % 2 == 0]); show('closed', [diff(f, p) for f in FOES for p in P if p % 2]); show('first 20 games', [diff(f, p, 0, 20) for f in FOES for p in P]); show('last 50 games', [diff(f, p, 50, 100) for f in FOES for p in P])
s = [sum(D[f, 'seen'][1][r, 99][k] for f in FOES for r in range(R)) for k in range(6)]; print('  replies to a forecast: %d; seen whole %.1f%%, in part %.1f%%, neither place %.1f%%, no option fits %.1f%%; the log named another move %d times' % (s[0], *(100 * x / max(1, s[0]) for x in s[1:5]), s[5]))
