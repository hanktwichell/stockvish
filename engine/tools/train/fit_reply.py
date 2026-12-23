#!/usr/bin/env python3
"""Fits the second look at the other side's reply (`src/search/reply.rs`) on what `offeval --replies 1 --save FILE` wrote:
for each decision, what the search saw of every action after its first pass, and which one they took.

    fit_reply.py OUT.json --train FILE [FILE ...] --test FILE [...] [--hidden 48] [--epochs 12] [--decay 1e-3] [--seeds 3]
                 [--lr 1e-3] [--drop 0.1] [--first N]   (only the first N features)
                 [--games FILE]   (only the test games listed there, one id a line)

Prints the log loss per decision (lower is better) of the human model alone and of the second look, on the training games
held out to choose the seed and epoch (every tenth) and on the test files, with the difference's error clustered by game.
"""
import json
import sys

import numpy as np
import torch

F = 68
USE = F


def read(path):
    raw = np.fromfile(path, dtype=np.uint32)
    fl = raw.view(np.float32)
    games = [l.split() for l in open(path + '.g')]
    at, X, n, y = 0, [], [], []
    while at < len(raw):
        k, t = int(raw[at]), int(raw[at + 1])
        X.append(fl[at + 2:at + 2 + k * F].reshape(k, F)[:, :USE])
        n.append(k)
        y.append(t)
        at += 2 + k * F
    assert len(n) == len(games), path
    return X, np.array(n), np.array(y), games


def batch(X, y, idx):
    k = max(len(X[i]) for i in idx)
    b = np.zeros((len(idx), k, USE), np.float32)
    m = np.zeros((len(idx), k), bool)
    for r, i in enumerate(idx):
        b[r, :len(X[i])] = X[i]
        m[r, :len(X[i])] = True
    return torch.from_numpy(b), torch.from_numpy(m), torch.from_numpy(y[idx])


class Net(torch.nn.Module):
    def __init__(self, mean, scale, hidden, drop):
        super().__init__()
        self.mean, self.scale = torch.tensor(mean), torch.tensor(scale)
        self.l = torch.nn.ModuleList([torch.nn.Linear(2 * USE, hidden), torch.nn.Linear(hidden, hidden), torch.nn.Linear(hidden, 1)])
        self.drop = torch.nn.Dropout(drop)
        torch.nn.init.zeros_(self.l[2].weight)
        self.prior = torch.nn.Parameter(torch.tensor(1.0))

    def forward(self, x, m):
        z = ((x - self.mean) * self.scale).clamp(-8, 8) * m[..., None]
        mid = z.sum(1, keepdim=True) / m.sum(1)[:, None, None]
        h = torch.cat([z, mid.expand_as(z)], -1)
        h = self.drop(torch.relu(self.l[0](h)))
        h = self.drop(torch.relu(self.l[1](h)))
        s = self.l[2](h)[..., 0] + self.prior * x[..., 0]
        return torch.log_softmax(s.masked_fill(~m, -1e9), -1)


def losses(net, X, y, idx):
    out = np.zeros(len(idx))
    top = np.zeros(len(idx))
    net.eval()
    with torch.no_grad():
        for k in range(0, len(idx), 256):
            b = idx[k:k + 256]
            x, m, t = batch(X, y, b)
            lp = net(x, m)
            out[k:k + 256] = -lp.gather(1, t[:, None])[:, 0].numpy()
            top[k:k + 256] = (lp.argmax(1) == t).numpy()
    return out, top


def base(X, y, idx):
    lp = [X[i][:, 0] - np.logaddexp.reduce(X[i][:, 0]) for i in idx]
    return np.array([-l[y[i]] for l, i in zip(lp, idx)]), np.array([l.argmax() == y[i] for l, i in zip(lp, idx)])


def show(name, b, bt, l, lt, games):
    d = b - l
    G = {}
    for x, g in zip(d, games):
        G.setdefault(g, []).append(x)
    m = d.mean()
    se = np.sqrt(sum((np.sum(v) - len(v) * m) ** 2 for v in G.values())) / len(d)
    print(f'{name:<34} {len(d):6} decisions {len(G):5} games  human {b.mean():.3f} ({100*bt.mean():.0f}% first)  '
          f'second look {l.mean():.3f} ({100*lt.mean():.0f}%)  better by {m:.3f} ±{1.96*se:.3f}', flush=True)


