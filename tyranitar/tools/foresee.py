#!/usr/bin/env python3
"""Fits src/foresee.rs on the files of `foresee` or `ladder/`'s `decisions`: foresee.py OUT FILE... [--epochs 12] [--held 0.2] [--init FILE]
[--test FILE]. Held out: the last games of the last file, or all of --test. A decision seen only in part counts the chance of everything
that fits. Needs PyTorch and numpy."""
import sys, numpy as np, torch, torch.nn as nn, torch.nn.functional as fn
a = sys.argv[1:]
def opt(k, d):
    if k in a: i = a.index(k); v = type(d)(a[i + 1]); del a[i:i + 2]; return v
    return d
epochs, held, init, test = opt("--epochs", 12), opt("--held", 0.2), opt("--init", ""), opt("--test", ""); F, H, E, W = 48, 48, 8, 50; import json, os; MOVES = 1 + len(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../data/dex.json")))["moves"]); torch.manual_seed(1); torch.set_num_threads(int(os.environ.get("THREADS", 4)))
def read(f):
    rows = []
    raw = np.fromfile(f, np.uint32); fl = raw.view(np.float32); at = 0
    while at < len(raw):
        g, n, k = (int(x) for x in raw[at:at + 3]); at += 3 + k
        if k: rows.append((g, raw[at - k:at].astype(int), fl[at:at + n * W].reshape(n, W)))
        at += n * W
    return rows
rows = [r for f in a[1:] for r in read(f)]; games = list(dict.fromkeys(r[0] for r in rows))
if test: tr, te = rows, read(test)
else: last = set(games[int(len(games) * (1 - held)):]); tr = [r for r in rows if r[0] not in last]; te = [r for r in rows if r[0] in last]
allx = np.concatenate([r[2] for r in tr]); mean = allx[:, :F].mean(0); scale = 1 / np.maximum(allx[:, :F].std(0), 1e-2)
def pack(rs):
    n = max(len(r[2]) for r in rs); x = np.zeros((len(rs), n, W), np.float32); m = np.zeros((len(rs), n), bool); y = np.zeros((len(rs), n), bool)
    for i, r in enumerate(rs): x[i, :len(r[2]), :F] = (r[2][:, :F] - mean) * scale; x[i, :len(r[2]), F:] = r[2][:, F:]; m[i, :len(r[2])] = True; y[i, r[1]] = True
    return torch.from_numpy(x), torch.from_numpy(m), torch.from_numpy(y)
class Net(nn.Module):
    def __init__(s): super().__init__(); s.a = nn.Linear(2 * F + E, H); s.m = nn.Embedding(MOVES, E + 1, padding_idx=0); nn.init.normal_(s.m.weight, std=0.02); s.m.weight.data[0] = 0; s.b = nn.Linear(H, H); s.c = nn.Linear(H, 1, bias=False)
    def forward(s, x, m):
        k = s.m(x[..., F:].long()).sum(2); x = x[..., :F]; mid = (x * m[..., None]).sum(1, keepdim=True) / m.sum(1)[:, None, None]
        return (s.c(fn.relu(s.b(fn.relu(s.a(torch.cat([x, mid.expand_as(x), k[..., :E]], 2))))))[..., 0] + k[..., E]).masked_fill(~m, -1e9)
net = Net(); bs = 128
if init:
    z = np.fromfile(init, np.float32); mean, scale = z[:F].copy(), z[F:2 * F].copy(); at = 2 * F
    with torch.no_grad():
        for q in (net.a.weight, net.a.bias, net.b.weight, net.b.bias, net.c.weight, net.m.weight.T): k = q.numel(); w = torch.from_numpy(z[at:at + k].copy()); q.copy_(w.reshape(q.shape[1], q.shape[0]).T if q.dim() == 2 else w); at += k
        # something that never changed in what `init` learned from: start it at no weight, scaled for these games
        for i in np.where(scale >= 99)[0]: mean[i], scale[i] = allx[:, i].mean(), 1 / max(allx[:, i].std(), 1e-2); net.a.weight[:, [i, F + i]] = 0
o = torch.optim.AdamW([{"params": [p for n, p in net.named_parameters() if n != "m.weight"], "weight_decay": 1e-3}, {"params": [net.m.weight], "weight_decay": 0.1}], 2e-3); steps = max(1, epochs * (len(tr) // bs + 1)); sch = torch.optim.lr_scheduler.OneCycleLR(o, 4e-3, total_steps=steps); rng = np.random.default_rng(1)
def score(p):   # log loss and how often the likeliest action was the one taken
    l = c = 0
    for q, k in p: l -= np.log(max(q[k].sum(), 1e-6)); c += q.argmax() in k
    return "log loss %.3f, first guess right %.1f%%" % (l / len(p), 100 * c / len(p))
def guess(f):
    net.eval()
    with torch.no_grad(): out = [(q[:len(r[2])], r[1]) for i in range(0, len(te), 256) for q, r in zip(torch.softmax(net(*pack(te[i:i + 256])[:2]), 1).numpy(), te[i:i + 256])]
    net.train(); return out
soft = lambda x: np.exp(x - x.max()) / np.exp(x - x.max()).sum()
print(len(tr), "decisions to learn from,", len(te), "held out,", len(games), "games"); print("any option alike:     ", score([(np.full(len(r[2]), 1 / len(r[2])), r[1]) for r in te])); print("balanced play:        ", score([(0.9 * r[2][:, 9] + 0.1 / len(r[2]), r[1]) for r in te]))
for name, i in (("best against balanced ", 0), ("best against keen play", 2)): print(name + ":", score([(soft(r[2][:, i] * 3), r[1]) for r in te]))
if init: print(init + ":", score(guess(te)))
if not epochs: sys.exit()      # only says how well --init does
for e in range(epochs):
    ix = rng.permutation(len(tr)); tot = 0
    for i in range(0, len(tr), bs): x, m, k = pack([tr[j] for j in ix[i:i + bs]]); z = net(x, m); l = (torch.logsumexp(z, 1) - torch.logsumexp(z.masked_fill(~k, -1e9), 1)).mean(); o.zero_grad(); l.backward(); o.step(); sch.step(); tot += l.item() * len(k)
    if e % 3 == 2 or e == epochs - 1: print("round %d: train %.3f; held out %s" % (e + 1, tot / len(tr), score(guess(te))), flush=True)
p = guess(te); mid = np.array([q.max() for q, _ in p]); ok = np.array([q.argmax() in k for q, k in p])
for lo, hi in ((0, .2), (.2, .35), (.35, .5), (.5, .7), (.7, 1.01)): s = (mid >= lo) & (mid < hi); print("  sure %.0f-%.0f%%: %.0f%% right in %d" % (100 * lo, 100 * hi, 100 * ok[s].mean() if s.any() else 0, s.sum()))
np.concatenate([mean, scale] + [(q.T if q.dim() == 2 else q).detach().numpy().reshape(-1) for q in (net.a.weight, net.a.bias, net.b.weight, net.b.bias, net.c.weight, net.m.weight.T)]).astype(np.float32).tofile(a[0])
