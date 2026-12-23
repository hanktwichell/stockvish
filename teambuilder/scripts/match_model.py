"""A model of real Reg M-D matches between people (meta/matches, scripts/collect-matches.mjs). Needs numpy.

A match's chance (log odds) is the difference of the players' skills and the teams' strengths, plus the matchup:
  skill[player] + sum over the six of mon[species] and held[species, item]
  + six[the exact six]
  + move[species, move] and nature[species, nature]          only with full sets, load(sets=True)
  + sum over the 15 pairs of duo[a, b]                      how well two Pokemon go together
  + sum over the 36 cross pairs of versus[a, b] = -versus[b, a]   who beats whom
Every weight is pulled to 0 by its block's ridge, chosen by predicting events the model has not seen (match-model.py).
Games are not independent within a match, so a match counts as one result."""
import collections, glob, json, os, random, re
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
BLOCKS = ('skill', 'mon', 'held', 'duo', 'six', 'versus', 'move', 'nature')
RIDGE = dict(skill=4.0, mon=50.0, held=200.0, duo=500.0, six=30.0, versus=300.0, move=600.0, nature=300.0)


def load(folder=os.path.join(ROOT, 'meta/matches'), sets=False):
    """[(event, date, (player, team), (player, team), 1 if the first won)]; a team is [(species, item)], with `sets`
    [(species, item, ability, nature, moves)]."""
    one = lambda x: (*x[:4], tuple(sorted(x[4].split(',')))) if sets else tuple(x[:2])
    out = []
    for f in sorted(glob.glob(os.path.join(folder, '*.json'))):
        d = json.load(open(f))
        teams = [(t[0], [one(s.split(';')) for s in t[1:]]) for t in d['teams']]
        for a, b, x, y, _ in d['matches']:
            out.append((d['id'], d['date'], teams[a], teams[b], 1.0 if x > y else 0.0))
    return out


def paste(f):
    """[(species, item)] of a team file"""
    t = '\n'.join(l for l in open(f).read().split('\n') if not l.startswith(('#', '===')))
    out = []
    for b in re.split(r'\n\s*\n', t.strip()):
        m = re.match(r'(?:.*\(([^()]{3,})\)|([^@(]+?))(?:\s*\([MF]\))?\s*(?:@\s*(.+))?$', b.split('\n')[0].strip())
        out.append(((m[1] or m[2]).strip(), (m[3] or '').strip()))
    return out


class Model:
    def __init__(self, blocks=BLOCKS, ridge=None):
        self.blocks, self.ridge, self.ix, self.lam = blocks, {**RIDGE, **(ridge or {})}, {}, []

    def _id(self, key, grow):
        i = self.ix.get(key)
        if i is None and grow:
            i = self.ix[key] = len(self.lam)
            self.lam.append(self.ridge[key[0]])
        return -1 if i is None else i

    def features(self, p, A, q, B, grow=False):
        """[(weight id, sign)], id -1 is an unseen weight."""
        out, add = [], lambda key, v: out.append((self._id(key, grow), v))
        a, b = [x[0] for x in A], [x[0] for x in B]
        if 'skill' in self.blocks:
            add(('skill', p), 1); add(('skill', q), -1)
        for T, t, v in ((A, a, 1), (B, b, -1)):
            if 'mon' in self.blocks:
                for s in t: add(('mon', s), v)
            if 'held' in self.blocks:
                for x in T: add(('held',) + x[:2], v)
            if 'nature' in self.blocks:
                for x in T: add(('nature', x[0], x[3]), v)
            if 'move' in self.blocks:
                for x in T:
                    for y in x[4]: add(('move', x[0], y), v)
            if 'six' in self.blocks: add(('six', '/'.join(sorted(t))), v)
            if 'duo' in self.blocks:
                u = sorted(t)
                for i in range(6):
                    for j in range(i + 1, 6): add(('duo', u[i], u[j]), v)
        if 'versus' in self.blocks:
            for s in a:
                for r in b:
                    if s == r: out.append((-1, 0))
                    else: add(('versus', min(s, r), max(s, r)), 1 if s < r else -1)
        return out

    def _matrix(self, rows, grow):
        F = [self.features(p, A, q, B, grow) for _, _, (p, A), (q, B), _ in rows]
        n = max(map(len, F))
        I = np.full((len(F), n), -1); V = np.zeros((len(F), n))
        for k, f in enumerate(F):
            for c, (i, v) in enumerate(f): I[k, c], V[k, c] = i, v
        V[I < 0] = 0
        return np.where(I < 0, 0, I), V

    def fit(self, rows, steps=200):
        self.data = (*self._matrix(rows, True), np.array([r[4] for r in rows]))
        self.w = self._solve(np.ones(len(rows)), np.zeros(len(self.lam)), steps)
        return self

    def refit(self, count, steps=200):
        """The same model with match k counted count[k] times (0 leaves it out). Starts from this fit, so it is quick."""
        m = Model(self.blocks, self.ridge); m.ix, m.lam = self.ix, self.lam
        keep = np.asarray(count) > 0; I, V, y = self.data; m.data = (I[keep], V[keep], y[keep])
        m.w = m._solve(np.asarray(count, float)[keep], self.w, steps)
        return m

    def _solve(self, count, w, steps):
        I, V, y = self.data; lam = np.array(self.lam); n = len(lam); ids, C = I.ravel(), count

        def f(w):
            z = (w[I] * V).sum(1); p = 1 / (1 + np.exp(-z))
            loss = (C * (np.logaddexp(0, z) - y * z)).sum() + 0.5 * (lam * w * w).sum()
            return loss, np.bincount(ids, ((C * (p - y))[:, None] * V).ravel(), n) + lam * w
        return lbfgs(f, w, steps)

    def logit(self, rows):
        I, V = self._matrix(rows, False)
        return (self.w[I] * V).sum(1)

    def weight(self, *key):
        i = self.ix.get(key)
        return 0.0 if i is None else float(self.w[i])


