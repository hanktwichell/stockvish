#!/usr/bin/env python3
"""Trains the value network of src/value.rs on files from `selfplay encode` or ladder/'s `judged`:
train.py OUT.net FILE... [--small] [--teach FILE.net] [--share 0.5] [--epochs 5] [--mix 0.0] [--init FILE.net] [--lr 0.002] [--batch 4096] [--blank 0.1] [--held 0.04]

--mix: the share of the search's own value in the target, the rest being the game's result. --blank: how often a species, item,
ability or move is hidden, so that the network copes with ones it has seldom seen. --held: the share at the end of the last file
that is held out. SIZES=D,K,M,H1,H2 in the environment: another size of network (192,64,128,192,32 is the one in use since v1.11; an --init of the
former size is put inside it). --small: the network of src/net.rs instead. --teach: a large network whose judgement makes up `share` of the target. Needs PyTorch and numpy."""
import sys, time
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
a = sys.argv[1:]
def opt(k, d):
    if k in a: i = a.index(k); v = type(d)(a[i + 1]); del a[i:i + 2]; return v
    return d
small = "--small" in a; a = [x for x in a if x != "--small"]; teach, share = opt("--teach", ""), opt("--share", 0.5)
epochs, mix, lr, init, bs, blank, held = opt("--epochs", 5), opt("--mix", 0.0), opt("--lr", 0.002), opt("--init", ""), opt("--batch", 4096), opt("--blank", 0.1), opt("--held", 0.04); out, files = a[0], a[1:]
import json, os
d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../data/dex.json"))); VOC = 1 + len(d["species"]) + len(d["items"]) + 256 + len(d["moves"])
MF, SF, GF, PF, IDS, D, K, M, H1, H2 = 96, 12, 12, 12, 7, 96, 32, 64, 128, 32; OLD = (D, K, M, H1, H2); D, K, M, H1, H2 = map(int, (os.environ.get('SIZES') or ('192,64,128,192,32' if init and os.path.getsize(init) == 1845248 else '96,32,64,128,32')).split(',')); R = MF * 8 + 2 * SF + GF + 32 * PF + 8 * IDS + 8 + 2
torch.manual_seed(1); torch.set_num_threads(int(os.environ.get("THREADS", 4)))
X = [np.memmap(f, np.int16, "r").reshape(-1, R) for f in files]; size = [len(x) for x in X]; size[-1] -= int(len(X[-1]) * held); n = sum(size); start = np.cumsum([0] + size)
class Net(nn.Module):
    def __init__(s):
        super().__init__(); s.l0 = nn.Linear(MF, D); s.ids = nn.Embedding(VOC, D); nn.init.normal_(s.ids.weight, std=0.02); s.look = nn.Linear(D, 2 * K, bias=False); s.v = nn.Linear(2 * PF, K); s.l1 = nn.Linear(D + 2 * K, M); s.l2 = nn.Linear(2 * (2 * M + SF) + GF, H1); s.l3 = nn.Linear(H1, H2); s.l4 = nn.Linear(H2, 1, bias=False)
    def forward(s, mon, there, side, field, pair, ids):
        t = there[..., None]; e = s.ids(ids) * (ids > 0)[..., None]
        if s.training and blank > 0: e = e * (torch.rand(ids.shape) >= blank)[..., None]
        h = F.relu(s.l0(mon) + e.sum(3)) * t; own, foe = s.look(h).split(K, 3); back = pair.flip(1).transpose(2, 3)      # the same pairs from the other end
        p = F.relu(own[:, :, :, None] + foe.flip(1)[:, :, None] + s.v(torch.cat([pair, back], 4))) * there.flip(1)[:, :, None, :, None]
        m = F.relu(s.l1(torch.cat([h, p[:, :, :, :2].sum(3), p[:, :, :, 2:].sum(3)], 3))) * t; z = torch.cat([m[:, :, :2].sum(2), m[:, :, 2:].sum(2), side], 2)
        g = lambda i, j: s.l4(F.relu(s.l3(F.relu(s.l2(torch.cat([z[:, i], z[:, j], field], 1))))))
        return (g(0, 1) - g(1, 0))[:, 0]
class Small(nn.Module):
    def __init__(s, E1=48, H1=64, H2=32): super().__init__(); s.l0 = nn.Linear(MF, E1); s.l1 = nn.Linear(2 * (2 * E1 + SF) + GF, H1); s.l2 = nn.Linear(H1, H2); s.l3 = nn.Linear(H2, 1, bias=False)
    def forward(s, mon, there, side, field, pair, ids):
        h = F.relu(s.l0(mon)) * there[..., None]; h = torch.cat([h[:, :, :2].sum(2), h[:, :, 2:].sum(2), side], 2)
        g = lambda i, j: s.l3(F.relu(s.l2(F.relu(s.l1(torch.cat([h[:, i], h[:, j], field], 1))))))
        return (g(0, 1) - g(1, 0))[:, 0]
def batch(z):
    b = len(z); z = torch.from_numpy(z); o = 0
    def f(k): nonlocal o; o += k; return z[:, o - k:o]
    mon, side, field, pair, ids, there = f(MF * 8).float().view(b, 2, 4, MF) / 100, f(2 * SF).float().view(b, 2, SF) / 100, f(GF).float() / 100, f(32 * PF).float().view(b, 2, 4, 4, PF) / 100, f(8 * IDS).long().view(b, 2, 4, IDS), f(8).float().view(b, 2, 4)
    return (mon, there, side, field, pair, ids), z[:, -2].float() / 1000, z[:, -1].float() / 1000
