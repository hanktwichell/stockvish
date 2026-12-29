"""wideround.py ROUND DIR: the one look at a wide round's quick match: DIR/wr.ROUND.match.1.txt to .8.txt, 2,000 games each. Prints every machine, all together, and what the rule of WIDE_ROUNDS.md says. The arena prints tenths of a point; the mean of the eight printed numbers counts as it stands."""
import sys, re
R = int(sys.argv[1]); D = sys.argv[2]; who = set(); m = []
for n in range(1, 9):
    t = open(f'{D}/wr.{R}.match.{n}.txt').read(); new, old, _, seed = t.split('\n')[0].split(); assert int(seed) == 55000 + 1000 * R + n; who.add((new, old))
    a, b, g = re.search(r'([0-9.]+)% ± ([0-9.]+) over (\d+) games', t).groups(); assert g == '2000', (n, g); m.append((float(a), float(b))); print(f'machine {n}: {a} ± {b}')
assert len(who) == 1, who; x = sum(a for a, _ in m) / 8; e = sum(b * b for _, b in m) ** .5 / 8; print(f'{" against ".join(who.pop())}: {x:.2f} ± {e:.2f} [{x - e:.2f}, {x + e:.2f}] over 16,000 games')
print('RULE, round 1:', 'GOES ON' if x >= 50.5 else 'CLOSED', '(50.5 or more)') if R == 1 else print('RULE, round 2:', 'ON TO THE MATCH AT ONE SECOND' if x - e > 50.5 else 'CLOSED', '(lower end above 50.5)')
