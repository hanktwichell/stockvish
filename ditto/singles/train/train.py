"""Trains the singles network on self-play records: train.py OUT.bin EPOCHS FILE... [--init X.pt] [--lam 0.5] [--lr 1e-3] [--hold N]
Value: a mix of the result and the searches' own win chance; policy: the searches' visits, for both sides. Every position is seen from
both sides at random."""
import sys, time, argparse, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
V_MON, V_ACT, V_FLD = 1 + 1500 + 620 + 330 + 20 + 20 + 900 + 24, 1 + 91 + 128 + 900 + 900 + 32, 201
REC = np.dtype([('mon', '<u2', (2, 6, 14)), ('num', '<f4', (2, 6, 8)), ('act', '<u2', (2, 24)), ('fld', '<u2', (2, 16)), ('kind', '<u2', (2, 13)), ('share', '<f4', (2, 13)), ('v', '<f4'), ('z', '<f4')])
M, A, G, H1, H2, Q = 96, 48, 16, 128, 64, 48
class Net(nn.Module):
    def __init__(s):
        super().__init__(); e = lambda n, d: nn.Embedding(n, d, padding_idx=0)
        s.mon, s.act, s.fld = e(V_MON, M), e(V_ACT, A), e(V_FLD, G); s.num = nn.Linear(8, M); s.bench = nn.Linear(M, M, bias=False)
        s.l1, s.l2, s.out = nn.Linear(2 * (2 * M + A + G), H1), nn.Linear(H1, H2), nn.Linear(H2, 1)
        s.q = nn.Linear(H1, 2 * Q); s.mv, s.mb = nn.Embedding(2000, Q), nn.Embedding(2000, 1); s.sw = nn.Linear(M, Q + 1)
        for x in (s.mon, s.act, s.fld, s.mv): nn.init.normal_(x.weight, 0, 0.05)
        nn.init.zeros_(s.mb.weight)
        # a plain sum of each fact's worth, the same on both sides: what little data already teaches well
        s.wm, s.wa, s.wf, s.wn = e(V_MON, 1), e(V_ACT, 1), e(V_FLD, 1), nn.Linear(8, 1, bias=False); [nn.init.zeros_(x.weight) for x in (s.wm, s.wa, s.wf, s.wn, s.out)]; s.drop = 0.
        for x in (s.mon, s.act, s.fld): x.weight.data[0] = 0
    def forward(s, mon, num, act, fld):
        h = F.relu(s.mon(mon).sum(-2) + s.num(num) * (num[..., :1] > 0))                       # b 2 6 M
        d = lambda x: F.dropout(x, s.drop, s.training); h = d(h); lin = (s.wm(mon).sum((2, 3, 4)) + s.wn(num).sum((2, 3)) + s.wa(act).sum((2, 3)) + s.wf(fld).sum((2, 3)))
        side = torch.cat([h[:, :, 0], F.relu(s.bench(h[:, :, 1:])).sum(2), F.relu(s.act(act).sum(-2)), F.relu(s.fld(fld).sum(-2))], -1)
        a = d(F.relu(s.l1(d(side.flatten(1))))); v = s.out(F.relu(s.l2(a)))[:, 0] + lin[:, 0] - lin[:, 1]; q = s.q(a).view(-1, 2, Q)
        return v, q, s.sw(h)
    def policy(s, q, sw, kind):
        sel = kind != 65535; k = kind.clamp(max=1999); m = (s.mv(k) * q[:, :, None]).sum(-1) + s.mb(k)[..., 0]
        j = (kind - 2000).clamp(0, 5); w = sw.gather(2, j[..., None].expand(-1, -1, -1, Q + 1)); t = (w[..., :Q] * q[:, :, None]).sum(-1) + w[..., Q]
        return torch.where(kind >= 2000, t, m).masked_fill(~sel, -1e9)
    def dump(s, path):
        """All weights as little-endian f32, in this order; matrices by output row."""
        w = [s.mon.weight, s.act.weight, s.fld.weight, s.num.weight, s.num.bias, s.bench.weight, s.l1.weight, s.l1.bias, s.l2.weight, s.l2.bias, s.out.weight, s.out.bias, s.q.weight, s.q.bias, s.mv.weight, s.mb.weight, s.sw.weight, s.sw.bias, s.wm.weight, s.wa.weight, s.wf.weight, s.wn.weight]
        np.concatenate([x.detach().numpy().astype('<f4').ravel() for x in w]).tofile(path)
