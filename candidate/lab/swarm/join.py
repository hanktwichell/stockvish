"""join.py OUT SLOWOUT FIRST:LAST:FILE:SLOW ...: puts the parts of the full-time run together for full.py. Every pair is taken from the machine its range belongs to, from no other. Prints counts and times only, never a score."""
import sys
out, so, *parts = sys.argv[1:]; have, late = {}, []
for p in parts:
    a, b, f, s = p.split(':'); a, b = int(a), int(b); w = {int(x[0]): l for l in open(f) for x in [l.split()] if len(x) == 10 and x[9] == '.' and a <= int(x[0]) <= b}
    assert not have.keys() & w.keys(), 'ranges overlap'; have |= w; z = [l for l in open(s) if l.startswith('slow ')]; late += z; t = [l.split() for l in w.values()]
    print(f'{a} to {b}: {len(w)} of {b - a + 1} pairs, {sum(float(x[6]) + float(x[8]) for x in t) / max(1, sum(int(x[5]) + int(x[7]) for x in t)):.4f} s a choice, {len(z)} slow')
open(out, 'w').writelines(have[k] for k in sorted(have)); open(so, 'w').writelines(late); print(len(have), 'pairs in all')
