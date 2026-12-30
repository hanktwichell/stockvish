"""price.py FILE PAIRS: reads `draw price`. The loss of the side with the rule, in points, 95% by pairs. Refuses an incomplete run."""
import sys, numpy as np
w = [l.split() for l in open(sys.argv[1]) if l.endswith(' .\n') and len(l.split()) == 7]; want = int(sys.argv[2])
if len(w) != want or len({x[0] for x in w}) != want: sys.exit(f'{len(w)} of {want} pairs: not complete, nothing is read')
a = np.array([float(x[1]) * 50 for x in w]); d = 1.96 * a.std(ddof=1) / len(a) ** .5; loss = 50 - a.mean(); t = np.array([[int(y) for y in x[3:6]] for x in w]).sum(0)
print(f'{2 * len(w)} games: loss {loss:.2f} [{loss - d:.2f}, {loss + d:.2f}] points; two candidates on {100 * t[1] / t[0]:.0f}% of its choices, left the likeliest on {100 * t[2] / t[0]:.0f}%')
print('STOP: the price is over 0.7' if loss > 0.7 else 'the price passes')
