"""leads.py FILE PLANS GAMES: `bin/leads.rs`, two players with GAMES each. What picking the plan by one player's games is worth in the other's, against the plan we bring (place 0); and how far the plans' true
worth differs inside a pairing, from what the two players' games have in common (their dice are apart). 95% intervals from redrawn pairings."""
import sys, math, random
f, P, G = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); d = {}
for l in open(f):
    w = l.split()
    if len(w) == 8: d.setdefault(int(w[0]), {})[int(w[1])] = (float(w[2]), float(w[3]), (float(w[4]) + float(w[5])) / G, (float(w[6]) + float(w[7])) / G)
d = [[x[q] for q in range(P)] for x in d.values() if len(x) == P]; rnd = random.Random(1)
z = [rnd.gauss(0, 1) for _ in range(20000 * P)]; top = sum(max(z[i * P:i * P + P]) for i in range(20000)) / 20000      # the best of P draws, in spreads
def one(x):
    o = []
    for a, b in ((2, 3), (3, 2)): m = max(y[a] for y in x); k = [y[b] for y in x if y[a] == m]; o.append(sum(k) / len(k) - x[0][b])
    m = [sum(y[c] for y in x) / P for c in range(4)]
    cov = lambda a, b: sum((y[a] - m[a]) * (y[b] - m[b]) for y in x) / (P - 1)
    r8 = max(range(P), key=lambda q: x[q][1])
    return dict(cross=sum(o) / 2, cov=cov(2, 3), today=sum(x[0][2:]) / 2 - (m[2] + m[3]) / 2, r8top=sum(x[r8][2:]) / 2 - (m[2] + m[3]) / 2, uu=cov(1, 1), uy=(cov(1, 2) + cov(1, 3)) / 2, mean=(m[2] + m[3]) / 2, own=(x[0][2] + x[0][3]) / 2)
R = [one(x) for x in d]; av = lambda k, s: sum(r[k] for r in s) / len(s); root = lambda v: math.sqrt(max(0, v))
stats = {'picked by the other engine\'s games, against today\'s plan': lambda s: 100 * av('cross', s), 'spread of the plans\' true worth': lambda s: 100 * root(av('cov', s)), 'spread r8 sees': lambda s: 100 * root(av('uu', s)),
 'true points for one point of r8\'s': lambda s: av('uy', s) / max(1e-9, av('uu', s)), 'true spread that r8 misses': lambda s: 100 * root(av('cov', s) - av('uy', s) ** 2 / max(1e-9, av('uu', s))),
 'today\'s plan against the mean of the plans': lambda s: 100 * av('today', s), 'r8\'s best answer against the mean': lambda s: 100 * av('r8top', s), 'the best plan against today\'s, if it were known': lambda s: 100 * (top * root(av('cov', s)) - av('today', s)), 'our score with today\'s plan': lambda s: 100 * av('own', s)}
print(f'{len(R)} pairings, {P} plans, {2 * G} games a plan')
draws = [[rnd.choice(R) for _ in R] for _ in range(2000)]
for k, g in stats.items(): v = sorted(g(s) for s in draws); print(f'  {k}: {g(R):.2f} [{v[50]:.2f}, {v[1949]:.2f}]')
