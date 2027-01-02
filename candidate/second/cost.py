#!/usr/bin/env python3
"""cost.py G4_BIN G6_BIN NET TOP REC...: what the second opinion costs at full time. Plays recorded games (../match/record.sh: what the harness told a program in real Showdown games) to both programs, each turn with its real time: a turn 2 s, a replacement as the program does it, a preview 6.8 s. Nothing else may compute beside it.
Every game goes to both at the same moment, so both have the same machine: one game at a time is two searches at once, two games are four, as in a match. Prints for both: search steps of a turn, slowest turn and preview, most memory of one process. No score: the recorded games go on whatever is answered."""
import lzma, os, re, subprocess, sys, threading, time
G4, G6, NET, TOP, *REC = sys.argv[1:]; B = 'floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:w8=1'
RUN = {'g4': (G4, B), 'g6': (G6, f'{B}:top={TOP}:t8=1:tw=0.25')}; lock = threading.Lock(); out = []
def play(name, text, gate, rows):
    p = subprocess.Popen([RUN[name][0]], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, bufsize=1, env={**os.environ, 'SAL_NET': NET, 'SAL_SET': RUN[name][1]}); n = 0
    for l in text:
        kind = l.split(' ', 1)[0]; ask = kind in ('go', 'teampreview')
        if ask: gate.wait(120)                         # both programs start every search together
        t = time.time(); p.stdin.write(l)
        if not ask: continue
        steps = 0
        while not (a := p.stdout.readline()).startswith(('bestmove', 'bestpick')):
            assert a, f'{name} ended'; m = re.match(r'info sims \d+ steps (\d+)', a); steps = int(m[1]) if m else steps
        rows.append((kind, steps, 1000 * (time.time() - t)))
    rows.append(('memory', int(re.search(r'VmHWM:\s+(\d+)', open(f'/proc/{p.pid}/status').read())[1]) // 1024, 0)); p.stdin.close(); p.wait(); rows.append(('end', 0, 0))
def both(f):
    text = (lzma.open if f.endswith('.xz') else open)(f, 'rt').readlines(); gate = threading.Barrier(2); r = {k: [] for k in RUN}; T = [threading.Thread(target=play, args=(k, text, gate, r[k])) for k in RUN]; [t.start() for t in T]; [t.join() for t in T]
    if all(x and x[-1][0] == 'end' for x in r.values()) and len(r['g4']) == len(r['g6']):
        with lock: out.append((f, r))
def mean(x): return sum(x) / len(x)
for at in (1, 2):
    out.clear(); todo = list(REC)
    def work():
        while True:
            with lock:
                if not todo: return
                f = todo.pop(0)
            both(f)
    T = [threading.Thread(target=work) for _ in range(at)]; [t.start() for t in T]; [t.join() for t in T]; assert len(out) == len(REC), 'a program stopped'
    # turns both searched (a replacement has a quarter of the time and is told apart by it; a single legal choice has no search)
    pairs = [(a[1], b[1]) for _, r in out for a, b in zip(r['g4'], r['g6']) if a[0] == 'go' and a[2] > 1500 and b[2] > 1500 and a[1] and b[1]]; x, y = map(mean, zip(*pairs))
    print(f"{2 * at} searches at once: {len(pairs)} turns; steps g4 {x:.0f}, g6 {y:.0f}, lost {100 * (1 - y / x):.1f}% (by turns {100 * (1 - mean([b / a for a, b in pairs])):.1f}%)")
    for k in RUN: z = [q for _, r in out for q in r[k]]; print(f"  {k}: slowest turn {max(q[2] for q in z if q[0] == 'go'):.0f} ms, preview {max(q[2] for q in z if q[0] == 'teampreview'):.0f} ms, memory {max(q[1] for q in z if q[0] == 'memory')} MB")
