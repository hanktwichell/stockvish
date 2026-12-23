"""Salamence's network in PyTorch (`src/net.rs` runs the same one by hand) and its training records."""
import json, struct, sys
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F


class Tables:
    def __init__(self, path):
        t = json.load(open(path))
        self.__dict__.update({k: v for k, v in t.items() if not k.endswith('feats')})
        self.move_feats = torch.tensor(t['move_feats'])
        self.item_feats = torch.tensor(t['item_feats'])
        T = self
        self.dtype = np.dtype([
            ('ids', '<u2', (2, 4, 7)), ('stat', 'i1', (2, 4, T.NS)), ('dyn', 'i1', (2, 4, T.ND)), ('field', 'i1', (2, T.NF)),
            ('opt', np.dtype([('f', 'i1', (T.NO,)), ('m', '<u2'), ('t', 'u1')]), (2, 2, T.MAXO)),
            ('mix', np.dtype([('i', 'u1', (2,)), ('p', '<u2')]), (2, T.MAXT)),
            ('nopt', 'u1', (2, 2)), ('known', 'u1', (2, 2)), ('alive', 'u1', (2, 4)),
            ('value', '<f4'), ('outcome', '<f4'), ('weight', '<f4'), ('group', '<u4'), ('turn', 'u1'), ('switch', 'u1')])
        pad = T.SIZE - self.dtype.itemsize
        assert pad >= 0, (T.SIZE, self.dtype.itemsize)
        self.dtype = np.dtype(self.dtype.descr + ([('pad', 'u1', (pad,))] if pad else []))
        assert self.dtype.itemsize == T.SIZE

    def open(self, path):
        return np.memmap(path, dtype=self.dtype, mode='r')


REL = 48


