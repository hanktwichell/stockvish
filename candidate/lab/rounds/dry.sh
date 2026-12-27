#!/bin/bash
# dry.sh DIR READY: two machines side by side here in miniature, one that trains and one that only makes games, against a local stand-in for GitHub and a local folder instead of the draft release; the training machine is killed in its first training and started again. READY = a folder made by ../swarm/setup.sh.
D=$1; R=$2; H=$(cd "$(dirname "$0")" && pwd); mkdir -p $D/store; git init -q --bare $D/hub.git
for k in 1 2; do git init -q $D/repo$k; git -C $D/repo$k config user.name x; git -C $D/repo$k config user.email x@x; git -C $D/repo$k remote add origin $D/hub.git; mkdir -p $D/w$k/nets; for f in sal venv pool tables.json; do ln -s $R/$f $D/w$k/$f; done; cp $R/nets/*.bin $D/w$k/nets/; done
touch $D/w1/store.on; export GAMES=${GAMES:-40} NEW=8 WIN=12 STEPS=20 EVERY=5 PAIRS=2 STORE=dir:$D/store LOOK=1 LPAIRS=2 ROUNDS=${ROUNDS:-2}
m1() { HUBREPO=$D/repo1 PORT=29571 AFTER="bash $H/round.sh" setsid bash $H/make.sh $D/w1 m1 1001 1040 >> $D/out1.txt 2>&1 & P1=$!; }
m1; HUBREPO=$D/repo2 LEAD=m1 AFTER="bash $H/send.sh" setsid bash $H/make.sh $D/w2 m2 5001 5040 >> $D/out2.txt 2>&1 & P2=$!
until grep -qs "exchange 2 of" $D/w1/logs/r1.log; do sleep 0.2; grep -qs FAILED $D/w?/keep/status.txt && break; done; kill -9 -- -$P1; echo "killed: $(tail -n1 $D/w1/keep/status.txt)"; m1
wait $P2; wait $P1; for k in 1 2; do echo "machine $k"; cat $D/w$k/keep/status.txt; grep -v socket $D/out$k.txt | tail -5; grep -v "socket\|^[0-9]*$" $D/w$k/logs/after.log | tail -5; done; cat $D/w1/rounds.txt; echo "left in the store: $(ls $D/store | wc -l), here: $(ls $D/w1/in/*.rec | wc -l), known: $(wc -l < $D/w1/have.txt), refused: $(cat $D/w1/refused.txt 2>/dev/null | wc -l), twice: $(sort $D/w1/have.txt | uniq -d | wc -l)"; grep "exchange\|goes on" $D/w1/logs/r1.log | cut -c1-150
