"""Trains the singles network on self-play records: train.py OUT.bin EPOCHS FILE... [--init X.pt] [--lam 0.5] [--lr 1e-3] [--hold N]
Value: a mix of the result and the searches' own win chance; policy: the searches' visits, for both sides. Every position is seen from
both sides at random."""
import sys, time, argparse, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
V_MON, V_ACT, V_FLD = 1 + 1500 + 620 + 330 + 20 + 20 + 900 + 24, 1 + 91 + 128 + 900 + 900 + 32, 201
REC = np.dtype([('mon', '<u2', (2, 6, 14)), ('num', '<f4', (2, 6, 8)), ('act', '<u2', (2, 24)), ('fld', '<u2', (2, 16)), ('kind', '<u2', (2, 13)), ('share', '<f4', (2, 13)), ('v', '<f4'), ('z', '<f4')])
EXT = np.dtype([('best', 'u1', (2, 6, 6)), ('fast', 'u1', (6, 6)), ('dmg', 'u1', (2, 13))]) # src/bin/pairs.rs, X.pr beside each X.bin
P, KP = 0, 12 # --pair P: the width of what is made of each two Pokemon that could meet (src/pair.rs); 0 without
M, H1, H2, Q, PAIR = 96, 256, 48, 48, 0 # the usual shape; --shape M,H1,H2,Q,PAIR for another. PAIR 1: the first layer's halves are multiplied, unit by unit
class Net(nn.Module):
    """Each Pokemon gives a vector for its place (side, on the field or not), each fact of the field one too; their sum is the first layer,
    so the engine keeps the vectors of Pokemon that did not change."""
    def __init__(s):
        super().__init__(); e = lambda n, d: nn.Embedding(n, d, padding_idx=0)
        s.mon, s.act, s.fld = e(V_MON, M), e(V_ACT, 2 * H1), e(V_FLD, 2 * H1); s.num = nn.Linear(8, M)
        s.place = nn.Parameter(torch.randn(4, H1, M) * (1 / M) ** .5); s.b1 = nn.Parameter(torch.zeros(H1)); s.l2, s.out = nn.Linear(H1 // (1 + PAIR), H2), nn.Linear(H2, 1)
        s.q = nn.Linear(H1 // (1 + PAIR), 2 * Q); s.mv, s.mb = nn.Embedding(2000, Q), nn.Embedding(2000, 1); s.sw = nn.Linear(M, Q + 1)
        for x in (s.mon, s.act, s.fld, s.mv): nn.init.normal_(x.weight, 0, 0.05)
        nn.init.zeros_(s.mb.weight)
        # a plain sum of each fact's worth, the same on both sides: what little data already teaches well
        s.wm, s.wa, s.wf, s.wn = e(V_MON, 1), e(V_ACT, 1), e(V_FLD, 1), nn.Linear(8, 1, bias=False); [nn.init.zeros_(x.weight) for x in (s.wm, s.wa, s.wf, s.wn, s.out)]; s.drop = 0.
        if P: s.p1, s.p2 = nn.Parameter(torch.randn(4, KP, P) * KP ** -.5), nn.Parameter(torch.zeros(4, P, H1)); s.p0 = nn.Parameter(torch.zeros(4, P)); s.pm, s.ps = nn.Linear(KP, Q + 1), nn.Linear(KP, Q + 1); [nn.init.zeros_(x) for l in (s.pm, s.ps) for x in l.parameters()]
        for x in (s.mon, s.act, s.fld): x.weight.data[0] = 0
    @staticmethod
    def steps(r): return torch.stack([r.clamp(max=1.), (r >= 1.).float(), (r >= .87).float(), (r >= .5).float(), (r >= .34).float()], -1)
    def pairs(s, best, fast, dmg):
        """What comes of the pairs: for the first layer, for the policy's moves and for its switches."""
        best, dmg = best.float() / 100, dmg.float() / 100; mine, his = best[:, 0], best[:, 1].transpose(1, 2); f = torch.stack([(fast == 2).float(), (fast == 0).float()], -1); x = torch.cat([s.steps(mine), s.steps(his), f], -1) # b 6 6 KP: place of side 0's, of side 1's
        h = lambda k, y: torch.einsum('bnp,ph->bh', F.relu(y.flatten(1, -2) @ s.p1[k] + s.p0[k]) * y.flatten(1, -2).any(-1, keepdim=True), s.p2[k])
        a = h(0, x[:, :1, :1]) + h(1, x[:, :1, 1:]) + h(2, x[:, 1:, :1]) + h(3, x[:, 1:, 1:]); back = lambda y: torch.cat([y[..., 5:10], y[..., :5], y[..., 11:], y[..., 10:11]], -1)
        c = torch.stack([x[:, 0, 0], back(x[:, 0, 0])], 1)[:, :, None].expand(-1, -1, 13, -1); m = s.pm(torch.cat([s.steps(dmg), c[..., 5:]], -1)); w = s.ps(torch.stack([x[:, :, 0], back(x[:, 0])], 1)); return a, m, w
    def forward(s, mon, num, act, fld, ext=None):
        d = lambda x: F.dropout(x, s.drop, s.training); h = d(F.relu(s.mon(mon).sum(-2) + s.num(num) * (num[..., :1] > 0)))   # b 2 6 M
        lin = (s.wm(mon).sum((2, 3, 4)) + s.wn(num).sum((2, 3)) + s.wa(act).sum((2, 3)) + s.wf(fld).sum((2, 3)))
        x = torch.stack([h[:, 0, 0], h[:, 0, 1:].sum(1), h[:, 1, 0], h[:, 1, 1:].sum(1)], 1); a = s.b1 + torch.einsum('bpm,phm->bh', x, s.place)
        for t in (s.act(act).sum(2), s.fld(fld).sum(2)): a = a + t[:, 0, :H1] + t[:, 1, H1:]
        if P: e = s.pairs(*ext); a = a + e[0]; s.ext = e[1:]
        a = F.relu(a); a = d(a[:, :H1 // 2] * a[:, H1 // 2:] if PAIR else a); v = s.out(F.relu(s.l2(a)))[:, 0] + lin[:, 0] - lin[:, 1]; q = s.q(a).view(-1, 2, Q)
        return v, q, s.sw(h)
    def policy(s, q, sw, kind):
        sel = kind != 65535; k = kind.clamp(max=1999); m = (s.mv(k) * q[:, :, None]).sum(-1) + s.mb(k)[..., 0]
        if P: m = m + (s.ext[0][..., :Q] * q[:, :, None]).sum(-1) + s.ext[0][..., Q]
        j = (kind - 2000).clamp(0, 5); w = (sw + s.ext[1] if P else sw).gather(2, j[..., None].expand(-1, -1, -1, Q + 1)); t = (w[..., :Q] * q[:, :, None]).sum(-1) + w[..., Q]
        return torch.where(kind >= 2000, t, m).masked_fill(~sel, -1e9)
    def dump(s, path):
        """All weights as little-endian f32, in this order; matrices by output row."""
        w = [s.mon.weight, s.act.weight, s.fld.weight, s.num.weight, s.num.bias, s.place, s.b1, s.l2.weight, s.l2.bias, s.out.weight, s.out.bias, s.q.weight, s.q.bias, s.mv.weight, s.mb.weight, s.sw.weight, s.sw.bias, s.wm.weight, s.wa.weight, s.wf.weight, s.wn.weight]
        if P: w += [s.p1, s.p0, s.p2, s.pm.weight, s.pm.bias, s.ps.weight, s.ps.bias]
        head = [np.array([7779, M, H1, H2, Q, PAIR, P], '<f4')] if P else [np.array([7778, M, H1, H2, Q, PAIR], '<f4')] if (M, H1, H2, Q, PAIR) != (96, 256, 48, 48, 0) else []
        np.concatenate(head + [x.detach().numpy().astype('<f4').ravel() for x in w]).tofile(path)
class Both:
    """A file of records with its .pr beside it, read as one."""
    T = np.dtype(REC.descr + EXT.descr)
    def __init__(s, a, b): s.a, s.b = a, b; assert len(a) == len(b)
    def __len__(s): return len(s.a)
    def __getitem__(s, k):
        if isinstance(k, slice) and k.start is None: return Both(s.a[k], s.b[k])
        a, b = s.a[k], s.b[k]; r = np.empty(len(a), s.T)
        for x in (a, b):
            for n in x.dtype.names: r[n] = x[n]
        return r
def batch(r, flip):
    t = lambda x, d=torch.long: torch.from_numpy(np.ascontiguousarray(x)).to(d); f = lambda x: np.where(flip.reshape((-1,) + (1,) * (x.ndim - 1)), x[:, ::-1], x)
    g = lambda n: f(r[n]); v = np.where(flip, 1 - r['v'], r['v']); z = np.where(flip, 1 - r['z'], r['z'])
    x = (t(g('mon').astype('i4')), t(g('num'), torch.float), t(g('act').astype('i4')), t(g('fld').astype('i4')))
    if P: q = r['fast'].astype('i4'); q = np.where(flip[:, None, None], 2 - q.transpose(0, 2, 1), q); x += ((t(g('best').astype('i4')), t(q), t(g('dmg').astype('i4'))),)
    return x, t(g('kind').astype('i4')), t(g('share'), torch.float), t(v, torch.float), t(z, torch.float)
def losses(net, r, flip, lam):
    x, kind, share, v, z = batch(r, flip); p, q, sw = net(*x); y = lam * z + (1 - lam) * v; l = net.policy(q, sw, kind); tot = share.sum(-1); lp = F.log_softmax(l, -1)
    ok = (tot > 0) & ((kind != 65535).sum(-1) > 1); pol = -(share / tot.clamp(min=1e-6)[..., None] * lp.masked_fill(kind == 65535, 0)).sum(-1)[ok].mean()
    return F.binary_cross_entropy_with_logits(p, y), pol, F.binary_cross_entropy_with_logits(p, z)
if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('epochs', type=float); a.add_argument('files', nargs='+'); a.add_argument('--init'); a.add_argument('--lam', type=float, default=.5); a.add_argument('--lr', type=float, default=2e-3); a.add_argument('--hold', type=int, default=20000); a.add_argument('--bs', type=int, default=1024); a.add_argument('--drop', type=float, default=.2); a.add_argument('--wd', type=float, default=1e-3); a.add_argument('--threads', type=int, default=2); a.add_argument('--shape'); a.add_argument('--pair', type=int, default=0); a = a.parse_args()
    if a.shape: M, H1, H2, Q, PAIR = map(int, a.shape.split(','))
    P = a.pair
    torch.set_num_threads(a.threads); torch.manual_seed(1); rng = np.random.default_rng(1); D = [np.memmap(f, REC, 'r', shape=(__import__('os').path.getsize(f) // REC.itemsize,)) for f in a.files]
    if P: D = [Both(d, np.memmap(f[:-3] + 'pr', EXT, 'r')) for d, f in zip(D, a.files)]
    # held out: the last positions of the last file, whole games but the one cut
    test, D[-1] = D[-1][-a.hold:] if P else np.array(D[-1][-a.hold:]), D[-1][:-a.hold]; n = sum(map(len, D)); off = np.cumsum([0] + [len(d) for d in D]); net = Net(); net.drop = a.drop
    if a.init: net.load_state_dict(torch.load(a.init))
    opt = torch.optim.AdamW(net.parameters(), a.lr, weight_decay=a.wd); steps = int(a.epochs * n / a.bs); sch = torch.optim.lr_scheduler.OneCycleLR(opt, a.lr, total_steps=steps + 1, pct_start=.05, final_div_factor=50); t0 = time.time(); m = np.zeros(3); base = test['z'].mean()
    def check(tag):
        net.eval()
        with torch.no_grad(): w = [len(test[i:i + 4096]) for i in range(0, len(test), 4096)]; e = np.average([[float(y) for y in losses(net, test[i:i + 4096], np.zeros(len(test[i:i + 4096]), bool), a.lam)] for i in range(0, len(test), 4096)], 0, w)
        net.train(); pv = np.clip(test['v'], .001, .999); s = -(test['z'] * np.log(pv) + (1 - test['z']) * np.log(1 - pv)).mean(); print(f"{tag} {time.time() - t0:.0f} s: held out: value {e[0]:.4f}, result {e[2]:.4f} (the search's own {s:.4f}, a coin .6931), policy {e[1]:.4f}", flush=True)
    print(n, 'positions,', steps, 'steps'); check('start'); order = rng.permutation(n)
    for i in range(steps):
        k = np.sort(np.take(order, np.arange(i * a.bs, (i + 1) * a.bs), mode='wrap')); r = np.concatenate([D[j][k[(k >= off[j]) & (k < off[j + 1])] - off[j]] for j in range(len(D))])
        lv, lp, lz = losses(net, r, rng.random(len(r)) < .5, a.lam); opt.zero_grad(); (lv + .3 * lp).backward(); nn.utils.clip_grad_norm_(net.parameters(), 1.); opt.step(); sch.step(); m += [x.item() for x in (lv, lp, lz)]
        if (i + 1) % max(1, steps // 8) == 0: check(f'step {i + 1}, train {m[0] / max(1, steps // 8):.4f} {m[1] / max(1, steps // 8):.4f},'); m[:] = 0
    net.dump(a.out); torch.save(net.state_dict(), a.out.replace('.bin', '.pt'))
