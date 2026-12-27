"""survive.py T23 V23 W23 [S23]: does a better judge survive a one-second search? W23 (`bin/truth.rs`, REPS 0): the win chance after one second with r8 (new dice), b64 and a128 on the positions of T23;
V23 holds r8's first run and the networks standing still. Squared error against the games' ends, dice taken out, against r8's search: the mean of its two runs' squared errors. The rule reads the first
table. Then Salamence's and Metagross's games alone, what the two players' games share, and, with S23, the 400-step games on the first positions. 95% intervals from 2,000 redraws of the positions."""
import sys, math, random
rows = lambda f, n: {int(w[0]): w for w in (l.split() for l in open(f)) if len(w) == n}
T, V, W = rows(sys.argv[1], 9), rows(sys.argv[2], 11), rows(sys.argv[3], 6); K = sorted(set(T) & set(V) & set(W)); rnd = random.Random(1); root = lambda e: 100 * math.sqrt(max(0, e))
print(f'{len(K)} positions; {sum(abs(float(T[k][5]) - float(W[k][5])) > 2e-5 for k in K)} whose r8 value differs (must be 0)')
val = {k: dict(zip(['r8 1', 'r8 2', 'b64', 'a128', 'still r8', 'still b64', 'still a128'], map(float, [V[k][3], W[k][2], W[k][3], W[k][4], V[k][4], V[k][9], V[k][10]]))) for k in K}
q = lambda p, n: p * (1 - p) / (n - 1)
def table(what, K, e):
    n = len(K); D = [[rnd.randrange(n) for _ in range(n)] for _ in range(2000)]; E = {c: [e(k, c) for k in K] for c in val[K[0]]}
    base = [(x + y) / 2 for x, y in zip(E['r8 1'], E['r8 2'])]; bs = [sum(base[i] for i in d) for d in D]; print(f'{what}: {n} positions; r8 with a one-second search is {root(sum(base) / n):.1f} points off')
    for c in ('r8 1', 'r8 2', 'b64', 'a128', 'still r8'): z = sorted(sum(E[c][i] for i in d) / b - 1 for d, b in zip(D, bs)); print(f'  {c:10s} {root(sum(E[c]) / n):5.1f} points; squared, against r8\'s search {100 * (sum(E[c]) / sum(base) - 1):+.0f}% [{100 * z[50]:+.0f}, {100 * z[1949]:+.0f}]')
    s = sum(E['still r8']); print(f"  standing still: b64 {100 * (sum(E['still b64']) / s - 1):+.0f}%, a128 {100 * (sum(E['still a128']) / s - 1):+.0f}% against r8 standing still")
def sq(ps):      # against the mean of the players' shares in ps, each (share, games)
    return lambda k, c: (val[k][c] - sum(p for p, _ in ps(k)) / len(ps(k))) ** 2 - sum(q(p, g) for p, g in ps(k)) / len(ps(k)) ** 2
t = lambda k, i: (float(T[k][3 + i]) / 4, 4)
table('ALL GAMES (the rule)', K, sq(lambda k: [t(k, 0), t(k, 1)]))
for what, f in (('TURN 1', lambda n: n <= 1), ('TURNS 2 TO 4', lambda n: 2 <= n <= 4), ('TURN 5 AND LATER', lambda n: n > 4)): table(what, [k for k in K if f(int(T[k][2]))], sq(lambda k: [t(k, 0), t(k, 1)]))
table("SALAMENCE'S GAMES ALONE", K, sq(lambda k: [t(k, 0)])); table("METAGROSS'S GAMES ALONE", K, sq(lambda k: [t(k, 1)]))
table('WHAT BOTH PLAYERS SHARE', K, lambda k, c: (val[k][c] - t(k, 0)[0]) * (val[k][c] - t(k, 1)[0]))
if len(sys.argv) > 4:
    U = rows(sys.argv[4], 9); L = [k for k in K if k in U]; u = lambda k, i: (float(U[k][3 + i]) / 2, 2)
    table('THE 400-STEP GAMES', L, sq(lambda k: [u(k, 0), u(k, 1)])); table("THE 400-STEP GAMES, METAGROSS'S ALONE", L, sq(lambda k: [u(k, 1)]))
    table('WHAT THE 100-STEP AND THE 400-STEP GAMES SHARE', L, lambda k, c: (val[k][c] - (t(k, 0)[0] + t(k, 1)[0]) / 2) * (val[k][c] - (u(k, 0)[0] + u(k, 1)[0]) / 2))
