#!/usr/bin/env python3
"""Log loss and accuracy of linear evaluation weights on feature CSVs (selfgen / logfeat format).

    score_eval.py WEIGHTS.json DATA.csv [DATA.csv ...]

Rows: result for side 0, turn, side 0's N features, side 1's N features. The model: sigmoid(w . (f0 - f1)).
"""
import json
import sys

import numpy as np


def load(path):
    a = np.loadtxt(path, delimiter=',', dtype=np.float32, ndmin=2)
    n = (a.shape[1] - 2) // 2
    return a[:, 0], a[:, 1], a[:, 2:2 + n] - a[:, 2 + n:]


def main():
    w = np.array(json.load(open(sys.argv[1]))['w'], dtype=np.float64)
    for f in sys.argv[2:]:
        y, turn, x = load(f)
        p = 1 / (1 + np.exp(-(x[:, :len(w)] @ w[:x.shape[1]])))
        p = np.clip(p, 1e-6, 1 - 1e-6)
        ll = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
        acc = np.mean((p > 0.5) == (y > 0.5))
        print(f'{f}: {len(y)} rows, log loss {ll:.4f}, accuracy {acc:.3f}')


if __name__ == '__main__':
    main()
