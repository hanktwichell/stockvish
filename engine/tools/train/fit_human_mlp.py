#!/usr/bin/env python3
"""Tries a small network for the human policy's option scores (an experiment beside fit_human.py's linear logit):
score(o) = u . x + v . tanh(W x + b), x the option's features (standardized) and its move-rate column, softmax over
the slot's options. Trained with Adam on minibatches of decisions; reports held-out log loss.

    fit_human_mlp.py OUT.json --train PREFIX [...] --test PREFIX [...] [--hidden 32] [--epochs 4]
"""
import json
import sys

import numpy as np

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from fit_human import load, rate_table, rate_column, group_softmax  # noqa: E402

import re


def main():
    a = sys.argv[1:]
    out = a[0]
    hidden, epochs, train, test, cur, i = 32, 4, [], [], None, 1
    while i < len(a):
        if a[i] == '--train':
            cur = train
        elif a[i] == '--test':
            cur = test
        elif a[i] == '--hidden':
            hidden = int(a[i + 1]); i += 1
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
    x = np.c_[x, rate_column(ids, table)].astype(np.float32)
    xt, yt, stt, idt, _ = load(test, n)
    xt = np.c_[xt, rate_column(idt, table)].astype(np.float32)
    mean, std = x.mean(0), x.std(0) + 1e-6
    x = (x - mean) / std
    xt = (xt - mean) / std
    d = x.shape[1]
    rng = np.random.default_rng(1)
    params = {
        'u': np.zeros(d, np.float32),
        'W': (rng.standard_normal((d, hidden)) / np.sqrt(d)).astype(np.float32),
        'b': np.zeros(hidden, np.float32),
        'v': (rng.standard_normal(hidden) * 0.01).astype(np.float32),
    }
    m = {k: np.zeros_like(p) for k, p in params.items()}
    s2 = {k: np.zeros_like(p) for k, p in params.items()}
    ends = np.r_[st[1:], len(x)]
    nd = len(st)
    batch = 4096
    step = 0
    lr = 3e-3

    def forward(xx, P):
        h = np.tanh(xx @ P['W'] + P['b'])
        return xx @ P['u'] + h @ P['v'], h

    def evaluate(xx, yy, ss):
        sc, _ = forward(xx, params)
        p, _ = group_softmax(sc.astype(np.float64), ss)
        return -np.log(np.maximum(p[yy > 0], 1e-12)).mean()

    for ep in range(epochs):
        order = rng.permutation(nd)
        for k in range(0, nd, batch):
            ds = order[k:k + batch]
            rows = np.concatenate([np.arange(st[j], ends[j]) for j in ds])
            sizes = ends[ds] - st[ds]
            bst = np.r_[0, np.cumsum(sizes)[:-1]]
            xb, yb = x[rows], y[rows]
            sc, h = forward(xb, params)
            p, _ = group_softmax(sc.astype(np.float64), bst)
            gsc = ((p - yb) / len(ds)).astype(np.float32)
            gh = np.outer(gsc, params['v']) * (1 - h * h)
            grads = {'u': xb.T @ gsc, 'v': h.T @ gsc, 'W': xb.T @ gh, 'b': gh.sum(0)}
            step += 1
            for kk in params:
                m[kk] = 0.9 * m[kk] + 0.1 * grads[kk]
                s2[kk] = 0.999 * s2[kk] + 0.001 * grads[kk] ** 2
                mh = m[kk] / (1 - 0.9 ** step)
                vh = s2[kk] / (1 - 0.999 ** step)
                params[kk] -= lr * mh / (np.sqrt(vh) + 1e-8)
        lr *= 0.5
        print(f'epoch {ep}: test ll {evaluate(xt, yt, stt):.4f}', file=sys.stderr)
    res = {'test_ll': float(evaluate(xt, yt, stt)), 'hidden': hidden}
    print(res)
    json.dump({'names': names + ['move_rate'], 'mean': mean.tolist(), 'std': std.tolist(),
               **{k: v.tolist() for k, v in params.items()}, 'metrics': res}, open(out, 'w'))


if __name__ == '__main__':
    main()
