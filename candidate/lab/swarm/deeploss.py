"""deeploss.py W: beside the match of deep.sh, for information only: the loss of who won on games none of the three networks learned from, for the parent, the control (12,000 steps on normal games) and the new one (12,000 on longer searches). (1) normal games: every shard in W/deep/normal/*.pack; (2) long games: the twentieth held back from training (apart.py).
Paired by game, 95% intervals from 1,000 redraws of the games. Writes W/deep/loss.txt."""
import sys, os, glob, subprocess, time
import numpy as np, torch
W = sys.argv[1]; SW = os.path.dirname(os.path.abspath(__file__)); D = W + '/deep'; sys.path[:0] = [SW, W + '/sal/salamence/train']; from model import Tables, make, batch, losses; from frombin import from_bin
T = Tables(W + '/tables.json'); torch.set_num_threads(4); nets = []; t = time.time()
for f in ('parent', 'control', 'deep'): x = make(T, 'big:64:2:2'); from_bin(x, f'{D}/{f}.bin'); x.eval(); nets.append(x)
def read(files, held):
    L = {}
    for n in files:
        r = T.open(n); g = np.array(r['group']); ix = np.flatnonzero((g * np.uint32(2654435761) >> np.uint32(16)) % 20 == 0) if held else np.arange(len(g))
        for i in range(0, len(ix), 4096):
            b = np.array(r[ix[i:i + 4096]])
            with torch.no_grad(): v = np.stack([losses(x, batch(T, b), 0.0, False)[0].numpy() for x in nets], 1)
            k = n.split('.rec')[0]
            for j, x in zip(b['group'], v): s = L.setdefault((k, int(j)), np.zeros(4)); s[0] += 1; s[1:] += x
    return np.array(list(L.values()))
def say(name, A):
    m = A.sum(0); R = np.random.default_rng(1); z = np.array([np.bincount(R.integers(0, len(A), len(A)), minlength=len(A)) @ A for _ in range(1000)]); o = f'{name}: {len(A)} games, {int(m[0])} positions, parent {m[1] / m[0]:.5f}, control {m[2] / m[0]:.5f}, long {m[3] / m[0]:.5f}\n'
    for a, b, w in ((1, 2, 'control over parent'), (1, 3, 'long over parent'), (2, 3, 'long over control')): lo, hi = np.percentile((z[:, a] - z[:, b]) / z[:, 0], [2.5, 97.5]); o += f'  {w}: better by {(m[a] - m[b]) / m[0]:+.5f} [{lo:+.5f}, {hi:+.5f}]\n'
    return o
os.makedirs(D + '/tmp', exist_ok=True); N = []
for p in sorted(glob.glob(D + '/normal/*.pack')): q = D + '/tmp/' + os.path.basename(p)[:-5]; subprocess.run([sys.executable, SW + '/pack.py', W, 'unpack', p, q], check=True); N += [q + '.rec', q + '.rec.val']
o = say('(1) normal games', read(N, False)) + say('(2) long games, held back', read([f + e for f in sorted(x[:-4] for x in glob.glob(D + '/sp/deep.*.rec')) for e in ('.rec', '.rec.val')], True))
for f in N: os.remove(f)
open(D + '/loss.txt', 'w').write(o + f'{time.time() - t:.0f} s\n')
