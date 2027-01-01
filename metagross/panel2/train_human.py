#!/usr/bin/env python3
"""train_human.py OUT FILE.rec --init NET.pt [--epochs 3] [--vw 0.1] [--lr 1e-3] [--batch 256]
Fits the human-like player's network on what people chose (bin/humanrec's records) with Metagross's own model and
losses (train/model.py). It differs from train/train.py in two ways that matter for a few thousand human games: the
value counts for little (--vw: a game's result is one noisy bit shared by all its turns, and a network that leans on
it learns the games by heart), and the held-out part (the last 5% of the file, whole battles the training never
saw) is scored every 100 steps and the best network by held-out choice loss is the one kept. Prints the starting
network's held-out losses first, for comparison."""
import argparse, os, sys, time
import numpy as np
import torch
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(here, '..', 'train'))
from model import Net, REC, batch, losses, tables

ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('file'); ap.add_argument('--init', required=True)
ap.add_argument('--epochs', type=float, default=3); ap.add_argument('--vw', type=float, default=0.1); ap.add_argument('--lr', type=float, default=1e-3); ap.add_argument('--batch', type=int, default=256); ap.add_argument('--seed', type=int, default=1)
a = ap.parse_args()
torch.manual_seed(a.seed); rng = np.random.default_rng(a.seed); torch.set_num_threads(4)
sd = torch.load(a.init); d = sd['pos'].shape[1]; layers = len({k.split('.')[1] for k in sd if k.startswith('layers.')})   # the starting network's own size
net = Net(tables(os.path.join(here, '..', 'train', 'tables.bin')), d=d, heads=d // 16, ff=2 * d, layers=layers); net.load_state_dict(sd)
m = np.memmap(a.file, dtype=REC, mode='r'); cut = int(len(m) * 0.95); train, held = m[:cut], m[cut:]
steps = int(len(train) * a.epochs / a.batch)
opt = torch.optim.AdamW(net.parameters(), lr=a.lr, weight_decay=1e-2)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=a.lr, total_steps=steps, pct_start=0.05)


def score():
    net.eval(); tot = np.zeros(2); n = 0
    with torch.no_grad():
        for i in range(0, len(held), 4096):
            b = batch(held[i:i + 4096]); lv, la, lp, vo = losses(net, b, 1.0); tot += [lv.sum().item(), lp.item() * len(lv)]; n += len(lv)
    net.train(); return tot / n


v, p = score(); print(f'{len(train)} positions to learn from, {len(held)} held out, {steps} steps; before: value {v:.4f}, choices {p:.4f}', flush=True)
best, t0 = 1e9, time.time()
for step in range(1, steps + 1):
    b = batch(train[np.sort(rng.integers(0, len(train), a.batch))])
    lv, la, lp, _ = losses(net, b, 1.0)
    loss = a.vw * lv.mean() + lp
    opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step(); sched.step()
    if step % 100 == 0 or step == steps:
        v, p = score(); keep = p < best
        if keep: best = p; torch.save(net.state_dict(), a.out + '.pt'); net.save(a.out + '.bin'); kept = (step, v, p)
        print(f'step {step}: held out value {v:.4f}, choices {p:.4f}{" (kept)" if keep else ""}  {time.time() - t0:.0f} s', flush=True)
print(f'kept step {kept[0]}: held-out value loss {kept[1]:.4f}, choice loss {kept[2]:.4f} a slot')
