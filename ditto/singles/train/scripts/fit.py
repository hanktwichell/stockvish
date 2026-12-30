"""fit.py FILE[,FILE..] ROWS NET...: how far networks (sp/NAME.pt, pairs 32) are from the short searches' figures of `around`'s files: squared points and root, a random ROWS positions; and by how sure the search is and what is left."""
import sys; sys.path.insert(0, '/home/user/vgc-engine/ditto/singles/train')
import train as T, big, torch, numpy as np, os
S = '/home/user/cache/sin/sp/'; T.P = 32; torch.set_num_threads(int(os.environ.get('TH', 1))); g = np.random.default_rng(3); fs = sys.argv[1].split(','); m = int(sys.argv[2]) // len(fs); A, B = [], []
for f in fs: a = np.memmap(S + f + '.bin', T.REC, 'r'); b = np.memmap(S + f + '.pr', T.EXT, 'r'); k = np.sort(g.permutation(len(a))[:m]); A.append(a[k]); B.append(b[k])
A = np.concatenate(A); r = T.Both(A, np.concatenate(B))[np.arange(len(A))]; v = A['v']; left = (A['num'][..., 0] > 0).sum((1, 2))
for n in sys.argv[3:]:
    w = torch.load(S + n + '.pt'); net = big.Big(w['place'].shape[1], 1 + max(int(k.split('.')[1]) for k in w if k.startswith('bl.')), 4, 0., 0, 32); net.load_state_dict(w); net.eval(); P = []
    with torch.no_grad():
        for i in range(0, len(A), 2048): x = r[i:i + 2048]; P.append(torch.sigmoid(net(*T.batch(x, np.zeros(len(x), bool))[0])[0]).numpy())
    d = 1e4 * (np.concatenate(P) - v) ** 2; print(f'{n}: {d.mean():.0f} +- {1.96 * d.std() / len(d) ** .5:.0f}, root {d.mean() ** .5:.1f}; by Pokemon left', ' '.join(f'{lo}-{hi - 1}: {d[(left >= lo) & (left < hi)].mean():.0f}' for lo, hi in ((2, 4), (4, 7), (7, 10), (10, 13))))
