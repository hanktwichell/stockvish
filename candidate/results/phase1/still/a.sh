# trial A: pairs.sh, job cleanq with 3 pairs a part (TRY_PAIRS=6), a workdir of its own: (1) the whole group stopped for 8 s, (2) an engine killed, (3) an engine alone stopped for 9 s, (4) everything killed and started again
S=SCRATCH; W=$S/still/wa; cd /home/user/vgc-engine; rm -rf "$S/still/wa"; mkdir -p $W/nets $W/keep; cp $S/pairsrun/nets/* $W/nets/; export VS=$S/vs SHOWDOWN_DIR=$S/vs/sd/pokemon-showdown TRY_PAIRS=6
go() { setsid bash candidate/match/pairs.sh $W none cleanq 9001 9001 >> $S/still/a.out 2>&1 & p=$!; }
t() { date -u +%T; }; : > $S/still/a.out; go; until [ -s $W/pairs/cleanq/9001/begun.0.jsonl ]; do sleep 2; done; sleep 40
echo "$(t) whole group stopped for 8 s"; kill -STOP -- -$p; sleep 8; kill -CONT -- -$p; sleep 75
q=$(pgrep -x salamence-engin | head -1); echo "$(t) engine $q killed"; kill -9 $q; sleep 75
q=$(pgrep -x salamence-engin | head -1); echo "$(t) engine $q alone stopped for 9 s"; kill -STOP $q; sleep 9; kill -CONT $q; sleep 75
echo "$(t) everything killed"; kill -9 -- -$p; sleep 2; go; echo "$(t) started again"; wait $p; echo "$(t) end, exit $?"
