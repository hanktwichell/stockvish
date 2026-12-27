"""loss.py W SW MYBRANCH ROOT: runs beside make.sh on the training machine and changes nothing there. After every round it reads parent and new network of that round: the loss of who won on (a) the twentieth of the games that training holds back (apart.py), of the newest 60 shards of the round's window, and (b) the first four shards that came
after the round, before anything learns from them. Paired by game, 95% intervals from 1,000 redraws of the games. Writes W/loss.rK.txt and a status line. For information only (LOG.md, "A reading of the loss after every round"). Ends with the rounds; start it again after a stop, finished rounds are skipped."""
import sys, os, time, subprocess
import numpy as np, torch
W, SW, ME, ROOT = sys.argv[1:]; sys.path[:0] = [SW, W + '/sal/salamence/train']; from model import Tables, make, batch, losses; from frombin import from_bin
T = Tables(W + '/tables.json'); torch.set_num_threads(2); hub = lambda *a: subprocess.run([sys.executable, SW + '/hub.py', W, ROOT, ME, ME, *a]); lines = lambda f: open(f).read().split('\n')[:-1] if os.path.exists(f) else []; tmp = W + '/loss.tmp'
def read(names, nets, held):
    """a row a game: positions, loss of the parent, loss of the new one"""
    L = {}
    for n in names:
        subprocess.run([sys.executable, SW + '/pack.py', W, 'unpack', f'{W}/got/{n}.pack', tmp], check=True)
        for e in ('.rec', '.rec.val'):
            r = T.open(tmp + e); g = np.array(r['group']); ix = np.flatnonzero((g * np.uint32(2654435761) >> np.uint32(16)) % 20 == 0) if held else np.arange(len(g))
            for i in range(0, len(ix), 4096):
                b = np.array(r[ix[i:i + 4096]])
                with torch.no_grad(): v = np.stack([losses(x, batch(T, b), 0.0, False)[0].numpy() for x in nets], 1)
                for k, x in zip(b['group'], v): s = L.setdefault((n, int(k)), np.zeros(3)); s[0] += 1; s[1:] += x
            del r; os.remove(tmp + e)
    return np.array(list(L.values()))
def say(name, A):
    m = A.sum(0); R = np.random.default_rng(1); z = np.array([np.bincount(R.integers(0, len(A), len(A)), minlength=len(A)) @ A for _ in range(1000)]); d = (z[:, 1] - z[:, 2]) / z[:, 0]; lo, hi = np.percentile(d, [2.5, 97.5])
    return f'{name}: {len(A)} games, {int(m[0])} positions, parent {m[1] / m[0]:.5f}, new {m[2] / m[0]:.5f}, better by {(m[1] - m[2]) / m[0]:+.5f} [{lo:+.5f}, {hi:+.5f}]'
k = 1
while True:
    have, rounds = lines(W + '/have.txt'), lines(W + '/rounds.txt'); end = any(l.startswith('halt') for l in rounds); done = {l.split(' ')[0]: l.split(' ') for l in rounds if not l.startswith('halt')}; out = f'{W}/loss.r{k}.txt'
    if os.path.exists(out): k += 1; continue
    if str(k) not in done:
        if end: sys.exit()
        time.sleep(60); continue
    n = int(done[str(k)][1]); new = have[n:n + 4]
    if len(new) < 4 and not end: time.sleep(60); continue
    t = time.time(); nets = []
    for f in (f'parent.{k}', f'r{k}'): x = make(T, 'big:64:2:2'); from_bin(x, f'{W}/nets/{f}.bin'); x.eval(); nets.append(x)
    txt = [f'round {k}, parent {done[str(k)][3]}, new {done[str(k)][4]}', say('(a) held back from training', read(have[max(0, n - 60):n], nets, True))]
    if len(new) == 4: txt.append(say('(b) the next four shards', read(new, nets, False)))
    open(out, 'w').write('\n'.join(txt) + f'\n{time.time() - t:.0f} s\n'); hub('put', out); hub('status', f'loss of round {k}: ' + '; '.join(x[:4] + x[x.index('better'):] for x in txt[1:])); k += 1
