"""leads.py FILE GAMES JUDGES A-B,A-B,...: `bin/leads.rs` with two players, GAMES each, and JUDGES looks a plan. First the ways of choosing at preview against each other (0, 1, ... as in WAYS), in points a
game over all pairings; a pairing where both choose the same plan counts as 0. The teams come back in several pairings, so beside the interval from single pairings stand those from redrawing our teams,
redrawing theirs, and both at once (the variances added, the pairings' own taken off); the widest decides.
Below it, free of dice, what each judge says more than the first does (and the fourth more than the third) for way A's plans than for way B's: near zero for a judge that a way listens to means that the way's hook is dead. Then, from the pairings with 12 plans: how far the plans' true worth differs inside a pairing, by what the two players' games
have in common (their dice are apart); what knowing it would gain; and what picking by one player's games gains in the other's. 95% intervals, the second part's from redrawn pairings."""
import sys, math, random
f, G, J = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); pairs = [tuple(map(int, x.split('-'))) for x in sys.argv[4].split(',')]; d = {}; T = {}
for l in open(f):
    w = l.split()
    if len(w) == 7 + J: d.setdefault(int(w[0]), []).append((int(w[4]), [float(x) for x in w[5:5 + J]], float(w[5 + J]) / G, float(w[6 + J]) / G)); T[int(w[0])] = (int(w[2]), int(w[3]))
print(f'{len(d)} pairings, {sum(len(x) for x in d.values() if x[0][2] >= 0)} plans played, {2 * G} games each')
def teams(v, side):      # half a 95% interval when whole teams of one side are redrawn (sandwich form, with the small-sample factor)
    m = sum(v) / len(v); c = {}
    for k, x in zip(d, v): c[T[k][side]] = c.get(T[k][side], 0) + x - m
    return 1.96 * math.sqrt(len(c) / (len(c) - 1) * sum(x * x for x in c.values())) / len(v)
def ci(x): m = sum(x) / len(x); return m, 1.96 * math.sqrt(sum((a - m) ** 2 for a in x) / (len(x) - 1) / len(x))
for a, b in pairs:
    z = [[], [], []]; other = 0
    for x in d.values():
        p, q = [next(y for y in x if y[0] >> w & 1) for w in (a, b)]; other += p is not q
        for i, v in enumerate(((p[2] + p[3] - q[2] - q[3]) / 2, p[2] - q[2], p[3] - q[3])): z[i].append(100 * v if p is not q else 0.0)
    s = [ci(v) for v in z]; e = [s[0][1], teams(z[0], 0), teams(z[0], 1)]; e.append(math.sqrt(max(0, e[1] ** 2 + e[2] ** 2 - e[0] ** 2))); print(f"  way {a} against way {b}: other plan in {100 * other / len(d):.0f}% of pairings; {s[0][0]:+.2f} ± {max(e):.2f} points a game (± {s[0][1]:.2f} by pairings, {e[1]:.2f} by our teams, {e[2]:.2f} by theirs, {e[3]:.2f} by both; in the first player's games {s[1][0]:+.2f} ± {s[1][1]:.2f}, the second's {s[2][0]:+.2f} ± {s[2][1]:.2f})")
    for j, i in [(j, 0) for j in range(1, J)] + [(3, 2)] * (J > 3): h = ci([100 * (p[1][j] - p[1][i] - q[1][j] + q[1][i]) for x in d.values() for p, q in [[next(y for y in x if y[0] >> w & 1) for w in (a, b)]]]); print(f'      judge {j} against judge {i} on their plans: {h[0]:+.2f} ± {h[1]:.2f}')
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
