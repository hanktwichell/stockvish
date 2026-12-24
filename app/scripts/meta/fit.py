"""Sets the forecaster's numbers on the Scarlet/Violet season: each one in turn, up or down, kept if the forecasts of all
its majors get better on average. `python3 fit.py` fits on all; `python3 fit.py check` leaves each regulation out in turn."""
import sys, numpy as np, data
from forecast import *
STEP = {'win': .1, 'owin': .1, 'cut': .05, 'trend': .1, 'sharp': .02}
def value(book, targets, P): return np.mean([overlap(forecast(book, t, P), t['usage']) for t in targets])
def fit(book, targets, P, rounds=4, say=False):
    P, best = dict(P), None; best = value(book, targets, P); size = 1.0
    for r in range(rounds):
        before = best
        for k in P:
            for sign in (1, -1):
                while True:
                    Q = dict(P); Q[k] = P[k] + sign * STEP[k] * size if k in STEP else P[k] * (1.6 ** (sign * size))
                    v = value(book, targets, Q)
                    if v > best + 2e-5: P, best = Q, v
                    else: break
        if say: print(r, round(best, 4), {k: round(v, 4) for k, v in P.items()}, flush=True)
        if best - before < 2e-4: size /= 2
    return P, best
if __name__ == '__main__':
    assert data.SEALED or 'again' in sys.argv, 'frozen: fitting now would see Champions'
    book = Book(data.majors(True), data.online(True), species_unit)
    T = [e for e in book.events if e['kind'] == 'major' and any(x['day'] < e['day'] - 1 for x in book.events)]
    print(len(T), 'majors,', sum(e['kind'] == 'online' for e in book.events), 'online')
    if 'check' in sys.argv:
        for reg in ('H', 'F', 'I'):
            P, _ = fit(book, [t for t in T if t['reg'] != reg], PARAMS)
            own = [t for t in T if t['reg'] == reg]; print(reg, 'left out:', round(value(book, own, P), 4), 'fitted on itself:', round(fit(book, own, PARAMS)[1], 4), flush=True)
    else: fit(book, T, PARAMS, 6, True)
