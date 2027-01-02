#!/usr/bin/env python3
"""spare_add.py FILE.xz TARGET FIRST END GAMES: puts the runs a free machine played (spare.sh) into a slower machine's own file of that arm, in one write. Refuses if a run is missing, double, outside FIRST to END - 1 or already begun in TARGET. Shows no score."""
import sys, os, lzma, collections
f, t, a, e, g = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:]); s = lzma.open(f).read(); n = collections.Counter()
assert s.endswith(b'\n') and os.path.exists(t)
for l in s.decode().splitlines(): v = l.split(' '); n[int(v[0]), int(v[1])] += 1
assert sorted(n) == [(r, i) for r in range(a, e) for i in range(g)] and max(n.values()) == 1, 'runs missing, double or others'
old = open(t, 'rb').read(); assert not old or old.endswith(b'\n'), 'the file is being written: try again'
assert not {int(l.split(b' ', 1)[0]) for l in old.splitlines()} & set(range(a, e)), 'these runs are there already'
d = os.open(t, os.O_WRONLY | os.O_APPEND); assert os.write(d, s) == len(s); os.fsync(d); os.close(d); print('added', len(n), 'games to', t)
