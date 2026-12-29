"""fit.py: from metagross/. Distance from the search's value on positions `search` learned from and on held-out ones."""
import glob, sys
import numpy as np, torch
sys.path.insert(0, 'train')
from model import Net, REC, batch, tables
torch.set_num_threads(1); rng = np.random.default_rng(5)
M = [np.memmap(f, dtype=REC, mode='r') for f in sorted(glob.glob('data/distil/g?.rec'))]
sets = {'learned from': np.concatenate([m[np.sort(rng.integers(0, int(len(m) * .98), 3000))] for m in M]), 'held out': np.concatenate([m[int(len(m) * .98):] for m in M])}
for f in ('n122', 'search', 'result'):
    n = Net(tables('train/tables.bin'), d=64, heads=4, ff=128, layers=3); n.load_state_dict(torch.load(f'data/distil/{f}.pt')); n.eval()
    for k, r in sets.items():
        with torch.no_grad(): p = np.concatenate([torch.sigmoid(n(b['x'], b['g'], b['ids'], b['omv'], b['otgt'], b['of'])[0][:, 0]).numpy() for b in (batch(r[i:i + 3000]) for i in range(0, len(r), 3000))])
        d = p - r['v']; z = r['z']; print(f'{f:7} {k:13} rms from search {np.sqrt((d ** 2).mean()):.4f}, squared error against results {((p - z) ** 2).mean():.4f} (search {((r["v"] - z) ** 2).mean():.4f})')
