#!/usr/bin/env python3
"""Experiment: the human policy's option scores with learned species and move embeddings beside the features
(fit_human_mlp.py's network): score = u . z + v . tanh(W [z, e_move, e_species] + b) + e_species . e'_move, z the
standardized features and the move-rate column. Softmax over each slot's options; reports held-out log loss.

    fit_human_emb.py OUT.json --train PREFIX [...] --test PREFIX [...] [--hidden 32] [--dim 8] [--epochs 4]

OUT.json is `emb` in data/human_policy.json (search::human::OptionEmb): the standardization, u, W (inputs x hidden:
the features and move rate, then the move's and the species' embeddings), b, v, and the embedding tables (species
by dex id, moves by move id + 8: switch 7, pass 6, Struggle 5).
"""
import json
import re
import sys

import numpy as np
import torch
import torch.nn as nn

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from fit_human import load, rate_table, rate_column  # noqa: E402


class Net(nn.Module):
    def __init__(self, nf, nsp, nmv, nit, hidden, dim):
        super().__init__()
        self.es = nn.Embedding(nsp, dim)
        self.em = nn.Embedding(nmv, dim)
        self.em2 = nn.Embedding(nmv, dim)
        self.u = nn.Linear(nf, 1, bias=False)
        # the species aimed at, the ally's, the foes' (summed) and the user's item (human::option_ids)
        self.more = nn.ModuleList([nn.Embedding(k, dim, padding_idx=0) for k in (nsp + 1, nsp + 1, nsp + 1, nit + 1)])
        self.W = nn.Linear(nf + 6 * dim, hidden)
        self.v = nn.Linear(hidden, 1, bias=False)
        for e in (self.es, self.em, self.em2):
            nn.init.normal_(e.weight, std=0.05)
        for e in self.more:
            nn.init.normal_(e.weight, std=0.05)
            with torch.no_grad():
                e.weight[0] = 0

    def forward(self, z, sp, mv, ex):
        es, em = self.es(sp), self.em(mv)
        h = torch.tanh(self.W(torch.cat([z, em, es, self.more[0](ex[:, 0]), self.more[1](ex[:, 1]),
                                         self.more[2](ex[:, 2]) + self.more[2](ex[:, 3]), self.more[3](ex[:, 4])], -1)))
        return (self.u(z) + self.v(h)).squeeze(-1) + (es * self.em2(mv)).sum(-1)


def seg_nll(s, gi, y, nb):
    mx = torch.full((nb,), -1e30).scatter_reduce(0, gi, s.detach(), 'amax')
    e = torch.exp(s - mx[gi])
    z = torch.zeros(nb).index_add(0, gi, e)
    lp = s - mx[gi] - torch.log(z[gi])
    return -(lp * y).sum() / y.sum()


