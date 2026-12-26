#!/usr/bin/env python3
"""Trains the value network (src/search/vnet.rs) on vgen's self-play positions and writes its weights as JSON.

    train_vnet.py OUT.json DATA.bin [DATA.bin ...] [--h1 32] [--h2 64] [--epochs 6] [--test-frac 0.05]
                  [--init W.json] [--seed 1] [--ids 1] [--drop 0.1] [--val h_]
                  (--val: the held-out rows come only from files with that in their names; --six 1: rows of six a side)
    train_vnet.py --eval W.json DATA.bin [...]   (log loss of trained weights on all rows, beside the linear one's)

Each DATA.bin row: result for side 0, turn, then the encoded position (vnet::ROW floats). The last test-frac of each
file is held out. Reports held-out log loss beside the linear evaluation's (data/eval_weights.json) on the same rows.
"""
import json
import os
import re
import sys

import numpy as np
import torch
import torch.nn as nn

SRC = open('src/search/vnet.rs').read()
MF = int(re.search(r'pub const MF: usize = (\d+);', SRC).group(1))
LIN_N = 28
SG = 6 + LIN_N
FG = int(re.search(r'pub const FG: usize = (\d+);', SRC).group(1))
ROW = 8 * MF + 2 * SG + FG
MON_IDS = int(re.search(r'pub const MON_IDS: usize = (\d+);', SRC).group(1))
IDS = 8 * MON_IDS  # species, item, ability and moves of each Pokémon, after the features
# --six 1: rows of `vgen` with WHOLE_TEAMS=1 (vnet::XROW6): each side's fifth and sixth Pokémon follow, features then IDs
MORE = 4
EXTRA = 0


def wide():
    global EXTRA
    EXTRA = MORE * (MF + MON_IDS)


def read(path):
    """A data file's rows (vgen's, logfeat's): f16 where the name says so, else f32. Mapped, not loaded."""
    half = path.endswith('.f16')
    w = ROW + IDS + EXTRA + 2
    n = os.path.getsize(path) // (2 if half else 4) // w
    return np.memmap(path, dtype='<f2' if half else '<f4', mode='r', shape=(n, w))


def load(paths, test_frac, vblend=0.0, val=None):
    """Train and test rows (f16: half the memory), and the train targets: the game result, blended with the searches'
    own values (`vgen` with VGEN_VALUES, the file beside the data's `.v`) by `vblend` where there is one. Test is on
    results. With `val`, only files whose names hold it give test rows; the others are trained on whole."""
    fs = [read(p) for p in paths]
    ks = [int(len(f) * (1 - test_frac)) if not val or val in p else len(f) for p, f in zip(paths, fs)]
    tr = np.empty((sum(ks), ROW + IDS + EXTRA + 2), dtype=np.float16)
    te, tt = [], []
    at = 0
    for p, a, k in zip(paths, fs, ks):
        t = np.array(a[:k, 0], dtype=np.float32)
        if vblend > 0 and os.path.exists(p + '.v'):
            v = np.fromfile(p + '.v', dtype='<f4')[:len(a)][:k]
            ok = np.isfinite(v)
            t[ok] = (1 - vblend) * t[ok] + vblend * np.clip(v[ok], 0, 1)
            print(f'{p}: {ok.sum()} of {k} targets blended with search values', file=sys.stderr)
        for i in range(0, k, 100_000):
            tr[at + i:at + min(k, i + 100_000)] = a[i:min(k, i + 100_000)]
        at += k
        te.append(np.array(a[k:], dtype=np.float32))
        tt.append(t)
    return tr, np.concatenate(te), np.concatenate(tt)


