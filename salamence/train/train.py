"""Trains Salamence's network: train.py TABLES OUT --data REC[:weight] ... [--init PT] [--lam .5] [--steps N] [--bs 2048] [--lr 1e-3] ...

One record in 20 (by game) is held out. Writes OUT.pt (to train on from) and OUT.bin (for the engine)."""
import argparse, json, os, sys, time
import numpy as np
import torch
from model import Tables, Net, batch, losses

ap = argparse.ArgumentParser()
ap.add_argument('tables'); ap.add_argument('out')
ap.add_argument('--data', nargs='+'); ap.add_argument('--init'); ap.add_argument('--lam', type=float, default=0.0)
ap.add_argument('--steps', type=int, default=1000); ap.add_argument('--bs', type=int, default=2048); ap.add_argument('--lr', type=float, default=2e-3)
ap.add_argument('--threads', type=int, default=2); ap.add_argument('--pw', type=float, default=1.0); ap.add_argument('--aux', type=float, default=0.1); ap.add_argument('--every', type=int, default=0)
ap.add_argument('--valonly', type=float, default=0.0, help='share of steps on the value alone (faster)'); ap.add_argument('--wd', type=float, default=1e-4)
ap.add_argument('--H', type=int, default=96); ap.add_argument('--TT', type=int, default=160); ap.add_argument('--seed', type=int, default=0)
a = ap.parse_args()
torch.set_num_threads(a.threads); torch.manual_seed(a.seed); rng = np.random.default_rng(a.seed)
T = Tables(a.tables)
src, prob = [], []
for d in a.data:
    p, _, w = d.partition(':')
    r = T.open(p)
    g = np.array(r['group']); held = (g * np.uint32(2654435761) >> np.uint32(16)) % 20 == 0
    src.append((r, np.flatnonzero(~held), np.flatnonzero(held))); prob.append(len(r) * float(w or 1))
prob = np.array(prob) / sum(prob)
n = sum(len(s[1]) for s in src)
net = Net(T, H=a.H, TT=a.TT)
if a.init:
    net.load_state_dict(torch.load(a.init))
params = sum(p.numel() for p in net.parameters())
print(f'{n} records to train on, {sum(len(s[2]) for s in src)} held out; {params} parameters', flush=True)
opt = torch.optim.AdamW(net.parameters(), lr=a.lr, weight_decay=a.wd, betas=(0.9, 0.98))
sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda i: min(1, (i + 1) / 200) * (0.05 + 0.95 * 0.5 * (1 + np.cos(np.pi * min(1, i / a.steps)))))


def draw(k, which, size):
    r, tr, he = src[k]
    ix = np.sort(rng.choice(tr if which == 0 else he, min(size, len(tr if which == 0 else he)), replace=False))
    return np.array(r[ix])


def held(limit=16000):
    net.eval(); out = {}
    with torch.no_grad():
        for k, d in enumerate(a.data):
            if not len(src[k][2]):
                continue
            r = draw(k, 1, limit); A = []
            for i in range(0, len(r), 2000):
                lv, lp, w, la, v, _ = losses(net, batch(T, r[i:i + 2000]), 0.0)
                A.append((lv, lp.sum(1), w.sum(1), la, torch.sigmoid(v[:, 0])))
            lv, lp, w, la, p = (torch.cat(x).numpy() for x in zip(*A))
            t = r['turn']; ph = {n: round(float(lv[m].mean()), 4) for n, m in (('t1', t <= 1), ('t2-4', (t > 1) & (t < 5)), ('t5+', t >= 5)) if m.any()}
            out[os.path.basename(d)] = dict(value=round(float(lv.mean()), 4), policy=round(float(lp.sum() / max(1, w.sum())), 4), aux=round(float(la.mean()), 4), **ph)
    net.train(); return out


t0 = time.time(); run = {}
for step in range(a.steps):
    k = rng.choice(len(src), p=prob)
    b = batch(T, draw(k, 0, a.bs), tuple(rng.integers(0, 2, 4)))
    pol = rng.random() >= a.valonly
    lv, lp, w, la, _, _ = losses(net, b, a.lam, pol)
    loss = lv.mean() + a.aux * la.mean() + (a.pw * lp.sum() / w.sum().clamp(min=1) if pol else 0)
    opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step(); sched.step()
    run['v'] = 0.98 * run.get('v', lv.mean().item()) + 0.02 * lv.mean().item()
    if pol: x = (lp.sum() / w.sum().clamp(min=1)).item(); run['p'] = 0.98 * run.get('p', x) + 0.02 * x
    if (step + 1) % 100 == 0 and (step + 1) % 500 == 0 or step == 20:
        print(f'{step + 1} {time.time() - t0:.0f}s value {run["v"]:.4f} policy {run.get("p", 0):.4f}', flush=True)
    if a.every and (step + 1) % a.every == 0 or step + 1 == a.steps:
        print(step + 1, json.dumps(held()), flush=True)
        torch.save(net.state_dict(), a.out + '.pt'); net.save(a.out + '.bin')
