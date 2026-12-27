#!/bin/bash
# take.sh DIR: a finished match from its branch: games, logs and page; replays rebuilt, checked, page exported as final
cd /home/user/vgc-engine/versus; S=/tmp/claude-0/s/749515523639/scratchpad; D=$1; B=origin/claude/versus-$D
git fetch -q origin main claude/versus-$D && (git merge -q --no-edit origin/main 2>&1 | tail -2; if [ "$(git diff --name-only --diff-filter=U)" = versus/elo/elo.json ]; then git checkout --theirs elo/elo.json; git add elo/elo.json; git commit -q --no-edit; fi)
git checkout $B -- results/$D/games.jsonl results/$D/games.logs.jsonl.gz $D; rm -rf $S/old-$D; cp -r $D $S/old-$D
python3 - $D <<'P'
import gzip,json,glob,sys
D=sys.argv[1]
with open(f'results/{D}/games.replays.jsonl','w') as o:
    for f in sorted(glob.glob(f'{D}/replays/*.json.gz')):
        for r in json.load(gzip.open(f)): o.write(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n')
P
python3 $S/hpcheck.py results/$D/games.replays.jsonl & python3 viz/export.py results/$D/games.jsonl $D --site --planned ${PLANNED:-2250}; wait
python3 - $D $S <<'P'
import json,gzip,glob,sys
D,S=sys.argv[1:]
allr=lambda d:sorted(json.dumps(r,sort_keys=True) for f in glob.glob(d+'/replays/*.gz') for r in json.load(gzip.open(f)))
print('games same',json.load(open(f'{S}/old-{D}/games.json'))==json.load(open(D+'/games.json')),'replays same',allr(f'{S}/old-{D}')==allr(D),'live',repr(json.load(open(D+'/match.json'))['live']))
P
