#!/bin/bash
# dry3.sh DIR READY: worth.sh, then third.sh in miniature on two machines side by side here, against a local stand-in for GitHub; one of them is killed in training and started again. READY = a folder made by setup.sh
D=$1; R=$2; H=$(cd "$(dirname "$0")" && pwd); mkdir -p $D; git init -q --bare $D/hub.git
for k in 1 2; do git init -q $D/repo$k; git -C $D/repo$k config user.name x; git -C $D/repo$k config user.email x@x; git -C $D/repo$k remote add origin $D/hub.git; mkdir -p $D/w$k/{x,keep,logs,sp,nets}; for f in sal venv pool tables.json; do ln -sfn $R/$f $D/w$k/$f; done; cp $R/nets/*.bin $D/w$k/nets/; cp $R/nets/b64.bin $D/w$k/nets/together.bin; done
bash $H/gen.sh $D/w1 $D/w1/nets/c64.bin 101 135 24; cp $D/w1/sp/* $D/w2/sp/
export STEPS=30 SHORT=10 EVERY=10 PAIRS=4 GAMES=24
run() { HUBREPO=$D/repo$1 PORT=$((29560 + $1)) setsid bash $H/third.sh $2 $D/w$1 m$1 m$((3 - $1)) ${F:-0} >> $D/out$1.txt 2>&1 & P[$1]=$!; }
for r in "1 together" "2 apart"; do set -- $r; HUBREPO=$D/repo$1 PORT=$((29560 + $1)) bash $H/worth.sh $2 $D/w$1 m$1 m$((3 - $1)) >> $D/worth$1.txt 2>&1 & done; wait; cat $D/worth*.txt; tail -n 3 $D/w1/keep/status.txt $D/w2/keep/status.txt; run 1 together; run 2 apart
until grep -qs "exchange 1 of" $D/w2/logs/long.log; do sleep 0.5; grep -qs FAILED $D/w*/keep/status.txt && break; done; kill -9 -- -${P[2]}; wait ${P[2]} 2>/dev/null; echo killed; run 2 apart
wait; tail -n 5 $D/w1/keep/status.txt $D/w2/keep/status.txt; cat $D/out*.txt; cat $D/w2/alone.txt $D/w1/third.txt; cat $D/w*/match*; sha256sum $D/w*/nets/long.bin; ls -la $D/w1/third* ; git -C $D/hub.git ls-tree -r --name-only m1; cat $D/w2/logs/long.log
