"""Forecasts every major from what was known the day before it, then compares with what happened (docs/META.md).

`python3 blind.py old` runs on the Scarlet/Violet season the forecaster was made on. `python3 blind.py` runs on the Pokémon
Champions season; it works only once the forecaster is frozen (`python3 blind.py freeze` writes the fingerprints of its files to FROZEN), and refuses if any file the
forecast depends on has changed since. Writes cache/meta/<season>.json and prints the tables.
"""
import os; os.environ['OPENBLAS_NUM_THREADS'] = '1'
import hashlib, json, multiprocessing, sys
import numpy as np
import data
from forecast import *
from matchup import *

HERE = data.pathlib.Path(__file__).resolve().parent
FILES = ('data.py', 'forecast.py', 'matchup.py', 'blind.py')
def sources():
    """One fingerprint of all the tournament files, so that it shows if one is changed later."""
    h = hashlib.sha256()
    for f in sorted([*(data.CACHE / 'majors').glob('1*.json'), *(data.CACHE / 'majors').glob('roster-*.json'), *(data.CACHE / 'online').glob('*.json')]): h.update(f.name.encode() + hashlib.sha256(f.read_bytes()).digest())
    return h.hexdigest()
def seal(): return {f: hashlib.sha256((HERE / f).read_bytes()).hexdigest() for f in FILES}
mega_unit = lambda m: [m['s'] + '-mega' + m['mega']] if m['mega'] is not None else []

def field(book, target, p, P=PARAMS):
    """The forecast as teams: those played so far under the regulation, weighted so that their usage is the forecast's."""
    known = [e for e in before(book, target) if e['reg'] == target['reg']]
    known = sorted(known, key=lambda e: -e['day'])[:12] if known else before(book, target)[-3:]
    teams, w = [], []
    for e in known:
        f = math.exp(-(target['day'] - e['day']) / P['major_days']) * (1 if e['kind'] == 'major' else P['online'] ** .5) / e['n']
        teams += e['teams']; w += [f] * e['n']
    X = np.zeros((len(teams), len(book.names)), np.float32); at = {u: i for i, u in enumerate(book.names)}
    for k, t in enumerate(teams): X[k, [at[u] for m in t for u in book.unit(m)]] = 1
    w = np.array(w); lw = np.log(w / w.sum()); use = np.flatnonzero((p > .005) & (X.sum(0) > 0)); lim = lw + 4
    for _ in range(60):
        w = np.exp(lw - lw.max()); w /= w.sum(); q = w @ X[:, use]
        lw = np.minimum(lw + .3 * X[:, use] @ np.log(np.clip(p[use], 1e-4, 1) / np.clip(q, 1e-4, 1)), lim)
    w = np.exp(lw - lw.max()); return teams, X, w / w.sum()

def pairs(X, w, top=60):
    """How often each two Pokémon are on a team together."""
    return (X * w[:, None]).T @ X

def ranks(x): r = np.empty(len(x)); r[np.argsort(x, kind='stable')] = np.arange(len(x)); return r
def corr(a, b): return float(np.corrcoef(a, b)[0, 1]) if len(a) > 2 and np.std(a) and np.std(b) else 0.
sixes = lambda t: frozenset(m['s'] for m in t)

