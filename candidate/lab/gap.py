"""gap.py [--ref N] FILE NAME...: how much win chance each search of `gap` gives away a turn. The first N specs (2) are long searches of the same position with other dice. A choice is judged by one of
them against what another would play, so that a long search's own luck is in neither: loss(c) = mean over ordered pairs (A, B) of B's win chance of A's choice less B's of c. The long searches
themselves are judged the same way by the others. 95% intervals over positions; after the first tested spec, each one's difference from it."""
import sys, math
a = sys.argv[1:]; R = 2
if a[0] == '--ref': R = int(a[1]); a = a[2:]
d = {}
for l in open(a[0]):
    if not l.rstrip().endswith(';'): continue
    w = l.split(); d.setdefault(int(w[0]), {})[int(w[1])] = (int(w[2]), int(w[3]), {int(c): (float(m), float(v)) for c, m, v in (x.split(':') for x in w[4:-1])})
n = max(max(x) for x in d.values()) + 1; d = {i: x for i, x in d.items() if len(x) == n}
def ci(v): m = sum(v) / len(v); return 100 * m, 196 * math.sqrt(sum((x - m) ** 2 for x in v) / max(1, len(v) - 1) / len(v))
def loss(x, c):
    o = [x[B][2][x[A][1]][1] - x[B][2][c][1] for A in range(R) for B in range(R) if A != B and c in x[B][2] and x[A][1] in x[B][2]]
    return sum(o) / len(o) if o else None
print(f'{len(d)} positions, {R} long searches')
base = None
for q in range(n):
    name = 'long' if q < R else (a[1 + q - R] if len(a) > 1 + q - R else str(q))
    v = {i: loss(x, x[q][1]) for i, x in d.items()}; miss = sum(z is None for z in v.values()); v = {i: z for i, z in v.items() if z is not None}
    m, e = ci(list(v.values())); same = sum(x[q][1] == x[k][1] for x in d.values() for k in range(R) if k != q) / sum(1 for x in d for k in range(R) if k != q)
    s = f'  {name:28s} {sorted(x[q][0] for x in d.values())[len(d) // 2]:7d} steps typical; gives away {m:5.2f} ± {e:.2f} points a turn; plays as a long search {100 * same:.0f}%'
    if q >= R:
        if base is None: base = v
        else: k = [i for i in v if i in base]; m, e = ci([v[i] - base[i] for i in k]); s += f'; against the first {m:+.2f} ± {e:.2f}'
    print(s + (f'; {miss} not judged' if miss else ''))
