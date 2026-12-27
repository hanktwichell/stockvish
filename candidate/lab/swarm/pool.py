"""pool.py ROOT SAL OUT: Salamence's three team pools (its branch, without names) less every six that stands in a locked or development list of any project, on main, Metagross's or Salamence's branch: files called final*, dev* or heldout* in a teams folder. Prints what went, and the checksums."""
import sys, gzip, re, subprocess, hashlib
AT = ('540957da16fb8cecdc610ff968f89c2d16c15926', '43d630743e61590ae4b5793d7fdc136a101c11a1', '7fe4e8776fb753274929ee53d3e620367cf40dac')      # main, Metagross's branch, Salamence's branch: fixed, so that every machine filters alike
root, sal, out = sys.argv[1:4]; git = lambda *a: subprocess.run(['git', '-C', root, *a], capture_output=True, text=True, check=True).stdout
def teams(t):
    r = []
    for p in re.split(r'(?m)^(?==== )', t):
        if not p.startswith('=== '): continue
        s = []
        for b in re.split(r'\n\s*\n', p.split('\n', 1)[1]):
            l = b.strip().split('\n')[0].split(' @ ')[0].strip()
            if not l: continue
            l = re.sub(r'\s*\((M|F)\)$', '', l); m = re.search(r'\(([^()]+)\)$', l); s.append(re.sub('[^a-z0-9]', '', (m[1] if m else l).lower()))
        r.append((tuple(sorted(s)), p))
    return r
lock = set(); files = [(c, f) for c in AT for f in git('ls-tree', '-r', '--name-only', c).split('\n') if re.search(r'teams/(final|dev|heldout)[^/]*\.txt$', f)]
for c, f in files: t = teams(git('show', f'{c}:{f}')); lock |= {a for a, _ in t}; print(c[:9], f, len(t), 'teams')
print(len(lock), 'locked or development sixes')
assert len(lock) > 200 and all(len(x) == 6 for x in lock)
for n in ('train_all', 'lad', 'own'):
    t = teams(gzip.open(f'{sal}/salamence/train/pool/{n}.txt.gz', 'rt').read()); k = [p for a, p in t if a not in lock]; s = ''.join(k); open(f'{out}/{n}.txt', 'w').write(s); print(n, len(t), 'teams,', len(t) - len(k), 'taken out, sha256', hashlib.sha256(s.encode()).hexdigest()[:16])