def batch(T, r, swap=(0, 0, 0, 0)):
    """Records to tensors; `swap`: exchange side 0's slots, side 1's slots, side 0's bench, side 1's bench."""
    t = lambda x: torch.from_numpy(np.ascontiguousarray(x))
    fl = lambda x: t(x).float().div_(64)
    perm = [[1, 0, 2, 3] if swap[s] else [0, 1, 2, 3] for s in range(2)]
    for s in range(2):
        if swap[2 + s]:
            perm[s][2], perm[s][3] = perm[s][3], perm[s][2]
    ids = t(r['ids'].astype(np.int64)); stat = fl(r['stat']); dyn = fl(r['dyn']); field = fl(r['field']).clone()
    alive = t(r['alive'].astype(np.int64))
    P = [torch.tensor(p) for p in perm]
    sel = lambda x: torch.stack([x[:, s][:, P[s]] for s in range(2)], 1)
    ids, stat, dyn, alive = sel(ids), sel(stat), sel(dyn), sel(alive)
    rel = dyn[..., REL:].reshape(*dyn.shape[:3], 4, 7)
    rel = torch.stack([rel[:, s][:, :, P[1 - s]] for s in range(2)], 1).reshape(*dyn.shape[:3], 28)
    dyn = torch.cat([dyn[..., :REL], rel], -1)
    for v in range(2):
        for x, s in enumerate((v, 1 - v)):
            if swap[s]:
                field[:, v, 42 + 2 * x:44 + 2 * x] = field[:, v, [43 + 2 * x, 42 + 2 * x]]
    # options, flat: only those that exist, side by side, slot 0's then slot 1's
    B = len(r); nopt = r['nopt'].astype(np.int64); n = int(nopt.max())
    kn = r['known'].astype(np.int64); mi = r['mix']['i'].astype(np.int64); mp = r['mix']['p'].astype(np.float32) / 65535
    lut = np.full((2, 256), 8)
    for s in range(2):
        for i in range(4):
            lut[s, perm[s][i]] = i
            lut[s, 4 + perm[1 - s][i]] = 4 + i
    has = (mp.sum(-1) > .5) | (kn < 255).any(-1)                       # B, 2: a side whose choice is known
    ok = (np.arange(n) < nopt[..., None]) & has[:, :, None, None]
    bi, si, ki, oi = np.nonzero(ok)                                     # ordered by record, side, slot, option
    o = r['opt'][bi, si, ki, oi]
    f = o['f'].astype(np.float32) / 64; tg = lut[si, o['t']]
    for s in range(2):
        if swap[1 - s]:
            m = si == s
            f[m] = f[m][:, list(range(35)) + [36, 35, 38, 37, 39]]
    at = np.cumsum(ok.reshape(-1)).reshape(ok.shape) - 1                 # flat index of an option
    slot = ki ^ np.array(swap[:2], dtype=np.int64)[si]
    # joint choices, flat
    side = np.flatnonzero(has.reshape(-1))
    n0, n1 = nopt.reshape(-1, 2)[side].T
    seg = np.repeat(np.arange(len(side)), n0 * n1)
    base = np.repeat(np.concatenate([[0], np.cumsum(n0 * n1)[:-1]]) if len(side) else np.zeros(0, int), n0 * n1)
    z = np.arange(len(seg)) - base; w1 = n1[seg]; i0, i1 = z // np.maximum(w1, 1), z % np.maximum(w1, 1)
    A = at.reshape(-1, 2, n)[side]
    p0, p1 = A[seg, 0, i0], A[seg, 1, i1]
    clash = ((f[p0, 1] > .5) & (f[p1, 1] > .5) & (tg[p0] == tg[p1])) | ((f[p0, 3] > .5) & (f[p1, 3] > .5))
    y = np.zeros(len(seg), np.float32); st = np.concatenate([[0], np.cumsum(n0 * n1)])[:-1] if len(side) else np.zeros(0, int)
    M = mi.reshape(-1, mi.shape[2], 2)[side]; Q = mp.reshape(-1, mp.shape[2])[side]
    np.add.at(y, (st[:, None] + M[..., 0] * n1[:, None] + M[..., 1]).reshape(-1), Q.reshape(-1))
    K = kn.reshape(-1, 2)[side]; full = Q.sum(1) > .5
    fit = ((K[seg, 0] == 255) | (K[seg, 0] == i0)) & ((K[seg, 1] == 255) | (K[seg, 1] == i1))
    keep = ~clash
    p0, p1, seg, y, fit = p0[keep], p1[keep], seg[keep], y[keep], fit[keep]
    L = lambda x: torch.from_numpy(np.ascontiguousarray(x))
    return dict(ids=ids, stat=stat, dyn=dyn, field=field, alive=alive, of=L(f), om=L(o['m'].astype(np.int64)), otk=L((bi * 2 + si) * 9 + tg), oseg=L(bi * 2 + si), osl=L((bi * 2 + si) * 2 + slot), p0=L(p0), p1=L(p1), seg=L(seg), y=L(y), fit=L(fit), full=L(full), side=L(side), known=L(K), i=(L(i0[keep]), L(i1[keep])),
                value=t(r['value'].copy()), outcome=t(r['outcome'].copy()), weight=t(r['weight'].copy()), turn=t(r['turn'].copy()))


