"""A model of people: what will this player choose, from what it could see (src/folk.rs)?
folk.py OUT.pt EPOCHS FILE.folk... [--init X.pt] [--seed-net h9.pt] [--dim 128 --layers 4 --heads 8] [--plain 1: leave history and ratings out]
Held out: games whose number % 20 is 0. Printed: loss on choices the log shows, beside the trained policy's own, sharpened as fits best."""
import argparse, glob, math, os, sys, time
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
V_MON, V_ACT, V_FLD = 1 + 1500 + 620 + 330 + 20 + 20 + 900 + 24, 1 + 91 + 128 + 900 + 900 + 32, 201
SEEN = np.dtype([('mon', '<u2', (2, 6, 14)), ('num', '<f4', (2, 6, 8)), ('act', '<u2', (2, 24)), ('fld', '<u2', (2, 16)), ('prior', '<f4', 13), ('value', '<f4'), ('rating', '<f4', 2), ('turn', '<f4'), ('won', '<f4'),
                 ('game', '<u4'), ('past', '<u2', (8, 2, 4)), ('kind', '<u2', 13), ('label', '<u2'), ('habit', '<u2', (2, 2)), ('shown', 'u1', (2, 6)), ('best', 'u1', (2, 6, 6)), ('fast', 'u1', (6, 6)), ('hit', 'u1', 13), ('bot', 'u1')], align=True)
EDGE = 12


def steps(r): return torch.stack([r.clamp(max=1.), (r >= 1.).float(), (r >= .87).float(), (r >= .5).float(), (r >= .34).float()], -1)


