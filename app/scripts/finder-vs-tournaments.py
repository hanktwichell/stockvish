"""How well do quick games and the Pokémon's tournament ratings predict real records? finder-vs-tournaments.py <this.json>
[the regulation before's.json], both from finder-vs-tournaments.ts. Ratings are always learned from other players than the
ones predicted (5 folds). Prints the gain in log-likelihood over knowing only the event, by weight; src/data/results.ts
holds the weights and constants chosen from it. Needs numpy."""
import json, sys, collections
import numpy as np

PULL, CARRY, MIN = 60, 0.7, 8
def load(path):
    d = json.load(open(path)); rows = [(i, r) for i, t in enumerate(d["teams"]) for r in t["rows"] if r["w"] + r["l"]]
    code = lambda key: np.unique([r[key] for _, r in rows], return_inverse=True)[1]
    return d, np.array([i for i, _ in rows]), np.array([r["w"] for _, r in rows], float), np.array([r["l"] for _, r in rows], float), code("event"), code("player")

def fit(A, pull, start, w, l, use):
    b = start.copy()
    for _ in range(8):
        p = 1 / (1 + np.exp(-A @ b)); H = (A * ((w + l) * p * (1 - p) * use)[:, None]).T @ A + np.diag(pull)
        b += np.linalg.solve(H, A.T @ ((w - (w + l) * p) * use) - pull * (b - start))
    return b

def ratings(data, before, folds):
    """Everyone's ratings from all rows, and each row's summed ratings learned without its player's fold."""
    d, ti, w, l, ev, pl = data
    n = collections.Counter(s for i in ti for s in d["teams"][i]["species"]); names = sorted(s for s in n if n[s] >= MIN or s in before)
    X = np.array([[float(s in t["species"]) for s in names] for t in d["teams"]])[ti]; A = np.column_stack([X, np.eye(ev.max() + 1)[ev]])
    start = np.r_[[CARRY * before.get(s, 0) for s in names], np.zeros(ev.max() + 1)]; pull = np.r_[np.full(len(names), PULL), np.full(ev.max() + 1, .05)]
    out = np.zeros(len(ti)); m = len(names)
    for k in range(5):
        b = fit(A, pull, start, w, l, (folds != k).astype(float)); v = X @ b[:m]; hold = folds == k
        out[hold] = np.minimum(v[hold], np.quantile(v[~hold], .9)) - v[~hold].mean()
    return dict(zip(names, fit(A, pull, start, w, l, np.ones(len(ti)))[:m])), out

def gain(score, w, l, ev):
    total = 0
    for s in (score, np.zeros(len(score))):
        for e in np.unique(ev):
            m = ev == e; c = 0
            for _ in range(20): p = 1 / (1 + np.exp(-c - s[m])); c += (w[m] - (w + l)[m] * p).sum() / ((w + l)[m] * p * (1 - p)).sum()
            p = 1 / (1 + np.exp(-c - s[m])); total += (1 if s is score else -1) * (w[m] * np.log(p) + l[m] * np.log(1 - p)).sum()
    return total

fold = lambda pl: np.random.default_rng(3).integers(0, 5, pl.max() + 1)[pl]
before = {}
if len(sys.argv) > 2: o = load(sys.argv[2]); before = ratings(o, {}, fold(o[5]))[0]
data = load(sys.argv[1]); d, ti, w, l, ev, pl = data
_, records = ratings(data, before, fold(pl)); games = np.array(d["fast"])[ti]; games -= games.mean()
print(f"{len(ti)} entries, {int((w + l).sum())} matches")
W = [0, .3, .5, .7, .9]; print("gain; weight of the win rate down, of the ratings across:", W)
for a in [0, .4, .8, 1.2, 1.6]: print(f"{a:4}", *[f"{gain(a * games + b * records, w, l, ev):+7.1f}" for b in W])
s = .8 * games + .7 * records; q = np.quantile(s, [0, .1, .25, .5, .75, .9, 1])
print("share of matches won, from the worst-scored tenth to the best:", *[f"{w[(s >= a) & (s <= b)].sum() / (w + l)[(s >= a) & (s <= b)].sum():.1%}" for a, b in zip(q, q[1:])], f"(all {w.sum() / (w + l).sum():.1%})")
