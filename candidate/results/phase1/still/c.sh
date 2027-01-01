# trial C: the blow trial A dealt too late: pairs.sh killed in the middle of its games and started again (unit 9002); then trial B
S=SCRATCH; W=$S/still/wa; cd /home/user/vgc-engine; export VS=$S/vs SHOWDOWN_DIR=$S/vs/sd/pokemon-showdown TRY_PAIRS=6
go() { setsid bash candidate/match/pairs.sh $W none cleanq 9002 9002 >> $S/still/c.out 2>&1 & p=$!; }
t() { date -u +%T; }; : > $S/still/c.out; go; until [ -s $W/pairs/cleanq/9002/begun.0.jsonl ]; do sleep 2; done; sleep 65
echo "$(t) everything killed"; kill -9 -- -$p; sleep 2; pgrep -fa 'clock.py|pairs.js' ; wc -l $W/pairs/cleanq/9002/*.jsonl; go; echo "$(t) started again"; wait $p; echo "$(t) end, exit $?"
bash $S/still/b.sh
