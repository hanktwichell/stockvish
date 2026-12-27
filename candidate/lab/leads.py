"""leads.py FILE GAMES JUDGES A-B,A-B,...: `bin/leads.rs` with two players, GAMES each, and JUDGES looks a plan. First the ways of choosing at preview against each other (0, 1, ... as in WAYS), in points a
game over all pairings; a pairing where both choose the same plan counts as 0. Then, from the pairings with 12 plans: how far the plans' true worth differs inside a pairing, by what the two players' games
have in common (their dice are apart); what knowing it would gain; and what picking by one player's games gains in the other's. 95% intervals, the second part's from redrawn pairings."""
import sys, math, random
f, G, J = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); pairs = [tuple(map(int, x.split('-'))) for x in sys.argv[4].split(',')]; d = {}
for l in open(f):
    w = l.split()
    if len(w) == 5 + J: d.setdefault(int(w[0]), []).append((int(w[2]), [float(x) for x in w[3:3 + J]], float(w[3 + J]) / G, float(w[4 + J]) / G))
print(f'{len(d)} pairings, {sum(len(x) for x in d.values() if x[0][2] >= 0)} plans played, {2 * G} games each')
def ci(x): m = sum(x) / len(x); return m, 1.96 * math.sqrt(sum((a - m) ** 2 for a in x) / (len(x) - 1) / len(x))
for a, b in pairs:
    z = [[], [], []]; other = 0
    for x in d.values():
        p, q = [next(y for y in x if y[0] >> w & 1) for w in (a, b)]; other += p is not q
        for i, v in enumerate(((p[2] + p[3] - q[2] - q[3]) / 2, p[2] - q[2], p[3] - q[3])): z[i].append(100 * v if p is not q else 0.0)
    s = [ci(v) for v in z]; print(f"  way {a} against way {b}: other plan in {100 * other / len(d):.0f}% of pairings; {s[0][0]:+.2f} ± {s[0][1]:.2f} points a game (in the first player's games {s[1][0]:+.2f} ± {s[1][1]:.2f}, the second's {s[2][0]:+.2f} ± {s[2][1]:.2f})")
P = 12; F = [x for x in d.values() if len(x) == P]
if len(F) < 2: sys.exit()
rnd = random.Random(1); z = [rnd.gauss(0, 1) for _ in range(20000 * P)]; top = sum(max(z[i * P:i * P + P]) for i in range(20000)) / 20000      # the best of P draws, in spreads
def one(x):
    now = next(y for y in x if y[0] & 1); o = []
    for a, b in ((2, 3), (3, 2)): m = max(y[a] for y in x); k = [y[b] for y in x if y[a] == m]; o.append(sum(k) / len(k) - now[b])
    t = [(y[2] + y[3]) / 2 for y in x]; m = [sum(y[c] for y in x) / P for c in (2, 3)]; r = dict(cross=sum(o) / 2, cov=sum((y[2] - m[0]) * (y[3] - m[1]) for y in x) / (P - 1), now=(now[2] + now[3]) / 2 - sum(t) / P)
    for j in range(J): u = [y[1][j] for y in x]; e = sum(u) / P; r[f'uu{j}'] = sum((v - e) ** 2 for v in u) / (P - 1); r[f'uy{j}'] = sum((v - e) * (w - sum(t) / P) for v, w in zip(u, t)) / (P - 1)
    return r
R = [one(x) for x in F]; av = lambda k, s: sum(r[k] for r in s) / len(s); root = lambda v: math.sqrt(max(0, v))
stats = {"picked by the other player's games, against today's plan": lambda s: 100 * av('cross', s), "spread of the plans' true worth": lambda s: 100 * root(av('cov', s)), "today's plan against the mean of the plans": lambda s: 100 * av('now', s),
 "PERFECT KNOWLEDGE: the best plan against today's": lambda s: 100 * (top * root(av('cov', s)) - av('now', s))}
for j in range(J): stats[f'judge {j}: spread it sees'] = lambda s, j=j: 100 * root(av(f'uu{j}', s)); stats[f'judge {j}: true points for one of its points'] = lambda s, j=j: av(f'uy{j}', s) / max(1e-9, av(f'uu{j}', s))
print(f'{len(R)} pairings with {P} plans'); draws = [[rnd.choice(R) for _ in R] for _ in range(2000)]
for k, g in stats.items(): v = sorted(g(s) for s in draws); print(f'  {k}: {g(R):.2f} [{v[50]:.2f}, {v[1949]:.2f}]')
