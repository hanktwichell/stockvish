"""Reads `calib` lines: said against true by kind, and the win chance with guessed sets less that with the true ones. Ranges by whole games."""
import sys, numpy as np, collections
F = collections.defaultdict(list); V = collections.defaultdict(list)
for l in open(sys.argv[1]):
    v = l.split()
    if v[0] == 'F': F[int(v[1]), v[2]].append((float(v[3]), float(v[4]), float(v[5]), int(v[6]), int(v[7])))
    else: V[int(v[1])].append([float(x) for x in v[2:6]])
def rng(x, g):
    u, i = np.unique(g, return_inverse=True); s = np.bincount(i, x - x.mean()); return 1.96 * (s ** 2).sum() ** .5 / len(x)
B = [0, .02, .05, .1, .2, .35, .5, .65, .8, .9, .98, 1.01]
for (w, k), x in sorted(F.items()):
    x = np.array(x); p, y = x[:, 1], x[:, 2]; q = np.clip(p, .005, .995); print(f'way {w} {k}: loss {-(y * np.log(q) + (1 - y) * np.log(1 - q)).mean():.4f}, n {len(x)}; said/true:', ' '.join(f'{100 * p[m].mean():.0f}/{100 * y[m].mean():.0f}' for a, b in zip(B, B[1:]) if (m := (p >= a) & (p < b)).sum() > 200), '| active', f'{-(y * np.log(q) + (1 - y) * np.log(1 - q))[x[:, 0] == 1].mean():.4f}' if (x[:, 0] == 1).any() else '')
for w, x in sorted(V.items()):
    x = np.array(x); d = 100 * (x[:, 0] - x[:, 1]); e = 100 * (x[:, 1] - x[:, 2]); print(f'way {w}: win chance with guesses less with the true sets {d.mean():+.2f} +-{rng(d, x[:, 3]):.2f} (rms {(d ** 2).mean() ** .5:.1f}); rebuilt with the true sets less the game itself {e.mean():+.3f} (rms {(e ** 2).mean() ** .5:.2f}); {len(x)} positions of {len(np.unique(x[:, 3]))} games')
