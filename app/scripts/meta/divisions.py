"""Do the Seniors' and Juniors' teams help to forecast the Masters? The frozen forecaster on every major of both seasons, always
scored on the Masters' field alone, with the younger divisions of the EARLIER majors left out or added in three ways. Not a
blind test (the majors were known), but nothing is fitted. Needs scripts/fetch-divisions.py."""
import os; os.environ['OPENBLAS_NUM_THREADS'] = '1'
import json, multiprocessing
import numpy as np
import data
from forecast import *

def younger(id, division):
    """[{place, rec, team}] of a division, joined to its team lists as data.majors does for the Masters."""
    f = data.CACHE / f'divisions/{id}_{division}.json'
    if not f.exists(): return []
    lists = {(r['n'].strip().lower(), r['c']): r.get('tl') or [] for r in json.loads((data.CACHE / f'majors/roster-{id}.json').read_text()) if r['d'].startswith(division[0])}
    out = []
    for k, p in enumerate(json.loads(f.read_text())['standings']['players']):
        team = [data.mon(m[5], m[6], m[4], m[7], m[3]) for m in lists.get((p['n'].strip().lower(), p['c'])) or [] if m[5]]
        if len(team) == 6: out.append({'place': k + 1, 'rec': p['s'], 'team': team})
    return out

def pooled(e, who, times):
    """One field: each younger player as `times` Masters. The place is scaled, so that a division's best tenth is the field's."""
    extra = [{**p, 'place': p['place'] / len(Y[e['id'], d]) * len(e['players'])} for d in who for p in Y[e['id'], d]] * times
    return {**e, 'players': e['players'] + extra}
def apart(e): return [{**e, 'id': f"{e['id']}-{d}", 'players': Y[e['id'], d]} for d in DIVISIONS if Y[e['id'], d]]

DIVISIONS = ('Senior', 'Junior')
WAYS = {'Masters': lambda: M, '+Seniors': lambda: [pooled(e, DIVISIONS[:1], 1) for e in M], '+S+J': lambda: [pooled(e, DIVISIONS, 1) for e in M],
        '+S+J x5': lambda: [pooled(e, DIVISIONS, 5) for e in M], 'S,J apart': lambda: M + [x for e in M for x in apart(e)]}
def run(way):
    b = Book(WAYS[way](), O, species_unit); plain = Book(M, [], species_unit); out = []; ids = {e['id'] for e in M}
    for e, real in zip([e for e in b.events if e['id'] in ids and e['kind'] == 'major'], plain.events):
        q = dict(zip(plain.names, real['usage'])); truth = {**real, 'usage': np.array([q.get(n, 0.) for n in b.names])}
        s = scores(forecast(b, e), truth); out.append((float(s['overlap']), float(s['mae'])))
    return out
def alike(e):
    """How much of the younger divisions' field is the Masters', beside as many Masters drawn at random from the same event."""
    b = Book([{**e, 'players': [p for p in e['players'] if p['team']]}, *apart(e)], [], species_unit); m = b.events[0]; rng = np.random.default_rng(1); out = []
    for y in b.events[1:]:
        rows = [np.bincount(np.concatenate([m['rows'][i] for i in rng.choice(m['n'], min(m['n'], y['n']), replace=False)]), minlength=len(b.names)) for _ in range(20)]
        out.append((y['id'].split('-')[1], y['n'], float(overlap(y['usage'], m['usage'])), float(np.mean([overlap(r.astype(float), m['usage']) for r in rows]))))
    return out

if __name__ == '__main__':
    M = data.majors(False); O = data.online(False); Y = {(e['id'], d): younger(e['id'], d) for e in M for d in DIVISIONS}
    none = [(e['title'], d) for e in M for d in DIVISIONS if not Y[e['id'], d]]; print('no teams for', none); assert len(none) < 10, 'run scripts/fetch-divisions.py'
    with multiprocessing.get_context('fork').Pool(4) as pool: R = np.array(pool.map(run, WAYS, chunksize=1)); L = pool.map(alike, M)
    seen = np.array([any(f['reg'] == e['reg'] and day(f['date']) < day(e['date']) - 1 for f in M) for e in M]); champ = np.array([e['date'] >= '2026-05-25' for e in M])
    print('% of Masters team slots right'.ljust(40), *(w.rjust(10) for w in WAYS), '   Masters, Seniors, Juniors')
    for k, e in enumerate(M): print(e['date'], e['reg'].ljust(4), e['title'][5:28].ljust(23), *(f'{100 * x:10.1f}' for x in R[:, k, 0]), '  ', sum(p['team'] is not None for p in e['players']), *(len(Y[e['id'], d]) for d in DIVISIONS))
    for name, on in (('all', seen | True), ('Scarlet/Violet', ~champ), ('Champions', champ), ('Champions M-C', np.array([e['reg'] == 'M-C' for e in M])), ('with an earlier major of its regulation', seen)):
        d = 100 * (R[:, on, 0] - R[0, on, 0]); print(f'{name} ({on.sum()})'.ljust(46)[:46], *(f'{x:8.2f}' for x in 100 * R[:, on, 0].mean(1)))
        print('   against Masters alone, +- its error'.ljust(40), *(f'{x:+.2f}±{y:.2f}'.rjust(10) for x, y in zip(d.mean(1), d.std(1, ddof=1) / on.sum() ** .5)))
        print('   better, worse'.ljust(40), *(f'{(x > 1e-9).sum()}, {(x < -1e-9).sum()}'.rjust(10) for x in d))
    for d in DIVISIONS:
        a = [(n, x, y) for l in L for w, n, x, y in l if w == d and n >= 20]; print(d, 'at', len(a), 'majors with 20 or more: their field is %.1f%% the Masters\', as many Masters drawn at random %.1f%%' % tuple(100 * np.mean([z[1:] for z in a], axis=0)))