def lbfgs(f, w, steps, m=8):
    loss, g = f(w); S, Y = [], []
    for _ in range(steps):
        d, al = g.copy(), []
        for s, y in zip(reversed(S), reversed(Y)):
            a = s @ d / (y @ s); al.append(a); d -= a * y
        d *= (S[-1] @ Y[-1]) / (Y[-1] @ Y[-1]) if S else 1 / max(1.0, np.abs(g).max())
        for (s, y), a in zip(zip(S, Y), reversed(al)): d += (a - y @ d / (y @ s)) * s
        t, slope = 1.0, g @ d
        while True:
            w2 = w - t * d; l2, g2 = f(w2)
            if l2 <= loss - 1e-4 * t * slope or t < 1e-8: break
            t /= 2
        if (w2 - w) @ (g2 - g) > 1e-12: S.append(w2 - w); Y.append(g2 - g)
        S, Y = S[-m:], Y[-m:]
        done = loss - l2 < 1e-8 * abs(loss)
        w, loss, g = w2, l2, g2
        if done: break
    return w


def common_sets(rows):
    """{(species, item): {set: how many entries used it}} from rows loaded with sets"""
    out = {}
    for t in {(r[k][0], r[0], tuple(r[k][1])) for r in rows for k in (2, 3)}:
        for x in t[2]: out.setdefault(x[:2], collections.Counter())[x] += 1
    return out


def best_set(models, sets):
    """The most used set, or a set at least a tenth as common that is better by more than one standard error over the
    refits. models: [fit, refit, ...]"""
    val = lambda x: np.array([m.weight('nature', x[0], x[3]) + sum(m.weight('move', x[0], y) for y in x[4]) for m in models])
    top, n = sets.most_common(1)[0]; base, best, gain = val(top), top, 0.0
    for x, k in sets.items():
        if k < max(8, n / 10): continue
        d = val(x) - base; g = d[0] - d[1:].std()
        if g > gain: best, gain = x, g
    return best, top, float((val(best) - base)[0])


def resamples(rows, n, seed):
    """n times how often each match counts when the events are drawn again with replacement"""
    ev = sorted({r[0] for r in rows}); rng = random.Random(seed); at = [r[0] for r in rows]
    for _ in range(n):
        c = collections.Counter(rng.choices(ev, k=len(ev)))
        yield np.array([c[e] for e in at], float)


def logloss(z, y): return float(np.mean(np.logaddexp(0, z) - y * z))
