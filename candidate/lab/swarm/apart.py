"""Training in parts that share nothing but their weights (DiLoCo, arXiv 2311.08105): every part takes H steps on its own games, the changes are averaged, and an outer step with Nesterov momentum moves the common network. Network, loss, batches and learning rate
are Salamence's (salamence/train/model.py and train.py, `--lam 1`).
apart.py W OUT --init NET.bin --net big:64:2:2 --parts P --mine 0,1,..  --files 'c64.{}' --shards FIRST:LAST --local STEPS --every H [--procs K] --hub "COMMAND"
--parts P in all; shard s belongs to part (s - FIRST) mod P; --mine: the parts this machine trains. With --procs 1 each of the four processes trains its share of the parts, one after another (one machine playing all eight); with --procs 4 the four share every batch of one part (the real run).
Exchange: a part's change goes as 16-bit floats to W/x/ROUND.PART.npy, then `HUB send ROUND` and `HUB wait ROUND` (hub.py) carry the files. The last exchange is a plain average. With --parts 1 it is ordinary training in one place. State after every exchange in W/x, so a stopped run goes on from its last finished one."""
import argparse, os, sys, time, glob, subprocess, json
import numpy as np, torch
ap = argparse.ArgumentParser(); ap.add_argument('w'); ap.add_argument('out')
for k, t, d in (('init', str, None), ('net', str, 'big:64:2:2'), ('parts', int, 8), ('mine', str, '0,1,2,3,4,5,6,7'), ('files', str, None), ('shards', str, None), ('local', int, 1500), ('every', int, 250), ('procs', int, 1), ('hub', str, ''), ('lr', float, 1e-3), ('bs', int, 2048), ('olr', float, .7), ('omom', float, .9), ('fade', int, 0), ('seed', int, 0), ('rank', int, -1), ('port', int, 29531), ('need', int, 0), ('teacher', str, ''), ('tnet', str, 'big:128:3:4'), ('tw', float, .5)): ap.add_argument('--' + k, type=t, default=d)
a = ap.parse_args(); CORES = 4; sys.path.insert(0, a.w + '/sal/salamence/train'); from model import Tables, make, batch, losses; from frombin import from_bin
if a.rank < 0:
    ps = [subprocess.Popen([sys.executable, *sys.argv, '--rank', str(r)], env={**os.environ, 'OMP_NUM_THREADS': '1'}) for r in range(CORES)]
    bad = False
    while any(p.poll() is None for p in ps):
        if any(p.poll() not in (None, 0) for p in ps): bad = True; [p.kill() for p in ps if p.poll() is None]
        time.sleep(1)
    sys.exit(int(bad or any(p.returncode for p in ps)))
import torch.distributed as dist
torch.set_num_threads(1); dist.init_process_group('gloo', timeout=__import__('datetime').timedelta(hours=24), init_method=f'tcp://127.0.0.1:{a.port}', rank=a.rank, world_size=CORES)
T = Tables(a.w + '/tables.json'); X = a.w + '/x'; os.makedirs(X, exist_ok=True); say = lambda *x: a.rank == 0 and print(time.strftime('%H:%M:%S', time.gmtime()), *x, flush=True)
TE = make(T, a.tnet) if a.teacher else None      # --teacher NET.bin: the value target becomes (1 - tw) of the games' own and tw of what this network says of the same position; the policy target stays
if TE is not None: from_bin(TE, a.teacher); TE.eval()
net = make(T, a.net); from_bin(net, a.init); P = list(net.parameters()); flat = lambda: torch.cat([p.detach().reshape(-1) for p in P]).numpy().astype(np.float32)
def put(v):
    i = 0
    with torch.no_grad():
        for p in P: p.copy_(torch.from_numpy(v[i:i + p.numel()]).view_as(p)); i += p.numel()
