"""read.py STUDENT TWIN [RUNS GAMES FROM]: runs of games in a row, by the rule in README.md. Only games FROM (counted from 0) on count; the interval comes from the run scores."""
import sys
def load(f, runs, games, start):
    g = {}
    for l in open(f):
        v = l.split(); g.setdefault(int(v[0]), {})[int(v[1])] = (float(v[2]), [float(x) for x in v[5:]])
    assert sorted(g) == list(range(runs)) and all(sorted(x) == list(range(games)) for x in g.values()), f'{f}: games missing or double'
    return [100 * sum(g[r][i][0] for i in range(start, games)) / (games - start) for r in range(runs)], [100 * sum(g[r][i][0] for i in range(start)) / start for r in range(runs)], [g[r][games - 1][1] for r in range(runs)]
T = {5: 2.571, 6: 2.447, 7: 2.365, 9: 2.262, 11: 2.201, 15: 2.131, 19: 2.093, 29: 2.045}
def mean(v): n = len(v); m = sum(v) / n; return m, T.get(n - 1, 2.0) * (sum((x - m) ** 2 for x in v) / (n - 1) / n) ** .5
if __name__ == '__main__':
    runs, games, start = map(int, sys.argv[3:6]) if len(sys.argv) > 3 else (30, 200, 100)
    a, a0, t = load(sys.argv[1], runs, games, start); b, b0, _ = load(sys.argv[2], runs, games, start)
    for n, x in (('student', a), ('twin', b), ('learning', [p - q for p, q in zip(a, b)]), ('learning, first part', [p - q for p, q in zip(a0, b0)])): print('%s: %.2f ± %.2f' % ((n,) + mean(x)))
    for n, k in (('open', [r for r in range(runs) if r % 4 < 2]), ('closed', [r for r in range(runs) if r % 4 > 1])): print(n, 'student %.2f ± %.2f, learning %.2f ± %.2f' % (mean([a[r] for r in k]) + mean([a[r] - b[r] for r in k])))
    z = [sum(x[i] for x in t) for i in range(6)]; print('replies: log chance %.3f before, %.3f after; first guess right %.3f, %.3f; plays another move on %.3f of its turns' % (z[1] / z[0], z[2] / z[0], z[3] / z[0], z[4] / z[0], z[5] / z[0]))
    m, _ = mean(a); d, h = mean([p - q for p, q in zip(a, b)]); print('COUNTS AS AN EXPLOITER' if m >= 55 and d > h else 'DOES NOT COUNT', '(55 or more, and learning clear of zero)')
