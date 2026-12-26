#!/usr/bin/env python3
"""train.py OUT STEPS FILE... [--init NET.pt] [--base] [--const] [--batch 1024] [--lam 0.5] [--lr 2e-3] [--layers 3] [--d 64]
A copy of train/train.py for the experiment with richer options. --base: the control, which is never shown the new facts (they are
zeroed in every batch and their weights are zero in the saved network, so it plays exactly as a network of the main kind would).
--init takes a main network's .pt too (the new facts' weights start at zero). --const: a constant rate instead of one cycle. --main: the main network and its records (train/model.py), for other matched pairs.
The same --seed draws the same batches, so a --base run and a rich run differ in nothing but the new facts.
Fits the network on self-play records (exp/src/rec.rs). OUT.bin is what the engine loads, OUT.pt what a later run starts from.
The last 2% of every file is held out and reported at the end. lam: the value target is lam·result + (1-lam)·searched value."""
import argparse, os, sys, time
import numpy as np
import torch
MAIN = '--main' in sys.argv   # the main network and its records (train/model.py) instead of this folder's
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../train') if MAIN else os.path.dirname(os.path.abspath(__file__)))
from model import Net, REC, OF, batch, losses, tables
OF0 = 16

ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('steps', type=int); ap.add_argument('files', nargs='+')
ap.add_argument('--init'); ap.add_argument('--batch', type=int, default=1024); ap.add_argument('--lam', type=float, default=0.5); ap.add_argument('--lr', type=float, default=2e-3)
ap.add_argument('--main', action='store_true'); ap.add_argument('--base', action='store_true'); ap.add_argument('--const', action='store_true'); ap.add_argument('--every', type=int, default=1000)
ap.add_argument('--layers', type=int, default=3); ap.add_argument('--d', type=int, default=64); ap.add_argument('--seed', type=int, default=1)
a = ap.parse_args()
torch.manual_seed(a.seed); rng = np.random.default_rng(a.seed)
torch.set_num_threads(int(os.environ.get('THREADS', 4)))
here = os.path.dirname(os.path.abspath(__file__))
net = Net(tables(os.path.join(here, '../../train/tables.bin')), d=a.d, heads=a.d // 16, ff=2 * a.d, layers=a.layers)
NEW = net.p1.weight.shape[1] - (OF - OF0)   # first column of the new facts in the option head
if a.init:
    sd = torch.load(a.init)
    if OF > OF0 and sd['p1.weight'].shape[1] == NEW: sd['p1.weight'] = torch.cat([sd['p1.weight'], torch.zeros(sd['p1.weight'].shape[0], OF - OF0)], 1)
    net.load_state_dict(sd)


def get(recs):
    b = batch(recs)
    if a.base: b['of'][..., OF0:] = 0
    return b

maps = [np.memmap(f, dtype=REC, mode='r') for f in a.files]
train = [m[:int(len(m) * 0.98)] for m in maps]; held = np.concatenate([m[int(len(m) * 0.98):] for m in maps])
sizes = np.array([len(t) for t in train], dtype=np.float64); print(f'{int(sizes.sum())} positions to learn from, {len(held)} held out', flush=True)
opt = torch.optim.AdamW(net.parameters(), lr=a.lr, weight_decay=1e-4)
sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: 1.0) if a.const else torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=a.lr, total_steps=a.steps, pct_start=0.05)


def draw():
    k = rng.multinomial(a.batch, sizes / sizes.sum())
    return np.concatenate([t[np.sort(rng.integers(0, len(t), n))] for t, n in zip(train, k) if n])


def report(recs, tag):
    net.eval(); tot = np.zeros(5); n = 0
    with torch.no_grad():
        for i in range(0, len(recs), 4096):
            b = get(recs[i:i + 4096]); lv, la, lp, vo = losses(net, b, 1.0)
            early = b['turn'] <= 1
            tot += [lv.sum().item(), la.sum().item(), lp.item() * len(lv), lv[early].sum().item(), early.sum().item()]; n += len(lv)
    net.train()
    print(f'{tag}: value loss against results {tot[0] / n:.4f} (turns 0-1: {tot[3] / max(1, tot[4]):.4f}), side guesses {tot[1] / n:.4f}, choices {tot[2] / n:.4f}', flush=True)


t0 = time.time(); run = np.zeros(3)
for step in range(1, a.steps + 1):
    b = get(draw())
    lv, la, lp, _ = losses(net, b, a.lam)
    loss = lv.mean() + 0.5 * la.mean() + lp
    opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step(); sched.step()
    run += [lv.mean().item(), la.mean().item(), lp.item()]
    if step % 200 == 0:
        print(f'step {step}: value {run[0] / 200:.4f} guesses {run[1] / 200:.4f} choices {run[2] / 200:.4f}  {time.time() - t0:.0f} s', flush=True); run[:] = 0
    if step % a.every == 0 and step < a.steps: report(held, f'held out at step {step}')
report(held, 'held out')
if a.base:
    with torch.no_grad(): net.p1.weight[:, NEW:] = 0
torch.save(net.state_dict(), a.out + '.pt'); net.save(a.out + '.bin')
