#!/usr/bin/env python3
"""teams.py OUT [ENGINE_DIR]: the self-play team list again (data/train_teams.txt was never in the repository): the ladder teams with
the commonest stat points filled in, the real tournament teams and the generated ones. Left out: every team whose six species (forms
of a species counted as one) are those of a team in teams/dev.txt or teams/final.txt, and exact doubles."""
import glob, gzip, os, re, subprocess, sys, tempfile
here = os.path.dirname(os.path.abspath(__file__)); mg = os.path.dirname(os.path.dirname(here))
eng = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else os.path.join(mg, '../engine')); out = os.path.abspath(sys.argv[1])
def teams(text):
    return [(h, b.strip()) for h, b in re.findall(r'^(===[^\n]*===)[ \t]*\n(.*?)(?=^===|\Z)', text, re.S | re.M)]
def six(body):
    s = []
    for b in re.split(r'\n\s*\n', body):
        n = re.sub(r'\s*\((M|F)\)\s*$', '', b.strip().split('\n')[0].split('@')[0].strip())
        m = re.match(r'.*\((.+)\)$', n); s.append(re.sub(r'[^a-z]', '', (m.group(1) if m else n).lower().split('-')[0]))
    return tuple(sorted(s))
with tempfile.TemporaryDirectory() as t:
    open(t + '/a', 'wb').write(gzip.open(eng + '/teams/ladder/regmd-bo3.txt.gz').read())
    subprocess.run([sys.executable, 'tools/logs/fill_spreads.py', t + '/a', t + '/b'], cwd=eng, check=True)
    src = [t + '/b'] + sorted(glob.glob(eng + '/teams/real/*.txt')) + [eng + '/teams/generated/usage-v2.txt']
    banned = {six(b) for f in ('dev', 'final') for _, b in teams(open(f'{mg}/teams/{f}.txt').read())}
    seen, keep, cut = set(), [], 0
    for f in src:
        for h, b in teams(open(f).read()):
            k = ' '.join(b.split())
            if six(b) in banned: cut += 1; continue
            if k in seen or len(six(b)) < 4: continue
            seen.add(k); keep.append(f'{h}\n\n{b}\n')
open(out, 'w').write('\n'.join(keep)); print(len(keep), 'teams;', cut, 'left out as development or final-test sixes;', len(banned), 'such sixes')
