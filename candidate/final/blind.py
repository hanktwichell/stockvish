#!/usr/bin/env python3
"""blind.py IN OUT: takes the winners out of a trial's units (f1.trial.*.txz from play.sh and meet.sh in the folder IN) and writes them to the folder OUT, before anything is pushed (the manager, Jan 1, 2027, 21:32 UTC: nobody looks at who won against the final test's opponents).
Out of every row (counted, void and begun games) go `winner`, `won` and `first` (the first game's winner, noted when the second begins); out of battle logs the line that names the winner and everything after the last turn began; out of the error logs every line that isn't about a start, an error or a standstill. Counts what it took out, by kind, never by side. Ends with an error if a winner is still to be found."""
import sys, os, re, io, json, glob, tarfile, collections
A, B = sys.argv[1:3]; os.makedirs(B, exist_ok=True); n = collections.Counter(); OUT = ('winner', 'won', 'first')
def log(l):      # a battle log: a list of lines or one text
    t = l.split('\n') if isinstance(l, str) else l; last = max((i for i, x in enumerate(t) if isinstance(x, str) and x.startswith('|turn|')), default=-1); over = any(isinstance(x, str) and re.match(r'\|(win|tie)\b', x) for x in t)
    if over: n['battle logs cut'] += 1; t = t[:last + 1]
    return '\n'.join(t) if isinstance(l, str) else t
def clean(x):
    if isinstance(x, dict):
        for k in OUT:
            if k in x: x.pop(k); n[k] += 1
        return {k: clean(v) for k, v in x.items()}
    if isinstance(x, list): return log(x) if any(isinstance(y, str) and y.startswith('|') for y in x) else [clean(y) for y in x]
    return log(x) if isinstance(x, str) and re.search(r'^\|(win|tie)\b', x, re.M) else x
files = sorted(glob.glob(f'{A}/f1.trial.*.txz'))
if not files: sys.exit(f'no units in {A}')
for p in files:
    with tarfile.open(p) as t: f = {m.name: t.extractfile(m).read().decode() for m in t.getmembers() if m.isfile()}
    for k, s in f.items():
        if k.endswith('.jsonl'): s = ''.join(json.dumps(clean(json.loads(l))) + '\n' for l in s.splitlines() if l.strip())
        elif k.endswith('.json'): s = json.dumps(clean(json.loads(s)))
        else: L = s.splitlines(); keep = [l for l in L if re.search(r'warm-up|rror|stood still|^\s+at |died', l) and not re.search(r'\bwin', l)]; n['error log lines left out'] += len(L) - len(keep); s = ''.join(l + '\n' for l in keep)
        if re.search(r'"(winner|won|first)"|\|win\|', s): sys.exit(f'{p}, {k}: a winner is still in it')
        f[k] = s
    with tarfile.open(f'{B}/{os.path.basename(p)}', 'w:xz') as t:
        for k, s in f.items(): b = s.encode(); i = tarfile.TarInfo(k); i.size = len(b); t.addfile(i, io.BytesIO(b))
print(f'{len(files)} units without winners in {B}; taken out: {dict(n)}')
