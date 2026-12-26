"""turns.py < lines `turn N left L worlds W steps S ms M second true|false` (`STEPS=1 cl`): what each side reached a turn, by Pokemon standing"""
import sys
r = [l.split() for l in sys.stdin if l.startswith('turn ') and len(l.split()) == 12]
mid = lambda v: sorted(v)[len(v) // 2]
for s, name in (('false', 'one network'), ('true', 'two networks')):
    x = [(int(w[3]), int(w[7]), float(w[9])) for w in r if w[11] == s]
    if not x: continue
    t = [q[2] for q in x]; print(f'{name}: {len(x)} turns, {sum(t) / len(t):.1f} ms on average, {mid(t):.0f} typical, {max(t):.0f} at most')
    for a, b in ((8, 8), (6, 7), (4, 5), (2, 3)):
        y = [q for q in x if a <= q[0] <= b]
        if y: print(f'  {a} to {b} standing: {len(y)} turns, {mid([q[1] for q in y])} steps typical, {sum(q[2] for q in y) / len(y):.1f} ms')
