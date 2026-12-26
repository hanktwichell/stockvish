"""check.py TABLES NET.pt REC JSON: PyTorch's numbers against the engine's own, on the same positions."""
import json, sys, numpy as np, torch
from model import *
T = Tables(sys.argv[1]); n = make(T, sys.argv[5] if len(sys.argv) > 5 else 'big:64:2:2'); n.load_state_dict(torch.load(sys.argv[2], weights_only=True)); r = T.open(sys.argv[3]); J = np.array(json.load(open(sys.argv[4])))
with torch.no_grad():
    b = batch(T, np.array(r)); v, _, j = n(b); lv, lp, w, la, _, _ = losses(n, b, 0.0)
d = np.abs(v.numpy() - J[:, :2]); p = np.exp(-lp.numpy()); q = np.abs(p - J[:, 2:]) * w.numpy()
print(len(r), 'positions; value logit off by', d.mean().round(4), d.max().round(4), '; top choice off by', q.mean().round(4), q.max().round(4), 'values', v[:4].numpy().round(3).tolist(), J[:4, :2].round(3).tolist())
for s in range(4):  # swaps must only move the numbers a little (not trained to be exact), never scramble them
    b = batch(T, np.array(r), tuple(int(i == s) for i in range(2)), [[3, 1, 0, 2] if s == 2 + k else [0, 1, 2, 3] for k in range(2)])
    with torch.no_grad(): v2, _, _ = n(b); lp2 = losses(n, b, 0.0)[1]
    print('swap', s, 'value logit moves', (v2 - v).abs().mean().item(), 'choice loss', lp.mean().item(), lp2.mean().item())
