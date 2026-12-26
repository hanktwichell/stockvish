"""gap.py [--ref N] NAME,NAME... FILE...: how much win chance each search of `gap` gives away a turn. The first N specs (2) are long searches of the same position with other dice; the rest are tested, in
the order of the names. A choice is judged by one long search against what another would play: loss(c) = mean over ordered pairs (A, B) of B's win chance of A's choice less B's of c. So the luck of
neither is in it, but it is the loss against a long search, not against the best choice. With three or more, each long search is judged by the others. 95% intervals over positions."""
import sys, math
a = sys.argv[1:]; R = 2
if a[0] == '--ref': R = int(a[1]); a = a[2:]
names, d = a[0].split(','), {}
for f in a[1:]:
    for l in open(f):
        if not l.rstrip().endswith(';'): continue
        w = l.split(); d.setdefault((f, int(w[0])), {})[int(w[1])] = (int(w[2]), int(w[3]), {int(c): (float(m), float(v)) for c, m, v in (x.split(':') for x in w[4:-1])})
n = R + len(names); every = len(d); d = {i: x for i, x in d.items() if len(x) == n}
def ci(v): m = sum(v) / len(v); return 100 * m, 196 * math.sqrt(sum((x - m) ** 2 for x in v) / max(1, len(v) - 1) / len(v))
def loss(x, q):
    c = x[q][1]; o = [x[B][2][x[A][1]][1] - x[B][2][c][1] for A in range(R) for B in range(R) if A != B and q not in (A, B) and c in x[B][2] and x[A][1] in x[B][2]]
    return sum(o) / len(o) if o else None
print(f'{len(d)} positions ({every - len(d)} not finished), {R} long searches'); v = {}
for q in range(n):
    name = f'long {q + 1}' if q < R else names[q - R]; v[q] = {i: z for i, x in d.items() if (z := loss(x, q)) is not None}
    o = [k for k in range(R) if k != q]; same = sum(x[q][1] == x[k][1] for x in d.values() for k in o) / len(d) / len(o)
    s = f'  {name:16s} {sorted(x[q][0] for x in d.values())[len(d) // 2]:7d} steps typical; plays as a long search {100 * same:.0f}%'
    if v[q]: m, e = ci(list(v[q].values())); s += f'; gives away {m:.2f} ± {e:.2f} points a turn'
    if q > R: k = [i for i in v[q] if i in v[R]]; m, e = ci([v[q][i] - v[R][i] for i in k]); s += f'; against {names[0]} {m:+.2f} ± {e:.2f}'
    if len(v[q]) < len(d): s += f'; {len(d) - len(v[q])} not judged'
    print(s)
