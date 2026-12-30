"""look.py GAMES.xz...: the one look at a match. Score of the side named by KEY (told, or infer), interval by pairs; faults as in candidate/repair/without.py."""
import sys, json, math, lzma, collections, os
K = os.environ.get("KEY", "told")
P = {}; W = collections.Counter(); T = collections.Counter(); bad = set(); modes = collections.Counter(); slow = [0, 0]
for f in sys.argv[1:]:
    for l in lzma.open(f, 'rt'):
        x = json.loads(l); w = x['winner']; W[str(w)] += 1
        assert w in (None, K, 'g3'), w
        P.setdefault(x['pair'], []).append(0.5 if w is None else float(w == K))
        for z, s in enumerate((K, 'g3')):
            t = x['trouble'].get(s, {})
            for k, v in t.items():
                if v: T[s, k] += v
            if any(v for k, v in t.items() if k != 'trapped') or x['slow'][z] > 3000: bad.add(x['pair'])
            slow[z] = max(slow[z], x['slow'][z])
assert all(len(v) == 2 for v in P.values()) and len(P) == 2000, (len(P), collections.Counter(map(len, P.values())))
def say(name, v):
    n = len(v); m = sum(v) / n; e = 196 * math.sqrt(sum((a - m) ** 2 for a in v) / (n - 1) / n)
    print(f'{name}: {100 * m - 50:+.2f} points, score {100 * m:.2f} [{100 * m - e:.2f}, {100 * m + e:.2f}], {n} pairs')
say('all pairs', [sum(v) / 2 for v in P.values()]); say('without faulted pairs', [sum(v) / 2 for k, v in P.items() if k not in bad])
print('winners', dict(W)); print('trouble', {f'{a} {b}': v for (a, b), v in T.items()}); print('pairs with a fault', len(bad), 'slowest ms', slow)