class Net(nn.Module):
    def __init__(self, T, H=96, TT=160, U=64, P=64, E=16):
        super().__init__()
        self.T, self.H = T, H
        self.species = nn.Embedding(T.species, 32); self.item = nn.Embedding(T.items, 16); self.ability = nn.Embedding(T.abilities, 16); self.move = nn.Embedding(T.moves + 1, 32)
        for e in (self.species, self.item, self.ability, self.move):
            nn.init.normal_(e.weight, std=0.1)
        self.move_lin = nn.Linear(T.NM, 32)
        self.stat1 = nn.Linear(32 + 16 + T.NI + 16 + 32 + T.NS, 128); self.stat2 = nn.Linear(128, H); self.dyn = nn.Linear(T.ND, H, bias=False)
        self.t1 = nn.Linear(6 * H + T.NF, TT); self.t2 = nn.Linear(TT, U); self.val = nn.Linear(U, 1); self.aux = nn.Linear(U, 8)
        self.pu = nn.Linear(H, P, bias=False); self.pc = nn.Linear(U, P, bias=False); self.pt_own = nn.Linear(H, P, bias=False); self.pt_foe = nn.Linear(H, P, bias=False)
        self.pm = nn.Linear(32, P, bias=False); self.po = nn.Linear(T.NO, P); self.pl = nn.Linear(P, 1, bias=False); self.pe = nn.Linear(P, E, bias=False)
        self.pair = nn.Parameter(torch.randn(E) * 0.1)
        self.register_buffer('mf', torch.cat([torch.zeros(1, T.NM), T.move_feats])); self.register_buffer('itf', T.item_feats)

    def tokens(self, b):
        mv = F.relu(self.move.weight + self.move_lin(self.mf))  # row 0: no move
        mv = torch.cat([torch.zeros(1, mv.shape[1]), mv[1:]])
        ids = b['ids']
        x = torch.cat([self.species(ids[..., 0]), self.item(ids[..., 1]), self.itf[ids[..., 1]], self.ability(ids[..., 2]), mv[ids[..., 3:]].sum(-2), b['stat']], -1)
        x = F.relu(self.stat2(F.relu(self.stat1(x))) + self.dyn(b['dyn']))
        return x * (ids[..., 0:1] > 0), mv

    def trunk(self, x, b):
        own = torch.cat([x[:, :, 0], x[:, :, 1], x[:, :, 2] + x[:, :, 3]], -1)
        z = torch.cat([own, own.flip(1), b['field']], -1)
        return F.relu(self.t2(F.relu(self.t1(z))))

    def forward(self, b, policy=True):
        x, mv = self.tokens(b)
        u = self.trunk(x, b)
        v = self.val(u)[..., 0]
        aux = self.aux(u)
        if not policy:
            return v, aux, None
        B, H = x.shape[0], x.shape[-1]
        P = self.pc.out_features
        ctx = (self.pc(u)[:, :, None] + self.pu(x[:, :, :2])).reshape(-1, P)
        tg = torch.cat([self.pt_own(x), self.pt_foe(x.flip(1)), torch.zeros(B, 2, 1, P)], 2).reshape(-1, P)
        h = F.relu(self.po(b['of']) + ctx[b['osl']] + self.pm(mv)[b['om']] + tg[b['otk']])
        l = self.pl(h)[:, 0]; e = self.pe(h)
        return v, aux, l[b['p0']] + l[b['p1']] + (e[b['p0']] * self.pair * e[b['p1']]).sum(-1)

    def save(self, path):
        sd = {k: v.detach().cpu().float() for k, v in self.state_dict().items() if k not in ('mf', 'itf')}
        sd['species.weight'] = sd['species.weight'][1:]; sd['move.weight'] = sd['move.weight'][1:]
        with open(path, 'wb') as f:
            f.write(b'SALN' + struct.pack('<I', len(sd)))
            for k, v in sd.items():
                f.write(struct.pack('<I', len(k)) + k.encode() + struct.pack('<I', v.dim()) + struct.pack(f'<{v.dim()}I', *v.shape) + v.numpy().astype('<f4').tobytes())


def losses(net, b, lam, policy=True):
    """Per-record value loss (nats), policy loss and its weight, auxiliary loss."""
    v, aux, j = net(b, policy)
    y = lam * b['value'] + (1 - lam) * b['outcome']
    y = torch.stack([y, 1 - y], 1)
    lv = F.binary_cross_entropy_with_logits(v, y, reduction='none').mean(1)
    al = torch.cat([b['alive'], b['alive'].flip(1)], -1)
    m = (al < 2).float()
    la = (F.binary_cross_entropy_with_logits(aux, al.clamp(max=1).float(), reduction='none') * m).sum((1, 2)) / m.sum((1, 2)).clamp(min=1)
    if not policy:
        return lv, None, None, la, v, None
    n = len(b['side']); seg = b['seg']
    top = torch.full((n,), -1e9).scatter_reduce(0, seg, j.detach(), 'amax')
    ex = (j - top[seg]).exp()
    tot = torch.zeros(n).index_add(0, seg, ex)
    lp = j - top[seg] - tot.log()[seg]
    y = b['y']
    ce = torch.zeros(n).index_add(0, seg, y * (y.clamp(min=1e-6).log() - lp))
    if (~b['full']).any():
        part = -(torch.zeros(n).index_add(0, seg, ex * b['fit']) / tot).clamp(min=1e-12).log()
        ce = torch.where(b['full'], ce, part)
    B = len(b['value'])
    full = torch.zeros(B * 2).index_put((b['side'],), ce).view(B, 2)
    w = torch.zeros(B * 2); w[b['side']] = 1
    return lv, full, w.view(B, 2), la, v, lp
