"""The network with pair facts (v0.5's candidate): ten tokens (either side's four Pokémon and one for how the field stands for that side). What
two opposing Pokémon can do to each other (who moves first, best damage, knock-out, both ways) goes straight into the attention between them, a
learned weight a head, instead of being left to be worked out from place numbers. Both points of view in one pass; the value of one side is exactly
the other's turned round. Reads the same records as `model.py`."""
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as Fn
from model import F, G, OF, MF, MAXO, Net, batch
E = 7                                                       # facts of a pair


def ko(r):
    """Chance that a hit of middle size r (share of the HP left) knocks out, over the damage roll."""
    return ((1 - 0.925 / r.clamp(min=1e-3)) / 0.15).clamp(0, 1)


class Pairs(nn.Module):
    def __init__(s, tab, d=128, layers=3, vh=128, ph=128, pe=32, st=192):
        super().__init__()
        nsp, nab, nit, nmv, mf = tab; s.d, s.L, s.H = d, layers, d // 16
        s.register_buffer('mf', mf, persistent=False)
        s.emb_species, s.emb_ability, s.emb_item, s.emb_move = (nn.Embedding(n + 1, w, padding_idx=0) for n, w in ((nsp, 48), (nab, 24), (nit, 24), (nmv, 48)))
        s.move_static = nn.Linear(MF, 48); s.st1, s.st2 = nn.Linear(48 + 24 + 24 + 48 + 32, st), nn.Linear(st, d)
        s.inp, s.gin = nn.Linear(F, d, bias=False), nn.Linear(G, d)
        s.rel, s.edge = nn.Parameter(torch.zeros(layers, s.H, 7)), nn.Linear(E, layers * s.H, bias=False)
        s.ln1, s.ln2, s.lnf = nn.ModuleList(nn.LayerNorm(d) for _ in range(layers)), nn.ModuleList(nn.LayerNorm(d) for _ in range(layers)), nn.LayerNorm(d)
        s.qkv, s.o = nn.ModuleList(nn.Linear(d, 3 * d) for _ in range(layers)), nn.ModuleList(nn.Linear(d, d) for _ in range(layers))
        s.ff1, s.ff2 = nn.ModuleList(nn.Linear(d, 2 * d) for _ in range(layers)), nn.ModuleList(nn.Linear(2 * d, d) for _ in range(layers))
        s.v1, s.v2, s.aux = nn.Linear(4 * d, vh), nn.Linear(vh, 1, bias=False), nn.Linear(4 * d, 3)
        s.pol_move, s.pol_static = nn.Embedding(nmv + 1, pe, padding_idx=0), nn.Linear(MF, pe)
        s.p1, s.p2 = nn.Linear(4 * d + pe + OF, ph), nn.Linear(ph, 1)      # slot, target if own, target if foe, own field, move, facts
        for e in (s.emb_species, s.emb_ability, s.emb_item, s.emb_move, s.pol_move):
            nn.init.normal_(e.weight, std=0.1)
            with torch.no_grad(): e.weight[0].zero_()
        nn.init.zeros_(s.edge.weight)
        for m in [*s.o, *s.ff2]: nn.init.normal_(m.weight, std=0.02 / (2 * layers) ** .5); nn.init.zeros_(m.bias)
        k = torch.zeros(10, 10, dtype=torch.long)
        for i in range(10):
            for j in range(10):
                same = i // 5 == j // 5; fi, fj = i % 5 == 4, j % 5 == 4
                k[i, j] = 6 if i == j else (0 if same else 1) if not fi and not fj else (2 if same else 3) if not fi else (4 if same else 5)
        s.register_buffer('kind', k, persistent=False)

    def moves(s, emb, static, i): return emb(i) + (i > 0).unsqueeze(-1) * static(s.mf[i])

    def trunk(s, x, g, ids):
        B = len(x); on = ids[..., 0] > 0
        c = torch.cat([s.emb_species(ids[..., 0]), s.emb_ability(ids[..., 1]), s.emb_item(ids[..., 2]), s.moves(s.emb_move, s.move_static, ids[..., 3:]).sum(-2), x[..., :24], x[..., 56:64]], -1)
        h = (s.st2(torch.relu(s.st1(c))) + s.inp(x)) * on[..., None]
        go = torch.cat([g[:, :16], g[:, 28:], g[:, 16:28]], 1); f = s.gin(torch.stack([g, go], 1))
        h = torch.cat([h[:, :4], f[:, :1], h[:, 4:], f[:, 1:]], 1)
        r = x[..., 64:84].view(B, 8, 5, 4)                                                      # first, best, knocks out, best back, knocked out: against each foe
        e = s.edge(torch.cat([r, ko(2 * r[:, :, 1:2]), ko(2 * r[:, :, 3:4])], 2).transpose(2, 3)).view(B, 8, 4, s.L, s.H).permute(3, 0, 4, 1, 2)     # L, B, H, 8, 4
        live = torch.cat([on[:, :4], torch.ones_like(on[:, :1]), on[:, 4:], torch.ones_like(on[:, :1])], 1)
        for l in range(s.L):
            b = s.rel[l][:, s.kind][None].expand(B, -1, -1, -1)
            b = torch.cat([torch.cat([b[:, :, :4, :5], b[:, :, :4, 5:9] + e[l][:, :, :4], b[:, :, :4, 9:]], 3), b[:, :, 4:5], torch.cat([b[:, :, 5:9, :4] + e[l][:, :, 4:], b[:, :, 5:9, 4:]], 3), b[:, :, 9:]], 2)
            q, k, v = s.qkv[l](s.ln1[l](h)).view(B, 10, 3, s.H, 16).permute(2, 0, 3, 1, 4)
            a = torch.softmax((q @ k.transpose(-1, -2)).float() * 0.25 + b.masked_fill(~live[:, None, None], -1e9), -1).to(v.dtype)
            h = h + s.o[l]((a @ v).transpose(1, 2).reshape(B, 10, s.d)).float()
            h = h + s.ff2[l](torch.relu(s.ff1[l](s.ln2[l](h)))).float()
        return s.lnf(h) * live[..., None]

    @torch.autocast('cpu', enabled=False)                                                   # whole precision: rounded scores of the options ran away in training
    def heads(s, h):
        h = h.float(); z = torch.stack([torch.cat([h[:, 5 * i + 4], h[:, 5 * i:5 * i + 4].sum(1) * 0.5], -1) for i in (0, 1)], 1)
        w = torch.cat([z, z.flip(1)], -1); v = s.v2(torch.relu(s.v1(w)))[..., 0].float()
        return torch.cat([(v[:, :1] - v[:, 1:]) * 0.5, s.aux(w[:, 0]).float()], 1)

    def value(s, x, g, ids): return s.heads(s.trunk(x, g, ids.long()))

    def forward(s, x, g, ids, omv, otgt, of):
        h = s.trunk(x, g, ids.long()).float()
        with torch.autocast('cpu', enabled=False): return s.heads(h), s.choices(h, omv, otgt, of)

    def choices(s, h, omv, otgt, of):
        B = len(h); D = s.d
        z = torch.cat([h[:, :4], h[:, 5:9], h.new_zeros(B, 1, D)], 1); own = torch.tensor([0, 1, 4, 5])
        t = torch.gather(z[:, None].expand(B, 4, 9, D), 2, otgt.long()[..., None].expand(B, 4, MAXO, D))
        mine = ((otgt < 4) == (torch.arange(4)[None, :, None] < 2))[..., None]
        fld = torch.stack([h[:, 4], h[:, 4], h[:, 9], h[:, 9]], 1)
        return s.p2(torch.relu(s.p1(torch.cat([z[:, own, None].expand(B, 4, MAXO, D), t * mine, t * ~mine, fld[:, :, None].expand(B, 4, MAXO, D), s.moves(s.pol_move, s.pol_static, omv.long()), of], -1))))[..., 0]
    save = Net.save


def make(tab, kind, d, layers): return Pairs(tab, d, layers) if kind == 'pairs' else Net(tab, d=d, heads=d // 16, ff=2 * d, layers=layers)
