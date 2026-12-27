"""The Victory Road challenges in the forecast: which of their teams count, and for how much. The forecaster is the frozen one;
a weight of 3 is the event given to it three times. Run, it says how each setting would have done at the Reg M-C majors: not
a blind test (they were known), but nothing is fitted. The teams of those months come from teambuilder/meta/events."""
import json, multiprocessing, sys
import numpy as np
import data
from forecast import *

SETTINGS = [('off', 0), *((t, w) for t in ('all', 'day2') for w in (1, 3, 6))]  # 6: about as much as a major
DEFAULT = ('day2', 3)  # what the Meta tab opens with, and what its pairs, teams and test field are made from
def ours(e): return e['id'].startswith('vr-')
def day2(e):
    """Day 1 is eight rounds; who played more came through to Day 2 (rounds nine and on, then the top cut)."""
    return {**e, 'teams': [t for t in e['teams'] if sum(t['rec']) > 8]}
def weighted(online, teams, weight):
    """The online events with the Victory Road ones as asked. Few teams count for little in the forecaster, so Day 2 is
    repeated until it weighs what the whole challenge does: the setting changes whose teams count, not how much."""
    size = lambda e: (lambda n: n / (n + PARAMS['k']))(sum(1 for t in e['teams'] if t['team'])); out = []
    for e in online:
        if not ours(e): out.append(e)
        elif teams == 'all': out += [e] * weight
        elif teams == 'day2': d = day2(e); out += [d] * (weight * round(size(e) / size(d)))
    return out

def results(online, weight):
    """The online events to rate teams by: every team's record counts, also in Day 2 only (its players all did well, so
    alone they would flatter whatever they played), as often as the weight says."""
    return [e for e in online if not ours(e)] + [e for e in online if ours(e)] * weight

def past():
    out = []
    for f in sorted((data.APP.parent / 'teambuilder/meta/events').glob('*-vr-*.json')):
        e = json.loads(f.read_text())
        if e['regulation'] != 'M-C': continue
        teams = [{'place': t['place'], 'rec': ([int(x) for x in t['record'].split('-')] + [0, 0])[:3], 'team': [{'s': data.species(m)} for m in t['pokemon']]} for t in e['teams'] if len(t['pokemon']) == 6]
        out.append({'id': f.stem[11:], 'title': e['name'], 'date': e['date'], 'reg': 'M-C', 'players': e['players'], 'teams': teams})
    return out

def run(setting):
    b = Book(M, weighted(O, *setting), species_unit)
    return [(e['date'], e['title'], *(lambda s: (float(s['overlap']), float(s['mae'])))(scores(forecast(b, e), e))) for e in b.events if e['kind'] == 'major' and e['reg'] == 'M-C']

if __name__ == '__main__':
    M = data.majors(False); O = [e for e in data.online(False) if not ours(e)] + past()
    with multiprocessing.get_context('fork').Pool(4) as pool: R = pool.map(run, SETTINGS, chunksize=1)
    print('% of team slots right'.ljust(34), *(f'{t} x{w}'.rjust(8) if w else 'without'.rjust(8) for t, w in SETTINGS))
    for k, (date, title, *_) in enumerate(R[0]): print(date, title[5:27].ljust(23), *(f'{100 * r[k][2]:8.1f}' for r in R))
    a = np.array([[x[2:] for x in r] for r in R])
    print('mean'.ljust(34), *(f'{x:8.2f}' for x in 100 * a[:, :, 0].mean(1))); print('error, points'.ljust(34), *(f'{x:8.2f}' for x in a[:, :, 1].mean(1)))
    print('better than without, of', str(a.shape[1]).ljust(10), *(f'{x:8d}' for x in (a[:, :, 0] > a[0, :, 0]).sum(1)))
    (data.APP / 'scripts/meta/results/victoryroad.json').write_text(json.dumps([{'teams': t, 'weight': w, 'right': round(float(x[:, 0].mean()), 4), 'error': round(float(x[:, 1].mean()), 2), 'better': int((x[:, 0] > a[0, :, 0]).sum()), 'of': a.shape[1]} for (t, w), x in zip(SETTINGS, a)], indent=1) + '\n')
