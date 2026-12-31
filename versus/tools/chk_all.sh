#!/bin/bash
# chk_all.sh NAME PLANNED [OLD]: take in, figures, report, preview/moved checks
cd /home/user/vgc-engine/versus; S=/tmp/claude-0/s/749515523639/scratchpad
git pull -q origin claude/optimistic-fermi-8y2jab
PLANNED=$2 nice timeout 118 $S/take.sh $1 2>&1 | tail -4
F=$S/fin3.py; [ $2 = 2250 ] && F=$S/fin2.py
python3 $F results/$1/games.jsonl ${3:+results/$3/games.jsonl}
python3 report.py results/$1/games.jsonl > $S/r.md; grep -m3 'in sets\|^- Salam.*dec\|^- .*decisions' $S/r.md
python3 - $1 <<'P'
import json,collections,sys
R=[json.loads(l) for l in open(f'results/{sys.argv[1]}/games.jsonl')]
print(collections.Counter(json.dumps(r.get('preview')) for r in R))
if 'moved' in R[0]: print('moved==dec0',sum(r['moved']['dragonite']==r['decisions'][0] for r in R),'moved==1',sum(r['moved']['dragonite']==1 for r in R))
P
