#!/usr/bin/env python3
"""Trains the look of team preview on real ladder games (README.md).

  python3 train.py DIR START.bin OUT.bin [--days 4] [--steps 400] [--lr 1e-4] [--runs 4] [--procs 4] [--test-only]

DIR: `games.py`'s folder with `lookcheck`'s `rec=DIR/first.rec` and its table `DIR/values.tsv` (made with `race=64`). START: the network to begin from (Salamence's, from its games against
itself). First the test: for each of the last DAYS days, networks trained on the games before it say what they make of that day's plans, held against who won. What counts is the same matchup:
of two games between the same two teams, did the better plan win? Then OUT, trained the same way on everything (and DIR/late.tsv, the test's values, for `weigh.py`). Each network is the average of RUNS runs."""
import argparse, copy, json, os, struct, sys, time
import numpy as np
import torch
import torch.multiprocessing as mp
import torch.nn.functional as F

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../salamence/train'))
from model import REL, make

ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('start'); ap.add_argument('out')
for k, v in (('days', 4), ('steps', 400), ('lr', 1e-4), ('runs', 4), ('procs', 4), ('batch', 768)): ap.add_argument('--' + k, type=type(v), default=v)
ap.add_argument('--test-only', action='store_true')


class Tables:
    def __init__(self, path):
        t = json.load(open(path)); self.__dict__.update({k: v for k, v in t.items() if not k.endswith('feats')})
        self.move_feats, self.item_feats = torch.tensor(t['move_feats']), torch.tensor(t['item_feats'])
        self.dtype = np.dtype([('game', '<u4'), ('share', '<f4'), ('ids', '<u2', (2, 4, 7)), ('stat', 'i1', (2, 4, self.NS)), ('dyn', 'i1', (2, 4, self.ND)), ('field', 'i1', (2, self.NF))])


def read(T, path):
    b = open(path, 'rb').read(); assert b[:4] == b'SALN'; o, sd = 8, {}
    for _ in range(struct.unpack('<I', b[4:8])[0]):
        n = struct.unpack('<I', b[o:o + 4])[0]; k = b[o + 4:o + 4 + n].decode(); o += 4 + n; d = struct.unpack('<I', b[o:o + 4])[0]
        shape = struct.unpack(f'<{d}I', b[o + 4:o + 4 + 4 * d]); o += 4 + 4 * d; m = int(np.prod(shape)); sd[k] = torch.from_numpy(np.frombuffer(b, '<f4', m, o).copy().reshape(shape)); o += 4 * m
    net = make(T, f"big:{sd['nf.weight'].shape[0]}:{sd['rel'].shape[0]}:{sd['rel'].shape[2]}"); own = net.state_dict()
    for k, v in sd.items():   # the file leaves out the rows of "no Pokémon" and "no move"
        own[k] = torch.cat([torch.zeros(1, v.shape[1]), v]) if k in ('species.weight', 'move.weight') else v
    net.load_state_dict(own); return net


def batch(r, swap=(0, 0, 0, 0)):
    """Records to the network's input; `swap`: exchange side 0's slots, side 1's slots, side 0's bench, side 1's bench."""
    t = lambda x: torch.from_numpy(np.ascontiguousarray(x)); fl = lambda x: t(x).float().div_(64)
    P = [torch.tensor([1, 0, 2, 3] if swap[s] else [0, 1, 2, 3])[[0, 1, 3, 2] if swap[2 + s] else [0, 1, 2, 3]] for s in range(2)]
    each = lambda x: torch.stack([x[:, s][:, P[s]] for s in range(2)], 1)
    ids, stat, dyn, field = each(t(r['ids'].astype(np.int64))), each(fl(r['stat'])), each(fl(r['dyn'])), fl(r['field']).clone()
    rel = dyn[..., REL:].reshape(*dyn.shape[:3], 4, 7); rel = torch.stack([rel[:, s][:, :, P[1 - s]] for s in range(2)], 1).reshape(*dyn.shape[:3], 28)
    for v in range(2):
        for x, s in enumerate((v, 1 - v)):
            if swap[s]: field[:, v, 42 + 2 * x:44 + 2 * x] = field[:, v, [43 + 2 * x, 42 + 2 * x]]
    return dict(ids=ids, stat=stat, dyn=torch.cat([dyn[..., :REL], rel], -1), field=field)


logit = lambda p: np.log(p / (1 - p))


class Games:
    def __init__(self, d):
        g = [l.rstrip('\n').split('\t') for l in open(os.path.join(d, 'games.tsv'))]; v = [l.rstrip('\n').split('\t') for l in open(os.path.join(d, 'values.tsv'))]
        assert [x[0] for x in g] == [x[0] for x in v], 'values.tsv is of other games'
        self.T = Tables(os.path.join(d, 'first.rec.json')); self.rec = np.fromfile(os.path.join(d, 'first.rec'), self.T.dtype)
        self.id = np.array([x[0] for x in g]); self.won = np.array([int(x[6]) for x in g]); self.date = np.array([x[7] for x in g]); self.match = np.array([x[1] + '|' + x[2] for x in g]); self.race = logit(np.clip([float(x[1]) for x in v], .02, .98))
        bots = sorted({x[9] for x in g}); self.who = np.array([[x[9] == b for b in bots] + [((float(x[10]) or 1500) - 1700) / 200] for x in g], float)   # which bot, and how strong the opponent
        self.of, self.share = self.rec['game'].astype(int), self.rec['share']

    def value(self, net):
        """What the network makes of each game's plan (log odds), over the guesses at what was in the back."""
        net.eval(); o = []
        with torch.no_grad():
            for i in range(0, len(self.rec), 1024): o.append(torch.sigmoid(net(batch(self.rec[i:i + 1024]), False)[0][:, 0]))
        n = len(self.won); return logit(np.clip(np.bincount(self.of, torch.cat(o).numpy() * self.share, n) / np.maximum(np.bincount(self.of, self.share, n), 1e-9), .01, .99))