first, last = map(int, a.shards.split(':')); mine = [int(x) for x in a.mine.split(',')]; work = mine if a.procs == CORES else mine[a.rank::CORES]; bs = a.bs // CORES if a.procs == CORES else a.bs
class Part:
    def __init__(s, k):
        s.k, s.src = k, []
        for q in range(first, last + 1):
            if (q - first) % a.parts == k:
                for e in ('.rec', '.rec.val'):
                    if e == '.rec.val' and not os.path.getsize(f'{a.w}/sp/' + a.files.format(q) + e): continue      # games in which every turn was searched
                    r = T.open(f'{a.w}/sp/' + a.files.format(q) + e); g = np.array(r['group']); s.src.append((r, np.flatnonzero((g * np.uint32(2654435761) >> np.uint32(16)) % 20 != 0)))
        assert s.src, f'part {k} has no games'; n = np.array([len(r) for r, _ in s.src], float); s.p = n / n.sum(); s.n = sum(len(i) for _, i in s.src); s.f = f'{X}/{os.path.basename(a.out)}.opt.{k}.{a.rank}.pt'
    def steps(s, rnd):
        """H steps from the common network; the optimizer's own averages stay with the part"""
        opt = torch.optim.AdamW(P, lr=a.lr, weight_decay=1e-4, betas=(.9, .98)); start = rnd * a.every
        if rnd: opt.load_state_dict(torch.load(s.f + f'.{rnd}'))
        rng = np.random.default_rng([a.seed, s.k, a.rank, rnd]); v = 0.0
        for i in range(start, min(start + a.every, a.local)):
            for g in opt.param_groups: g['lr'] = float(a.lr * min(1, (i + 1) / 200) * (.05 + .95 * .5 * (1 + np.cos(np.pi * min(1, i / a.local)))))
            r, ix = s.src[rng.choice(len(s.src), p=s.p)]; b_ = np.array(r[np.sort(rng.choice(ix, min(bs, len(ix)), replace=False))]); pol = 'opt' in b_.dtype.names
            q = batch(T, b_, tuple(rng.integers(0, 2, 4)))
            if TE is not None:
                with torch.no_grad(), torch.autocast('cpu', dtype=torch.bfloat16): t = TE(q, False)[0].float()
                q['value'] = (1 - a.tw) * q['value'] + a.tw * torch.sigmoid((t[:, 0] - t[:, 1]) / 2)
            with torch.autocast('cpu', dtype=torch.bfloat16): lv, lp, w, la, _, _ = losses(net, q, 1.0, pol)
            loss = lv.mean() + .1 * la.mean() + (lp.sum() / w.sum().clamp(min=1) if pol else 0); opt.zero_grad(); loss.backward()
            for p in P:
                if p.grad is None: p.grad = torch.zeros_like(p)
            if a.procs == CORES:
                # the kind of record must be the same for all four, or a policy step is averaged with none: harmless, as in train.py
                g = torch.cat([p.grad.view(-1) for p in P]); dist.all_reduce(g); g /= CORES; j = 0
                for p in P: p.grad.copy_(g[j:j + p.numel()].view_as(p)); j += p.numel()
            torch.nn.utils.clip_grad_norm_(P, 1.0); opt.step(); v += lv.mean().item() / a.every
        torch.save(opt.state_dict(), s.f + f'.{rnd + 1}.tmp'); os.replace(s.f + f'.{rnd + 1}.tmp', s.f + f'.{rnd + 1}')
        if rnd > 1 and os.path.exists(s.f + f'.{rnd - 1}'): os.remove(s.f + f'.{rnd - 1}')
        return v
parts = [Part(k) for k in work]; R = -(-a.local // a.every); name = os.path.basename(a.out); G, M = flat(), None; at = 0
st = f'{X}/{name}.state.npz'
if os.path.exists(st): z = np.load(st); at, G, M = int(z['at']), z['G'], z['M']; say('goes on after exchange', at)
say(f'{a.parts} parts, {a.local} steps each, {R} exchanges, {len(G)} weights; part {work[0]}: {parts[0].n} positions')
for rnd in range(at, R):
    t0 = time.time()
    for s in parts:
        put(G); v = s.steps(rnd)
        if a.procs == 1 or a.rank == 0: d = (flat() - G).astype(np.float16); f = f'{X}/{name}.{rnd}.{s.k}'; np.save(f + '.tmp.npy', d); os.replace(f + '.tmp.npy', f + '.npy')
    dist.barrier(); t1 = time.time()
    if a.rank == 0 and a.hub:
        for c in ('send', 'wait'): subprocess.run(f'{a.hub} {c} {name} {rnd}', shell=True, check=True)
    dist.barrier(); got = sorted(glob.glob(f'{X}/{name}.{rnd}.[0-9]*.npy')); got = [f for f in got if not f.endswith('.tmp.npy')]; assert len(got) >= (a.need or a.parts), got
    D = np.mean([np.load(f).astype(np.float32) for f in got], 0)
    if rnd + 1 == R or a.parts == 1: G = G + D      # one part alone: ordinary training, with a stop every H steps
    else: m = a.omom * (1 - rnd / R * a.fade); M = D if M is None else m * M + D; G = G + a.olr * (D + m * M)      # --fade 1: the momentum goes down to nothing over the run (toy_momentum.py)
    h = [None] * CORES; dist.all_gather_object(h, float(np.abs(G).sum())); assert len(set(h)) == 1, 'the four processes hold different networks'
    if a.rank == 0: np.savez(st + '.tmp.npz', at=rnd + 1, G=G, M=D if M is None else M); os.replace(st + '.tmp.npz', st)
    say(f'exchange {rnd + 1} of {R}: {len(got)} parts, {t1 - t0:.0f} s of steps, {time.time() - t1:.0f} s of travel; loss of the last part {v:.4f}, size of the change {np.linalg.norm(D):.3f}')
    dist.barrier()
if a.rank == 0: put(G); net.save(a.out + '.bin'); torch.save(net.state_dict(), a.out + '.pt'); say('done', a.out)
