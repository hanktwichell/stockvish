"""read.py play FILE...: A's score with its 95% interval by pairs. read.py same FILE...: how often two previews name the same plan."""
import sys, math
mode, rows = sys.argv[1], [l.split() for f in sys.argv[2:] for l in open(f)]
def interval(v):
    n = len(v); m = sum(v) / n
    return m, 1.96 * math.sqrt(sum((x - m) ** 2 for x in v) / (n - 1) / n)
four = lambda p: (frozenset(p[:2]), frozenset(p[2:]))
if mode == 'play':
    pairs = {}
    for r in rows: assert int(r[1]) not in pairs.setdefault(int(r[0]), {}); pairs[int(r[0])][int(r[1])] = r
    assert all(len(p) == 2 for p in pairs.values()), 'a pair is half'
    m, e = interval([(float(p[0][2]) + float(p[1][2])) / 2 for p in pairs.values()])
    g = [r for p in pairs.values() for r in p.values()]
    other = sum(four(r[4]) != four(r[5]) for r in g)
    print(f'A {100 * m:.2f} ± {100 * e:.2f} [{100 * (m - e):.2f}, {100 * (m + e):.2f}] over {len(g)} games, {len(pairs)} pairs')
    print(f'searches a preview, median: A {sorted(int(r[6]) for r in g)[len(g) // 2]}, B {sorted(int(r[7]) for r in g)[len(g) // 2]}; seconds: A {sum(float(r[8]) for r in g) / len(g):.1f}, B {sum(float(r[9]) for r in g) / len(g):.1f}')
    print(f'A and B (opposite seats and teams) are not compared plan by plan; turns a game {sum(int(r[3]) for r in g) / len(g):.1f}')
else:
    n = len(rows); p = lambda k: f'{100 * k / n:.1f}% ± {196 * math.sqrt(k / n * (1 - k / n) / n):.1f}'
    print(f'{n} pairings, two previews each with other dice')
    print('same four and same leads:', p(sum(four(r[1]) == four(r[2]) for r in rows)))
    print('same four:', p(sum(set(r[1]) == set(r[2]) for r in rows)))
    print('same leads:', p(sum(set(r[1][:2]) == set(r[2][:2]) for r in rows)))
    mixes = [[{four(k): float(v) for k, v in (x.split('=') for x in r[i].split(','))} for i in (3, 4)] for r in rows]
    print(f'share of the chosen plan in its mix: {sum(max(a.values()) for a, _ in mixes) / n:.2f}')
