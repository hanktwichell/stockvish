#!/bin/bash
# vs.sh ARENA A B SEED SECONDS CORES : one comparison on several cores, added up
cd /home/user/cache/sin; for i in $(seq $6); do nice -n 10 $1 $2 $3 100000 1 $(($4+i)) $5 & done | /home/user/venv/bin/python -c "
import sys,re
n=s=v=0
for l in sys.stdin:
    m=re.search(r': ([\d.]+)% ± ([\d.]+) over (\d+) games.*, ([\d.]+ / [\d.]+ ms)',l); p,e,k=float(m[1]),float(m[2]),int(m[3]); n+=k; s+=p*k; v+=(e*k)**2; t=m[4]
print(f'$2 vs $3: {s/n:.1f}% ± {v**.5/n:.1f} over {n} games, {t}')"
