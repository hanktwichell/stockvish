#!/usr/bin/env python3
"""check.py NET.pt NET.bin RECORDS [N]: the engine's network (bin/netcheck) against PyTorch on the same positions.
Prints the largest differences; they should be rounding (about 1e-4)."""
import os, subprocess, sys
import numpy as np
import torch
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from model import Net, REC, batch, tables
here = os.path.dirname(os.path.abspath(__file__))
pt, binf, recs = sys.argv[1:4]; n = int(sys.argv[4]) if len(sys.argv) > 4 else 500
sd = torch.load(pt); two = 'rel' in sd      # pair facts: its side guesses are not computed in the engine
if two: from pairs import Pairs; net = Pairs(tables(os.path.join(here, 'tables.bin')), sd['inp.weight'].shape[0], sd['rel'].shape[0])
else: net = Net(tables(os.path.join(here, 'tables.bin')), d=sd['pos'].shape[1], heads=sd['pos'].shape[1] // 16, ff=2 * sd['pos'].shape[1], layers=sum(k.endswith('qkv.weight') for k in sd))
net.load_state_dict(sd); net.eval()
r = np.memmap(recs, dtype=REC, mode='r')[:n]
b = batch(r)
with torch.no_grad(): vo, lo = net(b['x'], b['g'], b['ids'], b['omv'], b['otgt'], b['of'])
out = subprocess.run([os.environ.get('NETCHECK', os.path.join(here, '../target/release/netcheck')), binf, recs, str(n)], capture_output=True, text=True, check=True).stdout.splitlines()
dv = da = dl = 0.0; count = 0
for i, line in enumerate(out):
    w = line.split(' ')
    dv = max(dv, abs(float(w[0]) - torch.sigmoid(vo[i, 0]).item()))
    if not two: da = max(da, max(abs(float(w[1 + k]) - vo[i, 1 + k].item()) for k in range(3)))
    for s in range(4):
        if w[4 + s]:
            for j, x in enumerate(w[4 + s].split(',')): dl = max(dl, abs(float(x) - lo[i, s, j].item())); count += 1
print(f'{len(out)} positions, {count} option scores: largest difference in win chance {dv:.2e}, side guesses {da:.2e}, option scores {dl:.2e}')
sys.exit(0 if max(dv, da, dl) < 5e-3 else 1)
