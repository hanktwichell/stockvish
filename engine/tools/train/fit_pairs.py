#!/usr/bin/env python3
"""Fits the human policy's pair weights (`w_pair`, src/search/human.rs) on logacts --pairs output and writes them
into the policy file: a conditional logit over each side's legal pairs of options, with the per-slot model's log
probabilities as a fixed offset.

    fit_pairs.py POLICY.json --train PREFIX [...] --test PREFIX [...] [--l2 X]
"""
import json
import re
import sys

import numpy as np

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from fit_human import group_softmax  # noqa: E402


def load(prefixes, k):
    xs, gs, ys, off = [], [], [], 0
    for p in prefixes:
        x = np.fromfile(p + '.px', dtype='<f4').reshape(-1, 1 + k)
        g = np.fromfile(p + '.pg', dtype='<i4').reshape(-1, 2)
        xs.append(x)
        gs.append(g[:, 0].astype(np.int64) + off)
        ys.append(g[:, 1].astype(np.float64))
        off = gs[-1].max() + 1
    x = np.concatenate(xs).astype(np.float64)
    g = np.concatenate(gs)
    starts = np.flatnonzero(np.r_[True, g[1:] != g[:-1]])
    return x[:, 0], x[:, 1:], np.concatenate(ys), starts


def ll(u, base, x, y, st):
    p, _ = group_softmax(base + x @ u, st)
    return -np.log(np.maximum(p[y > 0], 1e-12)).mean()


def main():
    a = sys.argv[1:]
    out = a[0]
    l2, train, test, cur, i = 1.0, [], [], None, 1
    while i < len(a):
        if a[i] == '--train':
            cur = train
        elif a[i] == '--test':
            cur = test
        elif a[i] == '--l2':
            l2 = float(a[i + 1]); i += 1
        else:
            cur.append(a[i])
        i += 1
    src = open('src/search/human.rs').read()
    names = re.findall(r'"([a-z0-9_]+)"', re.search(r'PAIR_NAMES: \[&str; \d+\] = \[(.*?)\];', src, re.S).group(1))
    k = len(names)
    base, x, y, st = load(train, k)
    u = np.zeros(k)
    for it in range(25):
        p, _ = group_softmax(base + x @ u, st)
        g = x.T @ (p - y) + l2 * u
        px = p[:, None] * x
        gs = np.add.reduceat(px, st)
        h = x.T @ px - gs.T @ gs + l2 * np.eye(k)
        step = np.linalg.solve(h, g)
        u -= step
        if np.abs(step).max() < 1e-5:
            break
    res = {'train': {'ll0': ll(np.zeros(k), base, x, y, st), 'll': ll(u, base, x, y, st), 'decisions': len(st)}}
    if test:
        b2, x2, y2, s2 = load(test, k)
        res['test'] = {'ll0': ll(np.zeros(k), b2, x2, y2, s2), 'll': ll(u, b2, x2, y2, s2), 'decisions': len(s2)}
    for kk, v in res.items():
        print(kk, {a: round(b, 4) if isinstance(b, float) else b for a, b in v.items()})
    for n, v in zip(names, u):
        print(f'  {n:20s} {v:+.3f}')
    pol = json.load(open(out))
    pol['pair_names'] = names
    pol['w_pair'] = [round(float(v), 5) for v in u]
    pol.setdefault('metrics', {})['pairs'] = res
    json.dump(pol, open(out, 'w'), indent=1)


if __name__ == '__main__':
    main()
