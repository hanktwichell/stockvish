#!/bin/bash
# dry.sh DIR READY [CASE]: two machines side by side on this one, tiny numbers, against a local stand-in for GitHub. READY = a folder made by ../swarm/setup.sh. CASE: stop (the follower is killed in training and starts again), lead (the leader is), new (the follower's folder is lost during lot 2), newlead (the leader's folder is lost), late (the follower only comes when the first training is nearly over), over (a learning rate far too high: the training must stop itself).
# Shows that the script runs to its end and that both end with the same networks.
D=$1; R=$2; C=${3:-stop}; H=$(cd "$(dirname "$0")" && pwd); mkdir -p $D; git init -q --bare $D/hub.git
mk() { mkdir -p $D/w$1/nets; for f in sal venv pool tables.json; do ln -sfn $R/$f $D/w$1/$f; done; cp $R/nets/*.bin $D/w$1/nets/; cp $H/../swarm/reference.txt $D/w$1/check.txt; }
for k in 1 2; do git init -q $D/repo$k; git -C $D/repo$k config user.name x; git -C $D/repo$k config user.email x@x; git -C $D/repo$k remote add origin $D/hub.git; mk $k; done
export DRY=1 RUN=t1 GAMES=60 SHARDS=2 LOTS=2 S64='40 40' S128=8 EVERY=10 QPAIRS=4 MPAIRS=2 LOT=2 MS=100 NEED=2 PRE=m WATCH=0; [ $C = over ] && export WATCH=1 LR=0.3 LOTS=1 S64=80; [ $C = late ] && export NEED=1 LATE=2 LATE0=2
run() { HUBREPO=$D/repo$1 PORT=$((${PORT0:-29550} + $1)) setsid bash $H/run.sh $1 2 $D/w$1 >> $D/out$1.txt 2>&1 & P[$1]=$!; }
see() { until grep -qs "$2" $D/w$1/t1/logs/train.$3.log; do sleep 0.3; done; }
stop() { kill -9 -- -${P[$1]}; wait ${P[$1]} 2>/dev/null; echo "machine $1 stopped: $(tail -n1 $D/w$1/t1/keep/status.txt | cut -c1-90)"; }
run 1; [ $C = late ] && see 1 "exchange 3" g1; run 2
case $C in stop) see 2 "exchange 2" g1; stop 2; run 2;; lead) see 1 "exchange 2" g1; stop 1; run 1;; new) see 2 "exchange 1" g2; stop 2; rm -rf $D/w2; mk 2; run 2;; newlead) see 1 "exchange 1" g2; stop 1; rm -rf $D/w1; mk 1; run 1;; esac
[ $C = over ] && { until grep -qs FAILED $D/w1/t1/keep/status.txt; do sleep 0.5; done; tail -n1 $D/w1/t1/keep/status.txt; stop 2; exit; }
wait
for k in 1 2; do echo "machine $k: $(grep -c FAILED $D/w$k/t1/keep/status.txt) failed; $(tail -n1 $D/w$k/t1/keep/status.txt); $(sha256sum $D/w$k/t1/nets/{g1,g2,w128}.bin | cut -c1-12 | tr '\n' ' ')"; done; cmp $D/w1/t1/nets/w128.bin $D/w2/t1/nets/w128.bin && cmp $D/w1/t1/nets/g2.bin $D/w2/t1/nets/g2.bin && echo "SAME NETWORKS, case $C"
