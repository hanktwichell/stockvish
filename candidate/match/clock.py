#!/usr/bin/env python3
"""clock.py FILE: notices when this machine stood still. An independent small program beside a match: five times a second it looks at both clocks (the wall clock and the one that only counts forward). It writes no score and knows none.
FILE gets a line when it starts, and one for every gap of more than half a second between two looks, or a wall clock that went back: {"from", "to": wall clock in ms before and after, "gap": ms, "forward": ms on the other clock}. FILE.now holds its start and its last look, so that a runner can see that it is alive (clock.js).
What counts as standing still is decided by clock.js (a gap over one second), for everybody alike. Ends with the program that started it."""
import sys, os, time, json
F = sys.argv[1]; boss = os.getppid(); ms = lambda x: round(x * 1000)
def say(x):
    with open(F, 'a') as f: f.write(json.dumps(x) + '\n'); f.flush(); os.fsync(f.fileno())
try: os.nice(-10)      # so that a busy machine isn't taken for a standing one
except OSError: pass
r0, m0 = time.time(), time.monotonic(); start = ms(r0); say({'start': start})
while os.getppid() == boss:
    time.sleep(.2); r, m = time.time(), time.monotonic(); gap = max(r - r0, m - m0, r0 - r)
    if gap > .5 or r < r0 - .05: say({'from': ms(r0), 'to': ms(r), 'gap': ms(gap), 'forward': ms(m - m0)})
    with open(F + '.tmp', 'w') as f: json.dump({'start': start, 'last': ms(r)}, f)
    os.replace(F + '.tmp', F + '.now'); r0, m0 = r, m
