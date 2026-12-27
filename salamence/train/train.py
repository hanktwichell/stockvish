"""Trains Salamence's network: train.py TABLES OUT --data REC[:weight] ... [--init PT] [--lam .5] [--steps N] [--bs 2048] [--lr 1e-3] ...

One record in 20 (by game) is held out. Writes OUT.pt (to train on from) and OUT.bin (for the engine)."""
import warnings; warnings.filterwarnings("ignore")
import argparse, json, os, sys, time
import numpy as np
import torch
from model import Tables, make, batch, losses

ap = argparse.ArgumentParser()
ap.add_argument('tables'); ap.add_argument('out')
ap.add_argument('--data', nargs='+'); ap.add_argument('--init'); ap.add_argument('--lam', type=float, default=0.0)
ap.add_argument('--steps', type=int, default=1000); ap.add_argument('--bs', type=int, default=2048); ap.add_argument('--lr', type=float, default=2e-3)
ap.add_argument('--threads', type=int, default=2); ap.add_argument('--pw', type=float, default=1.0); ap.add_argument('--aux', type=float, default=0.1); ap.add_argument('--every', type=int, default=0)
ap.add_argument('--valonly', type=float, default=0.0, help='share of steps on the value alone (faster)'); ap.add_argument('--wd', type=float, default=1e-4)
ap.add_argument('--td', type=float, default=-1.0, help='value target: the searched values of this position and the later ones of its game, each step counting this much less, then the result (instead of --lam)'); ap.add_argument('--f32', action='store_true', help='no 16-bit floats'); ap.add_argument('--net', default='mlp:96:160'); ap.add_argument('--seed', type=int, default=0)
ap.add_argument('--teach', default='', help='NETSPEC=PT=SHARE: learn this share of both targets from another network, on the same positions')
ap.add_argument('--start', type=int, default=0, help='carry on an interrupted run from this step (with --init its last network and another --seed)')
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
td = []
if a.td >= 0:
    a.lam = 1.0
    for r, _, _ in src:
        g, v, o = (np.array(r[k]) for k in ('group', 'value', 'outcome')); z = np.empty(len(v), np.float32); last = np.append(g[1:] != g[:-1], True); x = 0.0
        for i in range(len(v) - 1, -1, -1):
            x = (1 - a.td) * v[i] + a.td * (o[i] if last[i] else x); z[i] = x
        td.append(z)
prob = np.array(prob) / sum(prob)
n = sum(len(s[1]) for s in src)
net = make(T, a.net)
if a.init:
    net.load_state_dict(torch.load(a.init))
teacher = None
if a.teach:
    k_, f_, share = a.teach.split('='); share = float(share); teacher = make(T, k_); teacher.load_state_dict(torch.load(f_)); teacher.eval()
    for p in teacher.parameters(): p.requires_grad_(False)
params = sum(p.numel() for p in net.parameters())
torch.manual_seed(a.seed * 100 + rank)
if rank == 0: print(f'{n} records to train on, {sum(len(s[2]) for s in src)} held out; {params} parameters', flush=True)
opt = torch.optim.AdamW(net.parameters(), lr=a.lr, weight_decay=a.wd, betas=(0.9, 0.98))
sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda i: min(1, (i + 1) / 200) * (0.05 + 0.95 * 0.5 * (1 + np.cos(np.pi * min(1, (i + a.start) / a.steps)))))


def draw(k, which, size):
    r, tr, he = src[k]
    ix = np.sort(rng.choice(tr if which == 0 else he, min(size, len(tr if which == 0 else he)), replace=False))
    x = np.array(r[ix])
    if td: x['value'] = td[k][ix]
    return x


def held(limit=16000):
    net.eval(); out = {}
    with torch.no_grad():
        for k, d in enumerate(a.data):
            if not len(src[k][2]):
                continue
            r = draw(k, 1, limit); A = []; full = 'opt' in r.dtype.names
            for i in range(0, len(r), 2000):
                lv, lp, w, la, v, _ = losses(net, batch(T, r[i:i + 2000]), 0.0, full)
                A.append((lv, lp.sum(1) if full else 0 * lv, w.sum(1) if full else 0 * lv, la, torch.sigmoid(v[:, 0])))
            lv, lp, w, la, p = (torch.cat(x).numpy() for x in zip(*A))
            t = r['turn']; ph = {n: round(float(lv[m].mean()), 4) for n, m in (('t1', t <= 1), ('t2-4', (t > 1) & (t < 5)), ('t5+', t >= 5)) if m.any()}
            out[os.path.basename(d)] = dict(value=round(float(lv.mean()), 4), policy=round(float(lp.sum() / max(1, w.sum())), 4), aux=round(float(la.mean()), 4), **ph)
    net.train(); return out


t0 = time.time(); run = {}
for step in range(a.start, a.steps):
    k = rng.choice(len(src), p=prob)
    b_ = draw(k, 0, a.bs); b = batch(T, b_, tuple(rng.integers(0, 2, 4)))
    pol = rng.random() >= a.valonly and 'opt' in b_.dtype.names
    with torch.autocast('cpu', dtype=torch.bfloat16, enabled=not a.f32):
        if teacher is not None:   # its win chance and choices take the place of a share of the records' own
            with torch.no_grad():
                _, _, _, _, tv, tl = losses(teacher, b, a.lam, pol)
                b['value'] = (1 - share) * b['value'] + share * torch.sigmoid(tv[:, 0])
                if pol: f = share * b['full'][b['seg']].float(); b['y'] = (1 - f) * b['y'] + f * tl.exp()
        lv, lp, w, la, _, _ = losses(net, b, a.lam, pol)
    loss = lv.mean() + a.aux * la.mean() + (a.pw * lp.sum() / w.sum().clamp(min=1) if pol else 0)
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
