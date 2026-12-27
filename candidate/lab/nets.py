"""nets.py T23 X23 NAMES: networks alone against how the games of T23 end (`bin/truth.rs`; X23: the same positions, REPS 0, only networks; NAMES: a file with those networks' paths in order, r8 first).
Squared error with the dice of the games taken out, against r8 and against n122 (metagross.bin), 95% from 2,000 redraws of the positions. Name BASE:NAME pairs after the file for more comparisons, by file name without .bin."""
import sys, random, os
T = {int(w[0]): w for w in (l.split() for l in open(sys.argv[1])) if len(w) == 9}
P = [x.replace('mg=', '')[:-4].split('/') for x in open(sys.argv[3]).read().split()]; N = [{'salamence': 'r8', 'metagross': 'n122'}.get(p[-1], p[-1] if p[-2] == 'r10' else p[-2] + p[-1]) for p in P]
X = {int(w[0]): w for w in (l.split() for l in open(sys.argv[2])) if len(w) == 2 + len(N)}; K = sorted(set(T) & set(X)); n = len(K); rnd = random.Random(1)
print(f'{n} positions; {sum(abs(float(T[k][5]) - float(X[k][2])) > 2e-5 for k in K)} whose r8 value differs (must be 0)')
def err(i):
    o = []
    for k in K:
        a, b = float(T[k][3]) / 4, float(T[k][4]) / 4; o.append((float(X[k][2 + i]) - (a + b) / 2) ** 2 - (a * (1 - a) + b * (1 - b)) / 3 / 4)
    return o
E = {m: err(i) for i, m in enumerate(N)}; D = [[rnd.randrange(n) for _ in range(n)] for _ in range(2000)]; S = {m: [sum(map(e.__getitem__, d)) for d in D] for m, e in E.items()}
def rel(m, b): z = sorted(x / y - 1 for x, y in zip(S[m], S[b])); return f'{100 * (sum(E[m]) / sum(E[b]) - 1):+.0f}% [{100 * z[50]:+.0f}, {100 * z[1949]:+.0f}]'
for m in N: print(f'{m:8s} {100 * max(0, sum(E[m]) / n) ** .5:5.1f} points; squared, against r8 {rel(m, "r8"):18s} against n122 {rel(m, "n122")}')
for q in sys.argv[4:]: b, m = q.split(':'); print(f'{m} against {b}: {rel(m, b)}')
