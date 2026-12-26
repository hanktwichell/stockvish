#!/usr/bin/env python3
"""train_pg.py OUTDIR EYE ROUNDS [--init NET.bin] [--games 3000] ...: learning from results by self-play of the bare network (PPO with an entropy bonus).
Each round: `pg play` with the present network (EYE info: what a player can know; open: everything), then a few passes over those decisions.
Two runs that differ only in EYE are the twins of the phase-1 test. Both get the same number of games and passes."""
import argparse, os, struct, subprocess, sys, time
import numpy as np, torch
import torch.nn.functional as Fn
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(here, 'w/mg/metagross/train'))
from model import Net, tables, F, G, OF, MAXO

ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('eye'); ap.add_argument('rounds', type=int)
ap.add_argument('--init', default=os.path.join(here, 'w/mg/metagross/nets/metagross.bin')); ap.add_argument('--teams', required=True); ap.add_argument('--pg', required=True)
ap.add_argument('--games', type=int, default=3000); ap.add_argument('--epochs', type=int, default=2); ap.add_argument('--mb', type=int, default=2048); ap.add_argument('--lr', type=float, default=3e-4)
ap.add_argument('--ent', type=float, default=0.02); ap.add_argument('--ent1', type=float, default=0.005); ap.add_argument('--clip', type=float, default=0.2); ap.add_argument('--lam', type=float, default=0.95)
ap.add_argument('--threads', type=int, default=2); ap.add_argument('--seed', type=int, default=1); ap.add_argument('--save', type=int, default=10)
a = ap.parse_args()
torch.manual_seed(a.seed); torch.set_num_threads(a.threads); rng = np.random.default_rng(a.seed); os.makedirs(a.out, exist_ok=True)
REC = np.dtype([('x', '<f2', (8, F)), ('g', '<f2', (G,)), ('ids', '<u2', (8, 7)), ('nopt', 'u1', (2,)), ('omv', '<u2', (2, MAXO)), ('otgt', 'u1', (2, MAXO)), ('of', '<f2', (2, MAXO, OF)),
                ('ok', 'u1', (MAXO * MAXO // 8,)), ('a', 'u1', (2,)), ('lp', '<f4'), ('v', '<f4'), ('adv', '<f4'), ('ret', '<f4')])


def load_bin(net, path):
    raw = open(path, 'rb').read(); at = 8; n = struct.unpack('<I', raw[4:8])[0]; sd = {}
    for _ in range(n):
        l = struct.unpack_from('<I', raw, at)[0]; at += 4; k = raw[at:at + l].decode(); at += l
        nd = struct.unpack_from('<I', raw, at)[0]; at += 4; dims = struct.unpack_from(f'<{nd}I', raw, at); at += 4 * nd
        c = int(np.prod(dims)); sd[k] = torch.tensor(np.frombuffer(raw, '<f4', c, at).reshape(dims).copy()); at += 4 * c
    net.load_state_dict(sd)


def forward(s, x, g, ids, nopt, omv, otgt, of):
    """`Net.forward` with the options of the viewer's two slots only, padding skipped: value logit, option scores (B, 2, MAXO)."""
    amp = torch.autocast('cpu', dtype=torch.bfloat16)
    real = torch.ones(s.mf.shape[0], 1); real[0] = 0
    mt, pt = s.emb_move.weight + real * s.move_static(s.mf), s.pol_move.weight + real * s.pol_static(s.mf)
    B = x.shape[0]
    h = s.inp(x) + s.emb_species(ids[..., 0]) + s.emb_ability(ids[..., 1]) + s.emb_item(ids[..., 2]) + Fn.embedding_bag(ids[..., 3:].reshape(B * 8, 4), mt, mode='sum').view(B, 8, -1) + s.pos
    h = torch.cat([h, s.gin(g).unsqueeze(1)], 1)
    with amp:
        for l in s.layers: h = l(h)
    h = s.lnf(h.float())
    vo = s.v2(torch.relu(s.v1(torch.cat([h[:, 8], h[:, 0:4].mean(1), h[:, 4:8].mean(1)], -1))))[:, 0]
    b, sl, o = (torch.arange(MAXO) < nopt.unsqueeze(-1)).nonzero(as_tuple=True)
    f = torch.cat([h[b, sl], h[b, otgt[b, sl, o]], Fn.embedding(omv[b, sl, o], pt), of[b, sl, o]], -1)
    with amp: q = torch.relu(s.p1(f))
    q = s.p2(q.float())[:, 0]
    return vo, torch.full((B, 2, MAXO), -1e9).index_put((b, sl, o), q)


net = Net(tables(os.path.join(here, 'w/mg/metagross/train/tables.bin'))); load_bin(net, a.init)
opt = torch.optim.Adam(net.parameters(), lr=a.lr, eps=1e-5)
cur, rec = f'{a.out}/cur.bin', f'{a.out}/play.rec'; net.save(cur)
log = open(f'{a.out}/log.txt', 'a'); t0 = time.time(); seen = 0
f32 = lambda q: torch.from_numpy(q.astype(np.float32)); i64 = lambda q: torch.from_numpy(q.astype(np.int64))
for it in range(1, a.rounds + 1):
    done = (it - 1) / a.rounds; lr = a.lr * (1 - 0.9 * done); ent_c = a.ent + (a.ent1 - a.ent) * done
    for q in opt.param_groups: q['lr'] = lr
    ts = time.time()
    say = subprocess.run([a.pg, 'play', cur, a.eye, a.teams, rec, str(a.games), str(a.threads), str(a.seed * 100000 + it), str(a.lam)], capture_output=True, text=True, check=True).stdout.strip()
    tp = time.time() - ts
    r = np.fromfile(rec, REC); r = r[np.isfinite(r['x']).all((1, 2))]; seen += len(r)
    ok = np.unpackbits(r['ok'], axis=1, bitorder='little').astype(bool)
    adv = r['adv']; adv = (adv - adv.mean()) / (adv.std() + 1e-6)
    st = np.zeros(6); k = 0; stop = False
    for ep in range(a.epochs):
        for ix in np.array_split(rng.permutation(len(r)), max(1, len(r) // a.mb)):
            b = r[np.sort(ix)]; sx = np.sort(ix)
            vo, lo = forward(net, f32(b['x']), f32(b['g']), i64(b['ids']), i64(b['nopt']), i64(b['omv']), i64(b['otgt']), f32(b['of']))
            j = (lo[:, 0].unsqueeze(2) + lo[:, 1].unsqueeze(1)).flatten(1).masked_fill(~torch.from_numpy(ok[sx]), -1e9)
            lp = torch.log_softmax(j, -1); pr = lp.exp()
            act = i64(b['a'][:, 0]) * MAXO + i64(b['a'][:, 1])
            new = lp.gather(1, act.unsqueeze(1)).squeeze(1); d = new - f32(b['lp']); ratio = d.exp(); A = torch.from_numpy(adv[sx])
            pl = -torch.min(ratio * A, ratio.clamp(1 - a.clip, 1 + a.clip) * A).mean()
            ent = -(pr * lp.clamp(min=-50)).sum(-1).mean()
            vl = Fn.binary_cross_entropy_with_logits(vo, f32(b['ret']).clamp(0, 1))
            loss = pl - ent_c * ent + vl
            opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 0.5); opt.step()
            kl = ((ratio - 1) - d).mean().item(); st += [pl.item(), ent.item(), vl.item(), kl, ((ratio - 1).abs() > a.clip).float().mean().item(), 1]; k += 1
        if kl > 0.04: break
    net.save(cur)
    if it % a.save == 0: net.save(f'{a.out}/n{it}.bin')
    s = st[:5] / st[5]
    print(f'{it} t {(time.time() - t0) / 60:.1f} min, decisions {seen}, play {tp:.0f} s, learn {time.time() - ts - tp:.0f} s | policy {s[0]:.4f} entropy {s[1]:.3f} value {s[2]:.4f} kl {s[3]:.4f} clipped {s[4]:.3f} | {say}', file=log, flush=True)
net.save(f'{a.out}/final.bin'); os.remove(rec)