class Net(nn.Module):
    drop = 0.0

    def __init__(self, h1, h2, mean, std, vocab=None):
        super().__init__()
        # an embedding by species, item, ability and move, added to a Pokémon's encoding (vnet.rs's `ids`)
        self.ids = None
        if vocab:
            self.ids = nn.ModuleList([nn.Embedding(n, h1, padding_idx=0) for n in vocab])
            for e in self.ids:
                nn.init.zeros_(e.weight)
        self.register_buffer('mean', torch.tensor(mean))
        self.register_buffer('std', torch.tensor(std))
        self.enc = nn.Linear(MF, h1)
        self.head = nn.Linear(4 * h1 + 2 * SG + FG, h2)
        self.v = nn.Linear(h2, 1, bias=False)

    def logit(self, x):
        ids = x[:, ROW:ROW + IDS].long().view(-1, 2, 4, MON_IDS)
        mons = x[:, : 8 * MF].view(-1, 2, 4, MF)
        if EXTRA:
            more = x[:, ROW + IDS:]
            mons = torch.cat([mons, more[:, :MORE * MF].view(-1, 2, 2, MF)], 2)
            ids = torch.cat([ids, more[:, MORE * MF:].long().view(-1, 2, 2, MON_IDS)], 2)
        x = x[:, :ROW]
        z = (x - self.mean) / self.std
        alive = (mons[..., 0] > 0).float().unsqueeze(-1)
        active = (mons[..., 2] > 0.5).float().unsqueeze(-1)
        h = self.enc((mons - self.mean[:MF]) / self.std[:MF])   # (every slot has the same mean and std)
        if self.ids is not None:
            if self.training and self.drop > 0:  # forget who some are, so the features carry what they can
                ids = ids * (torch.rand(ids.shape) >= self.drop)
            h = h + self.ids[0](ids[..., 0]) + self.ids[1](ids[..., 1]) + self.ids[2](ids[..., 2]) + self.ids[3](ids[..., 3:]).sum(-2)
        h = torch.relu(h) * alive
        side = torch.cat([h.sum(2), (h * active).sum(2)], -1)  # B, 2, 2 h1
        g = z[:, 8 * MF: 8 * MF + 2 * SG].view(-1, 2, SG)
        f = z[:, 8 * MF + 2 * SG:]

        def g_of(a, c):
            return self.v(torch.relu(self.head(torch.cat([side[:, a], side[:, c], g[:, a], g[:, c], f], -1)))).squeeze(-1)
        return g_of(0, 1) - g_of(1, 0)


