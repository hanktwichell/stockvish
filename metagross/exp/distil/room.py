"""room.py FILE... (records made with td=0, or the recorded value holds the result): from metagross/. On held-out self-play positions: how well the network alone, the searched value kept in the record, and
mixes of the two foretell the result. If the searched value were clearly better, the network would still have something to learn from it."""
import sys
import numpy as np, torch
sys.path.insert(0, 'train')
from model import Net, REC, batch, tables
torch.set_num_threads(4)
n = Net(tables('train/tables.bin'), d=64, heads=4, ff=128, layers=3); n.load_state_dict(torch.load('data/hard/n122.pt')); n.eval()
recs = np.concatenate([np.memmap(f, dtype=REC, mode='r') for f in sys.argv[1:]])
P = []
with torch.no_grad():
    for i in range(0, len(recs), 4096):
        b = batch(recs[i:i + 4096]); P.append(torch.sigmoid(n(b['x'], b['g'], b['ids'], b['omv'], b['otgt'], b['of'])[0][:, 0]).numpy())
p = np.concatenate(P).clip(1e-3, 1 - 1e-3); v = recs['v'].astype(float).clip(1e-3, 1 - 1e-3); z = recs['z'].astype(float); t = recs['turn']; full = recs['pol'].max(1) > 0
L = lambda q: -(z * np.log(q) + (1 - z) * np.log(1 - q))
for tag, k in [('all', t >= 0), ('full searches', full), ('turns 0-1', t <= 1), ('turns 2-4', (t > 1) & (t < 5)), ('turns 5+', t > 4)]:
    a, d = L(p)[k], (L(v) - L(p))[k]
    print(f'{tag:14} {k.sum():6} positions: network {a.mean():.4f}, recorded value {d.mean():+.4f} ± {1.96 * d.std() / k.sum() ** .5:.4f}, half and half {(L((p + v) / 2) - L(p))[k].mean():+.4f}; rms gap {np.sqrt(((p - v)[k] ** 2).mean()):.3f}')
