#!/usr/bin/env python3
"""train.py OUT STEPS --init NET.bin.pt [--lr 5e-4] [--batch 512]: from metagross/. Fits a network of Metagross's shape on what ladder opponents chose (data/ladder/train.rec);
every 100 steps the choice loss a slot on `late` and `new`; keeps the one with the smallest mean of the two. The value hardly counts (0.05)."""
import argparse, sys, time
import numpy as np, torch
sys.path.insert(0, 'train')
from model import Net, REC, batch, losses, tables
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('steps', type=int); ap.add_argument('--init', required=True); ap.add_argument('--lr', type=float, default=5e-4); ap.add_argument('--batch', type=int, default=512); ap.add_argument('--wd', type=float, default=1e-2)
a = ap.parse_args(); torch.manual_seed(1); rng = np.random.default_rng(1); torch.set_num_threads(4)
net = Net(tables('train/tables.bin'), d=64, heads=4, ff=128, layers=3); net.load_state_dict(torch.load(a.init))
R = {k: np.memmap(f'data/ladder/{k}.rec', dtype=REC, mode='r') for k in ('train', 'late', 'new')}
def score():
    net.eval(); o = []
    with torch.no_grad():
        for k in ('late', 'new'):
            t = n = 0
            for i in range(0, len(R[k]), 4096): b = batch(R[k][i:i + 4096]); lp = losses(net, b, 1.0)[2]; m = (b['nopt'] > 1).float() * b['pol'].repeat_interleave(2, 1); t += lp.item() * m.sum().item(); n += m.sum().item()
            o.append(t / n)
    net.train(); return o
print({k: len(v) for k, v in R.items()}, 'before: late %.4f, new %.4f' % tuple(score()), flush=True)
if a.steps == 0: sys.exit()
opt = torch.optim.AdamW(net.parameters(), lr=a.lr, weight_decay=a.wd); sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=a.lr, total_steps=a.steps, pct_start=0.05)
best = 9; t0 = time.time()
for s in range(1, a.steps + 1):
    b = batch(R['train'][np.sort(rng.integers(0, len(R['train']), a.batch))]); lv, la, lp, _ = losses(net, b, 1.0)
    opt.zero_grad(); (lp + 0.05 * lv.mean()).backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step(); sched.step()
    if s % 100 == 0:
        x = score(); keep = sum(x) < best
        if keep: best = sum(x); torch.save(net.state_dict(), a.out + '.pt'); net.save(a.out + '.bin')
        print(f'step {s}: late {x[0]:.4f}, new {x[1]:.4f}{" (kept)" if keep else ""}  {time.time() - t0:.0f} s', flush=True)