def main():
    a, cur, lists = sys.argv[1:], None, {'--train': [], '--test': []}
    o = {'--hidden': 48, '--epochs': 12, '--lr': 1e-3, '--drop': 0.1, '--first': 0, '--threads': 2, '--decay': 1e-3, '--seeds': 3, '--games': None}
    out, i = a[0], 1
    while i < len(a):
        if a[i] in lists:
            cur = lists[a[i]]
        elif a[i] in o:
            o[a[i]] = a[i + 1]
            i += 1
        else:
            cur.append(a[i])
        i += 1
    torch.set_num_threads(int(o['--threads']))
    global USE
    USE = int(o['--first']) or F
    X, y, G = [], [], []
    for p in lists['--train']:
        x, _, t, g = read(p)
        X += x
        y.append(t)
        G += [q[0] for q in g]
    y = np.concatenate(y)
    names = sorted(set(G))
    held = set(np.random.default_rng(5).permutation(names)[:max(1, len(names) // 10)])
    tr = np.array([i for i, g in enumerate(G) if g not in held])
    va = np.array([i for i, g in enumerate(G) if g in held])
    flat = np.concatenate([X[i] for i in tr[:20000]])
    mean, scale = flat.mean(0), 1 / (flat.std(0) + 1e-3)
    best = None
    for seed in range(int(o['--seeds'])):
        torch.manual_seed(seed)
        net = Net(mean, scale, int(o['--hidden']), float(o['--drop']))
        # what is kept is a running average of the weights: as good as several networks at the price of one
        avg = {k: p.clone() for k, p in net.state_dict().items()}
        lr, epochs = float(o['--lr']), int(o['--epochs'])
        opt = torch.optim.AdamW(net.parameters(), lr=lr, weight_decay=float(o['--decay']))
        rng, mine, step, steps = np.random.default_rng(seed), None, 0, epochs * ((len(tr) + 127) // 128)
        for ep in range(epochs):
            net.train()
            # batches of like length, in random order: less padding
            order = rng.permutation(tr)
            size = np.array([len(X[i]) for i in order])
            order = np.concatenate([w[np.argsort(z, kind='stable')] for w, z in ((order[k:k + 5120], size[k:k + 5120]) for k in range(0, len(order), 5120))])
            for k in rng.permutation(range(0, len(order), 128)):
                for g in opt.param_groups:
                    g['lr'] = lr * (0.05 + 0.95 * 0.5 * (1 + np.cos(np.pi * step / steps)))
                x, m, t = batch(X, y, order[k:k + 128])
                loss = torch.nn.functional.nll_loss(net(x, m), t)
                opt.zero_grad()
                loss.backward()
                opt.step()
                step += 1
                d = min(0.998, step / (step + 20))
                with torch.no_grad():
                    for k2, p in net.state_dict().items():
                        avg[k2].mul_(d).add_(p, alpha=1 - d)
            raw = {k: p.clone() for k, p in net.state_dict().items()}
            net.load_state_dict(avg)
            v = losses(net, X, y, va)[0].mean()
            if mine is None or v < mine[0]:
                mine = (v, {k: p.clone() for k, p in avg.items()}, ep)
            net.load_state_dict(raw)
            print(f'  epoch {ep + 1}: {v:.4f}', flush=True)
        print(f'seed {seed}: held-out loss {mine[0]:.4f} after {mine[2] + 1} epochs', flush=True)
        if best is None or mine[0] < best[0]:
            best = mine
    net.load_state_dict(best[1])
    show('held-out training games', *base(X, y, va), *losses(net, X, y, va), [G[i] for i in va])
    keep = {l.split()[0] for l in open(o['--games'])} if o['--games'] else None
    for p in lists['--test']:
        x, _, t, g = read(p)
        ix = np.array([i for i, q in enumerate(g) if keep is None or q[0] in keep])
        show(p.split('/')[-1], *base(x, t, ix), *losses(net, x, t, ix), [g[i][0] for i in ix])
        one = np.array([i for i in ix if g[i][2] == '1'])
        show('  turn 1', *base(x, t, one), *losses(net, x, t, one), [g[i][0] for i in one])
    r = lambda t: [round(float(v), 5) for v in t.reshape(-1)]
    json.dump({'mean': r(net.mean), 'scale': r(net.scale), 'prior': float(net.prior), 'layers': [{'w': r(l.weight.detach().T), 'b': r(l.bias.detach())} for l in net.l]}, open(out, 'w'))


main()
