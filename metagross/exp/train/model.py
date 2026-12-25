"""A copy of train/model.py for the experiment with richer options (exp/src/feat.rs): OF is 40 instead of 16, nothing else differs.
The network of exp/src/net.rs in PyTorch, the record format of exp/src/rec.rs, and the weight file both sides read."""
import struct
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as Fn

F, G, OF, MF, MAXO = 96, 40, 40, 64, 28
OF0 = 16   # the options' facts that the main network has too
REC = np.dtype([('x', '<f2', (8, F)), ('g', '<f2', (G,)), ('ids', '<u2', (8, 7)), ('nopt', 'u1', (4,)), ('omv', '<u2', (4, MAXO)), ('otgt', 'u1', (4, MAXO)),
                ('of', '<f2', (4, MAXO, OF)), ('op', '<f2', (4, MAXO)), ('z', '<f4'), ('v', '<f4'), ('aux', '<f4', (3,)), ('turn', 'u1'), ('pol', 'u1', (2,)), ('pad', 'u1')])
assert REC.itemsize == 5900 + 4 * MAXO * (OF - OF0) * 2


def tables(path):
    """Vocabulary sizes and the moves' fixed facts, written by `bin/tables`."""
    raw = open(path, 'rb').read()
    nsp, nab, nit, nmv, mf = struct.unpack('<5I', raw[:20])
    assert mf == MF
    t = np.frombuffer(raw[20:], dtype='<f4').reshape(nmv, MF)
    return nsp, nab, nit, nmv, torch.tensor(np.concatenate([np.zeros((1, MF), np.float32), t]))


class Layer(nn.Module):
    def __init__(s, d, heads, ff):
        super().__init__()
        s.ln1, s.qkv, s.o, s.ln2, s.ff1, s.ff2, s.heads = nn.LayerNorm(d), nn.Linear(d, 3 * d), nn.Linear(d, d), nn.LayerNorm(d), nn.Linear(d, ff), nn.Linear(ff, d), heads

    def forward(s, h):
        B, T, D = h.shape
        q, k, v = s.qkv(s.ln1(h)).view(B, T, 3, s.heads, D // s.heads).permute(2, 0, 3, 1, 4)
        a = torch.softmax(q @ k.transpose(-1, -2) / (D // s.heads) ** 0.5, -1)
        h = h + s.o((a @ v).transpose(1, 2).reshape(B, T, D))
        return h + s.ff2(torch.relu(s.ff1(s.ln2(h))))


class Net(nn.Module):
    def __init__(s, tab, d=64, heads=4, layers=3, ff=128, pe=32, ph=128, vh=64):
        super().__init__()
        nsp, nab, nit, nmv, mf = tab
        s.register_buffer('mf', mf, persistent=False)
        s.emb_species, s.emb_ability, s.emb_item, s.emb_move = (nn.Embedding(n + 1, d, padding_idx=0) for n in (nsp, nab, nit, nmv))
        s.move_static, s.inp, s.gin = nn.Linear(MF, d), nn.Linear(F, d), nn.Linear(G, d)
        s.pos = nn.Parameter(torch.zeros(8, d))
        s.layers = nn.ModuleList(Layer(d, heads, ff) for _ in range(layers))
        s.lnf = nn.LayerNorm(d)
        s.v1, s.v2 = nn.Linear(3 * d, vh), nn.Linear(vh, 4)
        s.pol_move, s.pol_static = nn.Embedding(nmv + 1, pe, padding_idx=0), nn.Linear(MF, pe)
        s.p1, s.p2 = nn.Linear(2 * d + pe + OF, ph), nn.Linear(ph, 1)
        for e in (s.emb_species, s.emb_ability, s.emb_item, s.emb_move, s.pol_move):
            nn.init.normal_(e.weight, std=0.05)
            with torch.no_grad(): e.weight[0].zero_()

    def moves(s, emb, static, i):
        return emb(i) + (i > 0).unsqueeze(-1) * static(s.mf[i])

    def forward(s, x, g, ids, omv, otgt, of):
        """Returns the value logit and three side guesses (B, 4) and the options' scores (B, 4, MAXO)."""
        ids = ids.long()
        h = s.inp(x) + s.emb_species(ids[..., 0]) + s.emb_ability(ids[..., 1]) + s.emb_item(ids[..., 2]) + s.moves(s.emb_move, s.move_static, ids[..., 3:]).sum(-2) + s.pos
        h = torch.cat([h, s.gin(g).unsqueeze(1)], 1)
        for l in s.layers: h = l(h)
        h = s.lnf(h)
        vo = s.v2(torch.relu(s.v1(torch.cat([h[:, 8], h[:, 0:4].mean(1), h[:, 4:8].mean(1)], -1))))
        B, D = h.shape[0], h.shape[2]
        hs = h[:, [0, 1, 4, 5]].unsqueeze(2).expand(B, 4, MAXO, D)
        ht = torch.gather(h.unsqueeze(1).expand(B, 4, 9, D), 2, otgt.long().unsqueeze(-1).expand(B, 4, MAXO, D))
        em = s.moves(s.pol_move, s.pol_static, omv.long())
        lo = s.p2(torch.relu(s.p1(torch.cat([hs, ht, em, of], -1)))).squeeze(-1)
        return vo, lo

    def save(s, path):
        t = {k: v.detach().cpu().float().numpy() for k, v in s.state_dict().items()}
        with open(path, 'wb') as f:
            f.write(b'MGN1' + struct.pack('<I', len(t)))
            for k, v in t.items():
                n = k.encode()
                f.write(struct.pack('<I', len(n)) + n + struct.pack('<I', v.ndim) + struct.pack(f'<{v.ndim}I', *v.shape) + np.ascontiguousarray(v, '<f4').tobytes())


def batch(r, dev='cpu'):
    """A slice of records as float tensors."""
    t = lambda a, ty=torch.float32: torch.from_numpy(np.ascontiguousarray(a)).to(dev, ty)
    return dict(x=t(r['x'].astype(np.float32)), g=t(r['g'].astype(np.float32)), ids=t(r['ids'].astype(np.int64), torch.long), omv=t(r['omv'].astype(np.int64), torch.long),
                otgt=t(r['otgt'].astype(np.int64), torch.long), of=t(r['of'].astype(np.float32)), op=t(r['op'].astype(np.float32)), nopt=t(r['nopt'].astype(np.int64), torch.long),
                z=t(r['z']), v=t(r['v']), aux=t(r['aux']), turn=t(r['turn'].astype(np.int64), torch.long), pol=t(r['pol'].astype(np.float32)))


def losses(net, b, lam):
    """Value (against lam·result + (1-lam)·searched value), side guesses, and the options' cross-entropy per slot."""
    vo, lo = net(b['x'], b['g'], b['ids'], b['omv'], b['otgt'], b['of'])
    target = lam * b['z'] + (1 - lam) * b['v']
    lv = Fn.binary_cross_entropy_with_logits(vo[:, 0], target, reduction='none')
    la = ((vo[:, 1:] - b['aux']) ** 2).mean(1)
    mask = torch.arange(MAXO, device=lo.device)[None, None] < b['nopt'][..., None]
    lp = -(b['op'] * torch.log_softmax(lo.masked_fill(~mask, -1e9), -1)).sum(-1)          # (B, 4)
    on = b['pol'].repeat_interleave(2, 1) * (b['nopt'] > 1)                                 # slots 0,1 the viewer's, 2,3 the other side's
    lp = (lp * on).sum() / on.sum().clamp(min=1)
    return lv, la, lp, vo
