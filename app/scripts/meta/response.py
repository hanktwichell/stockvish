"""How the meta answers results: what happened to a Pokémon's usage at the next major after it won, lost or topped (all 44 majors)."""
import os; os.environ['OPENBLAS_NUM_THREADS'] = '1'
import json, numpy as np, data
from forecast import *
def answers(M):
    B = Book(M, [], species_unit); rows = []
    for k, e in enumerate(B.events):
        later = [x for x in B.events if x['reg'] == e['reg'] and x['day'] >= e['day'] + 2]
        if not later or e['n'] < 300: continue
        nxt = [x for x in later if x['day'] <= later[0]['day'] + 1]; q = sum(x['count'] for x in nxt) / sum(x['n'] for x in nxt); n = sum(x['n'] for x in nxt)
        cut = e['place'] <= 32; top = np.bincount(np.concatenate([np.array(e['rows'][i]) for i in np.flatnonzero(cut)]), minlength=len(B.names)) / cut.sum()
        even = e['w'].sum() / e['g'].sum()
        for i in np.flatnonzero(e['usage'] >= .03): rows.append((e['usage'][i], q[i], e['w'][i] / e['g'][i] - even, top[i] / e['usage'][i], e['g'][i], B.names[i], e['title'], n))
    return rows
if __name__ == '__main__':
    R = answers(data.majors(False)); u, q, w, t, g = (np.array([r[k] for r in R], float) for k in range(5)); out = {'cases': len(R)}
    rel = np.log((q + .002) / (u + .002)); z = w * np.sqrt(g) / .5
    say = lambda name, m: (out.__setitem__(name, {'n': int(m.sum()), 'change': float(np.exp(np.average(rel[m], weights=u[m])) - 1), 'grew': float((q > u)[m].mean())}), print(name.ljust(60), int(m.sum()), f"{100 * out[name]['change']:+.0f}%", f"grew {100 * out[name]['grew']:.0f}%"))
    say('won 3+ points more than average (clearly)', (w >= .03) & (z > 1.5)); say('won 1 to 3 points more', (w >= .01) & (w < .03)); say('about average', abs(w) < .01); say('won 1 to 3 points less', (w <= -.01) & (w > -.03)); say('won 3+ points less (clearly)', (w <= -.03) & (z < -1.5))
    say('twice its share of the top 32 or more', t >= 2); say('half its share of the top 32 or less', t <= .5)
    say('won more AND over-represented on top', (w >= .02) & (t >= 1.5)); say('won less AND under-represented on top', (w <= -.02) & (t <= .67))
    X = np.stack([np.ones(len(w)), w * 10, np.log(t + .3)], 1); b = np.linalg.lstsq(X * np.sqrt(u)[:, None], rel * np.sqrt(u), rcond=None)[0]; out['fit'] = b.tolist(); print('fit', b, 'r', np.corrcoef(X @ b, rel)[0, 1])
    (data.CACHE / 'meta/response.json').write_text(json.dumps(out))
