"""What Ditto's choices are worth against what people really did, under any view of the opponent, without searching again.

    lab.py ROWS.bin [ROWS2.bin ...]            (from src/bin/lab.rs)

The root of each position is solved again as `search.rs` does (`solve_worlds`: regret matching, one mix of ours over all guesses, the other side
partly held to a model), then our likeliest choice is looked up in `pay`: its win chance against the reply the person made. Settings are compared
position by position; intervals are over games, since the turns of a game belong together."""
import sys
import numpy as np
import torch

W, A, B = 8, 24, 16
ROW = np.dtype([
    ('game', '<u4'), ('turn', '<u4'), ('me', '<u4'), ('win', '<f4'), ('bot', '<u4'), ('n', '<u4'), ('w', '<u4'), ('value', '<f4'), ('steps', '<u4'),
    ('before', '<f4'), ('real', '<f4'), ('replies', '<u4'), ('p', '<f4', (W,)), ('k', '<u4', (W,)),
    ('types', '<f4', (W, 4, B)), ('fit', '<f4', (W, B)),
    ('ours', '<f4', (A,)), ('prior', '<f4', (A,)), ('mix', '<f4', (A,)), ('each', '<f4', (A,)), ('pay', '<f4', (A,)),
    ('m', '<f4', (W, A, B))])


class Lab:
    def __init__(self, files):
        r = np.concatenate([np.fromfile(f, ROW) for f in files])
        r = r[np.lexsort((r['turn'], r['me'], r['game']))]            # a player's turns in order
        self.r = r; self.N = len(r); t = torch.from_numpy
        self.side = r['game'].astype(np.int64) * 2 + r['me']
        self.first = np.append(True, self.side[1:] != self.side[:-1])
        self.m = t(r['m'].copy()); self.p = t(r['p'].copy()); self.p = self.p / self.p.sum(1, keepdim=True)
        self.a = torch.arange(A)[None] < t(r['n'].astype(np.int64))[:, None]                     # our choices that exist
        self.b = torch.arange(B)[None, None] < t(r['k'].astype(np.int64))[..., None]             # theirs, per guess
        self.types = t(r['types'].copy()); self.fit = t(r['fit'].copy()); self.pay = r['pay'].copy()
        self.prior = t(r['prior'].copy()); self.ours = t(r['ours'].copy())
        self.ok = (r['pay'] >= 0).sum(1) == r['n']                                              # every choice of ours could be judged

    def engine(self, temp=0.05, sway=0.5):
        """The engine type: near its best answer to a person in our place."""
        q = torch.einsum('na,nwab->nwb', self.ours, 1 - self.m) / temp + sway * self.types[:, :, 2].clamp(min=1e-4).log()
        return torch.softmax(q.masked_fill(~self.b, -1e9), -1) * (self.b.any(-1, keepdim=True))

    def like(self, types):
        """How likely each type made what they did (`Belief::saw_marked`): positions x types."""
        k = self.b.sum(-1).clamp(min=1); u = 0.1 * self.fit.sum(-1) / k
        l = 0.9 * torch.einsum('nwtb,nwb->nwt', types, self.fit) + u[..., None] + 0.002
        return torch.einsum('nw,nwt->nt', self.p, l).numpy()

    def odds(self, like, start, floor=0.03, keep=1.0):
        """The belief before each turn, from what the turns before it showed. `keep` below 1 lets it drift back to `start`."""
        o = np.empty_like(like); start = np.array(start, dtype=np.float64); start = start / start.sum(); x = start
        for i in range(self.N):
            if self.first[i]: x = start
            o[i] = x
            y = x * like[i]; y /= y.sum(); y = np.maximum(y, floor); y /= y.sum(); x = keep * y + (1 - keep) * start
        return o

    def solve(self, model, lean, iters=400):
        """Our mix in every position when the other side follows `model` (positions x guesses x choices) with chance `lean`, and plays its best otherwise."""
        m, p, a, b = self.m, self.p, self.a, self.b
        lean = torch.as_tensor(np.asarray(lean, dtype=np.float32)).reshape(-1, 1, 1).expand(self.N, 1, 1)
        reg = self.prior * 0.1 * a; rb = torch.zeros(self.N, W, B); sx = torch.zeros(self.N, A)
        uni_a = a / a.sum(1, keepdim=True); uni_b = b / b.sum(-1, keepdim=True).clamp(min=1)
        norm = lambda r, u: torch.where(r.sum(-1, keepdim=True) > 1e-12, r / r.sum(-1, keepdim=True).clamp(min=1e-12), u)
        rb = self.types[:, :, 2] * 0.1 * b
        for t in range(iters):
            x = norm(reg, uni_a)
            uy = torch.einsum('na,nwab->nwb', x, m); y = norm(rb, uni_b)
            v = (uy * y).sum(-1, keepdim=True); rb = (rb - (uy - v)).clamp(min=0) * b
            y = (1 - lean) * norm(rb, uni_b) + lean * model
            u = torch.einsum('nwab,nwb,nw->na', m, y, p); v = (u * x).sum(1, keepdim=True)
            reg = (reg + u - v).clamp(min=0) * a; sx += (t + 1) * x
        return sx / sx.sum(1, keepdim=True)

    def worth(self, pick):
        """What the picked choices got against the real replies, per position (nan where not judged)."""
        x = self.pay[np.arange(self.N), pick].astype(np.float64); x[~self.ok] = np.nan
        return x

    def mean(self, x, sel=None):
        """Mean and 95% interval over games, in points of win chance."""
        s = np.isfinite(x) if sel is None else np.isfinite(x) & sel
        g, i = np.unique(self.r['game'][s], return_inverse=True); n = np.bincount(i); t = np.bincount(i, x[s]); m = t.sum() / n.sum()
        se = np.sqrt(((t - m * n) ** 2).sum()) / n.sum()
        return 100 * m, 196 * se, int(n.sum()), len(g)


