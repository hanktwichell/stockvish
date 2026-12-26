"""Fair play study: the data and the two models of play.

Both models say how likely each legal play is in a position (a conditional logit over the same facts about each play):
what the engine thinks it gives up, whether it's the engine's pick, how likely a person is to play it, and what kind of
play it is. One is fitted to people, one to engines. A decision's evidence is how much likelier the play is from somebody
who has an engine's help on some turns; the human model also says how large that should be, and how much it should vary,
for a person.
"""
import glob, json
import numpy as np

EPS = 3e-4
PLAIN = False
FEATURES = ['log human', 'given up', 'given up, first 5 points', 'given up, log odds', "engine's pick", "engine's mix", 'switches', 'Protects', 'Mega Evolves', 'frees a Choice item']


def load(pattern='cache/fairplay/out/*.jsonl'):
    """Decisions (dicts of arrays) and games (id -> meta)."""
    games, rows = {}, []
    for f in sorted(glob.glob(pattern)):
        for line in open(f):
            if not line.endswith('\n'): continue  # being written
            x = json.loads(line)
            if '/external-' in f: x['g'] += '#outside'  # the same game can be in our own bots' set too
            if x.get('end'):
                if not x.get('error'): games[x['g']] = x
            else: rows.append(x)
    return [r for r in rows if r['g'] in games], games


def facts(r):
    """One row of features a legal play."""
    v, h, m, k = (np.asarray(r[c], float) for c in 'vhmk')
    v, h, m, k = v / 1e4, h / 1e5, m / 1e3, k.astype(int)
    seen = v >= 0
    v = np.where(seen, v, v[seen].min() if seen.any() else 0)
    best = v.max()
    lost = best - v
    odds = lambda p: np.log(np.clip(p, .02, .98) / (1 - np.clip(p, .02, .98)))
    h = h / max(h.sum(), 1e-9)
    top = (lost < 1e-9) & seen
    if PLAIN: k = 0 * k
    return np.stack([np.log(h + EPS), 10 * lost, 20 * np.minimum(lost, .05), odds(best) - odds(v), top / max(top.sum(), 1), m / max(m.sum(), 1e-9), k & 3, (k >> 2) & 3, (k >> 4) & 1, (k >> 5) & 1], 1)


class Data:
    """Many decisions laid end to end."""
    def __init__(self, rows):
        self.rows = rows
        X = [facts(r) for r in rows]
        self.X = np.concatenate(X)
        n = np.array([len(x) for x in X])
        self.start = np.concatenate([[0], np.cumsum(n)[:-1]])
        self.of = np.repeat(np.arange(len(rows)), n)
        self.y = np.zeros(len(self.X), bool)
        for r, s in zip(rows, self.start): self.y[s + np.array(r['y'])] = True
        lost = self.X[:, 1] / 10; h = np.exp(self.X[:, 0]) - EPS
        self.stake = self.sum(h * lost)  # what people typically give up here, as a share of the game
        self.whole = np.array([r['w'] == 1 for r in rows])

    def sum(self, a): return np.add.reduceat(a, self.start, axis=0)

    def logp(self, w):
        z = self.X @ w
        z -= np.maximum.reduceat(z, self.start)[self.of]
        return z - np.log(self.sum(np.exp(z)))[self.of]

    def played(self, logp):
        """log chance of what the log shows (several plays can fit it)."""
        return np.log(np.maximum(self.sum(np.exp(logp) * self.y), 1e-300))


def fit(d, ridge=1.0, weight=None, steps=60):
    """Conditional logit, maximum likelihood with a small ridge; weight: one a decision."""
    k = d.X.shape[1]; w = np.zeros(k); w[0] = 1
    q = np.ones(len(d.rows)) if weight is None else weight
    def value(w): return (q * d.played(d.logp(w))).sum() - ridge / 2 * (w ** 2).sum()
    now = value(w)
    for _ in range(steps):
        lp = d.logp(w); p = np.exp(lp)
        py = p * d.y; py /= np.maximum(d.sum(py), 1e-300)[d.of]
        mean = d.sum(p[:, None] * d.X); meany = d.sum(py[:, None] * d.X)
        g = (q[:, None] * (meany - mean)).sum(0) - ridge * w
        c = d.X - mean[d.of]
        H = (c * (p * q[d.of])[:, None]).T @ c + ridge * np.eye(k)
        step = np.linalg.solve(H, g); t = 1.0
        while t > 1e-4 and value(w + t * step) < now: t /= 2
        w = w + t * step; new = value(w)
        if new - now < 1e-6 * abs(now): break
        now = new
    return w


HELP = .25   # how often somebody with an engine at hand asks it, for all we know
STAKE = None  # what people give up on an average turn; study.py sets it
CAP = 3.0  # bits: no turn counts for more than 8 to 1, whatever the models say (a rebuilt position can be wrong)


def evidence(d, human, engine, cap=CAP):
    """A decision's evidence in bits, and its mean and variance if a person (as modelled) had played. Only for decisions
    with one play that fits. Someone who asks on some turns plays like a person on the rest, so a human play says little
    against help, and an engine's play much for it. Turns on which people go wrong count more: that's where help pays."""
    lh, le = d.logp(human), d.logp(engine)
    each = np.clip((le - lh) / np.log(2), -cap, cap); p = np.exp(lh)
    weight = np.clip(np.sqrt(np.maximum(d.stake, 0) / STAKE), .4, 1.6)
    each = weight[d.of] * np.log2(1 - HELP + HELP * 2 ** each)
    bits = d.sum(each * d.y); mean = d.sum(p * each); var = d.sum(p * each ** 2) - mean ** 2
    return bits, mean, var


def spread(excess, var, n):
    """How people differ from the human model: (phi, tau). Somebody's summed excess evidence over n decisions varies by
    phi * var (luck, more than the model expects) + (tau * n)^2 (their style and skill, which more games don't average out).
    Few people have many games here, so tau is hardly known. Too small a tau would flag honest people with a long record:
    take the largest that fits nearly as well as the best (one standard error up)."""
    found = []
    for tau in np.concatenate([np.arange(0, .06, .002), np.arange(.06, .3, .01), np.arange(.3, 1, .05)]):
        for phi in np.linspace(.6, 3, 49):
            v = phi * var + (tau * n) ** 2
            found.append((-.5 * (np.log(v) + excess ** 2 / v).sum(), tau, phi))
    top = max(found)[0]; tau = max(t for l, t, _ in found if l > top - .5)
    _, phi = max((l, p) for l, t, p in found if t == tau)
    return phi, tau
