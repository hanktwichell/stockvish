"""One machine's part of training in parts that share nothing but their weights (DiLoCo, arXiv 2311.08105); made from ../swarm/apart.py, which did the two-helper test: same network, loss, batches, learning rate and outer step (Nesterov 0.7 / 0.9, the last exchange a plain average).
New here: one machine leads. The others send their change and take the common network the leader publishes, so all always hold the same one; a machine that comes late or starts again goes on from the newest.
part.py W OUT --init NET.bin --net big:64:2:2 --me K --parts N --src 'p1:1001:1025,p2:2001:2025' --local STEPS --every H --hub "COMMAND" [--need 7 --late 600 --late0 1800]      machine 1 leads; --parts 1 trains alone"""
import argparse, os, sys, time, glob, subprocess, datetime
import numpy as np, torch
ap = argparse.ArgumentParser(); ap.add_argument('w'); ap.add_argument('out')
for k, t, d in (('init', str, None), ('net', str, 'big:64:2:2'), ('parts', int, 8), ('me', int, 1), ('src', str, None), ('late', int, 600), ('late0', int, 1800), ('local', int, 1500), ('every', int, 250), ('hub', str, ''), ('lr', float, 1e-3), ('bs', int, 2048), ('olr', float, .7), ('omom', float, .9), ('fade', int, 0), ('watch', int, 3), ('seed', int, 0), ('rank', int, -1), ('port', int, 29531), ('need', int, 7)): ap.add_argument('--' + k, type=t, default=d)
a = ap.parse_args(); CORES = 4; sys.path[:0] = [a.w + '/sal/salamence/train', os.path.dirname(os.path.abspath(__file__)) + '/../swarm']; from model import Tables, make, batch, losses; from frombin import from_bin
if a.rank < 0:
    ps = [subprocess.Popen([sys.executable, *sys.argv, '--rank', str(r)], env={**os.environ, 'OMP_NUM_THREADS': '1'}) for r in range(CORES)]
    bad = False
    while any(p.poll() is None for p in ps):
        if any(p.poll() not in (None, 0) for p in ps): bad = True; [p.kill() for p in ps if p.poll() is None]
        time.sleep(1)
    sys.exit(int(bad or any(p.returncode for p in ps)))
import torch.distributed as dist
torch.set_num_threads(1); dist.init_process_group('gloo', timeout=datetime.timedelta(hours=24), init_method=f'tcp://127.0.0.1:{a.port}', rank=a.rank, world_size=CORES)
T = Tables(a.w + '/tables.json'); X = a.w + '/x'; os.makedirs(X, exist_ok=True); say = lambda *x, **k: a.rank == 0 and print(time.strftime('%H:%M:%S', time.gmtime()), *x, flush=True, **k)
net = make(T, a.net); from_bin(net, a.init); P = list(net.parameters()); flat = lambda: torch.cat([p.detach().reshape(-1) for p in P]).numpy().astype(np.float32)
def put(v):
    i = 0
    with torch.no_grad():
        for p in P: p.copy_(torch.from_numpy(v[i:i + p.numel()]).view_as(p)); i += p.numel()
