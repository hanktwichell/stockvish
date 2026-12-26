"""The forecast may not see the event it is about, nor anything after it. Proof by damage: every such event is replaced by
nonsense (other Pokémon, results turned upside down) and the forecast, the field and the team ratings must not move."""
import copy, random, sys, numpy as np, data
from blind import *
def run(M, O, k):
    book = Book(M, O, species_unit)
    for b, l in zip(book.events, M + O): b['teams'] = [x['team'] for x in (l.get('players') or l['teams']) if x['team']] if not isinstance(l.get('players'), int) else [x['team'] for x in l['teams']]
    t = {q: book.events[k][q] for q in ('id', 'title', 'day', 'date', 'reg')}
    p = forecast(book, t); teams, _, w = field(book, t, p); model = Matchup(M, M[k], full, online=O)
    X = np.array([model.vector(x) for x in teams]); return {n: v for n, v in zip(book.names, p) if v > 0}, model.against(X, X, w)
if __name__ == '__main__':
    M, O = data.majors(True), data.online(True); r = random.Random(3)
    for k in (4, 11, 17, 21, 27):
        a, va = run(M, O, k); M2, O2 = copy.deepcopy(M), copy.deepcopy(O); d = day(M[k]['date']); hit = 0
        for e in M2 + O2:
            if day(e['date']) < d - (1 if isinstance(e['players'], list) else 0): continue
            hit += 1
            for x in (e['players'] if isinstance(e['players'], list) else e['teams']):
                x['rec'] = x['rec'][::-1]; x['place'] = r.randrange(1, 900)
                if 'rounds' in x: x['rounds'] = [[j, 1 - y] for j, y in x['rounds']]
                if x['team']:
                    for m in x['team']: m['s'] = r.choice(['magikarp', 'notathing', 'pikachu', 'incineroar', 'x' + str(r.randrange(99))]); m['item'] = 'nothing'; m['moves'] = ['splash']
        b, vb = run(M2, O2, k)
        assert a.keys() == b.keys() and max(abs(a[n] - b[n]) for n in a) < 1e-9, M[k]['title']
        assert np.allclose(va, vb, atol=1e-5), (M[k]['title'], np.abs(va - vb).max())
        print('same forecast with', hit, 'events damaged:', M[k]['title'], f'({len(a)} Pokémon)')
