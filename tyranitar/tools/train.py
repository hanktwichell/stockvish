#!/usr/bin/env python3
"""Trains the value network of src/net.rs on `selfplay` files: train.py OUT.bin FILE... [--epochs 6] [--mix 0.0] [--init FILE.bin] [--lr 0.002]

--mix: the share of the search's own value in the target, the rest being the game's result. Needs PyTorch and numpy."""
import sys, time
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
a = sys.argv[1:]
def opt(k, d):
    if k in a: i = a.index(k); v = type(d)(a[i + 1]); del a[i:i + 2]; return v
    return d
epochs, mix, lr, init, bs = opt("--epochs", 6), opt("--mix", 0.0), opt("--lr", 0.002), opt("--init", ""), opt("--batch", 4096); out, files = a[0], a[1:]
MF, SF, GF, E1, H1, H2 = 96, 12, 12, 48, 64, 32; R = MF * 8 + 2 * SF + GF + 8 + 2
torch.manual_seed(1); torch.set_num_threads(4)
X = np.concatenate([np.fromfile(f, np.int16).reshape(-1, R) for f in files]); n = len(X); cut = int(n * 0.96)      # the last games are held out
class Net(nn.Module):
    def __init__(s): super().__init__(); s.l0 = nn.Linear(MF, E1); s.l1 = nn.Linear(2 * (2 * E1 + SF) + GF, H1); s.l2 = nn.Linear(H1, H2); s.l3 = nn.Linear(H2, 1, bias=False)
    def forward(s, mon, there, side, field):
        h = F.relu(s.l0(mon)) * there[..., None]; h = torch.cat([h[:, :, :2].sum(2), h[:, :, 2:].sum(2), side], 2)
        g = lambda i, j: s.l3(F.relu(s.l2(F.relu(s.l1(torch.cat([h[:, i], h[:, j], field], 1))))))
        return (g(0, 1) - g(1, 0))[:, 0]
def batch(ix):
    z = torch.from_numpy(X[ix].astype(np.float32)); m = MF * 8; b = len(ix)
    return (z[:, :m].view(b, 2, 4, MF) / 100, z[:, m + 2 * SF + GF:-2].view(b, 2, 4), z[:, m:m + 2 * SF].view(b, 2, SF) / 100, z[:, m + 2 * SF:m + 2 * SF + GF] / 100), z[:, -2] / 1000, z[:, -1] / 1000
net = Net()
order = [net.l0.weight, net.l0.bias, net.l1.weight, net.l1.bias, net.l2.weight, net.l2.bias, net.l3.weight]
if init:
    raw = np.fromfile(init, np.float32); at = 0
    with torch.no_grad():
        for p in order: k = p.numel(); v = torch.from_numpy(raw[at:at + k].copy()); p.copy_(v.view(p.shape[1], p.shape[0]).T if p.dim() == 2 else v); at += k
def test():
    s = t = c = w = 0
    with torch.no_grad():
        for i in range(cut, n, 8192): x, y, v = batch(np.arange(i, min(n, i + 8192))); o = net(*x); s += F.binary_cross_entropy_with_logits(o, y, reduction="sum").item(); c += ((o > 0) == (y > 0.5)).sum().item(); w += F.binary_cross_entropy(v.clamp(.001, .999), y, reduction="sum").item(); t += len(y)
    return s / t, c / t, w / t
opt_ = torch.optim.AdamW(net.parameters(), lr=lr, weight_decay=1e-4); steps = epochs * (cut // bs); sch = torch.optim.lr_scheduler.OneCycleLR(opt_, lr, total_steps=steps + 1, pct_start=0.1)
print(f"{n} positions, held out {n - cut}; search's own loss {test()[2]:.4f}", flush=True); t0 = time.time(); rng = np.random.default_rng(1)
for e in range(epochs):
    ix = rng.permutation(cut); tot = 0.0
    for k in range(cut // bs):
        x, y, v = batch(np.sort(ix[k * bs:k * bs + bs])); loss = F.binary_cross_entropy_with_logits(net(*x), (1 - mix) * y + mix * v)
        opt_.zero_grad(); loss.backward(); opt_.step(); sch.step(); tot += loss.item()
    l, c, _ = test(); print(f"epoch {e + 1}: train {tot / max(1, cut // bs):.4f}, held out {l:.4f}, right {100 * c:.1f}%, {time.time() - t0:.0f} s", flush=True)
np.concatenate([(p.T if p.dim() == 2 else p).detach().numpy().reshape(-1) for p in order]).astype(np.float32).tofile(out)
