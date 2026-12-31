"""read.py FILE...: the check of `README.md`. One look, when all 2,000 games are there.
Points a game for one side: (its share - our share) in the new games of the kept turn, times half of the game's turns to choose from; 0 where the quick games named our own move. 95% by games."""
import sys, math
L = {}
for f in sys.argv[1:]:
    for l in open(f):
        w = l.split()
        if not w or w[-1] != ';': continue
        g = int(w[0]); assert g not in L or L[g][:-2] == w[:-2], f'game {g} twice and different'; L[g] = w
X = []; none = 0
for g, w in sorted(L.items()):
    if w[2] == 'none': none += 1; X.append(dict(g=g, closed=w[1] == '1', turn=0, off=False, gain=0.0, quick=0.0, slow=None, slow1=None, M=0)); continue
    i = w.index('|'); mv = [m.split(':') for m in w[6:i]]; best, M, a, b, K, c, d = (float(x) for x in w[i + 1:i + 8]); best = int(best); half = 50 * int(w[4])
    q = [float(m[3]) / float(m[4]) for m in mv]
    X.append(dict(g=g, closed=w[1] == '1', turn=int(w[3]), off=best > 0, gain=half * (b - a) / M if best else 0.0, quick=half * (q[best] - q[0]) if best else 0.0, slow=(b - a) / M * 100 if best and K else None, slow1=(d - c) / K * 100 if best and K else None, M=M if best else 0))
def ci(v):
    n = len(v); m = sum(v) / n; return m, 1.96 * math.sqrt(sum((x - m) ** 2 for x in v) / (n - 1) / n)
print(f"{len(L)} games (2,000 wanted), {none} without a turn to choose (counted as 0); {sum(x['off'] for x in X)} disagreements, {sum(2 * x['M'] for x in X):.0f} new games")
m, e = ci([x['gain'] for x in X]); print(f"THE RULE: {m:+.2f} ± {e:.2f} [{m - e:+.2f}, {m + e:+.2f}] points a game; bar 7.2 in the middle: {'GOES ON' if m >= 7.2 else 'DROPPED'}{'' if m >= 7.2 or m + e < 7.2 else ', but the interval still holds 7.2: not ruled out'}")
print('Described only:'); m, e = ci([x['quick'] for x in X]); print(f"  by the quick games that chose the move (too kind by construction): {m:+.2f} ± {e:.2f}")
for what, f in (('open sheets', lambda x: not x['closed']), ('closed sheets', lambda x: x['closed']), ('turn 1', lambda x: x['turn'] == 1), ('turns 2 to 4', lambda x: 2 <= x['turn'] <= 4), ('turn 5 and later', lambda x: x['turn'] > 4)):
    Y = [x for x in X if f(x)]
    if len(Y) > 1: m, e = ci([x['gain'] for x in Y]); print(f"  {what}: {m:+.2f} ± {e:.2f} ({len(Y)} turns, {sum(x['off'] for x in Y)} disagreements)")
Y = [x for x in X if x['slow'] is not None]
if len(Y) > 1: (m, e), (n, f) = ci([x['slow'] for x in Y]), ci([x['slow1'] for x in Y]); print(f"  the same {len(Y)} disagreements, points a TURN: {m:+.2f} ± {e:.2f} at 100 steps, {n:+.2f} ± {f:.2f} at 1,822 steps (one second)")
