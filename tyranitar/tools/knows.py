#!/usr/bin/env python3
"""Fits the larger network of src/foresee.rs (`Knows`, the one that knows the Pokémon) on the files of `ladder/`'s `decisions`:
  knows.py OUT.net FILE.fea[:WEIGHT]... --test FILE.fea [--epochs 5] [--hid 192] [--emb 16] [--drop 0.2] [--wd 0.001] [--lr 0.003] [--seed 1]
The ladder changes from day to day, so give the newest files more weight. --test is held out and only scored; to ship, fit again with
everything and let --test be one of the files. What is written is the average of the weights along the way, which does a little
better than the last. Needs PyTorch and numpy; reads about 700 numbers a decision into memory."""
import sys, os, json, time, numpy as np, torch, torch.nn as nn, torch.nn.functional as fn
a = sys.argv[1:]
def opt(k, d):
    if k in a: i = a.index(k); v = type(d)(a[i + 1]); del a[i:i + 2]; return v
    return d
epochs, hid, emb, drop, wd, lr, seed, test = opt("--epochs", 5), opt("--hid", 192), opt("--emb", 16), opt("--drop", 0.2), opt("--wd", 1e-3), opt("--lr", 3e-3), opt("--seed", 1), opt("--test", "")
F, G, MAGIC = 48, 48, 0x574E4B31; W = F + 2 + G; P = F + 8; torch.manual_seed(seed); torch.set_num_threads(int(os.environ.get("THREADS", 4)))
d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../data/dex.json"))); NS, NI, NM = 1 + len(d["species"]), 1 + len(d["items"]), 1 + len(d["moves"])
# a file: per decision a game's number, how many actions, how many of them fit what was seen, which; then the actions' rows
def read(f):
    raw = np.fromfile(f, np.uint32); fl = raw.view(np.float32); at = 0; X, K, N, games = [], [], [], []
    while at < len(raw):
        g, n, k = (int(x) for x in raw[at:at + 3]); at += 3
        if k: m = np.zeros(n, bool); m[raw[at:at + k].astype(int)] = True; K.append(m); X.append(fl[at + k:at + k + n * W].reshape(n, W)); N.append(n); games.append(g)
        at += k + n * W
    return [np.concatenate(X), np.concatenate(K), np.array(N), np.array(games)]
def load(l):
    q = [read(x.split(":")[0]) for x in l]; w = np.concatenate([np.full(len(r[2]), float((x.split(":") + ["1"])[1]), np.float32) for x, r in zip(l, q)]); return [np.concatenate([r[i] for r in q]) for i in range(4)] + [w]
tr, te = load(a[1:]), load([test]); mean = tr[0][:, :F].mean(0); scale = 1 / np.maximum(tr[0][:, :F].std(0), 1e-2)
# numbers and names apart, in the order `Knows::read` takes them; see `who` for what the columns are
def split(X):
    X = X.copy(); w, t = X[:, 71].astype(int), X[:, 72].astype(int); I = X[:, [48, 50, 51, 52, 49, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 82, 83, 84, 85]].copy(); I[I > 5000] = 0
    num = np.concatenate([X[:, 64:71], X[:, 73:74], X[:, 86:98], np.eye(5, dtype=np.float32)[w], np.eye(5, dtype=np.float32)[t]], 1); return np.concatenate([(X[:, :F] - mean) * scale, X[:, 74:82] * 2 - 0.5, num], 1).astype(np.float32), I.astype(np.int64)
tr[0], trI = split(tr[0]); te[0], teI = split(te[0]); NUM = tr[0].shape[1] - P
class Net(nn.Module):
    def __init__(s):
        super().__init__(); e = emb; s.sp, s.it, s.mv, s.mb = nn.Embedding(NS, e, padding_idx=0), nn.Embedding(NI, e, padding_idx=0), nn.Embedding(NM, e, padding_idx=0), nn.Embedding(NM, 1, padding_idx=0)
        for q in (s.sp, s.it, s.mv, s.mb): nn.init.normal_(q.weight, std=0.02 if q is s.mb else 0.1); q.weight.data[0] = 0
        s.hf, s.ctx, s.a, s.b, s.c = nn.Linear(4 * e, hid), nn.Linear(6 * e + NUM, hid), nn.Linear(2 * P, hid), nn.Linear(hid, hid), nn.Linear(hid, 1)
    def forward(s, x, I, n):
        L = len(n); seg = torch.repeat_interleave(torch.arange(L), n); f = x[:, :P]; mid = torch.zeros(L, P).index_add_(0, seg, f) / n[:, None]; first = torch.cumsum(n, 0) - n; dr = lambda e: fn.dropout(e, drop, s.training)
        sp, it, mv = dr(s.sp(I[:, [1, 3, 5, 7]])), dr(s.it(I[:, [2, 6]])), s.mv(I[:, [0, 4]]); h = sum(fn.relu(s.hf(torch.cat([mv[:, i], sp[:, 2 * i], it[:, i], sp[:, 2 * i + 1]], 1))) for i in (0, 1))
        C, M = dr(s.sp(I[first][:, 8:16])), dr(s.mv(I[first][:, 16:20])); num = torch.cat([x[first, P:]] + [C[:, 2 * k] + C[:, 2 * k + 1] for k in range(4)] + [M[:, 2 * k] + M[:, 2 * k + 1] for k in range(2)], 1)
        h = fn.relu(h + s.a(torch.cat([f, mid[seg]], 1)) + s.ctx(num)[seg]); h = h + fn.relu(s.b(h)); return s.c(h)[:, 0] + s.mb(I[:, [0, 4]]).sum((1, 2)), seg