def batch(r, flip):
    t = lambda x, d=torch.long: torch.from_numpy(np.ascontiguousarray(x)).to(d); f = lambda x: np.where(flip.reshape((-1,) + (1,) * (x.ndim - 1)), x[:, ::-1], x)
    g = lambda n: f(r[n]); v = np.where(flip, 1 - r['v'], r['v']); z = np.where(flip, 1 - r['z'], r['z'])
    return (t(g('mon').astype('i4')), t(g('num'), torch.float), t(g('act').astype('i4')), t(g('fld').astype('i4'))), t(g('kind').astype('i4')), t(g('share'), torch.float), t(v, torch.float), t(z, torch.float)
def losses(net, r, flip, lam):
    x, kind, share, v, z = batch(r, flip); p, q, sw = net(*x); y = lam * z + (1 - lam) * v; l = net.policy(q, sw, kind); tot = share.sum(-1); lp = F.log_softmax(l, -1)
    ok = (tot > 0) & ((kind != 65535).sum(-1) > 1); pol = -(share / tot.clamp(min=1e-6)[..., None] * lp.masked_fill(kind == 65535, 0)).sum(-1)[ok].mean()
    return F.binary_cross_entropy_with_logits(p, y), pol, F.binary_cross_entropy_with_logits(p, z)
if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('epochs', type=float); a.add_argument('files', nargs='+'); a.add_argument('--init'); a.add_argument('--lam', type=float, default=.5); a.add_argument('--lr', type=float, default=2e-3); a.add_argument('--hold', type=int, default=20000); a.add_argument('--bs', type=int, default=1024); a.add_argument('--drop', type=float, default=.2); a.add_argument('--wd', type=float, default=1e-3); a.add_argument('--threads', type=int, default=2); a = a.parse_args()
    torch.set_num_threads(a.threads); torch.manual_seed(1); rng = np.random.default_rng(1); D = [np.memmap(f, REC, 'r', shape=(__import__('os').path.getsize(f) // REC.itemsize,)) for f in a.files]
    # held out: the last positions of the last file, whole games but the one cut
    test, D[-1] = np.array(D[-1][-a.hold:]), D[-1][:-a.hold]; n = sum(map(len, D)); off = np.cumsum([0] + [len(d) for d in D]); net = Net(); net.drop = a.drop
    if a.init: net.load_state_dict(torch.load(a.init))
    opt = torch.optim.AdamW(net.parameters(), a.lr, weight_decay=a.wd); steps = int(a.epochs * n / a.bs); sch = torch.optim.lr_scheduler.OneCycleLR(opt, a.lr, total_steps=steps + 1, pct_start=.05, final_div_factor=50); t0 = time.time(); m = np.zeros(3); base = test['z'].mean()
    def check(tag):
        net.eval()
        with torch.no_grad(): e = np.mean([[float(y) for y in losses(net, test[i:i + 4096], np.zeros(len(test[i:i + 4096]), bool), a.lam)] for i in range(0, len(test), 4096)], 0)
        net.train(); pv = np.clip(test['v'], .001, .999); s = -(test['z'] * np.log(pv) + (1 - test['z']) * np.log(1 - pv)).mean(); print(f"{tag} {time.time() - t0:.0f} s: held out: value {e[0]:.4f}, result {e[2]:.4f} (the search's own {s:.4f}, a coin .6931), policy {e[1]:.4f}", flush=True)
    print(n, 'positions,', steps, 'steps'); check('start'); order = rng.permutation(n)
    for i in range(steps):
        k = np.sort(np.take(order, np.arange(i * a.bs, (i + 1) * a.bs), mode='wrap')); r = np.concatenate([D[j][k[(k >= off[j]) & (k < off[j + 1])] - off[j]] for j in range(len(D))])
        lv, lp, lz = losses(net, r, rng.random(len(r)) < .5, a.lam); opt.zero_grad(); (lv + .3 * lp).backward(); nn.utils.clip_grad_norm_(net.parameters(), 1.); opt.step(); sch.step(); m += [x.item() for x in (lv, lp, lz)]
        if (i + 1) % max(1, steps // 8) == 0: check(f'step {i + 1}, train {m[0] / max(1, steps // 8):.4f} {m[1] / max(1, steps // 8):.4f},'); m[:] = 0
    net.dump(a.out); torch.save(net.state_dict(), a.out.replace('.bin', '.pt'))
