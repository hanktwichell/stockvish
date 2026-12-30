"""picks.py OUT.json [K WD EPOCHS]: from metagross/. What ladder opponents lead and bring, from ladder/games.json: a score for each of their 90 plans, from who
leads, who waits behind, who stands beside whom, and what each makes of our six. Learned on the likelihood of what was seen (unseen members summed over).
Prints mean log chance (all seen / leads) on `late` and `new`, split as split.py does it. OUT: species names and numbers only."""
import itertools, json, re, sys
import numpy as np, torch
out = sys.argv[1]; K, WD, EP = int(sys.argv[2]) if len(sys.argv) > 2 else 8, float(sys.argv[3]) if len(sys.argv) > 3 else 1e-3, int(sys.argv[4]) if len(sys.argv) > 4 else 12
torch.manual_seed(1); torch.set_num_threads(1)
sid = lambda s: re.sub(r'mega[xyz]?$', '', re.sub(r'[^a-z0-9]', '', s.lower()))
g = sorted(json.load(open('../ladder/games.json'))['games'], key=lambda x: x['date']); foes = {}
P = [(a, b, c, d) for a, b in itertools.combinations(range(6), 2) for c, d in itertools.combinations([x for x in range(6) if x not in (a, b)], 2)]
rows = []; bad = 0
for i, x in enumerate(g):
    f = foes.setdefault(x['opp'], len(foes))
    try: r = json.load(open(f'../ladder/games/{x["room"]}.json'))
    except OSError: bad += 1; continue
    us, them = [sid(s) for s in r['us']['preview'] or []], [sid(s) for s in r['them']['preview'] or []]
    if len(us) != 6 or len(them) != 6 or len(set(them)) != 6: bad += 1; continue
    try: L = {them.index(sid(s)) for s in r['them']['leads']}; B = {them.index(sid(s)) for s in r['them']['brought']}
    except ValueError: bad += 1; continue
    if len(L) != 2 or not L <= B or len(B) > 4: bad += 1; continue
    rows.append((i, f, us, them, [set(p[:2]) == L and B <= set(p) for p in P], [set(p[:2]) == L for p in P]))
cnt = {}
for r in rows:
    for s in r[2] + r[3]: cnt[s] = cnt.get(s, 0) + 1
V = {s: n + 1 for n, s in enumerate(sorted(s for s, c in cnt.items() if c >= 20))}; ix = lambda l: [V.get(s, 0) for s in l]
cut = g[int(len(g) * .9)]['date']; cuti = next(i for i, x in enumerate(g) if x['date'] >= cut)
split = {'train': [], 'late': [], 'new': []}
for r in rows: split['new' if r[1] % 8 == 3 else 'late' if r[0] >= cuti else 'train'].append(r)
T = {k: tuple(torch.tensor(np.array(z)) for z in ([ix(r[2]) for r in v], [ix(r[3]) for r in v], [r[4] for r in v], [r[5] for r in v], [r[1] for r in v])) for k, v in split.items()}
print({k: len(v) for k, v in split.items()}, 'left out', bad, 'species', len(V), flush=True)
I = torch.tensor(P)
class M(torch.nn.Module):
    def __init__(s):
        super().__init__(); n = len(V) + 1; e = lambda k, z=.05: torch.nn.Parameter(torch.randn(n, k) * z)
        s.l, s.b, s.lp, s.lb, s.lm, s.bm, s.o = e(1, 0), e(1, 0), e(K), e(K), e(K), e(K), e(K)
    def forward(s, us, th):
        o = s.o[us].mean(1)                                     # what our six are
        a = s.l[th][..., 0] + (s.lm[th] * o[:, None]).sum(-1); c = s.b[th][..., 0] + (s.bm[th] * o[:, None]).sum(-1)   # leading, waiting
        lp, lb = s.lp[th], s.lb[th]; pp = lp @ lp.transpose(1, 2); pb = lp @ lb.transpose(1, 2)
        A, B, C, D = I.T
        return a[:, A] + a[:, B] + c[:, C] + c[:, D] + pp[:, A, B] + pb[:, A, C] + pb[:, A, D] + pb[:, B, C] + pb[:, B, D]
m = M(); opt = torch.optim.AdamW(m.parameters(), lr=1e-2, weight_decay=WD)
cn = np.bincount(T['train'][4].numpy(), minlength=len(foes)); w = torch.tensor(1 / np.sqrt(cn[T['train'][4].numpy()]), dtype=torch.float32); w /= w.mean()   # the regulars count for less each time
def ll(k, j=2):
    with torch.no_grad(): q = torch.log_softmax(m(*T[k][:2]), -1); return q.masked_fill(~T[k][j], -1e9).logsumexp(-1).mean().item()
bl = lambda k, j: float(np.log(T[k][j].float().mean(-1)).mean()); print('blind', *(f'{k} {bl(k, 2):.3f} / {bl(k, 3):.3f}' for k in ('late', 'new')), flush=True)
best = -9
for ep in range(1, EP + 1):
    for j in torch.randperm(len(w)).split(256):
        q = torch.log_softmax(m(T['train'][0][j], T['train'][1][j]), -1).masked_fill(~T['train'][2][j], -1e9).logsumexp(-1)
        opt.zero_grad(); (-(q * w[j]).mean()).backward(); opt.step()
    s = ll('late') + ll('new'); keep = s > best
    if keep: best = s; json.dump({'k': K, 'species': V, **{n: [[round(x, 5) for x in r] for r in p.tolist()] for n, p in m.named_parameters()}}, open(out, 'w'))
    print(ep, *(f'{k} {ll(k):.3f} / {ll(k, 3):.3f}' for k in ('late', 'new')), '(kept)' if keep else '', flush=True)
