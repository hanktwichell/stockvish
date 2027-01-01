"""recount_gain.py DIR: the builder's own count of the gain check (candidate/tracks/port, ceil1 and ceil2), written apart from ceiling.py and before any score was seen. DIR holds ceil{1,2}.{0..9}.{twin,seen}.txt.xz."""
import lzma, sys, hashlib
from collections import defaultdict
from statistics import mean, stdev
d = sys.argv[1]; won = {}; h = hashlib.sha256()
for st in (1, 2):
    for k in range(10):
        for arm in ('seen', 'twin'):
            raw = lzma.open(f'{d}/ceil{st}.{k}.{arm}.txt.xz').read(); h.update(raw)
            for line in raw.decode().splitlines():
                run, game, w = line.split()[:3]; key = st, arm, int(run), int(game)
                assert key not in won, ('double', key); assert int(run) // 4 == k, ('wrong part', key); assert w in ('0', '1', '0.5'), key; won[key] = float(w)
want = {(s, a, r, g) for s in (1, 2) for a in ('seen', 'twin') for r in range(40) for g in range(100)}; assert set(won) == want, (len(won), len(want ^ set(won)))
unit = defaultdict(float)
for (s, a, r, g), w in won.items(): unit[s, r // 2] += (w if a == 'seen' else -w) / 2   # two runs of 100: points of a hundred
def line(name, v): m = mean(v); e = {40: 2.0227, 20: 2.0930}[len(v)] * stdev(v) / len(v) ** .5; print(f'{name}: {m:+.3f} ± {e:.3f} [{m - e:.3f}, {m + e:.3f}], {len(v)} pairs of runs'); return m
print('games', len(won), 'sha256 of all files', h.hexdigest()[:16]); m = line('seen less twin', list(unit.values())); print('needed +3:', 'GOES ON' if m >= 3 else 'CLOSED')
for s, n in ((1, 'n76'), (2, 'a64')): line(n, [v for (x, _), v in unit.items() if x == s])
for p, n in ((0, 'open'), (1, 'closed')): line(n, [v for (_, q), v in unit.items() if q % 2 == p])
for s in (1, 2): print('ceil%d' % s, {a: round(100 * mean(w for (x, b, _, _), w in won.items() if (x, b) == (s, a)), 2) for a in ('twin', 'seen')})
