# outer momentum on independent quadratic directions, 8 parts, the real inner schedule (AdamW taken as plain steps of rate lam*lr(i)); distance to the target at the end, start = 1; noise: spread of the end point when every part's inner steps are noisy
import numpy as np
def run(steps, every, mode, lam, noise=0., parts=8, om=.9, olr=.7, reps=1, seed=0):
    r = np.random.default_rng(seed); R = steps // every; G = np.full(reps, 1.); M = None; i = np.arange(steps); lr = np.minimum(1, (i + 1) / 200) * (.05 + .95 * .5 * (1 + np.cos(np.pi * i / steps)))
    for q in range(R):
        x = np.repeat(G[:, None], parts, 1)
        for j in range(q * every, (q + 1) * every): x = x - lam * lr[j] * (x + (noise * r.standard_normal(x.shape) if noise else 0))
        D = x.mean(1) - G
        if mode == 'alone' or q + 1 == R: G = G + D; continue
        m = {'fixed': om, 'fade': om * (1 - q / R), 'none': 0.}[mode]
        if mode == 'none': G = G + D; continue
        M = D if M is None else m * M + D; G = G + olr * (D + m * M)
    return G
lams = 10. ** np.linspace(-5, -1.5, 15)
for steps in (1500, 3000, 6000, 8000):
    for mode in ('none', 'fixed', 'fade'):
        e = [run(steps, 250, mode, l)[0] for l in lams]; n = [run(steps, 250, mode, l, 1., reps=60).std() / l ** .5 for l in lams]
        print(steps, f'{mode:6}', 'end:', ' '.join(f'{v:+.2f}' for v in e), '| worst overshoot %.2f' % -min(e), '| noise (max) %.2f' % max(n))
