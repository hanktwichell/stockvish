#!/usr/bin/env python3
"""What a spread's features are worth over many teams, for data/rates.json: rates.py OUT FILE...

Each FILE is from `tyranitar optimize ... prior=SD rates=FILE`: every Pokémon's estimated rates and their covariance under a
flat prior of that SD (0.6 here, or --sd). Expectation maximisation finds the mean and the spread between Pokémon that
explain them all; a tuning then starts from those."""
import json, sys
import numpy as np
a = sys.argv[1:]; sd = 0.6
if "--sd" in a: i = a.index("--sd"); sd = float(a[i + 1]); del a[i:i + 2]
rows = [json.loads(l) for f in a[1:] for l in open(f)]
rows = [r for r in rows if np.trace(np.array(r["cov"])) < 0.98 * len(r["mean"]) * sd ** 2]      # a member nothing was learned about
n = len(rows[0]["mean"]); P0 = np.eye(n) / sd ** 2
msg = []                                    # what the games alone say, the flat prior taken out again
for r in rows:
    V = np.linalg.inv(np.array(r["cov"])); msg.append((V - P0, V @ np.array(r["mean"])))
mu, S = np.zeros(n), np.eye(n) * 0.1 ** 2
for _ in range(500):
    P = np.linalg.inv(S); post = [(lambda C: (C @ (h + P @ mu), C))(np.linalg.inv(L + P)) for L, h in msg]
    mu = np.mean([m for m, _ in post], 0); S = np.mean([C + np.outer(m - mu, m - mu) for m, C in post], 0) + 1e-6 * np.eye(n)
json.dump({"mean": [round(x, 5) for x in mu], "cov": [[round(x, 7) for x in r] for r in S], "arm_sd": 0.008, "members": len(rows)}, open(a[0], "w"))
print(len(rows), "Pokémon\nmean", np.round(mu, 3), "\nSD  ", np.round(np.sqrt(np.diag(S)), 3))
