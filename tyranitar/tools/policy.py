#!/usr/bin/env python3
"""Trains the move-choosing network of src/policy.rs on rows of positions with a strong player's chances for every action:
policy.py OUT.net JUDGE.net FILE... [--epochs 4] [--lr 0.0015] [--batch 2048] [--held 0.03] [--init FILE.net]

It starts from the value network's reading of the Pokémon. Needs PyTorch and numpy."""
import sys, time, json, os
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
a = sys.argv[1:]
def opt(k, d):
    if k in a: i = a.index(k); v = type(d)(a[i + 1]); del a[i:i + 2]; return v
    return d
epochs, lr, bs, held, init, blank = opt("--epochs", 4), opt("--lr", 0.0015), opt("--batch", 2048), opt("--held", 0.03), opt("--init", ""), 0.05; out, judge, files = a[0], a[1], a[2:]
d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../data/dex.json"))); NM = len(d["moves"]); VOC = 1 + len(d["species"]) + len(d["items"]) + 256 + NM
MF, SF, GF, PF, IDS, D, K, M, H1, H2, P, E, OF, MOST, TOP = 96, 12, 12, 12, 7, 192, 64, 128, 192, 32, 128, 16, 20, 20, 12
R = MF * 8 + 2 * SF + GF + 32 * PF + 8 * IDS + 8; ROW = np.dtype([("pos", "<i2", (R,)), ("n", "<u2", (4,)), ("opt", [("f", "i1", (OF,)), ("mv", "<u2"), ("at", "u1"), ("sw", "u1")], (4, MOST)), ("best", "u1", (2, TOP, 3))])
torch.manual_seed(1); torch.set_num_threads(int(os.environ.get("THREADS", 4)))
class Net(nn.Module):
    def __init__(s):
        super().__init__(); s.l0 = nn.Linear(MF, D); s.ids = nn.Embedding(VOC, D); s.look = nn.Linear(D, 2 * K, bias=False); s.v = nn.Linear(2 * PF, K); s.l1 = nn.Linear(D + 2 * K, M)
        s.ctx = nn.Linear(2 * (2 * M + SF) + GF, P); s.who = nn.Linear(M, P, bias=False); s.moves = nn.Embedding(1 + NM, P); nn.init.normal_(s.moves.weight, std=0.03); s.foe = nn.Linear(M, P, bias=False); s.own = nn.Linear(M, P, bias=False); s.what = nn.Linear(OF, P, bias=False)
        s.one = nn.Linear(P, 1, bias=False); s.pair = nn.Linear(P, E); s.sign = nn.Parameter(torch.tensor([1.0, -1.0] * (E // 2)) * 0.3)
    def forward(s, mon, there, side, field, pair, ids, f, mv, at, sw, there_o):
        B = len(mon); t = there[..., None]; e = s.ids(ids) * (ids > 0)[..., None]
        if s.training: e = e * (torch.rand(ids.shape) >= blank)[..., None]
        h = F.relu(s.l0(mon) + e.sum(3)) * t; own, foe = s.look(h).split(K, 3); back = pair.flip(1).transpose(2, 3)
        p = F.relu(own[:, :, :, None] + foe.flip(1)[:, :, None] + s.v(torch.cat([pair, back], 4))) * there.flip(1)[:, :, None, :, None]
        m = F.relu(s.l1(torch.cat([h, p[:, :, :, :2].sum(3), p[:, :, :, 2:].sum(3)], 3))) * t; z = torch.cat([m[:, :, :2].sum(2), m[:, :, 2:].sum(2), side], 2)
        c = s.ctx(torch.cat([z, z.flip(1), field[:, None].expand(B, 2, GF)], 2))                                   # B 2 P
        h = c[:, :, None] + s.who(m[:, :, :2])                                                                    # B 2 2 P
        zero = torch.zeros(B, 1, P); fo, ow = s.foe(m), s.own(m); to = torch.stack([torch.cat([ow[:, 0], fo[:, 1], zero], 1), torch.cat([fo[:, 0], ow[:, 1], zero], 1)], 1)   # B 2 9 P
        q = to.gather(2, at.view(B, 2, 2 * MOST, 1).expand(-1, -1, -1, P)).view(B, 2, 2, MOST, P)
        h = F.relu(h[:, :, :, None] + s.what(f) + s.moves(mv) + q); l = s.one(h)[..., 0]; e = s.pair(h)
        v = l[:, :, 0, :, None] + l[:, :, 1, None] + torch.einsum("bsie,bsje->bsij", e[:, :, 0] * s.sign, e[:, :, 1])
        mega = f[..., 3] > 0; bad = (mega[:, :, 0, :, None] & mega[:, :, 1, None]) | ((sw[:, :, 0, :, None] == sw[:, :, 1, None]) & (sw[:, :, 0, :, None] > 0)) | ~(there_o[:, :, 0, :, None] & there_o[:, :, 1, None])
        return v.masked_fill(bad, -1e4).flatten(2)
def batch(r):
    b = len(r); z = torch.from_numpy(r["pos"].astype(np.int16)); o = 0
    def f(k): nonlocal o; o += k; return z[:, o - k:o]
    mon, side, field, pair, ids, there = f(MF * 8).float().view(b, 2, 4, MF) / 100, f(2 * SF).float().view(b, 2, SF) / 100, f(GF).float() / 100, f(32 * PF).float().view(b, 2, 4, 4, PF) / 100, f(8 * IDS).long().view(b, 2, 4, IDS), f(8).float().view(b, 2, 4)
    q = r["opt"]; g = lambda k: torch.from_numpy(q[k].astype(np.int64)).view(b, 2, 2, MOST)
    has = torch.arange(MOST)[None, None, None] < torch.from_numpy(r["n"].astype(np.int64)).view(b, 2, 2, 1); t = torch.from_numpy(r["best"].astype(np.int64)); w = t[..., 2].float(); s = w.sum(2, keepdim=True)
    return (mon, there, side, field, pair, ids, torch.from_numpy(q["f"].astype(np.float32)).view(b, 2, 2, MOST, OF) / 50, g("mv"), g("at"), g("sw"), has), t[..., 0] * MOST + t[..., 1], w / s.clamp(min=1), (s[..., 0] > 0)
def loss(v, ix, w, use): lp = F.log_softmax(v, 2).gather(2, ix); return -(w * lp.clamp(min=-30)).sum(2)[use]
trunk = lambda n: [n.l0.weight, n.ids.weight, n.l0.bias, n.look.weight, n.v.weight, n.v.bias, n.l1.weight, n.l1.bias]
order = lambda n: trunk(n) + [n.ctx.weight, n.ctx.bias, n.who.weight, n.moves.weight, n.foe.weight, n.own.weight, n.what.weight, n.one.weight, n.pair.weight, n.pair.bias, n.sign]
turned = lambda n, p: p.dim() == 2 and p is not n.ids.weight and p is not n.moves.weight
def put(n, l, raw):
    at = 0
    with torch.no_grad():
        for p in l: k = p.numel(); v = torch.from_numpy(raw[at:at + k].copy()); p.copy_(v.view(p.shape[1], p.shape[0]).T if turned(n, p) else v.view(p.shape)); at += k
    return at
net = Net()
if init: raw = np.fromfile(init, np.float32); assert put(net, order(net), raw) == len(raw)
else: put(net, trunk(net), np.fromfile(judge, np.float32))
X = [np.memmap(f, ROW, "r") for f in files]; size = [len(x) for x in X]; size[-1] -= int(len(X[-1]) * held); n = sum(size); start = np.cumsum([0] + size); H = X[-1][size[-1]:]
def test():
    net.eval(); L = []; ent = []; c = []; k6 = []
    with torch.no_grad():
        for i in range(0, len(H), 2048):
            x, ix, w, use = batch(np.array(H[i:i + 2048])); v = net(*x); L.append(loss(v, ix, w, use)); ent.append(-(w * w.clamp(min=1e-9).log()).sum(2)[use]); c.append((v.argmax(2) == ix[..., 0])[use].float())
            top = v.topk(6, 2).indices; k6.append((w * (ix[..., None] == top[:, :, None]).any(3)).sum(2)[use])
    net.train(); L, ent, c, k6 = map(torch.cat, (L, ent, c, k6)); return f"loss {L.mean():.4f} (least possible {ent.mean():.4f}), same first choice {100 * c.mean():.1f}%, its six likeliest hold {100 * k6.mean():.1f}% of the chance"
o = torch.optim.AdamW(net.parameters(), lr=lr, weight_decay=1e-4); steps = epochs * (n // bs); sch = torch.optim.lr_scheduler.OneCycleLR(o, lr, total_steps=steps + 1, pct_start=0.08); t0 = time.time(); rng = np.random.default_rng(1); print(f"{n} positions, {len(H)} held out", flush=True)
if init: print(f"to begin with: held out {test()}", flush=True)
for e in range(epochs):
    ix = rng.permutation(n); tot = 0.0
    for k in range(n // bs):
        j = np.sort(ix[k * bs:k * bs + bs]); z = np.concatenate([x[j[(j >= start[q]) & (j < start[q + 1])] - start[q]] for q, x in enumerate(X)]); x, i, w, use = batch(z); l = loss(net(*x), i, w, use).mean()
        o.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(net.parameters(), 1.0); o.step(); sch.step(); tot += l.item()
        if e == 0 and k in (20, 200): print(f"  {k} steps: {time.time() - t0:.0f} s of {(time.time() - t0) / k * steps:.0f}, {tot / (k + 1):.3f}", flush=True)
    np.concatenate([(p.T if turned(net, p) else p).detach().numpy().reshape(-1) for p in order(net)]).astype(np.float32).tofile(out); print(f"epoch {e + 1}: train {tot / max(1, n // bs):.4f}; held out {test()}; {time.time() - t0:.0f} s", flush=True)
