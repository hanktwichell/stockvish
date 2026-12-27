"""values.py T23 V23 [S23 [WHO]] (S23 may be /dev/null): the networks and searches of V23 (`bin/truth.rs` with REPS 0: r8's search at 100 steps, at one second, then seven networks) against the truth of T23 (the same positions, two players
with 4 games each, 100 steps), all, by turn and paired with r8. S23: the first positions again with 2 games each at 400 steps: how much of the error is only our truth being played by quick searches.
Squared errors have the dice of the games taken out; percentages are against r8's, 95% intervals from 2,000 redraws of the positions.
WHO: `bin/who.rs`, which teams a position comes from; then also apart for the 41 development teams that share at most four species with any six the networks learned from (named by Salamence's session)."""
import sys, math, random
N = ['r8', 'J0', 'J0.5', 'n122', 'a64', 'b64', 'a128']; C = ['s100', 's1000'] + N; MIX = [('r8', 'n122'), ('r8', 'n122', 'J0'), ('b64', 'n122', 'J0'), ('a128', 'n122', 'J0'), ('b64', 'a128')]
lo = lambda p: math.log(min(max(p, 1e-4), 1 - 1e-4) / (1 - min(max(p, 1e-4), 1 - 1e-4)))
av = lambda v: 1 / (1 + math.exp(-sum(map(lo, v)) / len(v)))
def truth(f, R):
    o = {}
    for l in open(f):
        w = l.split()
        if len(w) != 9: continue
        y = [float(x) / R for x in w[3:5]]; o[int(w[0])] = (int(w[1]), int(w[2]), sum(y) / 2, sum(p * (1 - p) / (R - 1) for p in y) / 4, float(w[5]))
    return o
T = truth(sys.argv[1], 4); X = []; odd = 0
for l in open(sys.argv[2]):
    w = l.split()
    if len(w) != 2 + len(C) or int(w[0]) not in T: continue
    v = dict(zip(C, map(float, w[2:]))); k, turn, t, q, old = T[int(w[0])]; odd += abs(old - v['r8']) > 2e-5 or turn != int(w[1])
    for m in MIX: v['+'.join(m)] = av([v[x] for x in m])
    X.append((int(w[0]), 'turn 1' if turn <= 1 else 'turns 2 to 4' if turn <= 4 else 'turn 5 and later', v, t, q))
print(f'{len(X)} positions; {odd} whose turn or r8 value differs from the truth file (must be 0)')
root = lambda e: 100 * math.sqrt(max(0, e)); rnd = random.Random(1)
def table(X, what, e):
    B = [e(x, 'r8') for x in X]; n = len(X); D = [[rnd.randrange(n) for _ in range(n)] for _ in range(2000)]; bs = [sum(B[i] for i in k) / n for k in D]; q = sorted(bs)
    print(f"{what}: {n} positions; r8's typical error {root(sum(B) / n):.1f} points [{root(q[50]):.1f}, {root(q[1949]):.1f}]")
    for c in X[0][2]:
        if c == 'r8': continue
        E = [e(x, c) for x in X]; z = sorted((sum(E[i] for i in k) / n) / b - 1 for k, b in zip(D, bs)); print(f'  {c:12s} {root(sum(E) / n):5.1f} points; squared, against r8 {100 * (sum(E) / sum(B) - 1):+.0f}% [{100 * z[50]:+.0f}, {100 * z[1949]:+.0f}]')
sq = lambda x, c: (x[2][c] - x[3]) ** 2 - x[4]
table(X, 'ALL', sq)
for w in ('turn 1', 'turns 2 to 4', 'turn 5 and later'): table([x for x in X if x[1] == w], w.upper(), sq)
if len(sys.argv) > 4:
    FAR = {int(x) - 1 for x in '1 2 3 4 6 7 8 9 11 12 16 19 20 22 24 26 27 30 31 35 38 39 42 49 51 53 54 60 62 63 68 70 73 75 76 84 87 88 90 93 100'.split()}; W = {int(w[0]): (int(w[1]), int(w[2]), w[3]) for w in map(str.split, open(sys.argv[4]))}
    print(f"teams known for {sum(W[x[0]][2] == '1' for x in X if x[0] in W)} positions")
    for k, w in ((2, 'BOTH TEAMS FAR FROM THE TRAINING TEAMS'), (1, 'ONE OF THEM'), (0, 'NEITHER')): table([x for x in X if x[0] in W and W[x[0]][2] == '1' and sum(t in FAR for t in W[x[0]][:2]) == k], w, sq)
if len(sys.argv) > 3:
    U = truth(sys.argv[3], 2); Y = [x for x in X if x[0] in U]
    if not Y: sys.exit()
    # the error that both truths see (their dice are apart, so nothing has to be taken out)
    table(Y, 'AGAINST THE 100-STEP GAMES, the positions played again', sq)
    table(Y, 'AGAINST THE 400-STEP GAMES', lambda x, c: (x[2][c] - U[x[0]][2]) ** 2 - U[x[0]][3])
    table(Y, 'WHAT BOTH SEE', lambda x, c: (x[2][c] - x[3]) * (x[2][c] - U[x[0]][2]))
    table([x for x in Y if x[1] == 'turn 1'], 'WHAT BOTH SEE, turn 1', lambda x, c: (x[2][c] - x[3]) * (x[2][c] - U[x[0]][2]))
    a, b, c = [[f(x) for x in Y] for f in (lambda x: sq(x, 'r8'), lambda x: (x[2]['r8'] - x[3]) * (x[2]['r8'] - U[x[0]][2]), lambda x: (x[3] - U[x[0]][2]) ** 2 - x[4] - U[x[0]][3])]
    z = sorted(1 - sum(b[i] for i in k) / sum(a[i] for i in k) for k in ([rnd.randrange(len(Y)) for _ in Y] for _ in range(2000)))
    print(f"share of r8's squared error that the 400-step games don't confirm: {100 * (1 - sum(b) / sum(a)):.0f}% [{100 * z[50]:.0f}, {100 * z[1949]:.0f}]; the two truths are {root(sum(c) / len(c)):.1f} points apart, typically")
