#!/usr/bin/env python3
"""Scores value networks against `vtruth`'s ground truth: each OUT.bin row holds the mean of K playouts from the
position (its true value under the playouts' play, up to a noise of m(1-m)/(K-1)).

    vtruth_score.py K W.json [W.json ...] -- OUT.bin [OUT.bin ...]

Prints each network's squared error against the truth (the playouts' noise taken out), its standard error, and the
share of the truth's variance it explains, overall and for turns 0-1.
"""
import sys

import numpy as np
import torch

sys.path.insert(0, 'tools/train')
from train_vnet import ROW, load_net  # noqa: E402


def score(p, m, k):
    d = (p - m) ** 2 - m * (1 - m) / (k - 1)
    var = m.var() - np.mean(m * (1 - m) / (k - 1))
    return d.mean(), d.std() / np.sqrt(len(d)), 1 - d.mean() / var


def main():
    a = sys.argv[1:]
    k = int(a[0])
    i = a.index('--')
    nets, bins = a[1:i], a[i + 1:]
    rows = np.concatenate([np.fromfile(b, dtype='<f4').reshape(-1, ROW + 2) for b in bins])
    m, turn = rows[:, 0], rows[:, 1]
    x = torch.from_numpy(rows[:, 2:].copy())
    for w in nets:
        net = load_net(w)
        with torch.no_grad():
            p = torch.sigmoid(net.logit(x)).numpy()
        e, se, r2 = score(p, m, k)
        e1, se1, r21 = score(p[turn <= 1], m[turn <= 1], k)
        print(f'{w}: n={len(m)} squared error {e:.4f} +-{se:.4f} R2 {r2:.3f}; turns 0-1 {e1:.4f} +-{se1:.4f} R2 {r21:.3f}')


if __name__ == '__main__':
    main()
