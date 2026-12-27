import struct, numpy as np, torch


def from_bin(net, path):
    """The engine's file back into PyTorch: it leaves out row 0 of the species and move tables, which the network never reads."""
    d = open(path, 'rb').read(); assert d[:4] == b'SALN'; n, at = struct.unpack_from('<I', d, 4)[0], 8; sd = net.state_dict(); seen = {'mf', 'itf'}
    for _ in range(n):
        k = struct.unpack_from('<I', d, at)[0]; name = d[at + 4:at + 4 + k].decode(); at += 4 + k; nd = struct.unpack_from('<I', d, at)[0]; shape = struct.unpack_from(f'<{nd}I', d, at + 4); at += 4 + 4 * nd; m = int(np.prod(shape)) if nd else 1
        v = torch.from_numpy(np.frombuffer(d, '<f4', m, at).copy()).reshape(shape); at += 4 * m; seen.add(name)
        if name in ('species.weight', 'move.weight'): v = torch.cat([torch.zeros(1, v.shape[1]), v])
        assert sd[name].shape == v.shape, name; sd[name] = v.to(sd[name].dtype)
    assert seen == set(sd), set(sd) ^ seen; net.load_state_dict(sd)
