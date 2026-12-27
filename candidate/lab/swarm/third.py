"""third.py W pick SHORT LONG: loss of the two lone networks on the OLD held-out games; the last line is 0 or 1, the better one.
third.py W read: the marks (a) and (b) of the separate test on the NEW games (shards 141 to 152), and the same on the old ones only to report. Writes the losses game by game to W/third.new.npz and third.old.npz (columns: positions, then summed loss of parent, together, apart, alone), so that anyone can redraw the intervals."""
import sys
import numpy as np, torch
from frombin import from_bin
w, mode, *nets = sys.argv[1:]; sys.path.insert(0, w + '/sal/salamence/train'); from model import Tables, make, batch, losses
T = Tables(w + '/tables.json'); torch.set_num_threads(4)
def table(nets, new):
    M = []
    for f in nets: n = make(T, 'big:64:2:2'); from_bin(n, f); n.eval(); M.append(n)
    L = {}
    for q in range(141, 153) if new else range(101, 136):
        for e in ('.rec', '.rec.val'):
            r = T.open(f'{w}/sp/c64.{q}{e}'); g = np.array(r['group']); ix = np.arange(len(g)) if new or q > 132 else np.flatnonzero((g * np.uint32(2654435761) >> np.uint32(16)) % 20 == 0)
            for i in range(0, len(ix), 4096):
                b_ = np.array(r[ix[i:i + 4096]])
                with torch.no_grad(): v = np.stack([losses(n, batch(T, b_), 0.0, False)[0].numpy() for n in M], 1)
                for k, x in zip(b_['group'], v): s = L.setdefault((q, int(k)), np.zeros(1 + len(M))); s[0] += 1; s[1:] += x
    return np.array(list(L.values()))
mean = lambda A: A[:, 1:].sum(0) / A[:, 0].sum()
if mode == 'pick': m = mean(table(nets, False)); print(f'old held-out games: loss {m[0]:.5f} (short), {m[1]:.5f} (long)'); print(int(m[1] < m[0])); sys.exit()
for new in (False, True):
    A = table([f'{w}/nets/{n}.bin' for n in ('a64', 'together', 'long', 'alone')], new); np.savez_compressed(f'{w}/third.{"new" if new else "old"}.npz', A.astype(np.float32)); m = mean(A); R = np.random.default_rng(1)
    B = np.array([(lambda z: z[1:] / z[0])(np.bincount(R.integers(0, len(A), len(A)), minlength=len(A)) @ A) for _ in range(2000)]); q = lambda v: np.percentile(v, [2.5, 97.5])
    print(f'{"NEW games, the verdict" if new else "old games, only reported"}: {len(A)} games, {int(A[:, 0].sum())} positions; loss: ' + ', '.join(f'{n} {x:.5f}' for n, x in zip(('parent', 'together', 'apart', 'alone'), m)))
    gt = B[:, 0] - B[:, 1]; s = (m[0] - m[2]) / (m[0] - m[1]); lo, hi = q((B[:, 0] - B[:, 2]) / gt); d = m[2] - m[3]; dl, dh = q(B[:, 2] - B[:, 3]); t = q(gt)
    print(f'  gain together {m[0] - m[1]:.5f} [{t[0]:.5f}, {t[1]:.5f}]; (a) share kept {100 * s:.0f}% [{100 * lo:.0f}, {100 * hi:.0f}]: {"holds" if t[0] > 0 and s >= .75 and lo > .5 else "MISSED"}; (b) apart less alone {d:+.5f} [{dl:+.5f}, {dh:+.5f}]: {"holds" if dh < 0 else "MISSED"}')