bs = a.bs // CORES
class Part:
    def __init__(s, k):
        s.k, s.src = k, []
        for n, f, l in (x.split(':') for x in a.src.split(',')):
            for q in range(int(f), int(l) + 1):
                for e in ('.rec', '.rec.val'):
                    r = T.open(f'{a.w}/sp/{n}.{q}{e}'); g = np.array(r['group']); s.src.append((r, np.flatnonzero((g * np.uint32(2654435761) >> np.uint32(16)) % 20 != 0)))
        assert s.src, f'part {k} has no games'; n = np.array([len(r) for r, _ in s.src], float); s.p = n / n.sum(); s.n = sum(len(i) for _, i in s.src); s.f = f'{X}/{os.path.basename(a.out)}.opt.{k}.{a.rank}.pt'
    def steps(s, rnd):
        """H steps from the common network; the optimizer's own averages stay with the part"""
        opt = torch.optim.AdamW(P, lr=a.lr, weight_decay=1e-4, betas=(.9, .98)); start = rnd * a.every
        old = [q for q in range(rnd, 0, -1) if os.path.exists(s.f + f'.{q}')]      # after a jump the newest there is
        if old: opt.load_state_dict(torch.load(s.f + f'.{old[0]}'))
        rng = np.random.default_rng([a.seed, s.k, a.rank, rnd]); v = 0.0
        for i in range(start, min(start + a.every, a.local)):
            for g in opt.param_groups: g['lr'] = float(a.lr * min(1, (i + 1) / 200) * (.05 + .95 * .5 * (1 + np.cos(np.pi * min(1, i / a.local)))))
            r, ix = s.src[rng.choice(len(s.src), p=s.p)]; b_ = np.array(r[np.sort(rng.choice(ix, min(bs, len(ix)), replace=False))]); pol = 'opt' in b_.dtype.names
            with torch.autocast('cpu', dtype=torch.bfloat16): lv, lp, w, la, _, _ = losses(net, batch(T, b_, tuple(rng.integers(0, 2, 4))), 1.0, pol)
            loss = lv.mean() + .1 * la.mean() + (lp.sum() / w.sum().clamp(min=1) if pol else 0); opt.zero_grad(); loss.backward()
            for p in P:
                if p.grad is None: p.grad = torch.zeros_like(p)
            if True:
                # the kind of record must be the same for all four, or a policy step is averaged with none: harmless, as in train.py
                g = torch.cat([p.grad.view(-1) for p in P]); dist.all_reduce(g); g /= CORES; j = 0
                for p in P: p.grad.copy_(g[j:j + p.numel()].view_as(p)); j += p.numel()
            torch.nn.utils.clip_grad_norm_(P, 1.0); opt.step(); v += lv.mean().item() / a.every
        torch.save(opt.state_dict(), s.f + f'.{rnd + 1}.tmp'); os.replace(s.f + f'.{rnd + 1}.tmp', s.f + f'.{rnd + 1}')
        if rnd > 1 and os.path.exists(s.f + f'.{rnd - 1}'): os.remove(s.f + f'.{rnd - 1}')
        return v