def lse(z, seg, L): m = torch.full((L,), -1e9).scatter_reduce(0, seg, z, "amax").detach(); return torch.log(torch.zeros(L).index_add_(0, seg, torch.exp(z - m[seg])) + 1e-30) + m
def batches(D, I, order, bs):
    st = np.cumsum(D[2]) - D[2]
    for i in range(0, len(order), bs): o = order[i:i + bs]; r = np.concatenate([np.arange(st[j], st[j] + D[2][j]) for j in o]); yield torch.from_numpy(D[0][r]), torch.from_numpy(I[r]), torch.from_numpy(D[2][o]), torch.from_numpy(D[1][r]), torch.from_numpy(D[4][o])
def loss(net, b): x, I, n, k, w = b; z, seg = net(x, I, n); return lse(z.masked_fill(~k, -1e9), seg, len(n)) - lse(z, seg, len(n)), w, z, seg, k      # the chance of everything that fits
def score(net):
    net.eval(); l, c = [], []
    with torch.no_grad():
        for b in batches(te, teI, np.arange(len(te[2])), 512): q, _, z, seg, k = loss(net, b); l.append(q.clamp(min=np.log(1e-6))); m = torch.full((len(q),), -1e9).scatter_reduce(0, seg, z, "amax"); c.append(torch.zeros(len(q)).index_add_(0, seg, ((z == m[seg]) & k).float()) > 0)
    net.train(); l = -torch.cat(l).numpy(); return "surprise %.4f ± %.4f, first guess right %.1f%%" % (l.mean(), 1.96 * l.std() / len(l) ** 0.5, 100 * torch.cat(c).float().mean())
net, ema = Net(), Net(); ema.load_state_dict(net.state_dict()); print(len(tr[2]), "decisions of", len(set(tr[3])), "games; test", len(te[2]), "of", len(set(te[3])), "" if not set(tr[3]) & set(te[3]) else "(also learned from)", flush=True)
known = ("sp", "it", "mv", "mb"); bs = 128; T = epochs * (len(tr[2]) // bs + 1); o = torch.optim.AdamW([{"params": [p for n, p in net.named_parameters() if n[:2] not in known], "weight_decay": wd}, {"params": [p for n, p in net.named_parameters() if n[:2] in known], "weight_decay": 0.1}], lr)
sch = torch.optim.lr_scheduler.OneCycleLR(o, lr, total_steps=T + 1); r = np.random.default_rng(seed); t0 = time.time(); step = 0
for e in range(epochs):
    tot = c = 0
    for b in batches(tr, trI, r.permutation(len(tr[2])), bs):
        q, w = loss(net, b)[:2]; l = -(q * w).sum() / w.sum(); o.zero_grad(); l.backward(); o.step(); sch.step(); tot += l.item(); c += 1; step += 1
        with torch.no_grad(): [u.lerp_(v, 0.002 if step > 1000 else 0.02) for u, v in zip(ema.parameters(), net.parameters())]
    print("round %d: train %.3f; %s; %d s" % (e + 1, tot / c, score(ema), time.time() - t0), flush=True)
n = ema.state_dict(); L = lambda k: [n[k + ".weight"].T, n[k + ".bias"]]; q = [mean, scale] + [n[k + ".weight"] for k in ("sp", "it", "mb", "mv")] + L("hf") + L("ctx") + L("a") + L("b") + L("c")
open(a[0], "wb").write(np.array([MAGIC, hid, emb], np.uint32).tobytes() + np.concatenate([np.ascontiguousarray(np.asarray(x)).reshape(-1) for x in q]).astype(np.float32).tobytes()); print(a[0], sum(np.asarray(x).size for x in q), "numbers")
