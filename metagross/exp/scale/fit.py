#!/usr/bin/env python3
"""fit.py OUT STEPS PREFIX... --init NET.pt [--lr 1e-3] [--batch 2048] [--amp] [--turn] [--net pairs]: trains on PREFIX.rec and PREFIX.val (split.py). Value: the record's
target; choices on the whole records only. --turn: every record in a random one of its 16 equal views (turn.py). The last 2% of each file is held out. Saves OUT.ck every 500 steps and carries on from it."""
import argparse, os, sys, time
import numpy as np
import torch
import torch.nn.functional as Fn
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(here, '../../train'), here]
from model import Net, REC, batch, losses, tables
from pairs import make
from split import VAL
from turn import turn
ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('steps', type=int); ap.add_argument('files', nargs='+'); ap.add_argument('--init')
ap.add_argument('--lr', type=float, default=1e-3); ap.add_argument('--batch', type=int, default=2048); ap.add_argument('--amp', action='store_true'); ap.add_argument('--turn', action='store_true')
ap.add_argument('--d', type=int, default=64); ap.add_argument('--layers', type=int, default=3); ap.add_argument('--net', default='plain'); ap.add_argument('--seed', type=int, default=1); ap.add_argument('--stop', type=int, default=10**9)
a = ap.parse_args(); torch.set_num_threads(4); torch.manual_seed(a.seed)
net = make(tables(os.path.join(here, '../../train/tables.bin')), a.net, a.d, a.layers)
if a.init: net.load_state_dict(torch.load(a.init))
load = lambda e, ty: [np.memmap(f + e, dtype=ty, mode='r') for f in a.files]
R, V = load('.rec', REC), load('.val', VAL); cut = lambda m: int(len(m) * 0.98)
nr, nv = sum(map(cut, R)), sum(map(cut, V)); kr = round(a.batch * nr / (nr + nv)); print(f'{nr} whole and {nv} value-only positions; {kr} of {a.batch} a batch whole', flush=True)
opt = torch.optim.AdamW(net.parameters(), lr=a.lr, weight_decay=1e-4)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=a.lr, total_steps=a.steps + 1, pct_start=0.05); start = 0
if os.path.exists(a.out + '.ck'):
    c = torch.load(a.out + '.ck'); net.load_state_dict(c['net']); opt.load_state_dict(c['opt']); sched.load_state_dict(c['sched']); start = c['step']; print('from step', start, flush=True)


def draw(maps, k, rng):
    w = np.array([cut(m) for m in maps], float); n = rng.multinomial(k, w / w.sum())
    return np.concatenate([m[np.sort(rng.integers(0, cut(m), q))] for m, q in zip(maps, n) if q])


def value(r):
    """Value and side guesses alone."""
    t = lambda q, ty=torch.float32: torch.from_numpy(np.ascontiguousarray(q)).to(ty)
    i = t(r['ids'].astype(np.int64), torch.long)
    if a.net == 'pairs': vo = net.value(t(r['x']), t(r['g']), i)
    else:
        h = net.inp(t(r['x'])) + net.emb_species(i[..., 0]) + net.emb_ability(i[..., 1]) + net.emb_item(i[..., 2]) + net.moves(net.emb_move, net.move_static, i[..., 3:]).sum(-2) + net.pos
        h = torch.cat([h, net.gin(t(r['g'])).unsqueeze(1)], 1)
        for l in net.layers: h = l(h)
        h = net.lnf(h); vo = net.v2(torch.relu(net.v1(torch.cat([h[:, 8], h[:, 0:4].mean(1), h[:, 4:8].mean(1)], -1)))).float()
    return Fn.binary_cross_entropy_with_logits(vo[:, 0], t(r['z']), reduction='none'), ((vo[:, 1:] - t(r['aux'])) ** 2).mean(1)


def held(tag):
    net.eval(); s = np.zeros(4); n = m = 0
    with torch.no_grad():
        for q in R:
            for i in range(cut(q), len(q), 2048): b = batch(q[i:min(i + 2048, len(q))]); lv, la, lp, _ = losses(net, b, 1.0); s[0] += lv.sum().item(); s[1] += lp.item() * len(lv); n += len(lv)
        for q in V:
            for i in range(cut(q), len(q), 4096): lv, _ = value(q[i:min(i + 4096, len(q))]); s[2] += lv.sum().item(); m += len(lv)
    net.train(); print(f'{tag}: held out {n} whole, value {s[0] / n:.4f}, choices {s[1] / n:.4f}; {m} value-only, value {s[2] / m:.4f}', flush=True)


if not start: held('before')
t0 = time.time(); run = np.zeros(3)
for step in range(start + 1, min(a.steps, a.stop) + 1):
    rng = np.random.default_rng((a.seed, step)); r, q = draw(R, kr, rng), draw(V, a.batch - kr, rng)
    if a.turn: r, q = (turn(m, rng.integers(0, 2, (len(m), 4))) for m in (r, q))
    with torch.autocast('cpu', torch.bfloat16, enabled=a.amp): lv, la, lp, _ = losses(net, batch(r), 1.0); vv, va = value(q)
    v, g = (lv.sum() + vv.sum()) / a.batch, (la.sum() + va.sum()) / a.batch
    opt.zero_grad(); (v + 0.5 * g + lp).backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step(); sched.step()
    run += [v.item(), g.item(), lp.item()]
    if step % 500 == 0:
        print(f'step {step}: value {run[0] / 500:.4f} guesses {run[1] / 500:.4f} choices {run[2] / 500:.4f}  {time.time() - t0:.0f} s', flush=True); run[:] = 0
        torch.save(dict(net=net.state_dict(), opt=opt.state_dict(), sched=sched.state_dict(), step=step), a.out + '.ck.new'); os.replace(a.out + '.ck.new', a.out + '.ck')
if a.stop < a.steps: print(f'{time.time() - t0:.0f} s for {step - start} steps'); sys.exit()
held('after'); torch.save(net.state_dict(), a.out + '.pt'); net.save(a.out + '.bin')
