"""Trains Ditto's network: train.py TABLES OUT --data REC[:weight] ... [--init PT] [--lam .5] [--steps N] [--bs 2048] [--lr 1e-3] ...

One record in 20 (by game) is held out. Writes OUT.pt (to train on from) and OUT.bin (for the engine)."""
import warnings; warnings.filterwarnings("ignore")
import argparse, json, os, sys, time
import numpy as np
import torch
from model import Tables, make, batch, losses, weights

ap = argparse.ArgumentParser()
ap.add_argument('tables'); ap.add_argument('out')
ap.add_argument('--data', nargs='+'); ap.add_argument('--init'); ap.add_argument('--lam', type=float, default=0.0)
ap.add_argument('--steps', type=int, default=1000); ap.add_argument('--bs', type=int, default=2048); ap.add_argument('--lr', type=float, default=2e-3)
ap.add_argument('--threads', type=int, default=2); ap.add_argument('--pw', type=float, default=1.0); ap.add_argument('--vw', type=float, default=1.0, help='weight of the win chance'); ap.add_argument('--aux', type=float, default=0.1); ap.add_argument('--every', type=int, default=0)
ap.add_argument('--valonly', type=float, default=0.0, help='share of steps on the value alone (faster)'); ap.add_argument('--wd', type=float, default=1e-4)
ap.add_argument('--td', type=float, default=-1.0, help='value target: the searched values of this position and the later ones of its game, a step later counting this many times as much, then the result (instead of --lam)'); ap.add_argument('--f32', action='store_true', help='no 16-bit floats'); ap.add_argument('--net', default='big:64:2:2'); ap.add_argument('--seed', type=int, default=0)
ap.add_argument('--rank', type=int, default=-1); ap.add_argument('--port', type=int, default=29511)
a = ap.parse_args()
# one process a core, each with its share of every batch: small batches fit the cache, and PyTorch's own threads scale badly here
import subprocess
W = a.threads
if W > 1 and a.rank < 0:
    os.environ['OMP_NUM_THREADS'] = '1'
    a.port = 20000 + os.getpid() % 20000
    ps = [subprocess.Popen([sys.executable, *sys.argv, '--rank', str(i), '--port', str(a.port)], stdout=None if i == 0 else subprocess.DEVNULL) for i in range(W)]
    sys.exit(max(p.wait() for p in ps))
rank = max(0, a.rank)
if W > 1:
    import torch.distributed as dist
    dist.init_process_group('gloo', init_method=f'tcp://127.0.0.1:{a.port}', rank=rank, world_size=W)
    a.bs //= W
torch.set_num_threads(1); torch.manual_seed(a.seed); rng = np.random.default_rng(a.seed * 100 + rank)
T = Tables(a.tables)
src, prob = [], []
for d in a.data:
    p, _, w = d.partition(':')
    r = T.open(p)
    g = np.array(r['group']); held = (g * np.uint32(2654435761) >> np.uint32(16)) % 20 == 0
    src.append((r, np.flatnonzero(~held), np.flatnonzero(held))); prob.append(len(r) * float(w or 1))
td = {}
if a.td >= 0:
    a.lam = 1.0
    # a game's positions are spread over REC and REC.v: join both, put each game in order, and run back from its result
    at = {d.partition(':')[0]: k for k, d in enumerate(a.data)}
    for p, k in at.items():
        ks = [k] + ([at[p + '.v']] if p + '.v' in at else [])
        if p.endswith('.v') or not np.any(src[k][0]['step']):
            continue
        g, o, y, v = (np.concatenate([np.array(src[i][0][f]) for i in ks]) for f in ('group', 'step', 'outcome', 'raw'))
        ix = np.lexsort((o, g)); g = g[ix]; end = np.flatnonzero(np.append(g[1:] != g[:-1], True)); start = np.append(0, end[:-1] + 1)
        z = np.empty(len(g), np.float32); x = y[ix][end].copy(); v = v[ix]; i = end.copy()
        while len(i):
            x = (1 - a.td) * v[i] + a.td * x; z[i] = x
            go = i > start; i, x, start = i[go] - 1, x[go], start[go]
        w = np.empty_like(z); w[ix] = z; n = 0
        for i in ks:
            td[i] = w[n:n + len(src[i][0])]; n += len(src[i][0])
