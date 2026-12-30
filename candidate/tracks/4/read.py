"""read.py CLOCK LONG JUDGE [POSITIONS]: what each kind of search gives away, in points a game for one side. Files of `away run`: the 2 s runs, the long runs, the judges. Refuses unfinished files.
Of each game one of its n decisions (both seats) was drawn evenly, so (win chance the judge sees in choice X less that in choice Y) x n / 2 is on average the difference summed over one side's game. 95% by positions (one a game)."""
import sys, math, collections
def load(f):
    d, done = collections.defaultdict(dict), set()
    for l in open(f):
        w = l.split()
        if w and w[0] == 'done': done.add(int(w[1]))
        elif l.rstrip().endswith(';'): d[int(w[0])][w[4]] = w
    return {i: d[i] for i in done}
def ci(v): n = len(v); m = sum(v) / n; return m, 1.96 * math.sqrt(sum((x - m) ** 2 for x in v) / (n - 1) / n)
def main(c, l, j, want):
    c, l, j = load(c), load(l), load(j); ids = sorted(set(c) & set(l) & set(j)); assert len(ids) == len(c) == len(l) == len(j) == want, (len(c), len(l), len(j), want)
    val, n, left, pick = {}, {}, {}, {}
    for i in ids:
        q, = (w for k, w in j[i].items() if k[0] == 'J'); val[i] = {int(a): float(v) for a, _, v in (x.split(':') for x in q[9:-1])}; n[i], left[i] = int(q[1]), int(q[2]); pick[i] = {k: int(w[7]) for k, w in {**c[i], **l[i], **j[i]}.items()}
    late = lambda i: left[i] <= 4
    v = lambda i, k: sum(val[i][pick[i][x]] for x in k) / len(k)      # several runs of one kind: their mean
    def gain(f, on=lambda i: True): return ci([50 * n[i] * f(i) if on(i) else 0.0 for i in ids])
    B, C, S = ['B1', 'B2', 'B3'], ['C1', 'C2'], ['S1', 'S2']; wide = lambda i: ['E'] if late(i) else ['W']
    rows = [('ALL: everything long and wide, against g3 at 2 s', lambda i: v(i, wide(i)) - v(i, B)),
        ('cause 1, cut moves: long with whole lists - long with cut ones', lambda i: v(i, ['F']) - v(i, ['L'])),
        ('cause 2, endgames (at most 4 standing): inner 16, depth 30 - whole lists alone', lambda i: v(i, ['E']) - v(i, ['F']) if late(i) else 0.0),
        ('cause 3, dice and time: long - g3 at 2 s, same lists', lambda i: v(i, ['L']) - v(i, B)),
        ('cause 4, inner lists (5 or more standing): inner 12 - whole lists alone', lambda i: v(i, ['W']) - v(i, ['F']) if not late(i) else 0.0),
        ('for information: whole lists at 2 s - g3 at 2 s', lambda i: v(i, C) - v(i, B)),
        ('for information: same dice at 2 s - g3 at 2 s', lambda i: v(i, S) - v(i, B)),
        ('for information: g3 at 2 s, against the judge\'s own best (too high: its luck counts)', lambda i: max(val[i].values()) - v(i, B))]
    print(f'{len(ids)} positions, {sum(map(late, ids))} with at most 4 standing, {sum(n.values()) / len(ids) / 2:.1f} decisions a side and game; points a game')
    for name, f in rows: m, e = gain(f); print(f'  {m:+.2f} ± {e:.2f} [{m - e:+.2f}, {m + e:+.2f}]  {name}')
    print('plays as the wide long search: ' + ', '.join(f'{k} {100 * sum(pick[i][k] == pick[i][wide(i)[0]] for i in ids) / len(ids):.0f}%' for k in B + C + S + ['L', 'F']))
    steps = lambda d, k: sorted(int(d[i][k][5]) for i in ids if k in d[i])
    print('typical steps: ' + ', '.join(f'{k} {s[len(s) // 2]}' for d, ks in ((c, B + C + S), (l, ['L', 'F', 'W', 'E'])) for k in ks if (s := steps(d, k))))
if __name__ == '__main__': main(*sys.argv[1:4], int(sys.argv[4]) if len(sys.argv) > 4 else 600)
