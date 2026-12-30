"""truth_net.py NAME...: squared distance of networks (sp/NAME.pt, big.py with pairs 32) from the true win chance on the positions of `truth` (sp/truth1.txt and .bin), luck taken out; differences from the first with 95% ranges."""
import sys; sys.path.insert(0, '/home/user/vgc-engine/ditto/singles/train')
import train as T, big, torch, numpy as np
S = '/home/user/cache/sin/sp/'; T.P = 32; torch.set_num_threads(4); a = np.fromfile(S + 'truth1.bin', T.REC); r = T.Both(a, np.fromfile(S + 'truth1.pr', T.EXT))[np.arange(len(a))]
R = np.array([[float(x) for x in l.split()[-9:]] for l in open(S + 'truth1.txt')]); assert abs(R.mean(1) - a['z']).max() < 1e-4; Q = {}
for n in sys.argv[1:]:
    w = torch.load(S + n + '.pt'); net = big.Big(w['place'].shape[1], 1 + max(int(k.split('.')[1]) for k in w if k.startswith('bl.')), 4, 0., 0, 32); net.load_state_dict(w); net.eval()
    with torch.no_grad(): p = torch.sigmoid(net(*T.batch(r, np.zeros(len(a), bool))[0])[0]).numpy()
    s = R - p[:, None]; Q[n] = 1e4 * (s.sum(1) ** 2 - (s ** 2).sum(1)) / 72; d = Q[n] - Q[sys.argv[1]]; print(f'{n}: {Q[n].mean():.1f}, less {sys.argv[1]} {d.mean():+.1f} +- {1.96 * d.std() / len(d) ** .5:.1f}')
