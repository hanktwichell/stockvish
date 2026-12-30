"""read.py DIR: the one look at the 48,000 games, by the rule in README.md. Pairs of the two arms share teams, fours and seeds, so the gain is taken pair by pair."""
import re, sys
D = sys.argv[1]; ALL = [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 14]
def mean(v): m = sum(v) / len(v); return m, 1.96 * (sum((x - m) ** 2 for x in v) / (len(v) - 1) / len(v)) ** .5
def pairs(f):
    v = [l.split() for l in open(f)]; assert [int(a) for a, _ in v] == list(range(1000)), f; return [100 * float(b) for _, b in v]
got = {}
for k in ALL:
    p, t = pairs(f'{D}/plain.{k}.pairs'), pairs(f'{D}/told.{k}.pairs')
    a, b = map(int, re.search(rf'^habit {k}: a choice on (\d+) turns, kept (\d+)', open(f'{D}/plain.{k}.txt').read(), re.M).groups())
    c, d = map(int, re.search(r'^habit 0: a choice on (\d+) turns, kept (\d+)', open(f'{D}/told.{k}.txt').read(), re.M).groups()); assert c == d, k
    s, e = mean([100 - x for x in p]); g = [y - x for x, y in zip(p, t)]; own = 100 * b / a; ok = s >= 40 and own <= 80; got[k] = (ok, g)
    m, h = mean(g); print(f'habit {k:2}: scores {s:.2f} ± {e:.2f}; v1.3 keeps it by itself {b} of {a} = {own:.2f}; {"counts" if ok else "does NOT count"}; the told one gains {m:+.2f} ± {h:.2f}')
use = [k for k in ALL if got[k][0]][:8]; print('chosen:', use)
if len(use) < 6: print('fewer than six count: stop')
if use:
    m, h = mean([x for k in use for x in got[k][1]]); print(f'gain of the told one over the chosen: {m:+.2f} ± {h:.2f} [{m - h:.2f}, {m + h:.2f}];', 'lower end above 2.5' if m - h > 2.5 else 'lower end NOT above 2.5: the habit half of bar 3 cannot be passed with these')
