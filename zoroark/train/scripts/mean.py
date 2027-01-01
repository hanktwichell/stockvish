"""mean.py OUT NAME NAME...: the average of networks' weights (sp/NAME.pt), which must come from the same first weights; writes sp/OUT.pt and sp/OUT.bin (big.py, pairs 32)."""
import sys; sys.path.insert(0, '/home/user/vgc-engine/ditto/singles/train')
import big, torch
S = '/home/user/cache/sin/sp/'; w = [torch.load(S + n + '.pt') for n in sys.argv[2:]]; m = {k: sum(x[k] for x in w) / len(w) for k in w[0]}
net = big.Big(m['place'].shape[1], 1 + max(int(k.split('.')[1]) for k in m if k.startswith('bl.')), 4, 0., 0, 32); net.load_state_dict(m); torch.save(net.state_dict(), S + sys.argv[1] + '.pt'); net.dump(S + sys.argv[1] + '.bin', 4)
