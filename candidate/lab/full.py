"""full.py FILE SLOW: reads the full-time run of two arms (`queue/switches2.sh`; rule in LOG.md, Dec 27, "The full-time run: the manager's design"). Only when all 10,000 pairs are there.
full.py --time FILE SLOW: the check of the first 200 pairs: seconds a choice for both sides and choices that overran. Never shows a score."""
import sys, numpy as np
clock = sys.argv[1] == '--time'; f, slow = sys.argv[1 + clock:]; w = [l.split() for l in open(f) if l.endswith(' .\n') and len(l.split()) == 10]; ARM = [('00004500', '00000000'), ('00204500', '00004500')]
assert all((x[1], x[2]) == ARM[int(x[0]) % 2] for x in w) and len({x[0] for x in w}) == len(w)
if not clock and len(w) != 10000: sys.exit(f'{len(w)} of 10000 pairs: not complete, nothing is read')
late = [l.split() for l in open(slow) if l.startswith('slow ')]
for k in (0, 1):
    v = [x for x in w if int(x[0]) % 2 == k]; t = np.array([[float(x[6]) / int(x[5]), float(x[8]) / int(x[7])] for x in v]); d = t[:, 0] - t[:, 1]
    print(f'arm {k + 1}: {len(v)} pairs, seconds a choice {t[:, 0].mean():.4f} with, {t[:, 1].mean():.4f} without, difference {d.mean():+.4f} +- {1.96 * d.std() / len(d) ** .5:.4f}, slowest pair mean {t.max():.3f}')
print('choices over 1.15 s:', len(late), 'of', sum(int(x[5]) + int(x[7]) for x in w), {m: sum(l[1] == m for l in late) for m in sorted({l[1] for l in late})}, 'longest', max((float(l[2]) for l in late), default=0))
if clock: sys.exit()
for k, z, name in ((0, 1.96, 'arm 1, the set of three against none, 95%'), (1, 2.576, 'arm 2, their likeliest replies on top, 99%')):
    y = np.array([float(x[3]) for x in w if int(x[0]) % 2 == k]) * 50; e = y.std(ddof=1) / len(y) ** .5; print(f'{name}: {y.mean():.2f} [{y.mean() - z * e:.2f}, {y.mean() + z * e:.2f}] over {2 * len(y)} games:', 'PASSES' if y.mean() - z * e > 50 else 'DOES NOT PASS', f'(95%: +- {1.96 * e:.2f})')
