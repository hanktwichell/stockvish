"""held.py [NET.pt ...]: from metagross/. Loss against results on the held-out last 2% of data/distil/g?.rec, for n122, the search's value and each net."""
import glob, sys
import numpy as np, torch
sys.path.insert(0, 'train')
from model import Net, REC, batch, tables
torch.set_num_threads(1)
recs = np.concatenate([m[int(len(m) * 0.98):] for m in (np.memmap(f, dtype=REC, mode='r') for f in sorted(glob.glob('data/distil/g?.rec')))])
z = recs['z'].astype(float); v = recs['v'].astype(float).clip(1e-3, 1 - 1e-3)
L = lambda q: -(z * np.log(q) + (1 - z) * np.log(1 - q))
def run(f):
    w = torch.load(f); d = w['pos'].shape[1]
    n = Net(tables('train/tables.bin'), d=d, heads=d // 16, ff=2 * d, layers=sum(k.endswith('qkv.weight') for k in w)); n.load_state_dict(w); n.eval()
    with torch.no_grad(): return np.concatenate([torch.sigmoid(n(b['x'], b['g'], b['ids'], b['omv'], b['otgt'], b['of'])[0][:, 0]).numpy() for b in (batch(recs[i:i + 4096]) for i in range(0, len(recs), 4096))]).astype(float).clip(1e-3, 1 - 1e-3)
P = {'n122': run('data/distil/n122.pt'), 'search value': v, **{f: run(f) for f in sys.argv[1:]}}; b = L(P['n122'])
for k, p in P.items(): d = L(p) - b; print(f'{k:26} loss {L(p).mean():.4f} ({d.mean():+.4f} ± {1.96 * d.std() / len(d) ** .5:.4f}), rms distance from the search value {np.sqrt(((p - v) ** 2).mean()):.4f}')
