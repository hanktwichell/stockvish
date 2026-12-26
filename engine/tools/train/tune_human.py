#!/usr/bin/env python3
"""Fine-tunes a human policy's option scores (`emb` in the model's JSON, fit_human_emb.py's network) on another kind of
game with little data: starts from the model's own weights and is held to them.

    tune_human.py BASE.json OUT.json --train PREFIX --test PREFIX [--l2 0.003] [--epochs 12] [--lr 1e-3] [--only-scale]

PREFIX: logacts' output (made with the current features: Dmg V2). The held-out log loss is printed each epoch and the
best epoch is kept; the move rates stay the base model's (species and moves it lacks fall back as in play). A pair of
options' extra weights (`w_pair`) stay too.
"""
import json
import sys

import numpy as np
import torch

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from fit_human import load  # noqa: E402


def dex_ids():
    d = json.load(open('data/dex.json'))
    low = lambda s: ''.join(c for c in s.lower() if c.isalnum())
    return {low(x['name']): i for i, x in enumerate(d['species'])}, {low(x['name']): i for i, x in enumerate(d['moves'])}


def main():
    a = sys.argv[1:]
    base, out = json.load(open(a[0])), a[1]
    opt = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d
    l2, epochs, lr = opt('--l2', 0.003), opt('--epochs', 12), opt('--lr', 1e-3)
    e = base['emb']
    f = lambda k: torch.tensor(np.array(e[k], dtype=np.float32))
    n = len(e['mean']) - 1
    sp_id, mv_id = dex_ids()
    key = {'switch': -1, 'pass': -2, 'struggle': -3}
    mv_of = lambda s: key.get(s, mv_id.get(s))
    rates = {}
    for k, x in base['rates'].items():
        s, m = k.split('|') if '|' in k else k.split(':')
        if s in sp_id and mv_of(m) is not None:
            rates[(sp_id[s], mv_of(m))] = x
    mrates = {mv_of(k): x for k, x in base['move_rates'].items() if mv_of(k) is not None}

    def data(prefix):
        x, y, st, ids, _ = load([prefix], n)
        ex = np.fromfile(prefix + '.ex', dtype='<i4').reshape(-1, 5).astype(np.int64)
        r = np.array([rates.get((s, m), mrates.get(m, base['base_rate'])) for s, m in ids.tolist()], dtype=np.float32)
        x = (np.c_[x, r] - np.array(e['mean'], dtype=np.float32)) / np.array(e['std'], dtype=np.float32)
        ends = np.r_[st[1:], len(x)]
        return (torch.tensor(x, dtype=torch.float32), torch.tensor(y), torch.tensor(np.repeat(np.arange(len(st)), ends - st)),
                torch.tensor(ids[:, 0].astype(np.int64)), torch.tensor(np.clip(ids[:, 1] + 8, 0, None).astype(np.int64)), torch.tensor(ex), st, ends)

    tr, te = data(opt('--train', '')), data(opt('--test', ''))
    P = {k: f(k) for k in ('u', 'W', 'b', 'v', 'species', 'moves', 'moves2', 'aimed', 'ally', 'foes', 'items')}
    # species, moves and items past the base model's tables start as nothing known
    need = {'species': 3, 'moves': 4, 'moves2': 4}
    for k in ('species', 'moves', 'moves2', 'aimed', 'ally', 'foes', 'items'):
        if k in need:
            top = max(int(d[need[k]].max()) for d in (tr, te)) + 1
        else:
            c = {'aimed': [0], 'ally': [1], 'foes': [2, 3], 'items': [4]}[k]
            top = max(int(d[5][:, c].max()) for d in (tr, te)) + 1
        if top > len(P[k]):
            P[k] = torch.cat([P[k], torch.zeros(top - len(P[k]), P[k].shape[1])])
    first = {k: v.clone() for k, v in P.items()}
    for v in P.values():
        v.requires_grad_(True)

    def score(z, sp, mv, ex):
        es = P['species'][sp]
        i = torch.cat([z, P['moves'][mv], es, P['aimed'][ex[:, 0]], P['ally'][ex[:, 1]], P['foes'][ex[:, 2]] + P['foes'][ex[:, 3]], P['items'][ex[:, 4]]], -1)
        return z @ P['u'] + torch.tanh(i @ P['W'] + P['b']) @ P['v'] + (es * P['moves2'][mv]).sum(-1)

    def nll(s, g, y, nb):
        mx = torch.full((nb,), -1e30).scatter_reduce(0, g, s.detach(), 'amax')
        z = torch.zeros(nb).index_add(0, g, torch.exp(s - mx[g]))
        return (torch.log(z) - torch.zeros(nb).index_add(0, g, (s - mx[g]) * y))

    def test():
        with torch.no_grad():
            s = score(te[0], te[3], te[4], te[5])
            nb = len(te[6])
            l = nll(s, te[2], te[1], nb)
            best = torch.full((nb,), -1e30).scatter_reduce(0, te[2], s, 'amax')
            top = torch.zeros(nb).index_add(0, te[2], (s == best[te[2]]).float() * te[1]).clamp(max=1).mean()
            return l.mean().item(), top.item()

    print(f'{len(tr[6])} train choices, {len(te[6])} held out; base: %.4f, top-1 %.3f' % test(), flush=True)
    opti = torch.optim.Adam(P.values(), lr=lr)
    rng = np.random.default_rng(1)
    best = (test()[0], None)
    size = 512
    blocks = np.arange(0, len(tr[6]), size)
    for ep in range(epochs):
        for b0 in rng.permutation(blocks):
            d1 = min(b0 + size, len(tr[6]))
            r = slice(tr[6][b0], tr[7][d1 - 1])
            loss = nll(score(tr[0][r], tr[3][r], tr[4][r], tr[5][r]), tr[2][r] - b0, tr[1][r], d1 - b0).mean()
            hold = sum(((P[k] - first[k]) ** 2).sum() for k in P)
            opti.zero_grad()
            (loss + l2 * hold).backward()
            opti.step()
        for g in opti.param_groups:
            g['lr'] *= 0.8
        t = test()
        if t[0] < best[0]:
            best = (t[0], {k: v.detach().clone() for k, v in P.items()})
        print(f'epoch {ep}: %.4f, top-1 %.3f' % t, flush=True)
    if best[1]:
        g = lambda t: [float('%.6g' % x) for x in t.tolist()] if t.dim() == 1 else [g(r) for r in t]
        for k, v in best[1].items():
            e[k] = g(v)
        e['metrics'] = {'test_ll': best[0]}
        json.dump(base, open(out, 'w'))


main()
