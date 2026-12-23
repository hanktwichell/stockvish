#!/usr/bin/env python3
"""Fits the human policy (src/search/human.rs): a conditional logit over each slot's options, by Newton's method.

    fit_human.py OUT.json --train PREFIX [PREFIX ...] --test PREFIX [PREFIX ...] [--l2 X] [--names src/search/human.rs]

Each PREFIX is logacts' output (PREFIX.x, PREFIX.g). Reports log loss and top-1 accuracy on both sets, and the
same for uniform choice and for 'always the most damaging attack' as baselines.
"""
import json
import re
import sys

import numpy as np


def load(prefixes, n):
    xs, gs, ys, ids = [], [], [], []
    off = 0
    for p in prefixes:
        x = np.fromfile(p + '.x', dtype='<f4').reshape(-1, n)
        g = np.fromfile(p + '.g', dtype='<i4').reshape(-1, 2)
        ids.append(np.fromfile(p + '.id', dtype='<i4').reshape(-1, 2))
        xs.append(x)
        gs.append(g[:, 0].astype(np.int64) + off)
        ys.append(g[:, 1].astype(np.float32))
        off = gs[-1].max() + 1 if len(g) else off
    x = np.concatenate(xs)
    g = np.concatenate(gs)
    y = np.concatenate(ys)
    starts = np.flatnonzero(np.r_[True, g[1:] != g[:-1]])
    return x, y, starts, np.concatenate(ids), g


A_SPECIES = 20.0  # smoothing: pseudo-decisions at the move's overall rate
A_MOVE = 50.0     # ... and of the move's rate at the overall rate


def rate_table(y, ids, g):
    """How often each (species, move) is chosen when it can be: per decision, a move counts once however many
    targets or Mega options it has. Switches count as one 'move', -1."""
    key = ids[:, 0].astype(np.int64) * 4096 + (ids[:, 1].astype(np.int64) + 8)
    dk = g * (1 << 24) + key
    _, first = np.unique(dk, return_index=True)
    avail = key[first]
    chosen = key[y > 0]
    ka, na = np.unique(avail, return_counts=True)
    kc, nc = np.unique(chosen, return_counts=True)
    c = dict(zip(kc.tolist(), nc.tolist()))
    n = dict(zip(ka.tolist(), na.tolist()))
    base = len(chosen) / len(avail)
    mv_n, mv_c = {}, {}
    for k, v in n.items():
        mv_n[k % 4096] = mv_n.get(k % 4096, 0) + v
        mv_c[k % 4096] = mv_c.get(k % 4096, 0) + c.get(k, 0)
    mv_rate = {m: (mv_c[m] + A_MOVE * base) / (mv_n[m] + A_MOVE) for m in mv_n}
    rate = {k: (c.get(k, 0) + A_SPECIES * mv_rate[k % 4096]) / (v + A_SPECIES) for k, v in n.items()}
    return base, mv_rate, rate


def rate_column(ids, table):
    base, mv_rate, rate = table
    key = ids[:, 0].astype(np.int64) * 4096 + (ids[:, 1].astype(np.int64) + 8)
    out = np.empty(len(key), dtype=np.float32)
    for i, k in enumerate(key.tolist()):
        r = rate.get(k)
        if r is None:
            r = mv_rate.get(k % 4096, base)
        out[i] = np.log(r)
    return out


def group_softmax(s, starts):
    mx = np.maximum.reduceat(s, starts)
    sizes = np.diff(np.r_[starts, len(s)])
    e = np.exp(s - np.repeat(mx, sizes))
    z = np.add.reduceat(e, starts)
    return e / np.repeat(z, sizes), sizes


def metrics(w, x, y, starts):
    p, sizes = group_softmax(x @ w, starts)
    ll = -np.log(np.maximum(p[y > 0], 1e-12)).mean()
    # top-1: is the chosen option the argmax of its group
    s = x @ w
    mx = np.maximum.reduceat(s, starts)
    top = (s >= np.repeat(mx, sizes) - 1e-9) & (y > 0)
    acc = top.sum() / len(starts)
    return ll, acc