def stats(x):
    """Standardization shared where the network shares weights: every Pokémon slot, both sides' features (from at
    most about 150,000 rows, evenly spaced)."""
    x = x[:: max(1, len(x) // 150_000)].astype(np.float32)
    mons = x[:, : 8 * MF].reshape(-1, MF)
    alive = mons[:, 0] > 0
    mm, ms = mons[alive].mean(0), mons[alive].std(0)
    g = x[:, 8 * MF: 8 * MF + 2 * SG].reshape(-1, SG)
    gm, gs = g.mean(0), g.std(0)
    f = x[:, 8 * MF + 2 * SG:]
    fm, fs = f.mean(0), f.std(0)
    mean = np.concatenate([np.tile(mm, 8), np.tile(gm, 2), fm]).astype(np.float32)
    std = np.concatenate([np.tile(ms, 8), np.tile(gs, 2), fs]).astype(np.float32)
    std[std < 1e-4] = 1.0
    return mean, std


def pad_old(w):
    """A network trained before the last features (vnet::MF_V1, FG_OLD): zero weights for them. Its rows must be
    written with `logfeat --vnet --v1`."""
    old = len(w['w1'])
    if old < MF:
        def widen(v, pad):
            out = []
            for i in range(8):
                out += list(v[i * old:(i + 1) * old]) + [pad] * (MF - old)
            return out + list(v[8 * old:])
        w['mean'], w['std'] = widen(w['mean'], 0.0), widen(w['std'], 1.0)
        w['w1'] = list(w['w1']) + [[0.0] * w['h1'] for _ in range(MF - old)]
    new = ROW - len(w['mean'])
    if new > 0:
        w['mean'] = list(w['mean']) + [0.0] * new
        w['std'] = list(w['std']) + [1.0] * new
        w['w2'] = list(w['w2']) + [[0.0] * len(w['w2'][0]) for _ in range(new)]
    return w


def load_net(path):
    w = pad_old(json.load(open(path)))
    t = w.get('ids')
    names = ('species', 'items', 'abilities', 'moves')
    net = Net(w['h1'], w['h2'], np.array(w['mean'], np.float32), np.array(w['std'], np.float32),
              [len(t[k]) for k in names] if t else None)
    with torch.no_grad():
        for k, e in zip(names, net.ids or []):
            e.weight.copy_(torch.tensor([r or [0.0] * w['h1'] for r in t[k]]))
        net.enc.weight.copy_(torch.tensor(w['w1']).T)
        net.enc.bias.copy_(torch.tensor(w['b1']))
        net.head.weight.copy_(torch.tensor(w['w2']).T)
        net.head.bias.copy_(torch.tensor(w['b2']))
        net.v.weight.copy_(torch.tensor(w['v']).unsqueeze(0))
    return net


def linear_ll(rows):
    lw = np.array(json.load(open('data/eval_weights.json'))['w'], dtype=np.float32)
    lin = rows[:, 2 + 8 * MF + 6: 2 + 8 * MF + 6 + LIN_N] - rows[:, 2 + 8 * MF + SG + 6: 2 + 8 * MF + SG + 6 + LIN_N]
    p = 1 / (1 + np.exp(-(lin @ lw)))
    y = rows[:, 0]
    return float(-np.mean(y * np.log(np.clip(p, 1e-7, 1)) + (1 - y) * np.log(np.clip(1 - p, 1e-7, 1))))


def evaluate(wpath, paths):
    rows = np.concatenate([np.array(read(p), dtype=np.float32) for p in paths])
    net = load_net(wpath)
    with torch.no_grad():
        x = torch.from_numpy(rows[:, 2:].copy())
        p = torch.sigmoid(torch.cat([net.logit(x[k:k + 8192]) for k in range(0, len(x), 8192)])).numpy()
    y = rows[:, 0]
    ll = float(-np.mean(y * np.log(np.clip(p, 1e-7, 1)) + (1 - y) * np.log(np.clip(1 - p, 1e-7, 1))))
    print(json.dumps({'rows': len(rows), 'vnet_logloss': ll, 'linear_logloss': linear_ll(rows),
                      'vnet_acc': float(((p > 0.5) == (y > 0.5)).mean())}))


def main():
    a = sys.argv[1:]
    if a[0] == '--six':
        wide()
        a = a[1:]
    if a[0] == '--eval':
        return evaluate(a[1], a[2:])
    out = a[0]
    opts = {'h1': 32, 'h2': 64, 'epochs': 6, 'test-frac': 0.05, 'init': None, 'lr': 2e-3, 'vblend': 0.0, 'seed': 1, 'ids': 0, 'drop': 0.1, 'val': None, 'six': 0}
    paths = []
    i = 1
    while i < len(a):
        if a[i].startswith('--'):
            k = a[i][2:]
            opts[k] = type(opts[k])(a[i + 1]) if opts[k] is not None else a[i + 1]
            i += 2
        else:
            paths.append(a[i])
            i += 1
    if opts['six']:
        wide()
    torch.manual_seed(opts['seed'])
    tr, te, ttr = load(paths, opts['test-frac'], opts['vblend'], opts['val'])
    print(f'{len(tr)} train, {len(te)} test positions', file=sys.stderr)
    mean, std = stats(tr[:, 2: 2 + ROW])
    vocab = None
    if opts['ids']:
        i = np.concatenate([tr[k:k + 200_000, 2 + ROW:2 + ROW + IDS].reshape(-1, MON_IDS).max(0, keepdims=True) for k in range(0, len(tr), 200_000)])
        vocab = [int(m) + 1 for m in (i[:, 0].max(), i[:, 1].max(), i[:, 2].max(), i[:, 3:].max())]
    net = Net(opts['h1'], opts['h2'], mean, std, vocab)
    net.drop = opts['drop']
    if opts['init']:
        w = pad_old(json.load(open(opts['init'])))
        with torch.no_grad():
            net.enc.weight.copy_(torch.tensor(w['w1']).T)
            net.enc.bias.copy_(torch.tensor(w['b1']))
            net.head.weight.copy_(torch.tensor(w['w2']).T)
            net.head.bias.copy_(torch.tensor(w['b2']))
            net.v.weight.copy_(torch.tensor(w['v']).unsqueeze(0))
    xtr = torch.from_numpy(tr[:, 2:])  # a view: no second copy of the training data
    ytr = torch.from_numpy(ttr)
    xte = torch.from_numpy(te[:, 2:].copy())
    yte = torch.from_numpy(te[:, 0].copy())
    lw = np.array(json.load(open('data/eval_weights.json'))['w'], dtype=np.float32)
    lin = te[:, 2 + 8 * MF + 6: 2 + 8 * MF + 6 + LIN_N] - te[:, 2 + 8 * MF + SG + 6: 2 + 8 * MF + SG + 6 + LIN_N]
    p = 1 / (1 + np.exp(-(lin @ lw)))
    yt = te[:, 0]
    base = -np.mean(yt * np.log(np.clip(p, 1e-7, 1)) + (1 - yt) * np.log(np.clip(1 - p, 1e-7, 1)))
    print(f'linear evaluation: test log loss {base:.4f}', file=sys.stderr)
    opt = torch.optim.Adam(net.parameters(), lr=opts['lr'], weight_decay=1e-6)
    bce = nn.BCEWithLogitsLoss()
    bs = 1024
    best = (9.0, None)
    for ep in range(opts['epochs']):
        perm = torch.randperm(len(xtr))
        net.train()
        tot = 0.0
        for k in range(0, len(perm), bs):
            idx = perm[k:k + bs]
            loss = bce(net.logit(xtr[idx].float()), ytr[idx])
            opt.zero_grad()
            loss.backward()
            opt.step()
            tot += loss.item() * len(idx)
        for g in opt.param_groups:
            g['lr'] *= 0.6
        net.eval()
        with torch.no_grad():
            tl = sum(bce(net.logit(xte[k:k + 8192]), yte[k:k + 8192]).item() * len(yte[k:k + 8192])
                     for k in range(0, len(xte), 8192)) / len(xte)
        print(f'epoch {ep}: train {tot / len(xtr):.4f} test {tl:.4f}', file=sys.stderr)
        if tl < best[0]:
            best = (tl, {k: v.detach().clone() for k, v in net.state_dict().items()})
    net.load_state_dict(best[1])
    r = lambda t: [float('%.6g' % x) for x in t.flatten().tolist()]
    w = {
        'kind': 'vnet', 'enc': 2, 'h1': opts['h1'], 'h2': opts['h2'],
        'mean': r(net.mean), 'std': r(net.std),
        'w1': [r(row) for row in net.enc.weight.detach().T], 'b1': r(net.enc.bias.detach()),
        'w2': [r(row) for row in net.head.weight.detach().T], 'b2': r(net.head.bias.detach()),
        'v': r(net.v.weight.detach()),
        **({'ids': {k: [r(row) if row.any() else [] for row in e.weight.detach()]
                    for k, e in zip(('species', 'items', 'abilities', 'moves'), net.ids)}} if net.ids else {}),
        'test_logloss': best[0], 'linear_test_logloss': float(base), 'rows': int(len(tr)),
    }
    json.dump(w, open(out, 'w'))
    print(json.dumps({k: w[k] for k in ['test_logloss', 'linear_test_logloss', 'rows']}))


if __name__ == '__main__':
    main()
