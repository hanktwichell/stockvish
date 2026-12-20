#!/usr/bin/env python3
"""The human team preview model: which four a player brings and which two lead, given both teams (preview_data.py's
rows). Each of a side's 90 choices (2 leads of 6, then 2 of the other 4) is scored and softmaxed:

  h_i     = tanh(A [e(species_i), g(item_i), mean_o f(opp species_o), mean_j e(species_j)] + a)   per own Pokémon
  score   = sum_leads (wl . h_i + bl[s_i]) + sum_back (wb . h_i + bb[s_i])
            + h_i' P h_j  (the lead pair) + sum over the four's six pairs h_i' R h_j

with e, f, g embeddings by base species and item. Train/test split by matchup (both teams), so the games of one
best-of-three fall on one side. Reports held-out log loss against the per-species rates (`preview` in the policy).

    fit_preview.py OUT.json DATA.jsonl [...] [--dim 16] [--epochs 8] [--test-frac 0.1]
"""
import hashlib
import itertools
import json
import sys

import numpy as np
import torch
import torch.nn as nn

LEADS = list(itertools.combinations(range(6), 2))
OPTIONS = []  # (lead pair, back pair)
for l in LEADS:
    rest = [i for i in range(6) if i not in l]
    for b in itertools.combinations(rest, 2):
        OPTIONS.append((l, b))
NO = len(OPTIONS)  # 90


def option_tensors():
    lead = torch.zeros(NO, 6)
    back = torch.zeros(NO, 6)
    for k, (l, b) in enumerate(OPTIONS):
        lead[k, list(l)] = 1
        back[k, list(b)] = 1
    lp = torch.tensor([l for l, _ in OPTIONS])  # NO, 2
    brought = [list(l) + list(b) for l, b in OPTIONS]
    pairs = torch.tensor([[list(p) for p in itertools.combinations(x, 2)] for x in brought])  # NO, 6, 2
    return lead, back, lp, pairs


class Model(nn.Module):
    def __init__(self, nsp, nit, d):
        super().__init__()
        self.e = nn.Embedding(nsp, d)
        self.f = nn.Embedding(nsp, d)
        self.g = nn.Embedding(nit, d)
        self.A = nn.Linear(4 * d, d)
        self.wl = nn.Linear(d, 1, bias=False)
        self.wb = nn.Linear(d, 1, bias=False)
        self.bl = nn.Embedding(nsp, 1)
        self.bb = nn.Embedding(nsp, 1)
        self.P = nn.Parameter(torch.zeros(d, d))
        self.R = nn.Parameter(torch.zeros(d, d))
        for m in (self.e, self.f, self.g):
            nn.init.normal_(m.weight, std=0.1)
        nn.init.zeros_(self.bl.weight)
        nn.init.zeros_(self.bb.weight)
        self.lead, self.back, self.lp, self.pairs = option_tensors()

    def scores(self, own, items, opp):
        e = self.e(own)  # B,6,d
        c = self.f(opp).mean(1, keepdim=True).expand_as(e)
        t = e.mean(1, keepdim=True).expand_as(e)
        h = torch.tanh(self.A(torch.cat([e, self.g(items), c, t], -1)))  # B,6,d
        ul = self.wl(h).squeeze(-1) + self.bl(own).squeeze(-1)  # B,6
        ub = self.wb(h).squeeze(-1) + self.bb(own).squeeze(-1)
        s = ul @ self.lead.T + ub @ self.back.T  # B,NO
        Ph = h @ self.P  # B,6,d
        PP = (Ph.unsqueeze(2) * h.unsqueeze(1)).sum(-1)  # B,6,6: h_i P h_j
        PP = 0.5 * (PP + PP.transpose(1, 2))
        Rh = h @ self.R
        RR = (Rh.unsqueeze(2) * h.unsqueeze(1)).sum(-1)
        RR = 0.5 * (RR + RR.transpose(1, 2))
        s = s + PP[:, self.lp[:, 0], self.lp[:, 1]]
        s = s + RR[:, self.pairs[..., 0], self.pairs[..., 1]].sum(-1)
        return s


def target(row):
    l, b = tuple(row['lead']), tuple(row['back'])
    return OPTIONS.index((l, b))


def split_key(row):
    k = '|'.join(sorted(['.'.join(sorted(row['own'])), '.'.join(sorted(row['opp']))]))
    return int(hashlib.md5(k.encode()).hexdigest()[:8], 16) / 0xFFFFFFFF


