"""truth_two.py FILE TIMES NAME...: `truth` with several PLAY. For each way to play: squared distance (points) of each figure from the win chance under it, luck taken out; and how far apart the ways are."""
import sys, numpy as np
R = [l.split() for l in open(sys.argv[1])]; t = int(sys.argv[2]); names = [f'{n} {w}' for n in sys.argv[3:] for w in ('net', 'search')]; D = np.array([[float(x) for x in l] for l in R if len(l) == len(R[0])]); k = len(names)
P = D[:, 3:3 + k]; r = D[:, 4 + k:]; W = [r[:, i * t:(i + 1) * t] for i in range(r.shape[1] // t)]; print(len(D), 'positions,', len(W), 'ways,', t, 'results each')
def sq(a, b): return 1e4 * a.mean(1) * b.mean(1)
def own(a): n = a.shape[1]; return 1e4 * (a.sum(1) ** 2 - (a ** 2).sum(1)) / (n * (n - 1))  # unbiased for the square of the mean's truth
def show(n, x): print(f'{n:34s} {x.mean():7.1f} +- {1.96 * x.std() / len(x) ** .5:5.1f}   root {max(x.mean(), 0) ** .5:4.1f}')
for i, w in enumerate(W): [show(f'way {i + 1}: {n}', own(w - P[:, j:j + 1])) for j, n in enumerate(names)]
for i in range(len(W)):
    for j in range(i + 1, len(W)):
        show(f'way {i + 1} from way {j + 1}', own(W[i]) + own(W[j]) - 2 * sq(W[i], W[j]))
        for q, n in enumerate(names): show(f'{n}: way {j + 1} less way {i + 1}', own(W[j] - P[:, q:q + 1]) - own(W[i] - P[:, q:q + 1]))
