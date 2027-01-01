#!/usr/bin/env python3
"""curve.py NAME NAME: held-out loss of the result (value-only records, last 2% of all twelve files) of two `pairs` networks and their difference, error by blocks of 64 neighbouring records."""
import os, sys, glob
import numpy as np, torch, torch.nn.functional as Fn
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(here, '../../train'), here]
from model import tables
from pairs import make
from split import VAL
torch.set_num_threads(4); L = []
for name in sys.argv[1:3]:
    sd = torch.load(f'data/scale/{name}.pt'); net = make(tables(os.path.join(here, '../../train/tables.bin')), 'pairs', sd['inp.weight'].shape[0], 3); net.load_state_dict(sd); net.eval(); out = []
    with torch.no_grad():
        for f in sorted(glob.glob('data/scale/g1-??.val')):
            q = np.memmap(f, dtype=VAL, mode='r'); q = q[int(len(q) * 0.98):]
            for i in range(0, len(q), 4096):
                r = q[i:i + 4096]; t = lambda k: torch.from_numpy(r[k].astype(np.float32))
                out.append(Fn.binary_cross_entropy_with_logits(net.value(t('x'), t('g'), torch.from_numpy(r['ids'].astype(np.int64)))[:, 0], t('z'), reduction='none').numpy())
    L.append(np.concatenate(out)); print(name, len(L[-1]), round(float(L[-1].mean()), 4))
d = L[0] - L[1]; b = d[:len(d) // 64 * 64].reshape(-1, 64).mean(1); print(f'{sys.argv[1]} minus {sys.argv[2]}: {d.mean():+.4f} +- {1.96 * b.std(ddof=1) / len(b) ** .5:.4f}')
