#!/usr/bin/env python3
"""Fits src/picks.rs on the files of `picks`: picks.py OUT FILE... [--epochs 12] [--held 0.15] [--test FILE] [--seed 1] [--init FILE]. With
--init it starts from a fitted file; with --epochs 0 it only says how well that does. Held out: the last
games of the last file, or all of --test. A game in which not all four were seen counts the chance of everything that fits.
Needs PyTorch and numpy."""
import sys, os, json, numpy as np, torch, torch.nn as nn, torch.nn.functional as fn
a = sys.argv[1:]
def opt(k, d):
    if k in a: i = a.index(k); v = type(d)(a[i + 1]); del a[i:i + 2]; return v
    return d
init = opt("--init", ""); epochs, held, test, seed, drop, wd = opt("--epochs", 12), opt("--held", 0.15), opt("--test", ""), opt("--seed", 1), opt("--drop", 0.1), opt("--wd", 0.05)
P, Q, SP, IT, T, K = 14, 32, 16, 8, 32, 8; N = 90
dex = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../data/dex.json"))); NS, NI = len(dex["species"]) + 1, len(dex["items"]) + 1
torch.manual_seed(seed); torch.set_num_threads(int(os.environ.get("THREADS", 4)))
def read(f):
    raw = np.fromfile(f, np.uint32); fl = raw.view(np.float32); at = 0; out = []
    while at < len(raw):
        g, n, k = (int(x) for x in raw[at:at + 3]); assert n == N; at += 3; y = np.zeros(N, bool); y[raw[at:at + k]] = True; at += k
        p = fl[at:at + N * P].reshape(N, P); at += N * P; m = fl[at:at + 6 * Q].reshape(6, Q); at += 6 * Q; i = raw[at:at + 24].reshape(12, 2).astype(np.int64); at += 24; out.append((g, y, p, m, i))
    return out
rows = [r for f in a[1:] for r in read(f)]
if test: tr, te = rows, read(test)
else: c = int(len(rows) * (1 - held)); tr, te = rows[:c], rows[c:]
if {r[0] for r in tr} & {r[0] for r in te}: print("the held-out games are among those learned from: the scores flatter")
def pack(rs): return [torch.from_numpy(np.stack([r[k] for r in rs])) for k in (2, 3, 4, 1)]
TR, TE = pack(tr), pack(te); pm, ps = TR[0].mean((0, 1)), 1 / TR[0].std((0, 1)).clamp(min=1e-2); qm, qs = TR[1].mean((0, 1)), 1 / TR[1].std((0, 1)).clamp(min=1e-2)
plans = torch.tensor([(x, y, z, w) for x in range(6) for y in range(x + 1, 6) for z in range(6) for w in range(z + 1, 6) if len({x, y, z, w}) == 4])
known = torch.zeros(NS, dtype=bool); known[TR[2][:, :, 0].flatten().unique() + 1] = True      # a species never seen reads as the unknown one, 0
class Net(nn.Module):
    def __init__(s):
        super().__init__(); s.sp = nn.Embedding(NS, SP + 2); s.it = nn.Embedding(NI, IT + 2); nn.init.normal_(s.sp.weight, std=0.1); nn.init.normal_(s.it.weight, std=0.1)
        s.a = nn.Linear(3 * SP + IT + Q, T); s.b = nn.Linear(T, 2, bias=False); s.lead = nn.Linear(T, K, bias=False); s.all = nn.Linear(T, K, bias=False); s.p1 = nn.Linear(P, 16); s.p2 = nn.Linear(16, 1, bias=False); s.p3 = nn.Linear(P, 1, bias=False)
        with torch.no_grad(): s.sp.weight[:, SP:] = 0; s.it.weight[:, IT:] = 0
        s.sl = nn.Parameter(torch.randn(K) * 0.1); s.sa = nn.Parameter(torch.randn(K) * 0.1)
    def forward(s, p, m, i, y=None):
        sp = i[..., 0] + 1; sp = torch.where(known[sp], sp, 0); it = i[..., 1]
        if s.training: sp = torch.where(torch.rand(sp.shape) < drop, 0, sp); it = torch.where(torch.rand(it.shape) < drop, 0, it)
        e, f = s.sp(sp), s.it(it); own, foe = e[:, :6, :SP].mean(1, keepdim=True).expand(-1, 6, -1), e[:, 6:, :SP].mean(1, keepdim=True).expand(-1, 6, -1)
        h = fn.relu(s.a(torch.cat([e[:, :6, :SP], own, foe, f[:, :6, :IT], (m - qm) * qs], 2))); h = fn.dropout(h, drop, s.training)
        one = s.b(h) + e[:, :6, SP:] + f[:, :6, IT:]; x = one[:, plans[:, 0], 0] + one[:, plans[:, 1], 0] + one[:, plans[:, 2], 1] + one[:, plans[:, 3], 1]
        l, g = s.lead(h), s.all(h); x = x + (l[:, plans[:, 0]] * l[:, plans[:, 1]] * s.sl).sum(2); four = [g[:, plans[:, k]] for k in range(4)]; t = sum(four); x = x + ((t * t - sum(q * q for q in four)) * s.sa).sum(2) / 2
        z = (p - pm) * ps; return x + s.p2(fn.relu(s.p1(z)))[..., 0] + s.p3(z)[..., 0]
