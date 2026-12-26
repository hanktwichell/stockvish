"""reads.py NORMAL.txt READ.txt: how soon can a player notice that it is being read? `cl` with READS=1 appends to each pair the first player's per-turn "read" values:
how much better the opponent's choice was against the move we made than their mix would have done on average. NORMAL: games against an ordinary opponent, READ: against one that knows our move.
A running log-likelihood ratio of two normals with the measured means and spreads; alarm at a threshold that raises a false alarm in at most 1 or 5% of runs of 100 games."""
import sys, random, statistics as st
def seqs(p): return [[float(x) for x in l.split()[3:]] for l in open(p) if l.strip() and l[0] != '#' and len(l.split()) > 3]
a, b = seqs(sys.argv[1]), seqs(sys.argv[2])
fa, fb = [x for g in a for x in g], [x for g in b for x in g]
ma, sa, mb, sb = st.mean(fa), st.pstdev(fa), st.mean(fb), st.pstdev(fb)
print(f'ordinary: mean {ma:+.4f} spread {sa:.4f} ({len(fa)} turns, {len(a)} games); read: mean {mb:+.4f} spread {sb:.4f} ({len(fb)} turns, {len(b)} games)')
s = (sa + sb) / 2
def run(games, n, cap, r):
    """Highest value and the first game at which each level is passed, over n games drawn with replacement; the sum never falls below 0."""
    c = 0.0; top = []; hi = 0.0
    for _ in range(n):
        for x in r.choice(games):
            x = max(-cap, min(cap, x)); c = max(0.0, c + (mb - ma) / (s * s) * (x - (ma + mb) / 2)); hi = max(hi, c)
        top.append(hi)
    return top
r = random.Random(1); cap = 3 * s
null = sorted(run(a, 100, cap, r)[-1] for _ in range(2000))
for q in (0.05, 0.01):
    h = null[int(len(null) * (1 - q))]
    t = []
    for _ in range(2000):
        w = run(b, 100, cap, r); t.append(next((i + 1 for i, v in enumerate(w) if v > h), 101))
    t.sort(); print(f'false alarm in {q:.0%} of 100-game runs: noticed after {t[1000]} games at the median, {t[1800]} at the 90th percentile, never in {sum(x > 100 for x in t) / 20:.1f}%')
