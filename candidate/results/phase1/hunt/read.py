"""read.py: the whole fault hunt from hunt.K.U.txz beside it (K 2, 8: the program before the repair; 6, 7: g1, repaired). No scores: the files hold none."""
import tarfile, json, glob, os, re, collections
H = os.path.dirname(os.path.abspath(__file__)); T = collections.defaultdict(lambda: collections.defaultdict(collections.Counter)); L = collections.defaultdict(list)
for f in sorted(glob.glob(H + '/hunt.*.txz')):
    k, u = re.findall(r'hunt\.(\d+)\.(\d+)\.txz', f)[0]; t = tarfile.open(f); d = json.load(t.extractfile(f'{u}/faults.json')); w = 'old' if k in '28' else 'repaired'; assert not any('winner' in g for g in d['games'])
    c = T[w][d['sheets']]
    for g in d['games']:
        c['games'] += 1; c['moves'] += sum(g['moves']); L[w] += g['slow']; L[w + ' preview'] += g['slowPv']; r = g['trouble'].values()
        for x in r: c.update(x)
        if any(r): c['games with something'] += 1; print(w, f'helper {k} unit {u} pair {g["pair"]} game {g["g"]}', d['sheets'], {a: b for a, b in g['trouble'].items() if b})
for w in T:
    for s in T[w]: print(w, s, dict(T[w][s]))
for w, v in L.items(): v.sort(); print(w, 'slowest a game: median', v[len(v) // 2], '99.9%', v[int(len(v) * .999)], 'max', v[-1])
