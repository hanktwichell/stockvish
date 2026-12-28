"""final.py half|all DIR [HELPERS LOTS PAIRS]: reads the deciding match from DIR/N.I.games (helper N, lot I; from final.sh). HELPERS 1,3,4,5,6; LOTS 16; PAIRS 100.
half: the first half of every machine's lots; prints only STOP (upper end under 50.5: may stop, for failure) or GO ON, never the score. all: the one look, by pairs. Refuses when a game is missing or double."""
import sys, os
import numpy as np
what, D = sys.argv[1:3]; hs = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '1,3,4,5,6').split(',')]; lots, P = (int(x) for x in (sys.argv[4:6] if len(sys.argv) > 5 else (16, 100)))
def lot(n, i):
    r = [l.split() for l in open(f'{D}/{n}.{i}.games')]; s = {}; assert len({x[0] for x in r}) == 1, (n, i)
    for x in r: s[int(x[1]), int(x[2])] = float(x[5])
    assert len(r) == 2 * P and sorted(s) == [(g, k) for g in range(P) for k in (0, 1)], (n, i, 'games missing or double')
    return r[0][0], np.array([(s[g, 0] + s[g, 1]) / 2 for g in range(P)]), np.array([[int(x[6]), int(x[7]), int(x[8])] for x in r]), [s[g, k] for g in range(P) for k in (0, 1)]
R = {(n, i): lot(n, i) for n in hs for i in range(1, (lots // 2 if what == 'half' else lots) + 1)}; assert len({v[0] for v in R.values()}) == len(R), 'a seed twice'
def ci(v): return 100 * v.mean(), 196 * v.std(ddof=1) / len(v) ** 0.5
m, e = ci(np.concatenate([v[1] for v in R.values()]))
if what == 'half': print('STOP' if m + e < 50.5 else 'GO ON', f'({len(R)} lots read)'); sys.exit()
print(f'{m:.2f} ± {e:.2f} [{m - e:.2f}, {m + e:.2f}] over {2 * P * len(R)} games: {"PASSED" if m - e > 50 else "MISSED"}'); t = np.concatenate([v[2] for v in R.values()]).sum(0)
print(f'milliseconds a turn: new {t[1] / t[0]:.0f}, c64 {t[2] / t[0]:.0f}; draws {sum(x == 0.5 for v in R.values() for x in v[3])}')
for n in hs: a, b = ci(np.concatenate([R[n, i][1] for i in range(1, lots + 1)])); print(f'helper {n}: {a:.1f} ± {b:.1f}')
