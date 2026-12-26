#!/usr/bin/env python3
"""train_judge.py fit OUT.bin DATA.pos [TEST.pos]: teaches a copy of a network who is winning from played-out positions (`pg rolls`, or `srolls` with --kind sal).
   train_judge.py test NET.bin[,NET.bin...] T.pos REPS: how far each network's win chance is from REPS playouts, the luck of the playouts taken off, by kind of position.
   train_judge.py mark NEW.bin[,NEW.bin...] T.pos REPS: by how much each new network's error is smaller than the old one's on the same positions, with its interval.
   train_judge.py check NET.bin T.pos: is the win chance worked out here the one the engine wrote beside each position (made with NET.bin)?
Only the value is used afterwards (`cl` key `val=NET`): the choices stay the old network's. Target: the share of playouts won, `--mix M`: M parts of the old network's own win chance."""
import argparse, math, os, struct, sys, time
import numpy as np, torch
import torch.nn.functional as Fn
here = os.path.dirname(os.path.abspath(__file__)); mg = os.path.join(here, 'w/mg')
ap = argparse.ArgumentParser(); ap.add_argument('what'); ap.add_argument('a'); ap.add_argument('b'); ap.add_argument('c', nargs='?')
ap.add_argument('--kind', default='mg', choices=['mg', 'sal']); ap.add_argument('--tables', help='sal: what `salamence`s `tables` wrote')
ap.add_argument('--init'); ap.add_argument('--epochs', type=int, default=4); ap.add_argument('--mb', type=int, default=1024); ap.add_argument('--lr', type=float, default=2e-4)
ap.add_argument('--mix', type=float, default=0.0); ap.add_argument('--threads', type=int, default=4); ap.add_argument('--seed', type=int, default=1); ap.add_argument('--limit', type=int, default=0)
a = ap.parse_args(); torch.manual_seed(a.seed); torch.set_num_threads(a.threads); rng = np.random.default_rng(a.seed); sal = a.kind == 'sal'
f32 = lambda q: torch.from_numpy(q.astype(np.float32)); i64 = lambda q: torch.from_numpy(q.astype(np.int64))
sys.path.insert(0, os.path.join(mg, 'salamence/train' if sal else 'metagross/train'))
if sal:
    from model import Tables, make
    T = Tables(a.tables); REC = np.dtype([('ids', '<u2', (2, 4, 7)), ('stat', 'i1', (2, 4, T.NS)), ('dyn', 'i1', (2, 4, T.ND)), ('field', 'i1', (2, T.NF)), ('kind', '<u2'), ('y', '<f4'), ('v', '<f4')])
else:
    from model import Net, tables, F, G
    REC = np.dtype([('x', '<f2', (8, F)), ('g', '<f2', (G,)), ('ids', '<u2', (8, 7)), ('kind', '<u2'), ('y', '<f2'), ('v', '<f2')])
OLD = a.init or os.path.join(mg, 'salamence/nets/salamence.bin' if sal else 'metagross/nets/metagross.bin')


def load_bin(net, path):
    raw = open(path, 'rb').read(); at = 8; n = struct.unpack('<I', raw[4:8])[0]; sd = {}
    for _ in range(n):
        l = struct.unpack_from('<I', raw, at)[0]; at += 4; k = raw[at:at + l].decode(); at += l
        nd = struct.unpack_from('<I', raw, at)[0]; at += 4; dims = struct.unpack_from(f'<{nd}I', raw, at); at += 4 * nd
        c = int(np.prod(dims)); sd[k] = torch.tensor(np.frombuffer(raw, '<f4', c, at).reshape(dims).copy()); at += 4 * c
    if sal:      # its file leaves out the rows for 'no Pokemon' and 'no move', which the network never uses
        for k in ('species.weight', 'move.weight'): sd[k] = torch.cat([torch.zeros(1, sd[k].shape[1]), sd[k]])
        for k in ('mf', 'itf'): sd[k] = getattr(net, k)
    net.load_state_dict(sd)


def fresh(path):
    n = make(T, 'big:64:2:2') if sal else Net(tables(os.path.join(mg, 'metagross/train/tables.bin'))); load_bin(n, path); return n


def value(s, b, exact=False):
    """The win chance as a logit: for `mg` of the side whose view the record holds, for `sal` of side 0."""
    if sal:
        d = dict(ids=i64(b['ids']), stat=f32(b['stat']) / 64, dyn=f32(b['dyn']) / 64, field=f32(b['field']) / 64)
        with torch.autocast('cpu', dtype=torch.bfloat16, enabled=not exact): v = s(d, False)[0]
        return v.float()[:, 0]
    x, g, ids = f32(b['x']), f32(b['g']), i64(b['ids'])
    real = torch.ones(s.mf.shape[0], 1); real[0] = 0; mt = real * (s.emb_move.weight + s.move_static(s.mf)); B = x.shape[0]      # the engine leaves out move 0, 'none'
    h = s.inp(x) + s.emb_species(ids[..., 0]) + s.emb_ability(ids[..., 1]) + s.emb_item(ids[..., 2]) + Fn.embedding_bag(ids[..., 3:].reshape(B * 8, 4), mt, mode='sum').view(B, 8, -1) + s.pos
    h = torch.cat([h, s.gin(g).unsqueeze(1)], 1)
    with torch.autocast('cpu', dtype=torch.bfloat16, enabled=not exact):
        for l in s.layers: h = l(h)
    h = s.lnf(h.float())
    return s.v2(torch.relu(s.v1(torch.cat([h[:, 8], h[:, 0:4].mean(1), h[:, 4:8].mean(1)], -1))))[:, 0]


