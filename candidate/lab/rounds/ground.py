"""ground.py W SW MYBRANCH ROOT [ROUND]: common ground after round 5 (LOG.md, "Two warnings for the later rounds"). The loss of who won, the player after round ROUND (5) against c64 itself, on (1) the first four shards after that round, 40,000 games nobody learned from, and (2) the held-back twentieth of round 1's 60 shards, played by c64 (kept in W/out). Paired by game,
95% intervals from 1,000 redraws. Waits without loading anything heavy, reads once, writes W/ground.txt and a status line. An improvement on (2) below 0.0015 is for a talk with the manager before round 6 trains; it stops nothing by itself."""
import sys, os, time, subprocess, glob
W, SW, ME, ROOT = sys.argv[1:5]; K = (sys.argv[5:] or ['5'])[0]; lines = lambda f: open(f).read().split('\n')[:-1] if os.path.exists(f) else []; out = W + '/ground.txt'; hub = lambda *a: subprocess.run([sys.executable, SW + '/hub.py', W, ROOT, ME, ME, *a])
if os.path.exists(out): sys.exit('read already')
old = lines(W + '/have.txt')[:60]; lost = [n for n in old if not os.path.exists(f'{W}/out/{n}.pack')]
if len(old) < 60 or lost or len({n.split('.')[0] for n in old}) != 1: sys.exit(f'round 1 has {len(old)} shards, {len(lost)} of them gone from W/out')
print('60 shards of', old[0].split('.')[0], 'are there; waiting for round', K, flush=True)
while True:
    r = {l.split(' ')[0]: l.split(' ') for l in lines(W + '/rounds.txt') if not l.startswith('halt')}.get(K); new = lines(W + '/have.txt')[int(r[1]):int(r[1]) + 4] if r else []
    if len(new) == 4: break
    if any(l.startswith('halt') for l in lines(W + '/rounds.txt')) and not r: sys.exit('the rounds ended before')
    time.sleep(60)
import numpy as np, torch
sys.path[:0] = [SW, W + '/sal/salamence/train']; from model import Tables, make, batch, losses; from frombin import from_bin
T = Tables(W + '/tables.json'); torch.set_num_threads(2); tmp = W + '/ground.tmp'; nets = []; t = time.time(); me = f'parent.{K}' if r[-1] == 'worse' else f'r{K}'
for f in ('c64', me): x = make(T, 'big:64:2:2'); from_bin(x, f'{W}/nets/{f}.bin'); x.eval(); nets.append(x)
def read(names, where, held):
    L = {}
    for n in names:
        subprocess.run([sys.executable, SW + '/pack.py', W, 'unpack', f'{W}/{where}/{n}.pack', tmp], check=True)
        for e in ('.rec', '.rec.val'):
            q = T.open(tmp + e); g = np.array(q['group']); ix = np.flatnonzero((g * np.uint32(2654435761) >> np.uint32(16)) % 20 == 0) if held else np.arange(len(g))
            for i in range(0, len(ix), 4096):
                b = np.array(q[ix[i:i + 4096]])
                with torch.no_grad(): v = np.stack([losses(x, batch(T, b), 0.0, False)[0].numpy() for x in nets], 1)
                for k, x in zip(b['group'], v): s = L.setdefault((n, int(k)), np.zeros(3)); s[0] += 1; s[1:] += x
            del q; os.remove(tmp + e)
    return np.array(list(L.values()))
def say(name, A):
    m = A.sum(0); R = np.random.default_rng(1); z = np.array([np.bincount(R.integers(0, len(A), len(A)), minlength=len(A)) @ A for _ in range(1000)]); d = (z[:, 1] - z[:, 2]) / z[:, 0]; lo, hi = np.percentile(d, [2.5, 97.5]); g = (m[1] - m[2]) / m[0]
    return g, f'{name}: {len(A)} games, {int(m[0])} positions, c64 {m[1] / m[0]:.5f}, player {m[2] / m[0]:.5f}, better by {g:+.5f} [{lo:+.5f}, {hi:+.5f}]'
a, b = say('(1) next four shards', read(new, 'got', False)), say("(2) c64's games of round 1, held back", read(old, 'out', True)); v = 'BELOW 0.0015: talk before round 6 trains' if b[0] < .0015 else 'at or above 0.0015'
open(out, 'w').write(f'player after round {K}: {me}\n{a[1]}\n{b[1]}\n{v}\n{time.time() - t:.0f} s\n'); hub('put', out); hub('status', f'common ground after round {K}: {a[1][a[1].index("better"):]} on new games, {b[1][b[1].index("better"):]} on games by c64: {v}')