class Block(nn.Module):
    def __init__(s, d, h):
        super().__init__(); s.h = h; s.n1, s.n2 = nn.LayerNorm(d), nn.LayerNorm(d); s.qkv, s.o = nn.Linear(d, 3 * d), nn.Linear(d, d); s.f1, s.f2 = nn.Linear(d, 3 * d), nn.Linear(3 * d, d)
    def forward(s, x, bias, drop):
        b, t, d = x.shape; q, k, v = s.qkv(s.n1(x)).view(b, t, 3, s.h, d // s.h).permute(2, 0, 3, 1, 4)
        x = x + F.dropout(s.o(F.scaled_dot_product_attention(q, k, v, attn_mask=bias.to(q.dtype)).transpose(1, 2).reshape(b, t, d)), drop, s.training)
        return x + F.dropout(s.f2(F.gelu(s.f1(s.n2(x)))), drop, s.training)


class Folk(nn.Module):
    """Tokens: own six, the foe's six, a field for each side, eight turns gone by, the game as a whole, and the 13 choices."""
    def __init__(s, d=128, layers=4, heads=8, drop=.1, plain=0):
        super().__init__(); e = lambda n: nn.Embedding(n, d, padding_idx=0); s.d, s.drop, s.plain = d, drop, plain
        s.mon, s.act, s.fld, s.mv = e(V_MON), e(V_ACT), e(V_FLD), nn.Embedding(2001, d); s.num = nn.Linear(8, d); s.shown = nn.Linear(8, d)
        s.place = nn.Parameter(torch.randn(4, d) * .05); s.kindof = nn.Parameter(torch.randn(6, d) * .05); s.ago = nn.Parameter(torch.randn(8, d) * .05)
        s.e1 = nn.ModuleList([nn.Linear(EDGE, 48) for _ in range(4)]); s.e2 = nn.ModuleList([nn.Linear(48, d) for _ in range(4)]); s.eb = nn.Linear(EDGE, heads)
        s.past = nn.ModuleList([nn.Linear(d, d) for _ in range(2)]); s.came = nn.Linear(d, d); s.php = nn.Linear(4, d)
        s.glob = nn.Sequential(nn.Linear(11, d), nn.GELU(), nn.Linear(d, d)); s.hit = nn.Linear(5 + 3, d); s.bl = nn.ModuleList([Block(d, heads) for _ in range(layers)])
        s.n = nn.LayerNorm(d); s.out = nn.Sequential(nn.Linear(d, d), nn.GELU(), nn.Linear(d, 1)); s.pull = nn.Parameter(torch.tensor(1.))
        for x in (s.mon, s.act, s.fld, s.mv): nn.init.normal_(x.weight, 0, .05)
        for x in (s.mon, s.act, s.fld): x.weight.data[0] = 0
        nn.init.zeros_(s.out[2].weight); nn.init.zeros_(s.out[2].bias); nn.init.zeros_(s.eb.weight); nn.init.zeros_(s.eb.bias)
    def forward(s, r):
        b, d = len(r['mon']), s.d; up = r['num'][..., :1] > 0                                  # b 2 6 1
        bits = (r['shown'][..., None] >> torch.arange(8)) & 1
        t = (s.mon(r['mon']).sum(-2) + s.num(r['num']) + s.shown(bits.float()))
        best, hit = r['best'].float() / 100, r['hit'].float() / 100; fast = r['fast'].float()[..., None] / 100 - 1
        a = torch.cat([steps(best[:, 0]), steps(best[:, 1].transpose(1, 2)), fast, -fast], -1)  # b own foe EDGE
        back = torch.cat([a[..., 5:10], a[..., :5], -fast, fast], -1).transpose(1, 2)           # b foe own EDGE
        known = (up[:, 0] & up[:, 1].transpose(1, 2)).unsqueeze(-1)
        def meet(x, ok, i):
            h = lambda k, y, m: s.e2[k]((F.relu(s.e1[k](y)) * m).sum(-2))
            return torch.cat([h(i, x[:, :1, :1], ok[:, :1, :1]) + h(i + 1, x[:, :1, 1:], ok[:, :1, 1:]), h(i, x[:, 1:, :1], ok[:, 1:, :1]) + h(i + 1, x[:, 1:, 1:], ok[:, 1:, 1:])], 1)
        t = torch.stack([t[:, 0] + meet(a, known, 0), t[:, 1] + meet(back, known.transpose(1, 2), 2)], 1)
        act, fld = s.act(r['act']).sum(2), s.fld(r['fld']).sum(2); p = s.place
        t = torch.cat([t[:, :, :1] + act[:, :, None], t[:, :, 1:]], 2) + torch.stack([p[:1], p[2:3]])[:, :] + 0
        bench = torch.cat([torch.zeros(1, d), p[1:2].expand(5, d)]); t = t + bench
        gone = ~up.view(b, 12)
        h = r['past']; spec = lambda x: s.mon(x + (x > 0))                                      # species numbers begin at 1 in the vocabulary
        past = sum(s.past[c](s.mv(h[:, :, c, 0].clamp(max=2000)) + spec(h[:, :, c, 1])) + s.came(spec(h[:, :, c, 2])) * (1 if c == 0 else -1) for c in (0, 1)) + s.php(torch.cat([h[..., 3].float() / 100, (h[..., 0] == 2000).float()], -1)) + s.ago
        none = (h[:, :, :, :2] == 0).all(-1).all(-1)
        rate, hab = r['rating'], r['habit'].float(); rk = (rate > 0).float(); share = (hab[..., 1] + .5) / (hab[..., 0] + 3)
        g = torch.cat([(rate - 1500) / 400 * rk, rk, share * 3, torch.log1p(hab[..., 0]), r['turn'][:, None] / 20, r['value'][:, None] * 2 - 1, (r['value'][:, None] - .5).abs()], -1)
        if s.plain: g = torch.cat([torch.zeros_like(g[:, :8]), g[:, 8:]], -1); none = torch.ones_like(none)
        kind = r['kind']; off = kind == 65535; sw = (kind >= 2000) & ~off; lp = r['prior'].clamp(min=1e-4).log()
        c = s.mv(torch.where(off | sw, 2000, kind)); own = t[:, 0].gather(1, (kind - 2000).clamp(0, 5)[..., None].expand(-1, -1, d)); first = t[:, 0, :1]
        c = c + torch.where(sw[..., None], own, .5 * first) + s.hit(torch.cat([steps(hit), lp[..., None] / 3, r['prior'][..., None], sw[..., None].float()], -1))
        k = s.kindof; x = torch.cat([t[:, 0] + k[0], t[:, 1] + k[1], fld + k[2:4], past, s.glob(g)[:, None], c + k[4]], 1)
        mask = torch.cat([gone, torch.zeros(b, 2, dtype=torch.bool), none, torch.zeros(b, 1, dtype=torch.bool), off], 1); n = x.shape[1]
        bias = torch.zeros(b, s.bl[0].h, n, n); z = s.eb(a) * known; bias[:, :, :6, 6:12] = z.permute(0, 3, 1, 2); bias[:, :, 6:12, :6] = (s.eb(back) * known.transpose(1, 2)).permute(0, 3, 1, 2)
        bias = bias.masked_fill(mask[:, None, None], -1e4); x = F.dropout(x, s.drop, s.training)
        for l in s.bl: x = l(x, bias, s.drop)
        return (s.out(s.n(x[:, -13:]))[..., 0].float() + s.pull * lp).masked_fill(off, -1e9)


def dump(net, path):
    """For src/folk_net.rs: each weight as name length, name, number of dimensions, dimensions (u32), then f32."""
    with open(path, 'wb') as f:
        for n, x in net.state_dict().items():
            b = n.encode(); f.write(np.array([len(b)], '<u4').tobytes() + b + np.array([x.ndim, *x.shape], '<u4').tobytes() + x.numpy().astype('<f4').tobytes())


def tensors(r):
    o = {}
    for n in r.dtype.names:
        x = np.ascontiguousarray(r[n]); o[n] = torch.from_numpy(x.astype('f4') if x.dtype.kind == 'f' else x.astype('i8'))
    return o
def loss(logit, label):
    """Minus the log of the probability of all the choices the log allows."""
    ok = ((label[:, None] >> torch.arange(13)) & 1).bool(); lp = F.log_softmax(logit, -1); return -torch.logsumexp(lp.masked_fill(~ok, -1e9), -1)
def single(l): return (l & (l - 1)) == 0


class Data:
    """Records of several files, as if one."""
    def __init__(s, files):
        s.d = [np.memmap(f, SEEN, 'r') for f in files]; s.off = np.cumsum([0] + [len(x) for x in s.d]); g = np.concatenate([np.array(x['game']) for x in s.d]); bot = np.concatenate([np.array(x['bot']) for x in s.d]) & 1
        use = (bot == 0) & (np.concatenate([np.array(x['label']) for x in s.d]) > 0); s.test = np.where(use & (g % 20 == 0))[0]; s.train = np.where(use & (g % 20 != 0))[0]; s.games = len(np.unique(g))
    def get(s, k): k = np.sort(k); return np.concatenate([np.asarray(x[k[(k >= a) & (k < b)] - a]) for x, a, b in zip(s.d, s.off, s.off[1:])])


def report(net, D, tag, most=40000, full=False):
    net.eval(); k = D.test if len(D.test) <= most else np.random.default_rng(3).choice(D.test, most, False); r = D.get(k); L = []
    with torch.no_grad(), torch.autocast('cpu', torch.bfloat16):
        for i in range(0, len(r), 2048): L.append(net(tensors(r[i:i + 2048])).float())
    L = torch.cat(L); y = torch.from_numpy(r['label'].astype('i8')); one = single(y).numpy(); l = loss(L, y).numpy()
    off = torch.from_numpy((r['kind'] == 65535)); lp = torch.from_numpy(r['prior'].copy()).clamp(min=1e-4).log(); by = {}
    for T in (.3, .4, .5, .6, .7, .8, .9, 1., 1.2): by[T] = loss((lp * T).masked_fill(off, -1e9), y).numpy()
    T = min(by, key=lambda t: by[t][one].mean()); p = by[T]; g = r['game']
    top = (y >> L.argmax(-1) & 1).numpy(); ptop = (y >> (lp.masked_fill(off, -1e9)).argmax(-1) & 1).numpy()
    def rng(x, m): _, j = np.unique(g[m], return_inverse=True); return 1.96 * np.sqrt((np.bincount(j, x[m] - x[m].mean()) ** 2).sum()) / m.sum()
    d = l - p; print(f'{tag}: held out {one.sum()} choices: loss {l[one].mean():.4f}, first choice right {100 * top[one].mean():.1f}%; the policy, sharpened {T}: {p[one].mean():.4f} (as it is {by[1.][one].mean():.4f}), {100 * ptop[one].mean():.1f}%; difference {d[one].mean():.4f} +-{rng(d, one):.4f}; fell before moving: {l[~one].mean():.4f} / {p[~one].mean():.4f}', flush=True)
    if full:
        R = r['rating'][:, 0]
        for lo, hi in ((1, 1300), (1300, 1600), (1600, 1900), (1900, 2100), (2100, 9999)):
            m = one & (R >= lo) & (R < hi)
            if m.sum() > 200: print(f'  rated {lo}-{hi}: {m.sum()} choices, loss {l[m].mean():.4f} against {p[m].mean():.4f} ({d[m].mean():+.4f} +-{rng(d, m):.4f}), first right {100 * top[m].mean():.1f}% against {100 * ptop[m].mean():.1f}%')
    net.train(); return l[one].mean()


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('epochs', type=float); a.add_argument('files', nargs='+'); a.add_argument('--init'); a.add_argument('--seed-net'); a.add_argument('--ask'); a.add_argument('--dump'); a.add_argument('--high', type=float, default=0.)
    for k, v in dict(lr=1e-3, bs=512, drop=.1, wd=.02, threads=4, dim=128, layers=4, heads=8, plain=0).items(): a.add_argument('--' + k, type=type(v), default=v)
    a = a.parse_args(); torch.set_num_threads(a.threads); torch.manual_seed(1); rng = np.random.default_rng(1); D = Data([f for x in a.files for f in sorted(glob.glob(x))])
    net = Folk(a.dim, a.layers, a.heads, a.drop, a.plain)
    if a.seed_net:  # what a move, a Pokemon, an item is, from the engine's own network
        w = torch.load(a.seed_net)
        for n in ('mon', 'act', 'fld', 'num'): getattr(net, n).load_state_dict({k[len(n) + 1:]: v for k, v in w.items() if k.startswith(n + '.')})
        net.mv.weight.data[:2000] = w['mv.weight'] * .5
    if a.init: net.load_state_dict(torch.load(a.init))
    if a.dump: dump(net, a.dump); sys.exit()
    if a.ask:  # folk.py X 0 FILE.folk --init NET.pt --ask OUT.f32: the model's shares for every record of FILE, in order
        r, o = D.d[0], []; net.eval()
        with torch.no_grad(), torch.autocast('cpu', torch.bfloat16, enabled=not os.environ.get('EXACT')):
            for i in range(0, len(r), 2048): o.append(F.softmax(net(tensors(np.asarray(r[i:i + 2048]))).float(), -1).numpy())
        np.concatenate(o).astype('<f4').tofile(a.ask); report(net, D, 'on these', 10**9, True); sys.exit()
    n = len(D.train); S = int(a.epochs * n / a.bs); opt = torch.optim.AdamW(net.parameters(), a.lr, weight_decay=a.wd, betas=(.9, .98)); sch = torch.optim.lr_scheduler.OneCycleLR(opt, a.lr, total_steps=S + 1, pct_start=.08, final_div_factor=50)
    print(f'{D.games} games, {n} choices to learn from, {len(D.test)} held out, {S} steps, {sum(p.numel() for p in net.parameters())} weights', flush=True); t0 = time.time(); m = []; order = rng.permutation(D.train)
    for i in range(S):
        if (i * a.bs) % n + a.bs > n: order = rng.permutation(D.train)
        j = (i * a.bs) % max(1, n - a.bs); r = tensors(D.get(order[j:j + a.bs]))
        with torch.autocast('cpu', torch.bfloat16): L = net(r)
        l = loss(L, r['label']); w = torch.where(r['rating'][:, 0] >= a.high, 1., .3) if a.high else torch.ones(len(l)); l = (l * w).sum() / w.sum(); opt.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(net.parameters(), 1.); opt.step(); sch.step(); m.append(l.item())
        if i == 30: print(f'{(time.time() - t0) / 31 * S / 60:.0f} minutes in all', flush=True)
        if (i + 1) % max(1, S // 6) == 0: print(f'step {i + 1}, {time.time() - t0:.0f} s, train {np.mean(m):.4f}', flush=True); m.clear(); report(net, D, '  ', full=i + 1 >= S - S // 6); torch.save(net.state_dict(), a.out)
    torch.save(net.state_dict(), a.out); report(net, D, 'end', 10**9, True)
