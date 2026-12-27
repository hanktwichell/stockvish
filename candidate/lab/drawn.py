"""drawn.py T23 D23: is r8 nearer to games like the ones it learned from? T23: from every position Salamence's search plays itself 4 times to the end, 100 steps, likeliest moves (its first column). D23: the same
positions, again Salamence against itself, 4 games a column: moves drawn from the mix at 100 steps, and moves chosen about as in the self-play r8 learned from (`own:` of `bin/truth.rs`). Metagross's column of T23 stands beside them.
The dice of the games are taken out of the squared errors; 95% intervals from 2,000 redraws of the positions. Drawn moves are looser play, whose results lie nearer to even, so there is less to get wrong: the
share of the truth's variance (dice out) that a judge leaves unexplained is given too. The rule, for each column of D23 against Salamence's of T23: r8's squared error AND its unexplained share lower by a third or
more, both differences clear of zero. Every redraw takes a position with all its games, T23's likeliest moves included; D23 is played with its own dice. The last lines say which column passes."""
import sys, math, random
N = ['r8', 'J0', 'J0.5', 'n122']
def rd(f, c):
    o = {}
    for l in open(f):
        w = l.split()
        if len(w) == 9: y = float(w[3 + c]) / 4; o[int(w[0])] = (int(w[2]), y, y * (1 - y) / 3, [float(x) for x in w[5:]])
    return o
A, M = rd(sys.argv[1], 0), rd(sys.argv[1], 1); B = [rd(sys.argv[2], c) for c in (0, 1)]; K = sorted(set(A) & set(B[0])); rnd = random.Random(1); root = lambda e: 100 * math.sqrt(max(0, e))
def share(R, e): t = [r[1] for r in R]; c = sum(t) / len(t); return sum(e) / (sum((x - c) ** 2 for x in t) - sum(r[2] for r in R))
verdict = []
print(f'{len(K)} positions; {sum(abs(A[k][3][0] - B[0][k][3][0]) > 2e-5 for k in K)} whose r8 value differs (must be 0)')
for what, U in (('ALL', K), ('TURN 1', [k for k in K if A[k][0] <= 1]), ('LATER', [k for k in K if A[k][0] > 1])):
    m = len(U); D = [[rnd.randrange(m) for _ in range(m)] for _ in range(2000)]; print(f'{what}: {m} positions')
    for i, name in enumerate(N):
        e = lambda X: [(X[k][3][i] - X[k][1]) ** 2 - X[k][2] for k in U]; a = e(A); sa = share([A[k] for k in U], a)
        print(f"  {name}: Salamence's likeliest moves {root(sum(a) / m):.1f} points, unexplained {100 * sa:.1f}%")
        for col, X in (('drawn moves, 100 steps', B[0]), ('moves as in its self-play', B[1]), ("Metagross's likeliest moves", M)):
            b = e(X); sb = share([X[k] for k in U], b); z = sorted((sum(b[j] for j in d) / sum(a[j] for j in d) - 1, sum(b[j] - a[j] for j in d) / m) for d in D)
            u = sorted(x[1] for x in z); w = [(lambda p, q: (q / p - 1, q - p))(share([A[U[j]] for j in d], [a[j] for j in d]), share([X[U[j]] for j in d], [b[j] for j in d])) for d in D] if i == 0 else None
            if w and what == 'ALL' and X is not M: verdict.append((col, sum(b) / sum(a) <= 2 / 3 and u[1949] < 0 and sb / sa <= 2 / 3 and sorted(x[1] for x in w)[1949] < 0))
            print(f'    {col}: {root(sum(b) / m):.1f} points; squared {100 * (sum(b) / sum(a) - 1):+.0f}% [{100 * z[50][0]:+.0f}, {100 * z[1949][0]:+.0f}], difference {1e4 * (sum(b) - sum(a)) / m:+.0f} [{1e4 * u[50]:+.0f}, {1e4 * u[1949]:+.0f}]; unexplained {100 * sb:.1f}%' +
                  (f', {100 * (sb / sa - 1):+.0f}% [{100 * sorted(x[0] for x in w)[50]:+.0f}, {100 * sorted(x[0] for x in w)[1949]:+.0f}], difference {100 * (sb - sa):+.1f} [{100 * sorted(x[1] for x in w)[50]:+.1f}, {100 * sorted(x[1] for x in w)[1949]:+.1f}]' if w else ''))
for col, ok in verdict: print(f"{'PASSES' if ok else 'does not pass'}: {col}")
