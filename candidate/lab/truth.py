"""truth.py FILE REPS NAME...: judges against how searched games end (`bin/truth.rs`; two players, REPS games each from every position). Prints each judge's typical error in points with the dice of the
games taken out, and the difference of its squared error from the first judge's (97.5% interval, paired by position), all together and by kind of position; then the same against the first
player's games alone and the second's (95% intervals), since a network may be nearer to games its own engine plays."""
import sys, math
f, R, names = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
lo = lambda p: math.log(min(max(p, 1e-4), 1 - 1e-4) / (1 - min(max(p, 1e-4), 1 - 1e-4)))
av = lambda *v: 1 / (1 + math.exp(-sum(map(lo, v)) / len(v)))
rows = []
for l in open(f):
    w = l.split()
    if len(w) != 5 + len(names): continue
    y = [float(x) / R for x in w[3:5]]; v = dict(zip(names, map(float, w[5:])))
    v['r8+n122'] = av(v['r8'], v['n122']); v['r8+n122+J0'] = av(v['r8'], v['n122'], v['J0']); v['r8+J0'] = av(v['r8'], v['J0']); v['always half'] = 0.5
    rows.append((int(w[1]), sum(y) / 2, sum(q * (1 - q) / (R - 1) for q in y) / 4, v, y))
def mean(x, z=2.24): m = sum(x) / len(x); return m, z * math.sqrt(sum((a - m) ** 2 for a in x) / (len(x) - 1) / len(x))
for what, sel in (('all', (0, 1, 2)), ('openings', (0,)), ('later turns', (1,)), ('replacements', (2,))):
    r = [x for x in rows if x[0] in sel]
    if len(r) < 20: continue
    noise = sum(x[2] for x in r) / len(r)
    print(f"{what}: {len(r)} positions; the games' own noise {100 * math.sqrt(noise):.1f} points; Salamence's games and Metagross's differ by {100 * mean([x[4][0] - x[4][1] for x in r])[0]:+.1f}")
    base = mean([(x[3]['r8'] - x[1]) ** 2 - x[2] for x in r])[0]
    for n in r[0][3]:
        e, _ = mean([(x[3][n] - x[1]) ** 2 - x[2] for x in r]); d, c = mean([(x[3][n] - x[1]) ** 2 - (x[3]['r8'] - x[1]) ** 2 for x in r])
        print(f'  {n:12s} typical error {100 * math.sqrt(max(e, 0)):5.2f} points; squared {1e4 * e:6.1f}; against r8 {1e4 * d:+6.1f} ± {1e4 * c:.1f} ({100 * d / base:+.0f}% ± {100 * c / base:.0f})')
for k, who in ((0, "Salamence's games alone"), (1, "Metagross's games alone")):
    print(f'{who}: {len(rows)} positions, 95% intervals')
    noise = [x[4][k] * (1 - x[4][k]) / (R - 1) for x in rows]
    base = mean([(x[3]['r8'] - x[4][k]) ** 2 - q for x, q in zip(rows, noise)])[0]
    for n in rows[0][3]:
        e, c0 = mean([(x[3][n] - x[4][k]) ** 2 - q for x, q in zip(rows, noise)], 1.96); d, c = mean([(x[3][n] - x[4][k]) ** 2 - (x[3]['r8'] - x[4][k]) ** 2 for x in rows], 1.96)
        print(f'  {n:12s} typical error {100 * math.sqrt(max(e, 0)):5.2f} points; squared {1e4 * e:6.1f}; against r8 {1e4 * d:+6.1f} ± {1e4 * c:.1f} ({100 * d / base:+.0f}% ± {100 * c / base:.0f})')
e, c = mean([(x[3]['r8'] - x[1]) ** 2 - x[2] for x in rows], 1.96)
print(f"r8's own typical error, all games: {100 * math.sqrt(max(e, 0)):.2f} points [{100 * math.sqrt(max(e - c, 0)):.2f}, {100 * math.sqrt(e + c):.2f}]")
