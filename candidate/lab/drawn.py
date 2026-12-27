"""drawn.py T23 D23: is r8 nearer to games whose moves are drawn from the mix (D23) than to games of the likeliest moves (T23)? Same positions, two players with 4 games each; the dice of the games are taken
out of the squared errors; 95% intervals from 2,000 redraws of the positions. The rule: r8's squared error lower by a third or more, the interval of the difference clear of zero."""
import sys, math, random
N = ['r8', 'J0', 'J0.5', 'n122']
def rd(f):
    o = {}
    for l in open(f):
        w = l.split()
        if len(w) == 9: y = [float(x) / 4 for x in w[3:5]]; o[int(w[0])] = (int(w[2]), sum(y) / 2, sum(p * (1 - p) / 3 for p in y) / 4, [float(x) for x in w[5:]])
    return o
A, B = rd(sys.argv[1]), rd(sys.argv[2]); K = sorted(set(A) & set(B)); n = len(K); rnd = random.Random(1); root = lambda e: 100 * math.sqrt(max(0, e))
print(f'{n} positions; {sum(abs(A[k][3][0] - B[k][3][0]) > 2e-5 for k in K)} whose r8 value differs (must be 0)')
D = [[rnd.randrange(n) for _ in range(n)] for _ in range(2000)]
print(f'the two truths are {root(sum((A[k][1] - B[k][1]) ** 2 - A[k][2] - B[k][2] for k in K) / n):.1f} points apart, typically')
for what, U in (('all', K), ('turn 1', [k for k in K if A[k][0] <= 1]), ('later', [k for k in K if A[k][0] > 1])):
    m = len(U); D = [[rnd.randrange(m) for _ in range(m)] for _ in range(2000)]; print(f'{what}: {m} positions')
    for i, name in enumerate(N):
        a, b = [[(X[k][3][i] - X[k][1]) ** 2 - X[k][2] for k in U] for X in (A, B)]; z = sorted(sum(b[j] for j in d) / sum(a[j] for j in d) - 1 for d in D); u = sorted(sum(b[j] - a[j] for j in d) / m for d in D)
        print(f'  {name:5s} likeliest moves {root(sum(a) / m):.1f}, drawn moves {root(sum(b) / m):.1f} points; squared {100 * (sum(b) / sum(a) - 1):+.0f}% [{100 * z[50]:+.0f}, {100 * z[1949]:+.0f}], difference {1e4 * sum(y - x for x, y in zip(a, b)) / m:+.0f} [{1e4 * u[50]:+.0f}, {1e4 * u[1949]:+.0f}]')
