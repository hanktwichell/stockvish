#!/bin/bash
# dry.sh DIR READY: two machines side by side on this one, tiny numbers, against a local stand-in for GitHub. READY = a folder made by ../swarm/setup.sh. Shows that the script runs to the end, that a stopped machine goes on, and that both end with the same networks.
D=$1; R=$2; H=$(cd "$(dirname "$0")" && pwd); mkdir -p $D; git init -q --bare $D/hub.git
for k in 1 2; do git init -q $D/repo$k; git -C $D/repo$k config user.name x; git -C $D/repo$k config user.email x@x; git -C $D/repo$k remote add origin $D/hub.git; mkdir -p $D/w$k/nets $D/w$k/pool; for f in sal venv; do ln -sfn $R/$f $D/w$k/$f; done; cp $R/nets/*.bin $D/w$k/nets/; cp $R/pool/* $D/w$k/pool/; cp $R/tables.json $D/w$k/; cp $H/../swarm/reference.txt $D/w$k/check.txt; done
export GAMES=60 SHARDS=2 LOTS=2 S64='40 40' S128=8 EVERY=10 QPAIRS=4 MPAIRS=1 MS=100 NEED=2 PRE=m
run() { HUBREPO=$D/repo$1 PORT=2955$1 bash $H/run.sh $1 2 $D/w$1 > $D/out$1.txt 2>&1; }
run 1 & A=$!; (run 2) & B=$!
while ! grep -q "exchange 2" $D/w2/logs/train.g1.log 2>/dev/null; do sleep 0.3; kill -0 $A 2>/dev/null || break; done; pkill -f "part.py $D/w2" ; wait $B; echo "machine 2 stopped: $(tail -1 $D/w2/keep/status.txt)"; run 2 & B=$!; wait $A $B
for k in 1 2; do cat $D/w$k/keep/status.txt; sha256sum $D/w$k/nets/{g1,g2,w128}.bin | cut -c1-16 | tr '\n' ' '; echo; done; cat $D/w2/logs/train.*.log; cat $D/w1/pick1.txt
