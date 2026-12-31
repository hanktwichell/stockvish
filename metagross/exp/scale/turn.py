"""The same position with places exchanged: either side's two on the field, either side's two on the bench (16 equal views of one record). The simulator knows no left and right."""
import numpy as np


def turn(r, k):
    """r: records (whole or value-only), k: (B, 4) bools: exchange own field, own bench, foe field, foe bench."""
    r = r.copy(); B = len(r); k = np.asarray(k, bool)
    p = np.tile(np.arange(8), (B, 1))                       # place p[i] of the old record comes to place i (its own inverse)
    for q in range(4): p[:, 2 * q:2 * q + 2] ^= k[:, q:q + 1]
    x = np.take_along_axis(r['x'], p[:, :, None], 1)
    foe = np.concatenate([np.repeat((p[:, 4:] - 4)[:, None], 4, 1), np.repeat(p[:, None, :4], 4, 1)], 1)     # for each token the other side's places
    for q in range(64, 84, 4): x[:, :, q:q + 4] = np.take_along_axis(x[:, :, q:q + 4], foe, 2)
    for q in range(84, 92, 2): x[:, :, q:q + 2] = np.take_along_axis(x[:, :, q:q + 2], foe[:, :, :2], 2)
    x[:, [0, 4], 27] = 0; x[:, [1, 5], 27] = x[:, [1, 5], 25]
    r['x'] = x; r['ids'] = np.take_along_axis(r['ids'], p[:, :, None], 1)
    for z, on in ((25, k[:, 0]), (37, k[:, 2])): r['g'][:, z:z + 2] = np.where(on[:, None], r['g'][:, z:z + 2][:, ::-1], r['g'][:, z:z + 2])
    if 'opt' in (r.dtype.names or ()) or 'of' in r.dtype.names:
        s = np.tile(np.arange(4), (B, 1)); s[:, :2] ^= k[:, 0:1]; s[:, 2:] ^= k[:, 2:3]
        for n in ('nopt', 'omv', 'otgt', 'of', 'op'): a = r[n]; r[n] = np.take_along_axis(a, s.reshape((B, 4) + (1,) * (a.ndim - 2)), 1)
        to = np.concatenate([p, np.full((B, 1), 8)], 1); t = r['otgt']; r['otgt'] = np.take_along_axis(to, t.reshape(B, -1).astype(int), 1).reshape(t.shape)
        f = r['of']; other = np.repeat(k[:, [2, 0]], 2, 1)[:, :, None] & (f[..., 6] > 0)       # moves that hit both foes: the two damages change places
        a, b = f[..., 7].copy(), f[..., 15].copy(); f[..., 7] = np.where(other, b, a); f[..., 15] = np.where(other, a, b); r['of'] = f
    return r
