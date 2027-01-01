#!/usr/bin/env python3
"""soup.py OUT: from metagross/. Averages the weights of n122 and the four networks of exp/hard (each fine-tuned apart from n122) into
OUT.pt and OUT.bin, and measures everything on positions none of them learned from (the last 2% of the four plain self-play files)."""
import os, sys
import numpy as np, torch
sys.path.insert(0, 'train')
from model import Net, REC, batch, losses, tables
torch.set_num_threads(4)
F = {'n122': 'data/hard/n122.pt', 'plain1': 'data/hard/plain.pt', 'aimed1': 'data/hard/aimed.pt', 'plain2': 'data/hard2/plain.pt', 'aimed2': 'data/hard2/aimed.pt'}
S = {k: torch.load(f) for k, f in F.items()}
def mean(ks): return {n: (sum(S[k][n].float() for k in ks) / len(ks)).to(v.dtype) for n, v in S['n122'].items()}
S['average of the four'] = mean(['plain1', 'aimed1', 'plain2', 'aimed2']); S['average of all five'] = mean(list(F))
def net(sd): n = Net(tables('train/tables.bin'), d=64, heads=4, ff=128, layers=3); n.load_state_dict(sd); return n.eval()
N = {k: net(v) for k, v in S.items()}
recs = np.concatenate([m[int(len(m) * 0.98):][::2] for m in (np.memmap(f'data/{d}/{p}.rec', dtype=REC, mode='r') for d in ('hard', 'hard2') for p in ('p1', 'p2'))])
print(len(recs), 'positions', flush=True)
R = {k: [] for k in N}
with torch.no_grad():
    for i in range(0, len(recs), 4096):
        b = batch(recs[i:i + 4096])
        for k, n in N.items():
            lv, la, lp, vo = losses(n, b, 1.0); R[k].append((lv.numpy(), np.full(len(lv), lp.item())))
base = [np.concatenate(x) for x in zip(*R['n122'])]
for k in N:
    v, p = [np.concatenate(x) for x in zip(*R[k])]
    d = (v - base[0]) * 1e4
    print(f'{k:20} result loss {v.mean():.4f} ({d.mean():+.1f}e-4 against n122), choice loss {p.mean():.4f}', flush=True)
N['average of all five'].save(sys.argv[1] + '.bin'); torch.save(S['average of all five'], sys.argv[1] + '.pt')
