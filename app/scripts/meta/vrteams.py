"""Do the Victory Road results help to rate teams? At each Reg M-C major: how well the ratings (matchup.py, Pokémon only) went
with how the teams did, with the challenges' results counted 0, 1, 3 or 6 times. Not blind, nothing fitted."""
import os; os.environ['OPENBLAS_NUM_THREADS'] = '1'
import multiprocessing
import data, victoryroad
from blind import *

WEIGHTS = (0, 1, 3, 6)
def run(job):
    e, w = MAJORS[job[0]], job[1]; m = Matchup(M, {'date': e['date'], 'reg': 'M-C'}, species_unit, online=victoryroad.results(O, w))
    P = [p for p in e['players'] if p['team'] and sum(p['rec']) >= 4]; X = np.array([m.vector(p['team']) for p in P])
    v = np.concatenate([m.against(X[i:i + 400], X, np.ones(len(P))) for i in range(0, len(X), 400)]); y = np.array([(p['rec'][0] + p['rec'][2] / 2) / sum(p['rec']) for p in P])
    o = np.argsort(-v); n = len(o) // 5; return corr(ranks(v), ranks(y)), 100 * y[o[:n]].mean(), 100 * y[o[-n:]].mean()

if __name__ == '__main__':
    M = data.majors(False); O = [e for e in data.online(False) if not victoryroad.ours(e)] + victoryroad.past(); MAJORS = [e for e in M if e['reg'] == 'M-C']
    with multiprocessing.get_context('fork').Pool(4) as pool: R = np.array(pool.map(run, [(k, w) for k in range(len(MAJORS)) for w in WEIGHTS], chunksize=1)).reshape(-1, len(WEIGHTS), 3)
    print('rank correlation of rating and result'.ljust(40), *(f'x{w}'.rjust(7) for w in WEIGHTS))
    for e, r in zip(MAJORS, R): print(e['date'], e['title'][5:33].ljust(29), *(f'{x:7.3f}' for x in r[:, 0]))
    for name, k in (('mean', 0), ('won by the fifth rated best, %', 1), ('by the fifth rated worst, %', 2)): print(name.ljust(40), *(f'{x:7.3f}' for x in R[:, :, k].mean(0)))
    d = R[:, :, 0] - R[:, :1, 0]; print('against x0'.ljust(40), *(f'{x:+7.3f}' for x in d.mean(0))); print('its error'.ljust(40), *(f'{x:7.3f}' for x in d.std(0, ddof=1) / len(d) ** .5)); print('better at, of', str(len(d)).ljust(26), *(f'{x:7d}' for x in (d > 0).sum(0)))
