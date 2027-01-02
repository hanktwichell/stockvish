#!/usr/bin/env python3
"""died.py FILE LINES CODE: the program that plays games ended by itself with CODE (neither done nor "void, start again"). FILE is its begun.*.jsonl, LINES how many lines it held before that start. If the program didn't write its own "died" line, one is added here: what stands in the last line, and the exit code. So a game that is played again after the runner broke always leaves a trace; only a stop of everything (machine restarted, all killed) leaves none of these, and the readers show it as stopped from outside."""
import sys, json, os, time
f, n, code = sys.argv[1], int(sys.argv[2]), sys.argv[3]; L = []
for l in open(f).read().split('\n') if os.path.exists(f) else []:
    try: L.append(json.loads(l))
    except ValueError: pass
new = L[n:]
if not any('died' in x for x in new):
    x = {k: v for k, v in (new or L or [{}])[-1].items() if k not in ('died', 'side', 'until')}; text = f'ended with exit {code} without a word' + ('' if new else ', before it had begun anything')
    with open(f, 'a') as h: h.write(json.dumps({**x, 'died': text, 'until': int(time.time() * 1000)}) + '\n')