def fit(x, y, starts, l2, iters=30):
    n = x.shape[1]
    w = np.zeros(n)
    xd = x.astype(np.float64)
    for it in range(iters):
        p, sizes = group_softmax(xd @ w, starts)
        g = xd.T @ (p - y) + l2 * w
        px = p[:, None] * xd
        gsum = np.add.reduceat(px, starts)
        h = xd.T @ px - gsum.T @ gsum + l2 * np.eye(n)
        step = np.linalg.solve(h, g)
        w -= step
        ll = -np.log(np.maximum(group_softmax(xd @ w, starts)[0][y > 0], 1e-12)).mean()
        print(f'  iter {it}: train ll {ll:.4f} step {np.abs(step).max():.4g}', file=sys.stderr)
        if np.abs(step).max() < 1e-5:
            break
    return w


def main():
    a = sys.argv[1:]
    out = a[0]
    names_src = 'src/search/human.rs'
    l2 = 1.0
    train, test, cur = [], [], None
    i = 1
    while i < len(a):
        if a[i] == '--train':
            cur = train
        elif a[i] == '--test':
            cur = test
        elif a[i] == '--l2':
            l2 = float(a[i + 1]); i += 1
        elif a[i] == '--names':
            names_src = a[i + 1]; i += 1
        else:
            cur.append(a[i])
        i += 1
    src = open(names_src).read()
    names = re.findall(r'"([a-z0-9_]+)"', re.search(r'NAMES: \[&str; \d+\] = \[(.*?)\];', src, re.S).group(1))
    n = len(names)
    x, y, st, ids, g = load(train, n)
    print(f'train: {len(st)} decisions, {len(x)} options', file=sys.stderr)
    table = rate_table(y, ids, g)
    x = np.c_[x, rate_column(ids, table)]
    names = names + ['move_rate']
    n += 1
    w = fit(x, y, st, l2)
    res = {}
    for label, pre in [('train', train), ('test', test)]:
        if not pre:
            continue
        if label == 'train':
            xx, yy, ss = x, y, st
        else:
            xx, yy, ss, ii, _ = load(pre, n - 1)
            xx = np.c_[xx, rate_column(ii, table)]
        sizes = np.diff(np.r_[ss, len(xx)])
        uni = np.log(sizes).mean()
        best = np.zeros(n); best[names.index('best')] = 1.0; best[names.index('damage')] = 0.01
        res[label] = {'ll': metrics(w, xx, yy, ss)[0], 'acc': metrics(w, xx, yy, ss)[1], 'uniform_ll': uni,
                      'uniform_acc': float((1 / sizes).mean()), 'greedy_acc': metrics(best * 50, xx, yy, ss)[1],
                      'decisions': int(len(ss))}
        print(label, json.dumps({k: round(v, 4) if isinstance(v, float) else v for k, v in res[label].items()}))
    for nm, v in sorted(zip(names, w), key=lambda t: -abs(t[1])):
        print(f'  {nm:20s} {v:+.3f}')
    dex = json.load(open('data/dex.json'))
    sp = [x['id'] for x in dex['species']]
    mv = [x['id'] for x in dex['moves']]
    mname = lambda m: {-1: 'switch', -2: 'pass', -3: 'struggle'}.get(m, mv[m] if 0 <= m < len(mv) else None)
    base, mv_rate, rate = table
    rates = {f'{sp[k // 4096]}|{mname(k % 4096 - 8)}': round(float(np.log(r)), 4) for k, r in rate.items()}
    move_rates = {mname(k - 8): round(float(np.log(r)), 4) for k, r in mv_rate.items()}
    json.dump({'dmg': 2, 'names': names[:-1], 'w': [round(float(v), 5) for v in w[:-1]], 'w_rate': round(float(w[-1]), 5),
               'base_rate': round(float(np.log(base)), 4), 'move_rates': move_rates, 'rates': rates, 'l2': l2,
               'metrics': res}, open(out, 'w'), indent=1)


if __name__ == '__main__':
    main()
