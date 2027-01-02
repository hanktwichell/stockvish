"""harness.py ENGINE...: for every engine folder (the one that holds harness/ and data/) the first 8 of one sha256 over what its player can load from there: every file of harness/ but node_modules (package-lock.json pins it) and test/, and every file of data/, by name and content.
The program's own sum doesn't show it: g6 and g6t are the same program file with another harness (../told/README.md). The sums we take stand in harness.txt, written by hand; the runners ask before the first game of every unit, the readers again. It depends on neither folder nor processor.
harness.py is NAME ENGINE...: nothing if every folder is the build NAME of harness.txt, otherwise it says what it is and fails."""
import sys, os, hashlib
TXT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'harness.txt')
def known(): return {l.split()[0]: l.split()[1] for l in open(TXT) if l.strip() and l[0] != '#'}
def files(d):
    for top in ('harness', 'data'):
        for p, dirs, fs in os.walk(os.path.join(d, top)):
            dirs[:] = sorted(x for x in dirs if x != 'node_modules' and os.path.relpath(os.path.join(p, x), d) != 'harness/test'); yield from (os.path.join(p, f) for f in fs)
def of(d):
    h = hashlib.sha256(); L = sorted((os.path.relpath(f, d), f) for f in files(d)); assert any(n == 'harness/engine_player.js' for n, f in L), f'{d} is no engine folder'
    for n, f in L: h.update(f'{hashlib.sha256(open(f, "rb").read()).hexdigest()}  {n}\n'.encode())
    return h.hexdigest()[:8]
if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'is':
        K = known(); S = [of(d) for d in a[2:]]; bad = [(d, s, next((k for k, v in K.items() if v == s), 'unknown')) for d, s in zip(a[2:], S) if s != K.get(a[1])]
        if bad or not S: sys.exit(f'not the harness of {a[1]} ({K.get(a[1], "not in harness.txt")}): ' + '; '.join(f'{d} is {s}, {n}' for d, s, n in bad))
    else: print(*map(of, a))
