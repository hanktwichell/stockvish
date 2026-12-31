"""share.py T23 N23: how much of the judge's error did many more games take away? T23: how the 3,000 positions of seed 23 ended (`bin/truth.rs`, two players, 4 games each).
N23 (REPS 0, the same positions): searches of 500 steps with c64, r8 and w4, then old (Salamence v1.4's network), a64, b64, c64, r8, c128, w4 standing still. Squared error with the dice taken out; 95% from 2,000 redraws.
SHARE = 1 - r8's squared error / c64's, inside the search. c64 -> r8 is GREW times the games; for 20 times: 1 - (1 - SHARE) ** (ln 20 / ln GREW). The bar for a perfect judge is 1.5 / that share."""
import sys, math, random
GREW = 5.0
C = ['S c64', 'S r8', 'S w4', 'old', 'a64', 'b64', 'c64', 'r8', 'c128', 'w4']
rows = lambda f, n: {int(w[0]): w for w in (l.split() for l in open(f)) if len(w) == n}
T, V = rows(sys.argv[1], 9), rows(sys.argv[2], 2 + len(C)); K = sorted(set(T) & set(V)); n = len(K); rnd = random.Random(1)
v = {k: dict(zip(C, map(float, V[k][2:]))) for k in K}
print(f"{n} positions (3,000 wanted); {sum(abs(float(T[k][5]) - v[k]['old']) > 2e-5 for k in K)} whose old value differs (must be 0)")
D = [[rnd.randrange(n) for _ in range(n)] for _ in range(2000)]
def read(what, parts):
    def e(k, c):
        p = [float(T[k][3 + i]) / 4 for i in parts]; return (v[k][c] - sum(p) / len(p)) ** 2 - sum(x * (1 - x) / 3 for x in p) / len(p) ** 2
    E = {c: [e(k, c) for k in K] for c in C}; B = {c: [sum(E[c][i] for i in d) / n for d in D] for c in C}; print(what)
    for c in C: print(f'  {c:6s} {100 * math.sqrt(max(0, sum(E[c]) / n)):5.1f} points')
    for a, b in (('S c64', 'S r8'), ('S c64', 'S w4'), ('c64', 'r8'), ('c64', 'w4'), ('old', 'b64')):
        s = 1 - sum(E[b]) / sum(E[a]); z = sorted(1 - y / x for x, y in zip(B[a], B[b])); lo, hi = z[50], z[1949]; print(f'  {a} -> {b}: takes away {100 * s:.0f}% [{100 * lo:.0f}, {100 * hi:.0f}]')
        if (a, b) == ('S c64', 'S r8'):
            f = lambda s: 1 - (1 - s) ** (math.log(20) / math.log(GREW)) if s > 0 else 0
            for w, x in (('middle', s), ('upper end', hi)): print(f'     20 times the games, {w}: {100 * f(x):.0f}%' + (f', so a perfect judge must be worth {1.5 / f(x):.1f} points' if f(x) > 0 else ''))
read('ALL GAMES (this one counts)', (0, 1)); read("SALAMENCE'S GAMES ALONE", (0,)); read("METAGROSS'S GAMES ALONE", (1,))
