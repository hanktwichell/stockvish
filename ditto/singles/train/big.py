"""A larger network: every Pokemon and each side's field a token, attention between them. big.py OUT EPOCHS FILE... [options as train.py]
[--dim 96 --layers 2 --heads 4]. Same records, same held-out positions and the same figures as train.py, so that the two can be compared."""
import sys, os, time, argparse, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
import train as T0
from train import V_MON, V_ACT, V_FLD, REC, EXT, KP, Both, Net, batch
BACK = [5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 11, 10] # a pair's facts from the other side
class Block(nn.Module):
    def __init__(s, d, h):
        super().__init__(); s.h = h; s.n1, s.n2 = nn.LayerNorm(d), nn.LayerNorm(d); s.qkv = nn.Linear(d, 3 * d); s.o = nn.Linear(d, d); s.f1, s.f2 = nn.Linear(d, 2 * d), nn.Linear(2 * d, d)
    def forward(s, x, drop):
        b, t, d = x.shape; q, k, v = s.qkv(s.n1(x)).view(b, t, 3, s.h, d // s.h).permute(2, 0, 3, 1, 4)
        x = x + F.dropout(s.o(F.scaled_dot_product_attention(q, k, v).transpose(1, 2).reshape(b, t, d)), drop, s.training)
        return x + F.dropout(s.f2(F.relu(s.f1(s.n2(x)))), drop, s.training)
class Big(nn.Module):
    """Tokens: a side's six (the one out first), then the other's six, then a field token for each side. Read from one side's eyes: `mine` is
    told apart from `theirs` by the place only; the value is half the difference of the two readings' scores, so the sides are treated alike.
    With `one`, only side 0's reading, at half the cost; the sides being alike is then learnt from positions turned round."""
    def __init__(s, d=96, layers=2, heads=4, drop=.1, one=0, pair=0):
        super().__init__(); s.one = one; e = lambda n, m: nn.Embedding(n, m, padding_idx=0); s.d, s.drop = d, drop
        s.mon, s.act, s.fld = e(V_MON, d), e(V_ACT, d), e(V_FLD, d); s.num = nn.Linear(8, d); s.place = nn.Parameter(torch.randn(6, d) * .05)
        s.bl = nn.ModuleList([Block(d, heads) for _ in range(layers)]); s.n = nn.LayerNorm(d)
        s.v1, s.v2 = nn.Linear(3 * d, d), nn.Linear(d, 1); s.q = nn.Linear(3 * d, d); s.mv, s.mb = nn.Embedding(2000, d), nn.Embedding(2000, 1); s.sw, s.sb = nn.Linear(d, d), nn.Linear(d, 1)
        # damage and speed facts (src/pair.rs): what each Pokemon would do to each of the foe's goes into its token, by who of the two is out; a choice's damage and a switch's matchup into the policy
        s.pair = pair
        if pair: s.p1, s.p0, s.p2 = nn.Parameter(torch.randn(4, KP, pair) * KP ** -.5), nn.Parameter(torch.zeros(4, pair)), nn.Parameter(torch.randn(4, pair, d) * .02); s.pm, s.ps = nn.Linear(KP, d + 1), nn.Linear(KP, d + 1); [nn.init.zeros_(x) for l in (s.pm, s.ps) for x in l.parameters()]
        for x in (s.mon, s.act, s.fld, s.mv): nn.init.normal_(x.weight, 0, .05)
        for x in (s.mon, s.act, s.fld): x.weight.data[0] = 0
        for x in (s.mb, s.v2): nn.init.zeros_(x.weight)
    def meet(s, best, fast, dmg):
        """For each side: what the pairs add to its six tokens (b 2 6 d); what they add to the policy's moves (b 2 13 d+1) and switches (b 2 6 d+1)."""
        best, dmg = best.float() / 100, dmg.float() / 100; f = torch.stack([(fast == 2).float(), (fast == 0).float()], -1); a = torch.cat([Net.steps(best[:, 0]), Net.steps(best[:, 1].transpose(1, 2)), f], -1); x = torch.stack([a, a[..., BACK].transpose(1, 2)], 1) # b side own foe's KP
        h = lambda k, y: torch.einsum('b...nf,fp->b...np', y, s.p1[k]).add(s.p0[k]).relu().mul(y.any(-1, keepdim=True)).sum(-2) @ s.p2[k]
        t = torch.cat([h(0, x[:, :, :1, :1]) + h(1, x[:, :, :1, 1:]), h(2, x[:, :, 1:, :1]) + h(3, x[:, :, 1:, 1:])], 2); return t, s.pm(torch.cat([Net.steps(dmg), x[:, :, 0, 0, None, 5:].expand(-1, -1, 13, -1)], -1)), s.ps(x[:, :, :, 0])
    def forward(s, mon, num, act, fld, ext=None):
        b = len(mon); t = F.relu(s.mon(mon).sum(-2) + s.num(num)); up = num[..., :1] > 0; t = t * up   # b 2 6 d; the empty place gives nothing
        a = s.act(act).sum(2); f = s.fld(fld).sum(2)
        if s.pair: e = s.meet(*ext); t = t + e[0]; s.ext = e[1:]
        t = torch.cat([(t[:, :, :1] + a[:, :, None]), t[:, :, 1:]], 2)
        p = s.place; mine = torch.cat([p[0:1], p[1:2].expand(5, -1)]); foe = torch.cat([p[2:3], p[3:4].expand(5, -1)])
        # both readings at once: side 0's eyes, then side 1's
        x = torch.cat([torch.cat([t[:, i] + mine, t[:, 1 - i] + foe, f[:, i:i + 1] + p[4], f[:, 1 - i:2 - i] + p[5]], 1) for i in (0, 1)], 0)
        x = F.dropout(x, s.drop, s.training)
        if s.one: x = x[:b]
        for l in s.bl: x = l(x, s.drop)
        if s.one:
            x = s.n(x); a = (x[:, :12] * up.view(b, 12, 1).float()).sum(1) / 6; g = torch.cat([x[:, 0], x[:, 6], a], -1)
            return s.v2(F.relu(s.v1(g)))[:, 0], torch.stack([s.q(g), s.q(torch.cat([x[:, 6], x[:, 0], a], -1))], 1), x[:, :12].view(b, 2, 6, -1)
        x = s.n(x); w = torch.cat([up, up.flip(1)], 0).view(2 * b, 12, 1).float(); g = torch.cat([x[:, 0], x[:, 6], (x[:, :12] * w).sum(1) / 6], -1)
        v = s.v2(F.relu(s.v1(g)))[:, 0]; q = s.q(g); m = x[:, 0:6]
        return (v[:b] - v[b:]) / 2, torch.stack([q[:b], q[b:]], 1), torch.stack([m[:b], m[b:]], 1)
    def policy(s, q, m, kind):
        k = kind.clamp(max=1999); a = (s.mv(k) * q[:, :, None]).sum(-1) + s.mb(k)[..., 0]
        if s.pair: a = a + (s.ext[0][..., :-1] * q[:, :, None]).sum(-1) + s.ext[0][..., -1]
        j = (kind - 2000).clamp(0, 5)
        z = (s.sw(m) * q[:, :, None]).sum(-1) + s.sb(m)[..., 0]
        if s.pair: z = z + (s.ext[1][..., :-1] * q[:, :, None]).sum(-1) + s.ext[1][..., -1]
        return torch.where(kind >= 2000, z.gather(2, j), a).masked_fill(kind == 65535, -1e9)
    def dump(s, path, heads):
        """All weights as little-endian f32, behind the shape; matrices by output row."""
        l = lambda m: [m.weight, m.bias]; w = [torch.tensor([7777., s.d, len(s.bl) + 100 * s.one, heads] if not s.pair else [7776., s.d, len(s.bl) + 100 * s.one, heads, s.pair]), s.mon.weight, s.act.weight, s.fld.weight, *l(s.num), s.place]
        for b in s.bl: w += [*l(b.n1), *l(b.n2), *l(b.qkv), *l(b.o), *l(b.f1), *l(b.f2)]
        for m in (s.n, s.v1, s.v2, s.q, s.sw, s.sb, ): w += l(m)
        if s.pair: w += [s.p1, s.p0, s.p2, *l(s.pm), *l(s.ps)]
        np.concatenate([x.detach().numpy().astype('<f4').ravel() for x in w + [s.mv.weight, s.mb.weight]]).tofile(path)
def losses(net, r, flip, lam):
    x, kind, share, v, z = batch(r, flip); p, q, m = net(*x); y = lam * z + (1 - lam) * v; l = net.policy(q, m, kind); tot = share.sum(-1); lp = F.log_softmax(l, -1)
    ok = (tot > 0) & ((kind != 65535).sum(-1) > 1); pol = -(share / tot.clamp(min=1e-6)[..., None] * lp.masked_fill(kind == 65535, 0)).sum(-1)[ok].mean()
    return F.binary_cross_entropy_with_logits(p, y), pol, F.binary_cross_entropy_with_logits(p, z)
if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('epochs', type=float); a.add_argument('files', nargs='+'); a.add_argument('--init')
    for k, v in dict(lam=.3, lr=1.5e-3, hold=20000, bs=1024, drop=.1, wd=1e-2, threads=4, dim=96, layers=2, heads=4, one=0, pair=0).items(): a.add_argument('--' + k, type=type(v), default=v)
    a = a.parse_args(); T0.P = a.pair; torch.set_num_threads(a.threads); torch.manual_seed(1); rng = np.random.default_rng(1); D = [np.memmap(f, REC, 'r', shape=(os.path.getsize(f) // REC.itemsize,)) for f in a.files]
    if a.pair: D = [Both(d, np.memmap(f[:-3] + 'pr', EXT, 'r')) for d, f in zip(D, a.files)]
    test, D[-1] = D[-1][-a.hold:] if a.pair else np.array(D[-1][-a.hold:]), D[-1][:-a.hold]; n = sum(map(len, D)); off = np.cumsum([0] + [len(d) for d in D]); net = Big(a.dim, a.layers, a.heads, a.drop, a.one, a.pair)
    if a.init: net.load_state_dict(torch.load(a.init))
    opt = torch.optim.AdamW(net.parameters(), a.lr, weight_decay=a.wd); steps = int(a.epochs * n / a.bs); sch = torch.optim.lr_scheduler.OneCycleLR(opt, a.lr, total_steps=steps + 1, pct_start=.05, final_div_factor=50); t0 = time.time(); m = []
    def check(tag):
        net.eval()
        with torch.no_grad(): e = np.mean([[float(y) for y in losses(net, test[i:i + 2000], np.zeros(len(test[i:i + 2000]), bool), a.lam)] for i in range(0, len(test), 2000)], 0)
        net.train(); tr = np.mean(m, 0) if m else [0] * 3; print(f'{tag} {time.time() - t0:.0f} s, train {tr[0]:.4f} {tr[1]:.4f}: held out: value {e[0]:.4f}, result {e[2]:.4f}, policy {e[1]:.4f}', flush=True); m.clear()
    print(n, 'positions,', steps, 'steps,', sum(p.numel() for p in net.parameters()), 'weights', flush=True); check('start'); order = rng.permutation(n)
    for i in range(steps):
        k = np.sort(np.take(order, np.arange(i * a.bs, (i + 1) * a.bs), mode='wrap')); r = np.concatenate([D[j][k[(k >= off[j]) & (k < off[j + 1])] - off[j]] for j in range(len(D))])
        l = losses(net, r, rng.random(len(r)) < .5, a.lam); opt.zero_grad(); (l[0] + .3 * l[1]).backward(); nn.utils.clip_grad_norm_(net.parameters(), 1.); opt.step(); sch.step(); m.append([x.item() for x in l])
        if i == 50: print(f'{(time.time() - t0) / 51 * steps / 60:.0f} minutes in all', flush=True)
        if (i + 1) % max(1, steps // 10) == 0: check(f'step {i + 1}'); torch.save(net.state_dict(), a.out); net.dump(a.out.replace('.pt', '.bin'), a.heads)
