"""slots.py TABLES NET.pt REC...: the policy on what people chose, a Pokémon at a time (log loss and first guess right), and the win chance's log loss and calibration by phase."""
import sys, numpy as np, torch
from model import *
torch.set_num_threads(2)
T = Tables(sys.argv[1]); net = make(T, "big:64:2:2"); net.load_state_dict(torch.load(sys.argv[2], weights_only=True)); net.eval()
for f in sys.argv[3:]:
    R = T.open(f); g = R['group'].copy(); ll = top = n = jt = jn = 0; P = []; Y = []; tn = []; pre = []
    for i in range(0, len(R), 1500):
        r = np.array(R[i:i + 1500]); b = batch(T, r)
        with torch.no_grad(): lv, _, _, _, v, lp = losses(net, b, 0.0)
        P.append(torch.sigmoid((v[:, 0] - v[:, 1]) / 2).numpy()); Y.append(r['outcome']); tn.append(r['turn'])
        p = lp.exp(); m = len(b['side'])
        for k in range(2):
            o = b['i'][k]; w = 64; marg = torch.zeros(m * w).index_add(0, b['seg'] * w + o, p).view(m, w); a = b['known'][:, k]; ok = (a < 255) & ((marg > 0).sum(1) > 1)
            q = marg[ok, a[ok]].clamp(min=1e-12); ll -= q.log().sum().item(); top += (marg[ok].argmax(1) == a[ok]).sum().item(); n += int(ok.sum())
    P, Y, tn = map(np.concatenate, (P, Y, tn)); P = P.clip(1e-5, 1 - 1e-5); L = -(Y * np.log(P) + (1 - Y) * np.log(1 - P))
    print(f'{f}: choices {n}, log loss {ll / n:.3f}, first guess right {100 * top / n:.1f}%; win chance log loss {L.mean():.4f}', {k: round(float(L[m].mean()), 4) for k, m in (('turn 1', tn <= 1), ('2-4', (tn > 1) & (tn < 5)), ('5+', tn > 4))})
    for k, m in (('turn 1', tn <= 1), ('2-4', (tn > 1) & (tn < 5)), ('5+', tn > 4)):
        q = np.digitize(P[m], [.2, .4, .6, .8]); print('  ', k, ' '.join(f'{P[m][q == z].mean():.2f}:{Y[m][q == z].mean():.2f}({(q == z).sum()})' for z in range(5) if (q == z).any()))
