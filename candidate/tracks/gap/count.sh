#!/bin/bash
# count.sh PROGRAM NETS OUT: the count of README.md, arm `twin` only, 600 steps, trial seed; no score is printed
set -e; P=$1; export NETS=$2 PV=100; O=$3; L=$(cd "$(dirname "$0")" && pwd)/../../lab/w/mg/salamence/nets/ladder.bin; mkdir -p $O
go() { $P play twin change "$2" 600 $3 10 ${THREADS:-4} 910991 $O/$1.txt; }
go people "sal:$L:policy=1:floor=0:pfloor=0:pv=100" 40; go a64 "sw:$NETS/a64.bin:steps=600:pv=300:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:learn=1:floor=1:pfloor=1" 20; go n76 "mg:$NETS/n76.bin:steps=600:floor=1:pfloor=0.15:pv=300" 20
python3 - $O <<'P'
import sys
for f, w in (('people', (6.0, 9.5)), ('a64', (3.1, 6.6)), ('n76', (3.1, 6.6))):
    R = {}
    for l in open(f'{sys.argv[1]}/{f}.txt'): h, *_, t = l.split(' | '); h = h.split(); R[int(h[0])] = max(R.get(int(h[0]), (0,)), (int(h[1]), [float(x) for x in t.split()]))
    n, a, b, c, d, e, told, lost = [sum(x[1][i] for x in R.values()) for i in range(8)]; assert all(x[0] == 9 for x in R.values())
    print(f'{f}: {10 * len(R)} games, {n:.0f} choices; turns forgotten {100 * lost / told:.1f}%; lean told {a / n:.3f}, as on Showdown {b / n:.3f}, never told {c / n:.3f}; distance as on Showdown {d / n:.4f}, never told {e / n:.4f}; estimate {w[0] * d / n / .5:.2f} points, with the upper end {w[1] * d / n / .5:.2f}')
P
