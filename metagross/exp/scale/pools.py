#!/usr/bin/env python3
"""pools.py SALAMENCE_POOL_DIR OUT_DIR: lad.txt and own.txt (teams ladder opponents and our engines play, no names) without any six of our development or final-test teams."""
import gzip, os, re, sys
here = os.path.dirname(os.path.abspath(__file__)); mg = os.path.dirname(os.path.dirname(here))
teams = lambda t: [(h, b.strip()) for h, b in re.findall(r'^(===[^\n]*===)[ \t]*\n(.*?)(?=^===|\Z)', t, re.S | re.M)]
def six(body):
    s = []
    for b in re.split(r'\n\s*\n', body):
        n = re.sub(r'\s*\((M|F)\)\s*$', '', b.strip().split('\n')[0].split('@')[0].strip())
        m = re.match(r'.*\((.+)\)$', n); s.append(re.sub(r'[^a-z]', '', (m.group(1) if m else n).lower().split('-')[0]))
    return tuple(sorted(s))
banned = {six(b) for f in ('dev', 'final') for _, b in teams(open(f'{mg}/teams/{f}.txt').read())}
for f in ('lad', 'own'):
    a = teams(gzip.open(f'{sys.argv[1]}/{f}.txt.gz', 'rt').read()); keep = [(h, b) for h, b in a if six(b) not in banned]
    open(f'{sys.argv[2]}/{f}.txt', 'w').write('\n'.join(f'{h}\n\n{b}\n' for h, b in keep)); print(f, len(keep), 'teams;', len(a) - len(keep), 'left out')