def score(q, y): return "log loss %.3f, first guess right %.1f%%, leads %.3f and %.1f%%" % (loss(q, y), 100 * hit(q, y), *leads(q, y))
def loss(q, y): return float(-(q * y).sum(1).clamp(min=1e-9).log().mean())
def hit(q, y): return float(y[torch.arange(len(q)), q.argmax(1)].float().mean())
pair = plans[:, 0] * 6 + plans[:, 1]
def leads(q, y): c = torch.zeros(len(q), 36).index_add(1, pair, q); t = pair[y.float().argmax(1)]; return float(-c[torch.arange(len(q)), t].clamp(min=1e-9).log().mean()), 100 * float((c.argmax(1) == t).float().mean())
def guess(net, d):
    net.eval()
    with torch.no_grad(): q = torch.softmax(net(*d[:3]), 1)
    net.train(); return q
net = Net(); order = lambda: ((net.sp.weight, 0), (net.it.weight, 0), (net.a.weight, 1), (net.a.bias, 0), (net.b.weight, 1), (net.lead.weight, 1), (net.all.weight, 1), (net.sl, 0), (net.sa, 0), (net.p1.weight, 1), (net.p1.bias, 0), (net.p2.weight, 1), (net.p3.weight, 1))
if init:
    z = torch.from_numpy(np.fromfile(init, np.float32)); pm, ps, qm, qs = z[:P], z[P:2 * P], z[2 * P:2 * P + Q], z[2 * P + Q:2 * P + 2 * Q]; at = 2 * P + 2 * Q
    with torch.no_grad():
        for q, t in order(): k = q.numel(); q.copy_(z[at:at + k].reshape(q.shape[1], q.shape[0]).T if t else z[at:at + k].reshape(q.shape)); at += k
        assert at == len(z); known[:] = True
emb = [net.sp.weight, net.it.weight]; rest = [p for p in net.parameters() if all(p is not e for e in emb)]; bs = 64; steps = epochs * (len(tr) // bs + 1)
o = torch.optim.AdamW([{"params": rest, "weight_decay": 1e-2}, {"params": emb, "weight_decay": wd}], 1e-3); sch = torch.optim.lr_scheduler.OneCycleLR(o, 4e-3, total_steps=max(steps, 1))
print(len(tr), "games to learn from,", len(te), "held out"); y = TE[3]
if init: print(init + ":", score(guess(net, TE), y))
if not epochs: sys.exit()
print("any plan alike:       ", score(torch.full((len(te), N), 1 / N), y)); print("balanced play:        ", score(0.8 * TE[0][:, :, 4] / TE[0][:, :, 4].sum(1, keepdim=True) + 0.2 / N, y)); print("best on average, soft:", score(torch.softmax(TE[0][:, :, 1], 1), y))
for e in range(epochs):
    tot = 0.0
    for ix in torch.randperm(len(tr)).split(bs): z = net(TR[0][ix], TR[1][ix], TR[2][ix]); l = (torch.logsumexp(z, 1) - torch.logsumexp(z.masked_fill(~TR[3][ix], -1e9), 1)).mean(); o.zero_grad(); l.backward(); o.step(); sch.step(); tot += l.item() * len(ix)
    if e % 3 == 2 or e == epochs - 1: print("round %d: train %.3f; held out %s" % (e + 1, tot / len(tr), score(guess(net, TE), y)), flush=True)
with torch.no_grad(): net.sp.weight[~known] = net.sp.weight[0].clone()
np.concatenate([(q.T if isinstance(q, torch.Tensor) and q.dim() == 2 and z else q).detach().numpy().reshape(-1) for q, z in ((pm, 0), (ps, 0), (qm, 0), (qs, 0)) + order()]).astype(np.float32).tofile(a[0])
np.save(a[0] + ".held.npy", guess(net, TE).numpy()) if os.environ.get("SAVE") else None