prob = np.array(prob) / sum(prob)
n = sum(len(s[1]) for s in src)
net = make(T, a.net)
if a.init:
    net.load_state_dict(weights(a.init), strict=False)
params = sum(p.numel() for p in net.parameters())
torch.manual_seed(a.seed * 100 + rank)
if rank == 0: print(f'{n} records to train on, {sum(len(s[2]) for s in src)} held out; {params} parameters', flush=True)
opt = torch.optim.AdamW(net.parameters(), lr=a.lr, weight_decay=a.wd, betas=(0.9, 0.98))
sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda i: min(1, (i + 1) / 200) * (0.05 + 0.95 * 0.5 * (1 + np.cos(np.pi * min(1, i / a.steps)))))


def draw(k, which, size):
    r, tr, he = src[k]
    ix = np.sort(rng.choice(tr if which == 0 else he, min(size, len(tr if which == 0 else he)), replace=False))
    x = np.array(r[ix])
    if k in td: x['value'] = td[k][ix]
    return x


def held(limit=16000):
    net.eval(); out = {}
    with torch.no_grad():
        for k, d in enumerate(a.data):
            if not len(src[k][2]):
                continue
            r = draw(k, 1, limit); A = []; has = 'opt' in r.dtype.names
            for i in range(0, len(r), 2000):
                lv, lp, w, la, v, _ = losses(net, batch(T, r[i:i + 2000]), 0.0, has)
                A.append((lv, lp.sum(1) if has else lv * 0, w.sum(1) if has else lv * 0, la, torch.sigmoid(v[:, 0])))
            lv, lp, w, la, p = (torch.cat(x).numpy() for x in zip(*A))
            t = r['turn']; ph = {n: round(float(lv[m].mean()), 4) for n, m in (('t1', t <= 1), ('t2-4', (t > 1) & (t < 5)), ('t5+', t >= 5)) if m.any()}
            out[os.path.basename(d)] = dict(value=round(float(lv.mean()), 4), policy=round(float(lp.sum() / max(1, w.sum())), 4), aux=round(float(la.mean()), 4), **ph)
    net.train(); return out


t0 = time.time(); run = {}
for step in range(a.steps):
    k = rng.choice(len(src), p=prob)
    b = batch(T, draw(k, 0, a.bs), tuple(rng.integers(0, 2, 2)), [rng.permutation(4), rng.permutation(4)])
    pol = 'of' in b and rng.random() >= a.valonly
    with torch.autocast('cpu', dtype=torch.bfloat16, enabled=not a.f32):
        lv, lp, w, la, _, _ = losses(net, b, a.lam, pol)
    loss = a.vw * lv.mean() + a.aux * la.mean() + (a.pw * lp.sum() / w.sum().clamp(min=1) if pol else 0)
    opt.zero_grad(); loss.backward()
    if W > 1:
        for p in net.parameters():
            if p.grad is None: p.grad = torch.zeros_like(p)
        g = torch.cat([p.grad.view(-1) for p in net.parameters()]); dist.all_reduce(g); g /= W; i = 0
        for p in net.parameters(): p.grad.copy_(g[i:i + p.numel()].view_as(p)); i += p.numel()
    torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step(); sched.step()
    run['v'] = 0.98 * run.get('v', lv.mean().item()) + 0.02 * lv.mean().item()
    if pol: x = (lp.sum() / w.sum().clamp(min=1)).item(); run['p'] = 0.98 * run.get('p', x) + 0.02 * x
    if rank: continue
    if (step + 1) % 100 == 0 and (step + 1) % 500 == 0 or step == 20:
        print(f'{step + 1} {time.time() - t0:.0f}s value {run["v"]:.4f} policy {run.get("p", 0):.4f}', flush=True)
    if a.every and (step + 1) % a.every == 0 or step + 1 == a.steps:
        print(step + 1, json.dumps(held()), flush=True)
        torch.save(net.state_dict(), a.out + '.pt'); net.save(a.out + '.bin')