def read(p):
    assert os.path.getsize(p) % REC.itemsize == 0, f'{p}: not whole records of {REC.itemsize} bytes'
    return np.memmap(p, REC, 'r')


def chances(net, r, exact=False):
    with torch.no_grad(): return np.concatenate([torch.sigmoid(value(net, r[i:i + 4096], exact)).numpy() for i in range(0, len(r), 4096)])


KINDS = ('openings', 'later', 'replacements')
def error(net, r, reps):
    """Typical error of the win chance in points: the playouts' own luck is y(1-y)/(reps-1) on average. By kind, then all together."""
    p = chances(net, r); y = np.asarray(r['y'], np.float64); d = (p - y) ** 2 - y * (1 - y) / (reps - 1); out = []
    for name, m in [(n, r['kind'] == k) for k, n in enumerate(KINDS)] + [('all', np.ones(len(r), bool))]:
        if m.sum() > 1: out.append((name, 100 * math.sqrt(max(0, d[m].mean())), 196 * d[m].std() / math.sqrt(m.sum()) / 2 / math.sqrt(max(1e-9, d[m].mean())), int(m.sum())))
    return out


say = lambda e: ', '.join(f'{n} {x:.2f} ± {w:.2f} ({c})' for n, x, w, c in e)
if a.what == 'test':
    r = np.array(read(a.b))
    for p in a.a.split(','): print(f'{os.path.basename(p)}: error {say(error(fresh(p), r, int(a.c)))}')
    sys.exit()
if a.what == 'mark':
    r = np.array(read(a.b)); y = np.asarray(r['y'], np.float64); luck = y * (1 - y) / (int(a.c) - 1); f = lambda p: (chances(fresh(p), r) - y) ** 2 - luck
    old = f(OLD); blocks = len(r) // 8; pick = rng.integers(0, blocks, (4000, blocks)); by = lambda d: d[:blocks * 8].reshape(blocks, 8).mean(1)      # positions of one game lie together
    root = lambda x: 100 * np.sqrt(np.maximum(0, x))
    print(f"old network: error {say(error(fresh(OLD), r, int(a.c)))}")
    for p in a.a.split(','):
        new = f(p); drop = root(by(old)[pick].mean(1)) - root(by(new)[pick].mean(1)); lo, hi = np.percentile(drop, [2.5, 97.5])
        print(f'{os.path.basename(p)}: error {say(error(fresh(p), r, int(a.c)))}; all together {root(old.mean()) - root(new.mean()):.2f} points smaller [{lo:.2f}, {hi:.2f}]')
    sys.exit()
if a.what == 'check':
    r = np.array(read(a.b)[:20000]); p = chances(fresh(a.a), r, True); q = chances(fresh(a.a), r); gone = (r['ids'].reshape(len(r), 8, 7)[..., 0] == 0).any(1)
    for name, m in (('every Pokemon standing', ~gone), ('some gone', gone), ('replacements', r['kind'] == 2)):
        if m.any(): print(f"{name} ({m.sum()}): in points, off by {100 * np.abs(p[m] - r['v'][m]).mean():.3f} on average, {100 * np.abs(p[m] - r['v'][m]).max():.3f} at most; with 16-bit layers {100 * np.abs(q[m] - r['v'][m]).mean():.3f}")
    sys.exit()
net = fresh(OLD); r = read(a.b); n = len(r) if not a.limit else min(a.limit, len(r)); opt = torch.optim.Adam(net.parameters(), lr=a.lr, eps=1e-5); steps = a.epochs * (n // a.mb); k = 0; t0 = time.time(); s = 0.0
test = np.array(read(a.c)) if a.c else None
print(f'{n} positions, {steps} steps of {a.mb}, rate {a.lr}, mix {a.mix}', flush=True)
if test is not None: print(f'before: error {say(error(net, test, 32))}', flush=True)
grp = 16; w = a.mb // grp      # records of a game lie together, so blocks of `w` are drawn and each step takes 16 of them
for ep in range(a.epochs):
    perm = rng.permutation(n // w)
    for q in range(0, len(perm) - grp + 1, grp):
        b = np.concatenate([r[i * w:(i + 1) * w] for i in np.sort(perm[q:q + grp])])
        if not sal: b = b[np.isfinite(b['x']).all((1, 2))]
        for z in opt.param_groups: z['lr'] = a.lr * min(1, (k + 1) / 200) * (0.5 + 0.5 * math.cos(math.pi * min(1, k / steps)))
        y = (1 - a.mix) * f32(b['y']) + a.mix * f32(b['v']); loss = Fn.binary_cross_entropy_with_logits(value(net, b), y)
        opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step(); k += 1; s += loss.item()
        if k % 200 == 0: print(f'{k} of {steps}, {(time.time() - t0) / 60:.1f} min, loss {s / 200:.4f}', flush=True); s = 0.0
    if test is not None: print(f'after pass {ep + 1}: error {say(error(net, test, 32))}', flush=True)
net.save(a.a + '.part'); os.replace(a.a + '.part', a.a)      # under its name only when done
