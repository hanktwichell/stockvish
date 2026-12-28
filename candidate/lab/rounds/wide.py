"""wide.py W SW NAME ALL WIN: how much better NAME (the wide network after its 12,000 steps) judges who wins than c128, on games neither learned from: (a) the twentieth held back by apart.py in the newest 60 shards of the window, (b) every shard that came after it and is still here. The rule reads (a) and (b) together. Paired by game, 95% intervals from 1,000 redraws."""
import sys, os, subprocess
import numpy as np, torch
W, SW, NAME = sys.argv[1:4]; ALL, WIN = map(int, sys.argv[4:]); sys.path[:0] = [SW, W + '/sal/salamence/train']; from model import Tables, make, batch, losses; from frombin import from_bin
T = Tables(W + '/tables.json'); torch.set_num_threads(4); tmp = W + '/wide.tmp'; have = open(W + '/have.txt').read().split('\n')[:-1]; nets = []
for f in ('c128', NAME): x = make(T, 'big:128:3:4'); from_bin(x, f'{W}/nets/{f}.bin'); x.eval(); nets.append(x)
def read(names, held):
    L = {}
    for n in names:
        subprocess.run([sys.executable, SW + '/pack.py', W, 'unpack', f'{W}/got/{n}.pack', tmp], check=True, stdout=sys.stderr)
        for e in ('.rec', '.rec.val'):
            r = T.open(tmp + e); g = np.array(r['group']); ix = np.flatnonzero((g * np.uint32(2654435761) >> np.uint32(16)) % 20 == 0) if held else np.arange(len(g))
            for i in range(0, len(ix), 4096):
                b = np.array(r[ix[i:i + 4096]])
                with torch.no_grad(): v = np.stack([losses(x, batch(T, b), 0.0, False)[0].numpy() for x in nets], 1)
                for k, z in zip(b['group'], v): s = L.setdefault((n, int(k)), np.zeros(3)); s[0] += 1; s[1:] += z
            del r; os.remove(tmp + e)
    return np.array(list(L.values())).reshape(-1, 3)
def say(name, A):
    if not len(A): print(name + ': no games'); return
    m = A.sum(0); R = np.random.default_rng(1); z = np.array([np.bincount(R.integers(0, len(A), len(A)), minlength=len(A)) @ A for _ in range(1000)]); lo, hi = np.percentile((z[:, 1] - z[:, 2]) / z[:, 0], [2.5, 97.5])
    print(f'{name}: {len(A)} games, {int(m[0])} positions, c128 {m[1] / m[0]:.5f}, {NAME} {m[2] / m[0]:.5f}, better by {(m[1] - m[2]) / m[0]:+.5f} [{lo:+.5f}, {hi:+.5f}]')
a = read(have[max(0, ALL - min(60, WIN)):ALL], True); b = read([n for n in have[ALL:] if os.path.exists(f'{W}/got/{n}.pack')], False)
say('(a) held back', a); say('(b) after the window', b); say('together, for the rule', np.concatenate([a, b]))