def logistic(X, y, l2=.1):
    w = np.zeros(X.shape[1])
    for _ in range(40):
        p = 1 / (1 + np.exp(-X @ w)); w += np.linalg.solve((X * (p * (1 - p))[:, None]).T @ X + l2 * np.eye(len(w)), X.T @ (y - p) - l2 * w)
    return w


def job(a):
    """One run on the games before DATE."""
    date, seed = a; torch.set_num_threads(1); torch.manual_seed(seed); rng = np.random.default_rng(seed); tr = G.date < date
    w = logistic(np.column_stack([G.who[tr], V0[tr]]), G.won[tr].astype(float)); off = G.who @ w[:-1]   # the players' strength isn't the plan's doing
    at = np.flatnonzero(tr[G.of]); p = G.share[at] / G.share[at].sum(); net = copy.deepcopy(START); opt = torch.optim.AdamW(net.parameters(), lr=A.lr, weight_decay=0); net.train()
    for s in range(A.steps):
        for g in opt.param_groups: g['lr'] = A.lr * min(1, (s + 1) / 20) * (.05 + .95 * .5 * (1 + np.cos(np.pi * s / A.steps)))
        i = rng.choice(at, A.batch, p=p); v = net(batch(G.rec[i], tuple(rng.integers(0, 2, 4))), False)[0][:, 0]; g = G.of[i]
        loss = F.binary_cross_entropy_with_logits(torch.from_numpy(off[g]).float() + max(.4, w[-1]) * v, torch.from_numpy(G.won[g]).float())
        opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step()
    return date, {k: v.numpy().copy() for k, v in net.state_dict().items()}


def within(cols, m):
    """Least squares of who won on COLS within each matchup: slopes, their errors, the share explained."""
    _, g = np.unique(G.match[m], return_inverse=True); n = np.bincount(g); c = lambda a: a - (np.bincount(g, a) / n)[g]
    X, y = np.column_stack([c(x[m]) for x in cols]), c(G.won[m].astype(float)); H = np.linalg.inv(X.T @ X); b = H @ X.T @ y; e = y - X @ b
    return b, np.sqrt(np.diag(H) * (e @ e) / (len(y) - len(n) - len(cols))), 100 * (1 - (e @ e) / (y @ y))


def say(name, v, m):
    b, s, r = within([G.race, v], m); q = lambda f, w: np.clip((1 - w) * 1 / (1 + np.exp(-G.race)) + w / (1 + np.exp(-f)), 0, 1)
    best = max((within([q(v, w)], m)[2], w) for w in np.arange(0, 1.01, .05))
    print(f'  {name:12} alone {within([v], m)[2]:.2f}%, with the race {r:.2f}%; points of win chance a unit: race {100 * b[0]:.1f} ±{196 * s[0]:.1f}, network {100 * b[1]:.1f} ±{196 * s[1]:.1f}; best share {best[1]:.2f} ({best[0]:.2f}%)', flush=True)


if __name__ == '__main__':
    A = ap.parse_args(); G = Games(A.dir); START = read(G.T, A.start); V0 = G.value(START); t0 = time.time(); days = sorted({d[:10] for d in G.date}); test = days[-A.days:]
    dates = test[::-1] if A.test_only else ['9'] + test[::-1]; done, late = {}, np.zeros(len(G.won))
    with mp.get_context('fork').Pool(A.procs) as pool:
        for date, sd in pool.imap(job, [(d, s) for d in dates for s in range(A.runs)]):
            done.setdefault(date, []).append(sd)
            if len(done[date]) < A.runs: continue
            net = copy.deepcopy(START); net.load_state_dict({k: torch.from_numpy(np.mean([x[k] for x in done[date]], 0) if v.dtype.kind == 'f' else v) for k, v in sd.items()}); del done[date][:-1]
            if date == '9': net.save(A.out)
            else: m = np.char.startswith(G.date, date); late[m] = G.value(net)[m]
    m = G.date >= test[0]; open(os.path.join(A.dir, 'late.tsv'), 'w').writelines(f'{x}\t{v:.4f}\n' for x, v in zip(G.id[m], late[m]))   # for weigh.py
    print(f'{len(G.won)} games, {time.time() - t0:.0f} s'); m = G.date >= test[0]
    print(f'{m.sum()} games of the last {len(test)} days, each day by networks that had seen only the days before it; same matchup, share of who won explained (the race alone {within([G.race], m)[2]:.2f}%):')
    say('as it was', V0, m); say('trained', late, m)
    for d in test: m = np.char.startswith(G.date, d); print(d, m.sum(), 'games'); say('as it was', V0, m); say('trained', late, m)