def order(n): return [n.l0.weight, n.l0.bias, n.l1.weight, n.l1.bias, n.l2.weight, n.l2.bias, n.l3.weight] if isinstance(n, Small) else [n.l0.weight, n.ids.weight, n.l0.bias, n.look.weight, n.v.weight, n.v.bias, n.l1.weight, n.l1.bias, n.l2.weight, n.l2.bias, n.l3.weight, n.l3.bias, n.l4.weight]
turned = lambda n, p: p.dim() == 2 and p is not (None if isinstance(n, Small) else n.ids.weight)
def load(n, file):
    raw = np.fromfile(file, np.float32); at = 0
    with torch.no_grad():
        for p in order(n): k = p.numel(); v = torch.from_numpy(raw[at:at + k].copy()); p.copy_(v.view(p.shape[1], p.shape[0]).T if turned(n, p) else v.view(p.shape)); at += k
    assert at == len(raw), "not this network's file"; return n
def grow(n, file):
    "the smaller network inside the larger: new units listen at random, and nobody listens to them yet"
    global D, K, M, H1, H2
    big = (D, K, M, H1, H2); D, K, M, H1, H2 = OLD; o = load(Net(), file); D, K, M, H1, H2 = big
    d, k, m, h, q = OLD; r = torch.arange
    look = torch.cat([r(k), K + r(k)]); l1in = torch.cat([r(d), D + r(k), D + K + r(k)])
    half = 2 * M + SF; l2in = torch.cat([torch.cat([z + r(m), z + M + r(m), z + 2 * M + r(SF)]) for z in (0, half)] + [2 * half + r(GF)])
    with torch.no_grad():
        def put(new, old, rows, cols):
            keep = torch.zeros(new.shape[1], dtype=bool); keep[cols] = True; new[rows] = new[rows] * 0; new[:, ~keep] = new[:, ~keep] * 1.0
            block = torch.zeros(len(rows), new.shape[1]); block[:, cols] = old; new[rows] = block
        put(n.l0.weight, o.l0.weight, r(d), r(MF)); n.l0.bias[:d] = o.l0.bias; n.ids.weight[:, :d] = o.ids.weight
        put(n.look.weight, o.look.weight, look, r(d)); put(n.v.weight, o.v.weight, r(k), r(2 * PF)); n.v.bias[:k] = o.v.bias
        put(n.l1.weight, o.l1.weight, r(m), l1in); n.l1.bias[:m] = o.l1.bias; put(n.l2.weight, o.l2.weight, r(h), l2in); n.l2.bias[:h] = o.l2.bias
        put(n.l3.weight, o.l3.weight, r(q), r(h)); n.l3.bias[:q] = o.l3.bias; n.l4.weight[:] = n.l4.weight * 0.1; n.l4.weight[:, :q] = o.l4.weight
    return n
net = Small() if small else Net(); teacher = load(Net(), teach).eval() if teach else None
if init: (grow if (D, K, M, H1, H2) != OLD and os.path.getsize(init) == 800512 else load)(net, init)
def test():
    s = t = c = w = 0; net.eval(); Z = X[-1]
    with torch.no_grad():
        for i in range(size[-1], len(Z), 8192): x, y, v = batch(np.array(Z[i:i + 8192])); o = net(*x); s += F.binary_cross_entropy_with_logits(o, y, reduction="sum").item(); c += ((o > 0) == (y > 0.5)).sum().item(); w += F.binary_cross_entropy(v.clamp(.001, .999), y, reduction="sum").item(); t += len(y)
    net.train(); return s / t, c / t, w / t
opt_ = torch.optim.AdamW(net.parameters(), lr=lr, weight_decay=1e-4); steps = epochs * (n // bs); sch = torch.optim.lr_scheduler.OneCycleLR(opt_, lr, total_steps=steps + 1, pct_start=0.1)
z = test(); print(f"{n} positions, held out {len(X[-1]) - size[-1]}; search's own loss {z[2]:.4f}, network's before training {z[0]:.4f}", flush=True); t0 = time.time(); rng = np.random.default_rng(1)
def save(): np.concatenate([(p.T if turned(net, p) else p).detach().numpy().reshape(-1) for p in order(net)]).astype(np.float32).tofile(out)
for e in range(epochs):
    ix = rng.permutation(n); tot = 0.0
    for k in range(n // bs):
        j = np.sort(ix[k * bs:k * bs + bs]); z = np.concatenate([x[j[(j >= start[q]) & (j < start[q + 1])] - start[q]] for q, x in enumerate(X)])
        x, y, v = batch(z); y = torch.where(v == 0.5, y, (1 - mix) * y + mix * v)   # recorded games have no search value: 0.5
        if teacher:
            with torch.no_grad(): y = (1 - share) * y + share * torch.sigmoid(teacher(*x))
        loss = F.binary_cross_entropy_with_logits(net(*x), y)
        opt_.zero_grad(); loss.backward(); opt_.step(); sch.step(); tot += loss.item()
        if k in (50, 500): print(f"  {k} steps: {time.time() - t0:.0f} s of {(time.time() - t0) / k * steps:.0f}", flush=True) if e == 0 else None
    l, c, _ = test(); save(); print(f"epoch {e + 1}: train {tot / max(1, n // bs):.4f}, held out {l:.4f}, right {100 * c:.1f}%, {time.time() - t0:.0f} s", flush=True)
