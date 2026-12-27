"""share.py W FILES FIRST:LAST KFIRST:KLAST PARENT TOGETHER APART: the mark of the test. Loss of who won, on games no network learned from: the held-out twentieth of shards FIRST..LAST and all of KFIRST..KLAST. Gain = the parent's loss less the network's;
share = gain of training apart / gain of training together. 95% intervals from redrawn games (2,000). Works: share at least 75% and lower end above 50%; doesn't: share under 50%; between: the one repair.
With a fourth network (apart with fading momentum) also its share, and the paired difference of the two on the same games: the big run takes the better one if that is clear of zero, else the fixed one."""
import sys, os, json
import numpy as np, torch
from frombin import from_bin
w, files, tr, me, *nets = sys.argv[1:]; sys.path.insert(0, w + '/sal/salamence/train'); from model import Tables, make, batch, losses
T = Tables(w + '/tables.json'); torch.set_num_threads(4); M = []
for f in nets: n = make(T, os.environ.get('NET', 'big:64:2:2')); from_bin(n, f); n.eval(); M.append(n)
L = {}
rng = lambda x: range(int(x.split(':')[0]), int(x.split(':')[1]) + 1)
for q, all_ in [(q, 0) for q in rng(tr)] + [(q, 1) for q in rng(me)]:
    for e in ('.rec', '.rec.val'):
        r = T.open(f'{w}/sp/' + files.format(q) + e); g = np.array(r['group']); ix = np.arange(len(g)) if all_ else np.flatnonzero((g * np.uint32(2654435761) >> np.uint32(16)) % 20 == 0)
        for i in range(0, len(ix), 4096):
            b_ = np.array(r[ix[i:i + 4096]])
            with torch.no_grad(): v = np.stack([losses(n, batch(T, b_), 0.0, False)[0].numpy() for n in M], 1)
            for k, x in zip(b_['group'], v): s = L.setdefault(int(k), np.zeros(1 + len(M))); s[0] += 1; s[1:] += x
A = np.array(list(L.values())); m = A[:, 1:].sum(0) / A[:, 0].sum(); print(f'{len(A)} games, {int(A[:, 0].sum())} positions; loss: ' + ', '.join(f'{n} {x:.5f}' for n, x in zip(('parent', 'together', 'apart', 'fading'), m)))
R = np.random.default_rng(1); B = []
for _ in range(2000): k = np.bincount(R.integers(0, len(A), len(A)), minlength=len(A)); z = k @ A; B.append(z[1:] / z[0])
B = np.array(B); g = B[:, :1] - B[:, 1:]; q = lambda v: np.percentile(v, [2.5, 97.5]); gt, ga = m[0] - m[1], m[0] - m[2]
print(f'gain together {gt:.5f} {q(g[:, 0])}, apart {ga:.5f} {q(g[:, 1])}'); s = ga / gt; lo, hi = q(g[:, 1] / g[:, 0])
if q(g[:, 0])[0] <= 0: print('TRAINING TOGETHER SHOWS NO GAIN: the test can say nothing')
else: print(f'share kept {100 * s:.0f}% [{100 * lo:.0f}, {100 * hi:.0f}]:', 'WORKS' if s >= .75 and lo > .5 else "DOESN'T WORK" if s < .5 else 'BETWEEN: the one repair, fading momentum (fade.sh), by the same marks')
if len(m) > 3 and q(g[:, 0])[0] > 0:
    s = (m[0] - m[3]) / gt; lo, hi = q(g[:, 2] / g[:, 0]); print(f'share kept by fading {100 * s:.0f}% [{100 * lo:.0f}, {100 * hi:.0f}]:', 'WORKS' if s >= .75 and lo > .5 else "DOESN'T WORK" if s < .5 else 'BETWEEN')
    d = m[3] - m[2]; lo, hi = q(B[:, 3] - B[:, 2]); print(f'loss of fading less loss of fixed {d:+.5f} [{lo:+.5f}, {hi:+.5f}]:', 'FADING is better' if hi < 0 else 'FIXED is better' if lo > 0 else 'not clear: FIXED')
