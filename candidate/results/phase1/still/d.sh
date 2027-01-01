# trial D: the program that plays the games is made to throw in the middle of a game (results/phase1/still/throw.js): real.sh part 0, then pairs.sh unit 9003
S=SCRATCH; W=$S/still/wd; cd /home/user/vgc-engine; rm -rf "$S/still/wd"; mkdir -p $W/throw; while pgrep -f "pairs.sh $S/pairsrun" > /dev/null; do sleep 5; done
export THROW=$W/throw NODE_OPTIONS="--require /home/user/vgc-engine/candidate/results/phase1/still/throw.js" VS=$S/vs; t() { date -u +%T; }; : > $S/still/d.out
lines() { cat $1 2>/dev/null | wc -l; }
( export TRY=1 SMALL=1 MG_BIN=$S/series/mgt/release/metagross-engine GAMES=3; setsid bash candidate/tracks/port/real/real.sh 0 $W >> $S/still/d.out 2>&1 ) & p=$!; O=$W/try/mg
i=0; for who in ours foe loose; do until [ $(lines $O/begun.read.$i.jsonl) -ge 3 ]; do sleep 1; done; sleep 18; touch $W/throw/$who; echo "$(t) run $i: $who"; i=$((i + 1)); done; wait $p; echo "$(t) real.sh end, exit $?"; ls $W/throw
mkdir -p $W/nets $W/keep; cp $S/pairsrun/nets/* $W/nets/; export SHOWDOWN_DIR=$S/vs/sd/pokemon-showdown TRY_PAIRS=6; setsid bash candidate/match/pairs.sh $W none cleanq 9003 9003 >> $S/still/d.out 2>&1 & p=$!; G=$W/pairs/cleanq/9003
until [ $(lines $G/begun.0.jsonl) -ge 1 ]; do sleep 1; done; sleep 20; touch $W/throw/foe; echo "$(t) unit 9003: foe"; sleep 45; touch $W/throw/loose; echo "$(t) unit 9003: loose"; wait $p; echo "$(t) pairs.sh end, exit $?"; ls $W/throw