def main():
    a = sys.argv[1:]
    out = a[0]
    hidden, dim, epochs, train, test, cur, i = 32, 8, 4, [], [], None, 1
    mask = []
    while i < len(a):
        if a[i] == '--train':
            cur = train
        elif a[i] == '--test':
            cur = test
        elif a[i] == '--hidden':
            hidden = int(a[i + 1]); i += 1
        elif a[i] == '--dim':
            dim = int(a[i + 1]); i += 1
        elif a[i] == '--mask':  # features left out (zeroed), by name, to see what each is worth
            mask = a[i + 1].split(','); i += 1
        elif a[i] == '--epochs':
            epochs = int(a[i + 1]); i += 1
        else:
            cur.append(a[i])
        i += 1
    src = open('src/search/human.rs').read()
    names = re.findall(r'"([a-z0-9_]+)"', re.search(r'pub const NAMES: \[&str; \d+\] = \[(.*?)\];', src, re.S).group(1))
    n = len(names)
    x, y, st, ids, g = load(train, n)
    table = rate_table(y, ids, g)
    exs = lambda ps: np.concatenate([np.fromfile(p + '.ex', dtype='<i4').reshape(-1, 5) for p in ps]).astype(np.int64)
    ex, ext = exs(train), exs(test)
    nit = int(max(ex[:, 4].max(), ext[:, 4].max()))
    x = np.c_[x, rate_column(ids, table)].astype(np.float32)
    xt, yt, stt, idt, _ = load(test, n)
    xt = np.c_[xt, rate_column(idt, table)].astype(np.float32)
    for nm in mask:
        x[:, names.index(nm)] = 0
        xt[:, names.index(nm)] = 0
    mean, std = x.mean(0), x.std(0) + 1e-6
    x = (x - mean) / std
    xt = (xt - mean) / std
    nsp = int(max(ids[:, 0].max(), idt[:, 0].max(), ex[:, :4].max(), ext[:, :4].max())) + 1
    mv = lambda v: np.clip(v[:, 1] + 8, 0, None)
    nmv = int(max(mv(ids).max(), mv(idt).max())) + 1
    print(f'{len(st)} train decisions, {len(stt)} test, {nsp} species ids, {nmv} move ids', file=sys.stderr)
    torch.manual_seed(1)
    net = Net(x.shape[1], nsp, nmv, nit, hidden, dim)
    opt = torch.optim.Adam(net.parameters(), lr=3e-3)
    X, Y = torch.from_numpy(x), torch.from_numpy(y)
    SP, MV = torch.from_numpy(ids[:, 0].astype(np.int64)), torch.from_numpy(mv(ids).astype(np.int64))
    ends = np.r_[st[1:], len(x)]
    gid = np.repeat(np.arange(len(st)), ends - st)

    def ll_on(xx, yy, ss, ii):
        ee = np.r_[ss[1:], len(xx)]
        gi = torch.from_numpy(np.repeat(np.arange(len(ss)), ee - ss))
        with torch.no_grad():
            s = net(torch.from_numpy(xx), torch.from_numpy(ii[:, 0].astype(np.int64)), torch.from_numpy(mv(ii).astype(np.int64)), EXT)
            return seg_nll(s, gi, torch.from_numpy(yy), len(ss)).item()

    EX, EXT = torch.from_numpy(ex), torch.from_numpy(ext)
    chunk = 2048
    blocks = np.arange(0, len(st), chunk)
    rng = np.random.default_rng(1)
    for ep in range(epochs):
        net.train()
        for b0 in rng.permutation(blocks):
            d1 = min(b0 + chunk, len(st))
            r0, r1 = st[b0], ends[d1 - 1]
            gi = torch.from_numpy(gid[r0:r1] - b0)
            s = net(X[r0:r1], SP[r0:r1], MV[r0:r1], EX[r0:r1])
            loss = seg_nll(s, gi, Y[r0:r1], d1 - b0)
            opt.zero_grad()
            loss.backward()
            opt.step()
        for gr in opt.param_groups:
            gr['lr'] *= 0.5
        net.eval()
        print(f'epoch {ep}: test ll {ll_on(xt, yt, stt, idt):.4f}', file=sys.stderr)
    res = {'test_ll': ll_on(xt, yt, stt, idt), 'hidden': hidden, 'dim': dim}
    print(res)
    r = lambda t: [float('%.6g' % x) for x in t.detach().flatten().tolist()]
    rows = lambda t: [r(row) for row in t.detach()]
    json.dump({'mean': r(torch.tensor(mean)), 'std': r(torch.tensor(std)), 'u': r(net.u.weight), 'W': rows(net.W.weight.T),
               'b': r(net.W.bias), 'v': r(net.v.weight), 'dim': dim, 'species': rows(net.es.weight),
               'moves': rows(net.em.weight), 'moves2': rows(net.em2.weight), 'aimed': rows(net.more[0].weight), 'ally': rows(net.more[1].weight),
               'foes': rows(net.more[2].weight), 'items': rows(net.more[3].weight), 'metrics': res}, open(out, 'w'))


if __name__ == '__main__':
    main()
