#!/usr/bin/env python3
"""train_judge.py fit OUT.bin DATA.pos [--test T.pos ...]: teaches a copy of a network who is winning from played-out positions (`pg rolls`).
   train_judge.py test NET.bin[,NET.bin...] T.pos REPS: how far each network's win chance is from REPS playouts, the luck of the playouts taken off, openings and later positions apart.
Only the value is used afterwards (`cl` key `val=NET`): the choices stay the old network's. Target: the share of playouts won, `--mix M`: M parts of the old network's own win chance."""
import argparse, math, os, struct, sys, time
import numpy as np, torch
import torch.nn.functional as Fn
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(here, 'w/mg/metagross/train'))
from model import Net, tables, F, G
REC = np.dtype([('x', '<f2', (8, F)), ('g', '<f2', (G,)), ('ids', '<u2', (8, 7)), ('kind', '<u2'), ('y', '<f2'), ('v', '<f2')])
N122 = os.path.join(here, 'w/mg/metagross/nets/metagross.bin')
ap = argparse.ArgumentParser(); ap.add_argument('what'); ap.add_argument('a'); ap.add_argument('b'); ap.add_argument('c', nargs='?')
ap.add_argument('--init', default=N122); ap.add_argument('--epochs', type=int, default=4); ap.add_argument('--mb', type=int, default=1024); ap.add_argument('--lr', type=float, default=2e-4)
ap.add_argument('--mix', type=float, default=0.0); ap.add_argument('--threads', type=int, default=4); ap.add_argument('--seed', type=int, default=1); ap.add_argument('--limit', type=int, default=0)
a = ap.parse_args(); torch.manual_seed(a.seed); torch.set_num_threads(a.threads); rng = np.random.default_rng(a.seed)
f32 = lambda q: torch.from_numpy(q.astype(np.float32)); i64 = lambda q: torch.from_numpy(q.astype(np.int64))


def load_bin(net, path):
    raw = open(path, 'rb').read(); at = 8; n = struct.unpack('<I', raw[4:8])[0]; sd = {}
    for _ in range(n):
        l = struct.unpack_from('<I', raw, at)[0]; at += 4; k = raw[at:at + l].decode(); at += l
        nd = struct.unpack_from('<I', raw, at)[0]; at += 4; dims = struct.unpack_from(f'<{nd}I', raw, at); at += 4 * nd
        c = int(np.prod(dims)); sd[k] = torch.tensor(np.frombuffer(raw, '<f4', c, at).reshape(dims).copy()); at += 4 * c
    net.load_state_dict(sd)


def fresh(path):
    n = Net(tables(os.path.join(here, 'w/mg/metagross/train/tables.bin'))); load_bin(n, path); return n


def value(s, b):
    x, g, ids = f32(b['x']), f32(b['g']), i64(b['ids'])
    real = torch.ones(s.mf.shape[0], 1); real[0] = 0; mt = s.emb_move.weight + real * s.move_static(s.mf); B = x.shape[0]
    h = s.inp(x) + s.emb_species(ids[..., 0]) + s.emb_ability(ids[..., 1]) + s.emb_item(ids[..., 2]) + Fn.embedding_bag(ids[..., 3:].reshape(B * 8, 4), mt, mode='sum').view(B, 8, -1) + s.pos
    h = torch.cat([h, s.gin(g).unsqueeze(1)], 1)
    with torch.autocast('cpu', dtype=torch.bfloat16):
        for l in s.layers: h = l(h)
    h = s.lnf(h.float())
    return s.v2(torch.relu(s.v1(torch.cat([h[:, 8], h[:, 0:4].mean(1), h[:, 4:8].mean(1)], -1))))[:, 0]


def read(p): r = np.memmap(p, REC, 'r'); return r


def error(net, r, reps):
    """Typical error of the win chance in points: the playouts' own luck is y(1-y)/(reps-1) on average."""
    with torch.no_grad(): p = np.concatenate([torch.sigmoid(value(net, r[i:i + 4096])).numpy() for i in range(0, len(r), 4096)])
    y = np.asarray(r['y'], np.float64); out = []
    for k in (0, 1):
        m = r['kind'] == k; d = (p[m] - y[m]) ** 2 - y[m] * (1 - y[m]) / (reps - 1); out.append((100 * math.sqrt(max(0, d.mean())), 196 * d.std() / math.sqrt(m.sum()) / 2 / math.sqrt(max(1e-9, d.mean())), int(m.sum())))
    return out


say = lambda e: ', '.join(f'{n} {x:.1f} ± {w:.1f} ({c})' for n, (x, w, c) in zip(('openings', 'later'), e))
if a.what == 'test':
    r = np.array(read(a.b)); same = None
    for p in a.a.split(','): print(f'{os.path.basename(p)}: error {say(error(fresh(p), r, int(a.c)))}')
    sys.exit()
net = fresh(a.init); r = read(a.b); n = len(r) if not a.limit else min(a.limit, len(r)); opt = torch.optim.Adam(net.parameters(), lr=a.lr, eps=1e-5); steps = a.epochs * (n // a.mb); k = 0; t0 = time.time(); s = 0.0
test = np.array(read(a.c)) if a.c else None
for ep in range(a.epochs):
    order = rng.permutation(n // a.mb)      # records of a game lie together, so whole blocks are drawn and each step takes from 16 of them
    grp = 16; perm = rng.permutation(n // (a.mb // grp)); w = a.mb // grp
    for q in range(0, len(perm) - grp + 1, grp):
        b = np.concatenate([r[i * w:(i + 1) * w] for i in np.sort(perm[q:q + grp])]); b = b[np.isfinite(b['x']).all((1, 2))]
        for z in opt.param_groups: z['lr'] = a.lr * min(1, (k + 1) / 200) * (0.5 + 0.5 * math.cos(math.pi * k / steps))
        y = (1 - a.mix) * f32(b['y']) + a.mix * f32(b['v']); loss = Fn.binary_cross_entropy_with_logits(value(net, b), y)
        opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step(); k += 1; s += loss.item()
        if k % 200 == 0: print(f'{k} of {steps}, {(time.time() - t0) / 60:.1f} min, loss {s / 200:.4f}', flush=True); s = 0.0
    net.save(a.a)
    if test is not None: print(f'after pass {ep + 1}: error {say(error(net, test, 32))}', flush=True)
