#!/usr/bin/env python3
"""widen.py IN.pt OUT.pt: a network twice as wide that computes exactly the same thing. Every inner number is there twice; a layer that reads
both copies gives each a random share of the old weight (shares add up to 1), so that the two halves learn differently from the first step."""
import os, sys
import torch
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(here, '../../train'), here]
from model import Net, tables, REC, batch, losses


def out(w): return torch.cat([w, w], 0)                 # the numbers it writes, twice


def inn(w, g, d):                                       # the numbers it reads (blocks of d, each now 2d long), shared between the copies
    s = []
    for b in w.split(d, 1): e = b.std() * torch.randn(b.shape, generator=g) * 0.5; s += [b / 2 + e, b / 2 - e]
    return torch.cat(s, 1)


def widen(o, seed=1):
    g = torch.Generator().manual_seed(seed); n = {}; d = o['pos'].shape[1]
    for k, v in o.items():
        p = k.split('.')
        if k == 'pos' or p[0].startswith('emb_'): n[k] = torch.cat([v, v], 1)
        elif p[0] in ('inp', 'gin', 'move_static'): n[k] = out(v)
        elif 'ln' in p[-2]: n[k] = out(v)
        elif p[-2] == 'qkv':
            w = v if v.ndim == 1 else inn(v, g, d)
            n[k] = torch.cat([out(x) for x in w.chunk(3, 0)], 0)
        elif p[-2] in ('o', 'ff1', 'ff2'): n[k] = out(v if v.ndim == 1 else inn(v, g, v.shape[1]))
        elif p[0] == 'v1' and v.ndim == 2: n[k] = inn(v, g, d)
        elif p[0] == 'p1' and v.ndim == 2: n[k] = torch.cat([inn(v[:, :2 * d], g, d), v[:, 2 * d:]], 1)
        else: n[k] = v
    return n


if __name__ == '__main__':
    o = torch.load(sys.argv[1]); T = tables(os.path.join(here, '../../train/tables.bin')); a = Net(T); a.load_state_dict(o)
    b = Net(T, d=128, heads=8, ff=256); b.load_state_dict(widen(o)); torch.save(b.state_dict(), sys.argv[2])
    if len(sys.argv) > 3:
        import numpy as np
        r = batch(np.fromfile(sys.argv[3], REC, 500))
        with torch.no_grad(): x, y = (n(r['x'], r['g'], r['ids'], r['omv'], r['otgt'], r['of']) for n in (a, b))
        print('largest difference: value %.2g, choices %.2g' % ((x[0] - y[0]).abs().max(), (x[1] - y[1]).abs().max()))
