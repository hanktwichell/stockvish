"""Games packed small, to send games instead of weights. A shard is a .rec (positions with moves) and a .rec.val (only who won); every field is packed by itself with xz, some of them column by column.
pack.py W pack SHARD OUT | pack.py W unpack OUT SHARD | pack.py W thin SHARD OUT (keeps one position with moves and two others a game, drawn by the game's number) | pack.py W rethin PACKED OUT (the same from a packed shard) | pack.py W test SHARD GAMES (packs, unpacks, compares byte for byte, prints sizes and times; also the thin size)"""
import sys, lzma, os, time, json, struct
import numpy as np
from concurrent.futures import ProcessPoolExecutor
w = sys.argv[1]; sys.path.insert(0, w + '/sal/salamence/train'); from model import Tables
T = Tables(w + '/tables.json'); EXT = ('.rec', '.rec.val'); COL = ('dyn', 'field', 'opt', 'known', 'alive', 'nopt', 'outcome', 'weight', 'group', 'turn', 'switch', 'pad', 'value')
def one(x): name, B, pre = x; return lzma.compress((np.ascontiguousarray(B.T) if name in COL else B).tobytes(), preset=pre)
def fields(d):      # every byte of a record belongs to one field; bytes between fields would be lost, so they are refused
    f = [(n, d.fields[n][1], d[n].itemsize) for n in d.names]; at = 0
    for _, o, k in sorted(f, key=lambda z: z[1]): assert o == at, 'a gap between fields'; at += k
    assert at == d.itemsize; return f
def cut(r): f = fields(r.dtype); return np.ascontiguousarray(r).view('u1').reshape(len(r), r.dtype.itemsize), f
def pack(recs, out, pre=6): return store([cut(r) for r in recs], out, pre)
def store(tabs, out, pre=6):
    jobs = [(n, np.ascontiguousarray(B[:, o:o + k]), pre) for B, f in tabs for n, o, k in f]
    with ProcessPoolExecutor(4) as p: z = list(p.map(one, jobs))
    h = json.dumps([[[len(B), B.shape[1], f] for B, f in tabs], [len(x) for x in z]]).encode(); open(out + '.tmp', 'wb').write(struct.pack('<I', len(h)) + h + b''.join(z)); os.replace(out + '.tmp', out); return os.path.getsize(out)
def read(src):
    b = open(src, 'rb').read(); n, = struct.unpack('<I', b[:4]); head, sizes = json.loads(b[4:4 + n]); at = 4 + n; i = 0; res = []
    for m, size, f in head:
        B = np.empty((m, size), 'u1')
        for name, o, k in f: x = np.frombuffer(lzma.decompress(b[at:at + sizes[i]]), 'u1'); at += sizes[i]; i += 1; B[:, o:o + k] = x.reshape(k, m).T if name in COL else x.reshape(m, k)
        res.append((B, f))
    return res
unpack = lambda src: [B for B, _ in read(src)]
def few(g, keep):      # which rows stay: `keep` of every game, drawn at random but always the same
    u = np.random.default_rng(1).random(len(g)); o = np.lexsort((u, g)); s = g[o]; return np.sort(o[np.arange(len(g)) - np.searchsorted(s, s) < keep])
def thin(recs): return [r[few(np.array(r['group']), k)] for r, k in zip(recs, (1, 2))]
def rethin(src, out):      # the same from a packed shard
    T_ = []
    for (B, f), k in zip(read(src), (1, 2)): o = next(o for n, o, _ in f if n == 'group'); T_.append((B[few(np.ascontiguousarray(B[:, o:o + 4]).view('<u4').ravel(), k)], f))
    return store(T_, out)
load = lambda s: [np.array(T.open(s + e)) for e in EXT]
if __name__ == '__main__':
    c, a, b = sys.argv[2:]
    if c == 'pack': print(pack(load(a), b, 3))      # five times faster than 6 and a sixth bigger
    elif c == 'thin': print(pack(thin(load(a)), b))
    elif c == 'rethin': print(rethin(a, b))
    elif c == 'unpack': [x.tofile(b + e) for x, e in zip(unpack(a), EXT)]
    else:
        r = load(a); G = int(b); raw = sum(x.nbytes for x in r); o = f'{w}/pack.test'; t = time.time(); n = pack(r, o); t1 = time.time(); u = unpack(o); t2 = time.time()
        same = all(x.tobytes() == open(a + e, 'rb').read() for x, e in zip(u, EXT)); m = pack(thin(r), o); os.remove(o)
        print(f'{G} games, {len(r[0])} + {len(r[1])} positions, {raw / 1e6:.1f} MB; packed {n / 1e6:.2f} MB ({n / G:.0f} bytes a game) in {t1 - t:.0f} s, unpacked in {t2 - t1:.1f} s, byte for byte the same: {same}; thin {len(thin(r)[0])} + {len(thin(r)[1])} positions, {m / 1e6:.2f} MB ({m / G:.0f} bytes a game)')