def one(k):
    t = EVENTS[k]; e = BOOK.events[k]; raw = MAJORS[k]; N = len(BOOK.names)
    past = [x for x in BOOK.events if x['kind'] == 'major' and x['day'] < e['day'] - 1]; same = [x for x in past if x['reg'] == e['reg']]
    near = [x for x in BOOK.events if x['kind'] == 'online' and x['reg'] == e['reg'] and 0 < e['day'] - x['day'] <= 21]
    if not past and not near: return None
    mean = lambda l: sum(x['count'] for x in l) / sum(x['n'] for x in l) if l else None
    lasts = [x for x in past if x['day'] >= past[-1]['day'] - 1]
    guess = {'last major': mean(lasts), 'last three': mean((same or past)[-3:]), 'online': mean(near)}
    p = forecast(BOOK, t, PARAMS)
    out = {'id': e['id'], 'title': e['title'], 'date': e['date'], 'reg': e['reg'], 'n': e['n'], 'first': not same}
    out['forecast'] = scores(p, e, guess['last major'] if guess['last major'] is not None else None)
    out['guess'] = {k: scores(v, e) for k, v in guess.items() if v is not None}
    out['ceiling'] = ceiling(e, np.random.default_rng(7))
    top = sorted(set(np.argsort(-p)[:30]) | set(np.argsort(-e['usage'])[:30]), key=lambda i: -p[i])
    out['usage'] = {BOOK.names[i]: [round(float(p[i]), 4), round(float(e['usage'][i]), 4), round(float(guess['last major'][i]), 4) if guess['last major'] is not None else None] for i in top}
    # Two together
    teams, X, w = field(BOOK, t, p); Q = pairs(X, w); own = np.zeros((e['n'], N), np.float32)
    for r, x in enumerate(e['rows']): own[r, x] = 1
    R = pairs(own, np.ones(e['n']) / e['n']); u = np.triu_indices(N, 1); best = lambda A, n: set(np.argsort(-A[u], kind='stable')[:n])
    out['pairs20'] = len(best(Q, 20) & best(R, 20)) / 20
    if lasts:
        L = sum(pairs(np.array([[1. if i in s else 0. for i in range(N)] for s in map(set, x['rows'])], np.float32), np.ones(x['n'])) for x in lasts); out['pairs20 last'] = len(best(L, 20) & best(R, 20)) / 20
    # Mega Evolutions
    if MEGA:
        m = MEGA.events[k]; pm = forecast(MEGA, {**m, 'usage': None}, PARAMS); q = m['usage']; both = (pm >= .02) | (q >= .02)
        out['mega'] = {'mae': float(np.abs(pm - q)[both].mean() * 100), 'top8': len(set(np.argsort(-pm)[:8]) & set(np.argsort(-q)[:8])) / 8, 'usage': {MEGA.names[i]: [round(float(pm[i]), 4), round(float(q[i]), 4)] for i in np.argsort(-np.maximum(pm, q))[:16]}}
    # What to bring: every team there, rated against the forecast field before the event
    model = Matchup(MAJORS, raw, full, online=ONLINE)
    F = np.array([model.vector(x) for x in teams]); P = [x for x in raw['players'] if x['team']]; X = np.array([model.vector(x['team']) for x in P])
    g = np.array([sum(x['rec']) for x in P]); won = np.array([x['rec'][0] + x['rec'][2] / 2 for x in P]); rate = won / np.maximum(g, 1); ok = g >= 4
    v = model.against(X, F, w); o = np.argsort(-v, kind='stable'); f = len(o) // 5; wr = lambda i: float(won[i].sum() / max(1, g[i].sum())) if len(i) else None
    out['teams'] = {'rho': corr(ranks(v[ok]), ranks(rate[ok])), 'fifths': [wr(o[a * f:(a + 1) * f if a < 4 else None]) for a in range(5)], 'top tenth': wr(o[:len(o) // 10])}
    cut = np.array([x['place'] is not None and x['place'] <= max(8, .1 * len(P)) for x in P]); out['teams']['cut in top fifth'] = float(cut[o[:f]].mean()); out['teams']['cut in all'] = float(cut.mean())
    a, b, y, at = [], [], [], {id(x): i for i, x in enumerate(P)}
    for i, x in enumerate(raw['players']):
        for j, r in x['rounds']:
            if i < j and r != .5 and x['team'] and raw['players'][j]['team']: a.append(at[id(x)]); b.append(at[id(raw['players'][j])]); y.append(r)
    if y:
        c = model.c; y = np.array(y); z = (X[a] - X[b]) @ model.beta + ((X[a][:, :c] @ model.cross) * X[b][:, :c]).sum(1); s = np.array([model.skill.get(x['who'], 0) for x in P]); zs = z + s[a] - s[b]
        out['games'] = {'n': len(y), 'right': float(((z > 0) == (y == 1)).mean()), 'right with players': float(((zs > 0) == (y == 1)).mean())}
    # The ten best-rated different sixes of earlier events, and how whoever brought (almost) the same did; against copying the last top 8 and the most played sixes
    V = model.against(F, F, w); there = [sixes(x['team']) for x in P]
    def almost(picks): return np.array([i for i, x in enumerate(there) if any(len(x & s) >= 5 for s in picks)], int)
    seen, picks = set(), []
    for i in np.argsort(-V, kind='stable'):
        s = sixes(teams[i])
        if s not in seen: seen.add(s); picks.append(s)
        if len(picks) == 10: break
    pop = {}
    for x, z in zip(teams, w): pop[sixes(x)] = pop.get(sixes(x), 0) + z
    m = almost(picks); out['picks'] = {'teams': [sorted(s) for s in picks], 'players': len(m), 'won': wr(m)}
    m = almost(sorted(pop, key=lambda s: (-pop[s], sorted(s)))[:10]); out['popular'] = {'players': len(m), 'won': wr(m)}
    if same:
        m = almost([sixes(x['team']) for y_ in MAJORS for x in y_['players'] if y_['id'] in [q['id'] for q in same if q['day'] >= same[-1]['day'] - 1] and x['team'] and (x['place'] or 99) <= 8]); out['copied'] = {'players': len(m), 'won': wr(m)}
    # Which Pokémon win: what the model says about the teams that have each, against how they did
    n = own.sum(0); k_ = np.flatnonzero(n >= 15); out['species'] = corr((v @ own)[k_] / n[k_], (won @ own)[k_] / np.maximum(1, g @ own)[k_])
    return out

def table(R):
    pct = lambda x: '   - ' if x is None else f'{100 * x:5.1f}'
    print('Share of the team slots forecast right (%), against simple guesses'); print('date        reg players                          forecast  last major  last three  online  ceiling | top10 top20  error  moves right | pairs | teams: rank corr, fifths best to worst                  | picks won (n)  copied      popular')
    for r in R:
        f, g = r['forecast'], r['guess']; q = r['teams']
        print(r['date'], r['reg'].ljust(4), f"{r['n']:5d}", r['title'][5:32].ljust(27), pct(f['overlap']), '    ', pct(g.get('last major', {}).get('overlap')), '     ', pct(g.get('last three', {}).get('overlap')), '   ', pct(g.get('online', {}).get('overlap')), ' ', pct(r['ceiling']), '|', f"{f['top10']:.1f}  {f['top20']:.2f}  {f['mae']:.2f}", f"  {f.get('right', 0):2d}/{f.get('moves', 0):2d}", '    |', f"{r['pairs20']:.2f}", '|', f"{q['rho']:.2f}", ' '.join(pct(x) for x in q['fifths']), '|', *(f"{pct(r[k]['won'])} ({r[k]['players']:3d})" if k in r else '    -      ' for k in ('picks', 'copied', 'popular')))
    n = np.array([r['n'] for r in R], float); av = lambda f: float(np.mean([f(r) for r in R if f(r) is not None])); has = lambda k: [r for r in R if k in r['guess']]
    S = {'forecast': av(lambda r: r['forecast']['overlap']), 'ceiling': av(lambda r: r['ceiling'])}
    for k in ('last major', 'last three', 'online'): S[k] = float(np.mean([r['guess'][k]['overlap'] for r in has(k)])); S['forecast where ' + k] = float(np.mean([r['forecast']['overlap'] for r in has(k)])); S['beats ' + k] = f"{sum(r['forecast']['overlap'] > r['guess'][k]['overlap'] for r in has(k))}/{len(has(k))}"
    for k in ('mae', 'top10', 'top20', 'corr'): S[k] = av(lambda r: r['forecast'][k]); S[k + ' last three'] = float(np.mean([r['guess']['last three'][k] for r in has('last three')])); S[k + ' online'] = float(np.mean([r['guess']['online'][k] for r in has('online')]))
    S['moves right'] = f"{sum(r['forecast'].get('right', 0) for r in R)}/{sum(r['forecast'].get('moves', 0) for r in R)}"; S['pairs20'] = av(lambda r: r['pairs20']); S['pairs20 last'] = av(lambda r: r.get('pairs20 last'))
    S['teams rho'] = av(lambda r: r['teams']['rho']); S['fifths'] = [av(lambda r: r['teams']['fifths'][i]) for i in range(5)]; S['top tenth'] = av(lambda r: r['teams']['top tenth']); S['cut in top fifth'] = av(lambda r: r['teams']['cut in top fifth']); S['cut in all'] = av(lambda r: r['teams']['cut in all'])
    for k in ('right', 'right with players'): S['games ' + k] = sum(r['games'][k] * r['games']['n'] for r in R if 'games' in r) / sum(r['games']['n'] for r in R if 'games' in r)
    for k in ('picks', 'copied', 'popular'):
        l = [r[k] for r in R if k in r and r[k]['won'] is not None]; S[k + ' won'] = sum(x['won'] * x['players'] for x in l) / max(1, sum(x['players'] for x in l)); S[k + ' players'] = sum(x['players'] for x in l)
    S['species'] = av(lambda r: r['species'])
    if 'mega' in R[0]: S['mega mae'] = av(lambda r: r['mega']['mae']); S['mega top8'] = av(lambda r: r['mega']['top8'])
    print(); [print(k.ljust(28), v if isinstance(v, str) else np.round(v, 4)) for k, v in S.items()]
    return S

if __name__ == '__main__':
    old = 'old' in sys.argv
    if 'freeze' in sys.argv:
        assert not data.FROZEN.exists(), 'already frozen'
        data.FROZEN.write_text(json.dumps({'files': seal(), 'tournaments': sources()}, indent=1) + '\n'); sys.exit(print('frozen'))
    if not old:
        assert data.FROZEN.exists(), 'not frozen yet'
        was = json.loads(data.FROZEN.read_text())['files']; now = seal(); assert was == now, f'changed since the freeze: {[f for f in now if now[f] != was[f]]}'
        print('tournament files as at the freeze:', json.loads(data.FROZEN.read_text())['tournaments'] == sources())
    MAJORS, ONLINE = data.majors(True if old else False), data.online(True if old else False)
    BOOK = Book(MAJORS, ONLINE, species_unit); MEGA = None if old else Book(MAJORS, ONLINE, mega_unit)
    for b, l in zip(BOOK.events, MAJORS + ONLINE): b['teams'] = [x['team'] for x in (l.get('players') if b['kind'] == 'major' else l['teams']) if x['team']]
    # The forecast sees the target without its counts.
    EVENTS = [{k: e[k] for k in ('id', 'title', 'day', 'date', 'reg')} for e in BOOK.events]
    todo = [k for k, e in enumerate(BOOK.events) if e['kind'] == 'major' and (old or e['date'] >= '2026-05-25')]
    with multiprocessing.get_context('fork').Pool(4) as pool: R = [r for r in pool.map(one, todo, 1) if r]
    S = table(R); (data.CACHE / 'meta').mkdir(exist_ok=True); (data.CACHE / f"meta/{'old' if old else 'champions'}.json").write_text(json.dumps({'summary': S, 'events': R}, ensure_ascii=False, default=float))