def rates_ll(rows, policy):
    pv = policy.get('preview', {})
    tot = 0.0
    for r in rows:
        rr = [pv.get(s, [np.log(1 / 3)] * 3) for s in r['own']]
        sc = []
        for l, b in OPTIONS:
            sc.append(sum(rr[i][0] if i in l else rr[i][1] if i in b else rr[i][2] for i in range(6)))
        sc = np.array(sc)
        m = sc.max()
        lse = m + np.log(np.exp(sc - m).sum())
        tot += lse - sc[target(r)]
    return tot / len(rows)


def main():
    a = sys.argv[1:]
    out = a[0]
    opts = {'dim': 16, 'epochs': 8, 'test-frac': 0.1, 'lr': 3e-3, 'wd': 1e-5, 'decay': 0.7, 'unk': 0.05}
    files = []
    i = 1
    while i < len(a):
        if a[i].startswith('--'):
            opts[a[i][2:]] = type(opts[a[i][2:]])(a[i + 1])
            i += 2
        else:
            files.append(a[i])
            i += 1
    rows = [json.loads(l) for f in files for l in open(f)]
    tr = [r for r in rows if split_key(r) >= opts['test-frac']]
    te = [r for r in rows if split_key(r) < opts['test-frac']]
    sp = {}
    it = {'': 0}
    for r in tr:
        for s in r['own'] + r['opp']:
            sp.setdefault(s, len(sp) + 1)  # 0: unknown
        for x in r['items']:
            it.setdefault(x, len(it))
    def enc(rs):
        own = torch.tensor([[sp.get(s, 0) for s in r['own']] for r in rs])
        items = torch.tensor([[it.get(x, 0) for x in r['items']] for r in rs])
        opp = torch.tensor([[sp.get(s, 0) for s in r['opp']] for r in rs])
        y = torch.tensor([target(r) for r in rs])
        return own, items, opp, y
    Xtr, Xte = enc(tr), enc(te)
    print(f'{len(tr)} train, {len(te)} test, {len(sp)} species, {len(it)} items', file=sys.stderr)
    pol = json.load(open('data/human_policy.json'))
    print(f'uniform {np.log(NO):.4f}; per-species rates (policy file) test {rates_ll(te, pol):.4f}', file=sys.stderr)
    torch.manual_seed(1)
    m = Model(len(sp) + 1, len(it), opts['dim'])
    opt = torch.optim.Adam(m.parameters(), lr=opts['lr'], weight_decay=opts['wd'])
    ce = nn.CrossEntropyLoss()
    best = (9.0, None)
    for ep in range(opts['epochs']):
        perm = torch.randperm(len(tr))
        m.train()
        tot = 0.0
        for k in range(0, len(perm), 256):
            idx = perm[k:k + 256]
            # a few species and items read as unknown, so the unknown entry learns the average (newer species)
            own, items, opp = (x[idx].clone() for x in Xtr[:3])
            for x in (own, items, opp):
                x[torch.rand(x.shape) < opts['unk']] = 0
            loss = ce(m.scores(own, items, opp), Xtr[3][idx])
            opt.zero_grad()
            loss.backward()
            opt.step()
            tot += loss.item() * len(idx)
        m.eval()
        with torch.no_grad():
            tl = ce(m.scores(*Xte[:3]), Xte[3]).item()
        print(f'epoch {ep}: train {tot / len(tr):.4f} test {tl:.4f}', file=sys.stderr)
        if tl < best[0]:
            best = (tl, {k: v.detach().clone() for k, v in m.state_dict().items()})
        for g in opt.param_groups:
            g['lr'] *= opts['decay']
    m.load_state_dict(best[1])
    r = lambda t: [float('%.6g' % x) for x in t.flatten().tolist()]
    names = sorted(sp, key=sp.get)
    inames = sorted(it, key=it.get)
    w = {
        'dim': opts['dim'], 'test_logloss': best[0],
        'species': {s: {'e': r(m.e.weight[sp[s]]), 'f': r(m.f.weight[sp[s]]),
                        'bl': float(m.bl.weight[sp[s], 0]), 'bb': float(m.bb.weight[sp[s], 0])} for s in names},
        'unknown': {'e': r(m.e.weight[0]), 'f': r(m.f.weight[0]), 'bl': float(m.bl.weight[0, 0]),
                    'bb': float(m.bb.weight[0, 0])},
        'items': {x: r(m.g.weight[it[x]]) for x in inames},
        'A': [r(row) for row in m.A.weight.detach()], 'a': r(m.A.bias.detach()),
        'wl': r(m.wl.weight.detach()), 'wb': r(m.wb.weight.detach()),
        'P': [r(row) for row in m.P.detach()], 'R': [r(row) for row in m.R.detach()],
    }
    json.dump(w, open(out, 'w'))
    print(json.dumps({'test_logloss': best[0]}))


if __name__ == '__main__':
    main()
