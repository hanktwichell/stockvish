"""truth.py FILE REPS NAME...: judges against how searched games end (`bin/truth.rs`; two players, REPS games each from every position). Each judge's typical error in points with the dice of the games
taken out, and its squared error against the first judge's, paired by position; for all games and for each player's games alone, since a network may be nearer to games its own engine plays; then by
kind of position and by how the game began. The interval of the percentage is from 2,000 redraws of the positions."""
import sys, math, random
f, R, names = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
lo = lambda p: math.log(min(max(p, 1e-4), 1 - 1e-4) / (1 - min(max(p, 1e-4), 1 - 1e-4)))
av = lambda *v: 1 / (1 + math.exp(-sum(map(lo, v)) / len(v)))
rows = {}; odd = 0
for l in open(f):
    w = l.split()
    if len(w) != 5 + len(names): continue
    y = [float(x) / R for x in w[3:5]]; v = dict(zip(names, map(float, w[5:]))); odd += any(float(x) % 1 for x in w[3:5])
    for m in (('r8', 'n122'), ('r8', 'n122', 'J0'), ('r8', 'J0')): v['+'.join(m)] = av(*(v[x] for x in m))
    v['always half'] = 0.5
    q = [p * (1 - p) / (R - 1) for p in y]                                          # what the dice of R games add to a squared error
    rows[int(w[0])] = dict(kind=int(w[1]), v=v, truth=[(sum(y) / 2, sum(q) / 4), (y[0], q[0]), (y[1], q[1])], apart=(y[0] - y[1]) ** 2 - sum(q))
print(f'{len(rows)} positions, {odd} with an unfinished game')
def ci(x, z): m = sum(x) / len(x); return m, z * math.sqrt(sum((a - m) ** 2 for a in x) / (len(x) - 1) / len(x))
root = lambda e: 100 * math.sqrt(max(e, 0))
def table(r, t, z, what):
    e8 = [(x['v']['r8'] - x['truth'][t][0]) ** 2 - x['truth'][t][1] for x in r]; base, c8 = ci(e8, 1.96)
    print(f"{what}: {len(r)} positions; r8's typical error {root(base):.2f} points [{root(base - c8):.2f}, {root(base + c8):.2f}] at 95%")
    rnd = random.Random(1); draws = [[rnd.randrange(len(r)) for _ in r] for _ in range(2000)] if z else []
    for n in r[0]['v']:
        if n == 'r8': continue
        d = [(x['v'][n] - x['truth'][t][0]) ** 2 - (x['v']['r8'] - x['truth'][t][0]) ** 2 for x in r]; m, c = ci(d, z or 1.96)
        s = f'  {n:12s} typical error {root(base + m):5.2f}; squared, against r8 {1e4 * m:+7.1f} ± {1e4 * c:.1f}, {100 * m / base:+.0f}%'
        if z and n != 'always half':
            q = sorted(sum(d[i] for i in k) / max(1e-9, sum(e8[i] for i in k)) for k in draws); a = 0.0125 if z > 2 else 0.025; s += f' [{100 * q[int(a * 2000)]:+.0f}, {100 * q[int((1 - a) * 2000)]:+.0f}]'
        print(s)
al = list(rows.values())
table(al, 0, 2.24, 'ALL GAMES (97.5% intervals)')
table(al, 1, 1.96, "SALAMENCE'S GAMES ALONE (95%)")
table(al, 2, 1.96, "METAGROSS'S GAMES ALONE (95%)")
print(f"the two players' own truths are {root(ci([x['apart'] for x in al], 1)[0]):.1f} points apart, typically")
for what, k in (('openings', 0), ('later turns', 1), ('replacements', 2)): table([x for x in al if x['kind'] == k], 0, 0, what)
for what, k in (('own previews', 0), ('random fours', 1)): table([x for g, x in rows.items() if g % 2 == k], 0, 0, what)
