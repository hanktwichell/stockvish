"""truth_net.py NAME...: squared distance of networks (sp/NAME.pt, big.py with pairs 32) from the true win chance on the positions of `truth` (sp/truth1 to truth3, .txt and .bin; games with hidden sets), luck taken out; differences from the first with 95% ranges."""
import sys; sys.path.insert(0, '/home/user/vgc-engine/ditto/singles/train')
import train as T, big, torch, numpy as np
S = '/home/user/cache/sin/sp/'; T.P = 32; torch.set_num_threads(4); A, B, R = [], [], []
for f, i, k in (('truth1', 5 + 6, 9), ('truth2', 6, 8), ('truth3', 6, 8)):  # the results of searched games with hidden sets
    a = np.fromfile(S + f + '.bin', T.REC); q = np.array([[float(x) for x in l.split()] for l in open(S + f + '.txt')]); at = 11 if f == 'truth1' else 5; assert len(a) == len(q) and abs(q[:, at:].mean(1) - a['z']).max() < 1e-4
    A.append(a); B.append(np.fromfile(S + f + '.pr', T.EXT)); R += list(q[:, i:i + k])
a = np.concatenate(A); r = T.Both(a, np.concatenate(B))[np.arange(len(a))]; Q = {}; K = np.array([len(x) for x in R])
for n in sys.argv[1:]:
    w = torch.load(S + n + '.pt'); net = big.Big(w['place'].shape[1], 1 + max(int(k.split('.')[1]) for k in w if k.startswith('bl.')), 4, 0., 0, 32); net.load_state_dict(w); net.eval()
    with torch.no_grad(): p = torch.sigmoid(net(*T.batch(r, np.zeros(len(a), bool))[0])[0]).numpy()
    t = np.array([x.sum() for x in R]) - K * p; u = np.array([((x - y) ** 2).sum() for x, y in zip(R, p)]); Q[n] = 1e4 * (t ** 2 - u) / (K * (K - 1)); d = Q[n] - Q[sys.argv[1]]; print(f'{n}: {Q[n].mean():.1f}, less {sys.argv[1]} {d.mean():+.1f} +- {1.96 * d.std() / len(d) ** .5:.1f}')