def show(L, name, x, base=None, sel=None):
    m, e, n, g = L.mean(x if base is None else x - base, sel)
    print(f'{name:58s} {m:+7.3f} ± {e:.3f}   ({n} turns, {g} games)', flush=True)


def blend(types, eng, w):
    """The three modelled types mixed: person, engine, strong."""
    w = torch.as_tensor(np.asarray(w, dtype=np.float32)).reshape(-1, 1, 3) if np.ndim(w) == 1 else torch.as_tensor(np.asarray(w, dtype=np.float32))[:, None]
    t = torch.stack([types[:, :, 0], eng, types[:, :, 2]], -1)
    z = (t * (w / w.sum(-1, keepdim=True).clamp(min=1e-9))[:, :, None]).sum(-1)
    return z


if __name__ == '__main__':
    L = Lab(sys.argv[1:]); r = L.r
    print(f'{L.N} turns, {len(np.unique(r["game"]))} games; {int(r["bot"].sum())} turns are Ditto\'s own; {L.ok.mean():.1%} fully judged; median steps {int(np.median(r["steps"]))}')
    eng = L.engine(); ty = L.types.clone(); ty[:, :, 1] = eng
    like = L.like(ty)
    print('mean log chance of what people did: person %.3f, engine %.3f, strong %.3f, best play %.3f' % tuple(np.log(like).mean(0)))
    top = np.nanmax(np.where(L.ok[:, None] & (L.pay >= 0), L.pay, np.nan), 1)
    base = L.worth(r['mix'].argmax(1))
    show(L, 'the choice as searched (flat belief), its worth', base)
    show(L, '  the best choice against the real reply, over it', top, base)
    real = np.where(r['real'] >= 0, r['real'], np.nan).astype(np.float64)
    show(L, '  what people themselves chose, over it', real, base, r['bot'] == 0)
    show(L, '  what Ditto really chose in its ladder games, over it', real, base, r['bot'] == 1)
