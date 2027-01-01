"""Bet 2, first look: who wins, from what a player knew (src/folk.rs)? worth.py OUT.pt EPOCHS FILE.folk... --init p2.pt
A correction to a yardstick: the engine's own win chance averaged over guessed worlds, the ratings and the turn, fitted first."""
import argparse, time, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from folk import Folk, Data, tensors


def facts(r):
    v = r['value'].clamp(.01, .99); l = torch.log(v / (1 - v)); a, b = r['rating'][:, 0], r['rating'][:, 1]; k = ((a > 0) & (b > 0)).float(); d = (a - b) / 400 * k; t = r['turn'].clamp(max=60) / 20
    return torch.stack([torch.ones_like(l), l, d, l * t, d * t, l * (1 - k), l * ((a + b) / 2 - 1500) / 400 * k], -1)


class Worth(nn.Module):
    def __init__(s, **k):
        super().__init__(); s.folk = Folk(**k); s.head = nn.Sequential(nn.LayerNorm(s.folk.d * 3), nn.Linear(s.folk.d * 3, s.folk.d), nn.GELU(), nn.Linear(s.folk.d, 1)); s.base = nn.Parameter(torch.zeros(7), requires_grad=False)
        nn.init.zeros_(s.head[3].weight); nn.init.zeros_(s.head[3].bias); s.folk.bl[-1].register_forward_hook(lambda m, i, o: setattr(s, 'x', o))
    def forward(s, r):
        lp = s.folk(r); x = s.x; up = torch.cat([r['num'][:, 0, :, 0], r['num'][:, 1, :, 0]], 1)[..., None] > 0
        return facts(r) @ s.base + s.head(torch.cat([x[:, 22], x[:, 0] + x[:, 6], (x[:, :12] * up).sum(1) / 6], -1))[:, 0].float(), lp


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('epochs', type=float); a.add_argument('files', nargs='+'); a.add_argument('--init')
    for k, v in dict(lr=3e-4, bs=512, drop=.2, wd=.05, looks=8).items(): a.add_argument('--' + k, type=type(v), default=v)
    a = a.parse_args(); torch.manual_seed(2); rng = np.random.default_rng(2); D = Data(a.files); net = Worth(drop=a.drop); net.folk.load_state_dict(torch.load(a.init))
    fit = tensors(D.get(rng.choice(D.train, min(300000, len(D.train)), False))); X, y = facts(fit), fit['won']; w = torch.zeros(7, requires_grad=True); o = torch.optim.LBFGS([w], max_iter=200)
    def step(): o.zero_grad(); l = F.binary_cross_entropy_with_logits(X @ w, y); l.backward(); return l
    o.step(step); net.base.data = w.detach().clone(); print('yardstick', [round(float(z), 3) for z in w], flush=True); del fit, X, y
    T = D.get(D.test if len(D.test) < 60000 else rng.choice(D.test, 60000, False)); g = np.unique(T['game'], return_inverse=True)[1]
    def look(tag):
        net.eval(); d = []; b = []
        with torch.no_grad(), torch.autocast('cpu', torch.bfloat16):
            for i in range(0, len(T), 2048): r = tensors(T[i:i + 2048]); l = net(r)[0].float(); d.append(F.binary_cross_entropy_with_logits(l, r['won'], reduction='none')); b.append(F.binary_cross_entropy_with_logits(facts(r) @ net.base, r['won'], reduction='none'))
        d, b = torch.cat(d).numpy(), torch.cat(b).numpy(); e = d - b; rg = lambda e, m: 1.96 * (np.bincount(g[m], e[m] - e[m].mean()) ** 2).sum() ** .5 / m.sum(); m = np.ones(len(T), bool); s = f'{tag}: result loss {d.mean():.4f}, yardstick {b.mean():.4f}, less {e.mean():+.4f} +-{rg(e, m):.4f}'
        for lo, hi in ((1, 5), (6, 12), (13, 25), (26, 999)): m = (T['turn'] >= lo) & (T['turn'] <= hi); s += f'; turns {lo}-{hi} {e[m].mean():+.4f} +-{rg(e, m):.4f}'
        print(s, flush=True); net.train()
    n = len(D.train); S = int(a.epochs * n / a.bs); ps = [p for p in net.parameters() if p.requires_grad]; opt = torch.optim.AdamW([{'params': list(net.folk.parameters()), 'lr': a.lr}, {'params': list(net.head.parameters()), 'lr': a.lr * 3}], weight_decay=a.wd)
    sch = torch.optim.lr_scheduler.OneCycleLR(opt, [a.lr, 3 * a.lr], total_steps=S + 1, pct_start=.1); order = rng.permutation(D.train); print(n, 'positions,', S, 'steps', flush=True); look('start'); t0 = time.time(); m = []
    for i in range(S):
        j = (i * a.bs) % (n - a.bs); r = tensors(D.get(order[j:j + a.bs]))
        with torch.autocast('cpu', torch.bfloat16): l = net(r)[0]
        l = F.binary_cross_entropy_with_logits(l, r['won']); opt.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(ps, 1.); opt.step(); sch.step(); m.append(l.item())
        if (i + 1) % (S // a.looks) == 0: look(f'step {i + 1}, {time.time() - t0:.0f} s, train {np.mean(m):.4f}'); m.clear()
    torch.save(net.state_dict(), a.out)
