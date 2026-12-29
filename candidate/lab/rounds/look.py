"""look.py W SW ALL WIN NAME[:NET] ...: loss of who won for several networks on the same unseen games, all against the FIRST one named (NET: big:64:2:2 if left out, w: big:128:3:4). Games as in wide.py: (a) the twentieth held back in the newest 60 shards of the window, (b) every shard that came after it. The rule reads both together. Paired by game, 95% intervals from 1,000 redraws. Last lines, for information only: the same by turn."""
import sys, os, subprocess
import numpy as np, torch
W, SW = sys.argv[1:3]; ALL, WIN = map(int, sys.argv[3:5]); N = [(x.split(':')[0], 'big:128:3:4' if x.endswith(':w') else 'big:64:2:2') for x in sys.argv[5:]]; sys.path[:0] = [SW, W + '/sal/salamence/train']; from model import Tables, make, batch, losses; from frombin import from_bin
T = Tables(W + '/tables.json'); torch.set_num_threads(4); tmp = W + '/look.tmp'; have = open(W + '/have.txt').read().split('\n')[:-1]; nets = []; K = len(N); turns = np.zeros((4, K + 1))
for f, k in N: x = make(T, k); from_bin(x, f'{W}/nets/{f}.bin'); x.eval(); nets.append(x)
def read(names, held):
    L = {}
    for n in names:
        subprocess.run([sys.executable, SW + '/pack.py', W, 'unpack', f'{W}/got/{n}.pack', tmp], check=True, stdout=sys.stderr)
        for e in ('.rec', '.rec.val'):
            r = T.open(tmp + e); g = np.array(r['group']); ix = np.flatnonzero((g * np.uint32(2654435761) >> np.uint32(16)) % 20 == 0) if held else np.arange(len(g))
            for i in range(0, len(ix), 4096):
                b = np.array(r[ix[i:i + 4096]]); q = batch(T, b)
                with torch.no_grad(): v = np.stack([losses(x, q, 0.0, False)[0].numpy() for x in nets], 1)
                t = np.digitize(b['turn'], [2, 4, 7]); [np.add.at(turns[:, j], t, v[:, j] if j < K else 1.0) for j in range(K + 1)]
                u, inv = np.unique(b['group'], return_inverse=True); S = np.zeros((len(u), K + 1)); np.add.at(S, inv, np.concatenate([v, np.ones((len(v), 1))], 1))
                for k, z in zip(u, S): s = L.setdefault((n, int(k)), np.zeros(K + 1)); s += z
            del r; os.remove(tmp + e)
    return np.array(list(L.values())).reshape(-1, K + 1)
def say(name, A):
    if not len(A): print(name + ': no games'); return
    m = A.sum(0); R = np.random.default_rng(1); z = np.array([np.bincount(R.integers(0, len(A), len(A)), minlength=len(A)) @ A for _ in range(1000)]); print(f'{name}: {len(A)} games, {int(m[K])} positions, {N[0][0]} {m[0] / m[K]:.5f}')
    for j in range(1, K):
        for o in range(j):
            lo, hi = np.percentile((z[:, o] - z[:, j]) / z[:, K], [2.5, 97.5]); print(f'   {N[j][0]} better than {N[o][0]} by {(m[o] - m[j]) / m[K]:+.5f} [{lo:+.5f}, {hi:+.5f}]')
a = read(have[max(0, ALL - min(60, WIN)):ALL], True); b = read([n for n in have[ALL:] if os.path.exists(f'{W}/got/{n}.pack')], False)
say('(a) held back', a); say('(b) after the window', b); say('together, for the rule', np.concatenate([a, b]))
for i, w in enumerate(('turn 1', 'turns 2-3', 'turns 4-6', 'turn 7 on')): print(w, int(turns[i, K]), 'positions, against', N[0][0], *(f'{N[j][0]} {(turns[i, 0] - turns[i, j]) / max(1, turns[i, K]):+.5f}' for j in range(1, K)))
