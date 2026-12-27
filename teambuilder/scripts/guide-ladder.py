#!/usr/bin/env python3
"""Our ladder record of each guide team by opening pair -> guides/ladder.json (numbers and our own Pokemon only, no opponents).
   git fetch origin main && python3 -I scripts/guide-ladder.py
Counts every game a team's six played on engines from 1.5 on: the older engines chose openings much worse."""
import collections as C, json, pathlib, re, subprocess as sp
ROOT = pathlib.Path(__file__).resolve().parents[1]; REPO = ROOT.parent
show = lambda p: json.loads(sp.run(['git', 'show', 'origin/main:' + p], cwd=REPO, capture_output=True, check=True).stdout)
def six(f): return frozenset(re.sub(r'^.*\((?=[A-Z]\w{2,}\))|\).*$', '', l.split(' @ ')[0]).strip() for l in f.read_text().splitlines() if ' @ ' in l)
teams = {six(f): re.sub(r'^\d+-', '', f.stem) for f in sorted((ROOT / 'guides/teams').glob('*.txt'))}
games = [g for g in show('ladder/games.json')['games'] if g['version'] not in ('1.0', '1.1', '1.2', '1.3', '1.4')]
name = lambda g: 'origin/main:ladder/' + g['file'].replace('replays/', 'games/').replace('.html', '.json')
buf = memoryview(sp.run(['git', 'cat-file', '--batch'], input='\n'.join(map(name, games)).encode() + b'\n', stdout=sp.PIPE, cwd=REPO, check=True).stdout); at = 0
out = C.defaultdict(lambda: [0, 0, C.defaultdict(lambda: [0, 0]), C.defaultdict(lambda: [0, 0])]); miss = C.Counter()
for g in games:
    e = at
    while buf[e] != 10: e += 1
    h = bytes(buf[at:e]).split(); at = e + 1
    if h[-1] == b'missing': miss['file'] += 1; continue
    r = json.loads(bytes(buf[at:at + int(h[2])])); at += int(h[2]) + 1
    t = teams.get(frozenset(r['us'].get('preview') or r['us'].get('team') or []))
    if not t or r['result'] not in ('win', 'loss') or len(r['us']['leads']) != 2: miss[g['team'] if not t else 'odd'] += 1; continue
    w = r['result'] == 'win'; o = out[t]; o[0 if w else 1] += 1
    L = sorted(r['us']['leads']); B = sorted(set(r['us']['brought']) - set(L))
    for c, k in ((o[2], tuple(L)), (o[3], (*L, *B))): c[k][0] += w; c[k][1] += 1
res = {t: {'w': w, 'l': l, 'leads': [[list(k), *v] for k, v in sorted(a.items(), key=lambda x: -x[1][1]) if v[1] >= 10][:8],
           'fours': [[list(k), *v] for k, v in sorted(b.items(), key=lambda x: -x[1][1]) if v[1] >= 10 and len(k) == 4][:8]} for t, (w, l, a, b) in sorted(out.items()) if w + l >= 40}
(ROOT / 'guides/ladder.json').write_text('{\n' + ',\n'.join(f'{json.dumps(k)}: {json.dumps(v)}' for k, v in res.items()) + '\n}\n')
print({k: (v['w'], v['l']) for k, v in res.items()}); print('not counted', miss.most_common(12))
