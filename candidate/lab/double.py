"""double.py IN.bin OUT.bin [NOISE]: a network twice as wide that plays exactly like IN. Every channel stands twice (a doubled vector's LayerNorm is the doubled LayerNorm), attention gets twice the heads of the same width,
and every layer that reads the channels takes half its weight from each copy. NOISE (share of each weight matrix's own spread) lets the copies part during training."""
import os, sys, struct, numpy as np, torch
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, 'w/mg/metagross/train'))
from model import Net, tables
T = os.path.join(H, 'w/mg/metagross/train/tables.bin')
def load(p):
    raw = open(p, 'rb').read(); at = 8; sd = {}
    for _ in range(struct.unpack('<I', raw[4:8])[0]):
        l, = struct.unpack_from('<I', raw, at); at += 4; k = raw[at:at + l].decode(); at += l
        nd, = struct.unpack_from('<I', raw, at); at += 4; dims = struct.unpack_from(f'<{nd}I', raw, at); at += 4 * nd
        c = int(np.prod(dims)); sd[k] = torch.tensor(np.frombuffer(raw, '<f4', c, at).reshape(dims).copy()); at += 4 * c
    return sd
def double(a):
    d = a['pos'].shape[1]; b = {}
    out = lambda w: torch.cat([w, w], 0); inn = lambda w: torch.cat([w, w], 1) / 2; last = lambda w: torch.cat([w, w], -1)
    for k, w in a.items():
        n = k.split('.')[-2] if '.' in k else k
        if n in ('emb_species', 'emb_ability', 'emb_item', 'emb_move') or k == 'pos': b[k] = last(w)
        elif n in ('move_static', 'inp', 'gin', 'ln1', 'ln2', 'lnf'): b[k] = out(w)                                   # reads facts, writes channels (or belongs to a channel)
        elif n in ('o', 'ff1', 'ff2'): b[k] = out(inn(w)) if w.ndim == 2 else out(w)
        elif n == 'qkv':
            q = w.view(3, d, -1)                                                                                       # queries, keys, values: each doubled inside its own third
            b[k] = torch.cat([torch.cat([z, z], 0) for z in q], 0); b[k] = inn(b[k]) if w.ndim == 2 else b[k].reshape(-1)
        elif n == 'v1': b[k] = torch.cat([inn(w[:, i * d:(i + 1) * d]) for i in range(3)], 1) if w.ndim == 2 else w      # three pooled vectors
        elif n == 'p1': b[k] = torch.cat([inn(w[:, :d]), inn(w[:, d:2 * d]), w[:, 2 * d:]], 1) if w.ndim == 2 else w    # slot, target, then the move and its facts
        else: b[k] = w
    return b
if __name__ == '__main__':
    a = load(sys.argv[1]); d = a['pos'].shape[1]; b = double(a); torch.manual_seed(1); z = float(sys.argv[3]) if len(sys.argv) > 3 else 0
    A, B = (Net(tables(T), d=w, heads=w // 16, ff=2 * w) for w in (d, 2 * d)); A.load_state_dict(a); B.load_state_dict(b); r = 64
    x = (torch.randn(r, 8, 96), torch.randn(r, 40), torch.randint(0, 60, (r, 8, 7)), torch.randint(0, 60, (r, 4, 28)), torch.randint(0, 9, (r, 4, 28)), torch.randn(r, 4, 28, 16))
    with torch.no_grad():
        p, q = A(*x), B(*x); print('largest difference: value', (p[0] - q[0]).abs().max().item(), 'choices', (p[1] - q[1]).abs().max().item())
        if z:
            for k, w in B.named_parameters():
                if w.ndim == 2: w += z * w.std() * torch.randn_like(w) * (w != 0)
            q = B(*x); print('with noise: value', (p[0] - q[0]).abs().mean().item(), 'choices', (p[1] - q[1]).abs().mean().item())
    B.save(sys.argv[2]); print(sum(w.numel() for w in B.parameters()), 'weights')