s = Part(a.me); R = -(-a.local // a.every); name = os.path.basename(a.out); G, M = flat(), None; at = 0
st = f'{X}/{name}.state.npz'; G0 = G; os.makedirs(X + '/pub', exist_ok=True); sp = f'{X}/pub/{name}.state.npz'
if os.path.exists(st): z = np.load(st); at, G, M = int(z['at']), z['G'], z['M'] if 'M' in z else None; say('goes on after exchange', at)
say(f'{a.parts} parts, {a.local} steps each, {R} exchanges, {len(G)} weights; part {a.me}: {s.n} positions')
hub = lambda c: subprocess.run(f'{a.hub} {c}', shell=True, check=True, stdout=subprocess.PIPE, text=True).stdout      # its errors go to our log
def load():
    z = np.load(st); return int(z['at']), z['G'], z['M'] if 'M' in z else None      # only the leader has M; one that lost its folder starts without
def save(at, G, M): np.savez(st + '.tmp.npz', at=at, G=G, M=M); os.replace(st + '.tmp.npz', st)
def publish(at, G): np.savez(sp + '.tmp.npz', at=at, G=G); os.replace(sp + '.tmp.npz', sp); hub(f'pub {sp} {at}') if at < R else hub(f'put {sp}')      # without M: the others don't need it
# the held-out games (one in 20, no network learns from them): loss of who won, each process on its quarter, always the same positions. After every exchange; --watch times (3) worse in a row on the leader, all in the second half (before that it may rise, as the learning rate starts high again), or more than 0.01 above the start at any time, stops the training, for a person to look at. Networks are judged by games
def held(n):
    n.eval(); rng = np.random.default_rng(a.rank); s_ = np.zeros(2)
    with torch.no_grad():
        for r, _ in s.src[a.rank::CORES]:
            g = np.array(r['group']); ix = np.flatnonzero((g * np.uint32(2654435761) >> np.uint32(16)) % 20 == 0)
            if len(ix): l = losses(n, batch(T, np.array(r[np.sort(rng.choice(ix, min(2048, len(ix)), replace=False))])), 1.0, False)[0]; s_ += l.sum().item(), len(l)
    return s_
def score(g):
    put(g); z = torch.tensor(held(net)); dist.all_reduce(z); net.train(); return (z[0] / z[1]).item()
L0 = score(G0); H = [score(G)] if at else [L0]; say(f'held-out loss at the start {L0:.5f}, now {H[0]:.5f}')
if a.rank == 0 and a.me == 1 and a.parts > 1 and at: publish(at, G)      # stopped between saving and publishing: the others wait for this
missed = False
while at < R:
    t0 = time.time(); rnd = at; put(G); v = s.steps(rnd); t1 = time.time(); note = ''
    if a.rank == 0:
        f = f'{X}/{name}.{rnd}.{a.me}.npy'; np.save(f, (flat() - G).astype(np.float16)); alone = a.parts == 1
        if a.me != 1: hub(f'send {f}')
        if a.me == 1:
            if not alone: note = hub(f'collect {name} {rnd} {a.parts - 1} {min(a.need, a.parts) - 1} {(20 if missed else a.late) if rnd else a.late0}').strip()      # who missed the last round isn't waited for a second time
            got = sorted(glob.glob(f'{X}/{name}.{rnd}.[0-9]*.npy')); missed = len(got) < a.parts; D = np.stack([np.load(q).astype(np.float32) for q in got]); assert np.isfinite(D).all(), 'a change is not a number'; size = np.linalg.norm(D, axis=1); D = D.mean(0)
            if rnd + 1 == R or alone: G = G + D; M = D if M is None else M
            else: m = a.omom * (1 - rnd / R * a.fade); M = D if M is None else m * M + D; G = G + a.olr * (D + m * M)      # --fade 1: the momentum goes down to nothing over the run (../swarm/toy_momentum.py)
            save(rnd + 1, G, M); note += f' {len(got)} parts, sizes ' + ' '.join(f'{x:.2f}' for x in size) + f', of the mean {np.linalg.norm(D):.2f};'
            if not alone: publish(rnd + 1, G)
        else: hub(f'pull {name} {rnd + 1} {st}')
        for q in glob.glob(f'{X}/{name}.{rnd - 1}.*.npy'): os.remove(q)
    dist.barrier(); at, G, M = load(); h = [None] * CORES; dist.all_gather_object(h, float(np.abs(G).sum())); assert len(set(h)) == 1, 'the four processes hold different networks'
    say(f'exchange {rnd + 1} of {R}, now at {at}: {note} {t1 - t0:.0f} s of steps, {time.time() - t1:.0f} s of travel; loss {v:.4f}', end='; ' if a.rank == 0 else '')
    H.append(score(G)); a.rank == 0 and print(f'held-out {H[-1]:.5f}', flush=True)
    if a.watch and a.me == 1 and at < R and (H[-1] > L0 + .01 or at - a.watch >= R / 2 and len(H) > a.watch and all(H[-i] > H[-i - 1] for i in range(1, a.watch + 1))):
        if a.rank == 0: open(f'{X}/{name}.stop', 'w').write(f'held-out loss too high or worse {a.watch} exchanges running; start {L0:.5f}, then: ' + ' '.join(f'{x:.5f}' for x in H))
        dist.barrier(); sys.exit(1)
put(G)
if a.rank == 0: net.save(a.out + '.tmp'); os.replace(a.out + '.tmp', a.out + '.bin')
new = held(net); from_bin(net, a.init); old = held(net); z = torch.tensor([*new, *old]); dist.all_reduce(z); say(f'held-out loss of who won: {z[2] / z[3]:.5f} before, {z[0] / z[1]:.5f} after, {int(z[1])} positions; done {a.out}')
