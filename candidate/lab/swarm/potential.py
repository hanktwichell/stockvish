"""potential.py W MYBRANCH ROOT: no games, only reading: how well do the networks we have judge who wins, on 40,000 normal games none of them learned from (helper 3's shards 6161 to 6164, by round 7's network)? c64 (v1.5's battle network), r8 (after our eight rounds), c128 (the wide one), a64, b64, and averages of their win chances.
What an average or the wide one knows more than the narrow one is what a new teacher could give. By phase: turn 1, turns 2 to 4, later. Loss of who won in nats, differences to c64 and to r8 paired by game, 95% intervals from 1,000 redraws. Also the policy's loss against the searches' mixes. Writes W/potential.txt and puts it on the branch."""
import sys, os, subprocess, time
import numpy as np, torch, torch.nn.functional as F
W, ME, ROOT = sys.argv[1:4]; SW = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [SW, W + '/sal/salamence/train']; from model import Tables, make, batch, losses; from frombin import from_bin
D = W + '/potential'; os.makedirs(D, exist_ok=True); t0 = time.time(); torch.set_num_threads(4); T = Tables(W + '/tables.json')
def get(path, ref, out):
    if not os.path.exists(out): open(out + '.new', 'wb').write(subprocess.run(['gh', 'api', f'repos/hanktwichell/vgc-engine/contents/{path}?ref={ref}', '-H', 'Accept: application/vnd.github.raw'], check=True, capture_output=True).stdout); os.replace(out + '.new', out)
get('swarm/r8.bin', 'claude/garchomp-helper-1', D + '/r8.bin'); S = []
for n in ('7863906f.6161.0c3b6665ae2dccea', '7863906f.6162.81d9ff259ae0092f', '7863906f.6163.ce9376e7ca9f8532', '7863906f.6164.0904bfb583f0bc5a'): get('swarm/games/' + n, 'claude/garchomp-helper-3', f'{D}/{n}.pack'); subprocess.run([sys.executable, SW + '/pack.py', W, 'unpack', f'{D}/{n}.pack', f'{D}/{n}'], check=True); S += [f'{D}/{n}.rec', f'{D}/{n}.rec.val']
N = {}
for k, f, a in (('c64', W + '/nets/c64.bin', 'big:64:2:2'), ('r8', D + '/r8.bin', 'big:64:2:2'), ('c128', W + '/nets/c128.bin', 'big:128:3:4'), ('a64', W + '/nets/a64.bin', 'big:64:2:2'), ('b64', W + '/nets/b64.bin', 'big:64:2:2')):
    for arch in (a, 'big:128:2:4'):
        try: x = make(T, arch); from_bin(x, f); break
        except Exception as e: err = e
    else: raise err
    x.eval(); N[k] = x
MIX = {'r8+c128': ('r8', 'c128'), 'c64+a64+b64': ('c64', 'a64', 'b64'), 'all five': tuple(N)}; names = list(N) + list(MIX); rows = {}; pol = np.zeros((len(N), 2))
for f in S:
    r = T.open(f); s = f.split('.rec')[0]
    for i in range(0, len(r), 4096):
        b0 = np.array(r[i:i + 4096]); b = batch(T, b0); y = b['outcome']; p = {}
        with torch.no_grad():
            for j, (k, x) in enumerate(N.items()): lv, full, w, _, v, _ = losses(x, b, 0.0, 'of' in b); p[k] = (torch.sigmoid(v[:, 0]) + 1 - torch.sigmoid(v[:, 1])) / 2; pol[j] += (float((full * w).sum()), float(w.sum())) if 'of' in b else 0
            for k, m in MIX.items(): p[k] = sum(p[q] for q in m) / len(m)
            L = np.stack([F.binary_cross_entropy(p[k].clamp(1e-6, 1 - 1e-6), y, reduction='none').numpy() for k in names], 1)
        for g, tn, l in zip(b0['group'], b0['turn'], L): a = rows.setdefault((s, int(g)), np.zeros((3, 1 + len(names)))); h = 0 if tn <= 1 else 1 if tn <= 4 else 2; a[h, 0] += 1; a[h, 1:] += l
A = np.array(list(rows.values())); R = np.random.default_rng(1); out = [f'{len(A)} games, {int(A[:, :, 0].sum())} positions']
def diff(X, a, b):
    z = np.stack([X[R.integers(0, len(X), len(X))].sum(0) for _ in range(1000)]); d = (z[:, 1 + a] - z[:, 1 + b]) / z[:, 0]; m = X.sum(0); return f'{(m[1 + a] - m[1 + b]) / m[0]:+.5f} [{np.percentile(d, 2.5):+.5f}, {np.percentile(d, 97.5):+.5f}]'
for h, w in ((slice(None), 'all turns'), (slice(0, 1), 'turn 1'), (slice(1, 2), 'turns 2 to 4'), (slice(2, 3), 'later')):
    X = A[:, h].sum(1); X = X[X[:, 0] > 0]; out.append(f'{w}: {int(X[:, 0].sum())} positions, loss of c64 {X[:, 1].sum() / X[:, 0].sum():.5f}; better than c64 / than r8 by')
    for j, k in enumerate(names[1:], 1): out.append(f'  {k}: {diff(X, 0, j)} / {diff(X, 1, j) if j != 1 else ""}')
out.append('policy against the searches\' mixes: ' + ', '.join(f'{k} {pol[j, 0] / pol[j, 1]:.4f}' for j, k in enumerate(N))); out.append(f'{time.time() - t0:.0f} s')
open(W + '/potential.txt', 'w').write('\n'.join(out) + '\n'); [os.remove(f) for f in S]; subprocess.run([sys.executable, SW + '/hub.py', W, ROOT, ME, ME, 'put', W + '/potential.txt']); print('OK')
