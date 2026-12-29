#!/bin/bash
# pupil_try.sh W: pupil.sh and look.py in miniature, on a machine that still has training games in W/out and w1 as W/nets/w2.first.bin (helper 3). Everything goes to W/mini with a stand-in hub of its own, so no branch on GitHub is touched. Teacher: w1, whose loss is known; w2 to w4 are not looked at. The losses it prints say nothing (a hundred steps, games already learned from): only whether the scripts run counts.
set -e; W=$1; M=$W/mini; H=$(cd "$(dirname "$0")" && pwd); ROOT=$(git -C "$H" rev-parse --show-toplevel); L=claude/garchomp-helper-1; rm -rf $M; mkdir -p $M/{nets,keep,logs}; exec 8> $W/lock; flock -n 8 || { echo "something else runs here"; exit 1; }
git init -q --bare $M/hub.git; git init -q $M/repo; git -C $M/repo remote add origin $M/hub.git; for x in venv out sal tables.json; do [ -e $W/$x ] && ln -s $W/$x $M/$x; done
git -C $ROOT fetch -q --depth=1 origin +refs/heads/$L:refs/hub/$L; show() { git -C $ROOT show refs/hub/$L:swarm/$1; }
# the stand-in hub's "training machine": its real have.txt, r8 and w1
mkdir -p $M/lead/keep; show have.txt > $M/lead/keep/have.txt; show r8.bin > $M/lead/keep/r8.bin; cp $W/nets/w2.first.bin $M/lead/keep/w1.bin; sha256sum $M/lead/keep/*.bin | cut -c1-8
python3 $H/../swarm/hub.py $M/lead $M/repo $L $L status "trial"
time HUBREPO=$M/repo STEPS=100 EVERY=50 MOST=3 LEAST=3 bash $H/pupil.sh $M claude/x-pupil $L/w1.bin $L/r8.bin 8>&-
grep "[0-9]-[0-9]" $M/keep/status.txt; tail -n 4 $M/logs/p1.log $M/logs/p0.log; cmp $M/nets/p1.bin $M/nets/p0.bin && { echo "the teacher changed nothing"; exit 1; } || true
# look.py: two games files as the window, one as what came after
mkdir -p $M/x; ln -s $W/out $M/got; cat $M/shards.pupil.txt > $M/have.txt; cp $M/lead/keep/{r8,w1}.bin $M/nets/; time $M/venv/bin/python $H/look.py $M $H/../swarm 2 2 r8 w1:w p1 p0; echo "pupil_try: ALL DONE"
