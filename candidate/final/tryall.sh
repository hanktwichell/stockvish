#!/bin/bash
# tryall.sh W: the final test's programs tried as a whole on a machine with AMX, before the freeze: setup.sh, all eight matches of bar 1 (play.sh), a few units of every job of bars 3 and 4 (meet.sh), read.py. Two to three games each, trial seeds, development teams, nothing is sent, no score is shown. CAND=g4 (ours.sh) picks our build.
# The manager allowed it once, on track 2 (Jan 1, 21:32 UTC): nobody looks at who won, and blind.py takes the winners out into W/blind before anything is pushed; W/keep, W/final1.trial and W/logs stay on the machine and are deleted once the trial is accepted.
# On purpose: in one unit of each runner everything stands still for 8 s (its games must be void and played again), in another everything is killed and started again (must go on). About two hours, nothing beside it. Started again, it skips what is done. Output: W/tryall.txt.
set -e; W=${1:?}; [[ $W = /* ]]; H=$(cd "$(dirname "$0")" && pwd); mkdir -p $W/nets $W/keep; L=$W/tryall.txt; export CAND=${CAND:-g4} PAIRS=2 GAMES=2; say() { echo "$(date -u '+%d %H:%M:%S') $*" | tee -a $L; }; unset FINAL_TEST TEAMS VS
[ $(df --output=avail -BG $W | tail -1 | tr -dc 0-9) -ge ${ROOM:-16} ] || [ -s $W/vs/$CAND.build.txt ] || { echo "less than ${ROOM:-16} GB free"; df -h $W; exit 1; }
[ "$(sha256sum $W/nets/r8.bin 2>/dev/null | cut -c1-8)" = dcc70495 ] || gh api "repos/hanktwichell/vgc-engine/contents/swarm/r8.bin?ref=claude/garchomp-helper-1" -H "Accept: application/vnd.github.raw" > $W/nets/r8.bin; [ "$(sha256sum $W/nets/r8.bin | cut -c1-8)" = dcc70495 ]
say "setup, build $CAND"; OLD=1 bash $H/setup.sh $W/vs > $W/setup.txt 2>&1 || { say "SETUP FAILED: $(tail -3 $W/setup.txt | tr '\n' ' ')"; exit 1; }; say "$(tail -1 $W/setup.txt), ours $(sha256sum $W/vs/$CAND/salamence/target/release/salamence-engine | cut -c1-8)"
# run BLOW SCRIPT JOB FROM TO: BLOW none, still or kill, 60 s after the first game of the first unit has begun
run() { local b=$1 s=$2 j=$3 f=$4 t=$5 o=$W/final1.trial/$3/$4 p; go() { setsid bash $H/$s $W none $j $f $t >> $W/run.txt 2>&1 & p=$!; }
  [ ! -s $W/keep/f1.trial.$j.$f.txz ] || { [ $f = $t ] || b=none; [ $f != $t ] || { say "$j $f is there"; return 0; }; }
  go; if [ $b != none ]; then until grep -qs '"g"' $o/begun.*.jsonl; do kill -0 $p 2>/dev/null || break; sleep 1; done; sleep 60
    if [ $b = still ]; then say "$j $f: everything stands still for 8 s"; kill -STOP -- -$p; sleep 8; kill -CONT -- -$p; else say "$j $f: everything killed, started again"; kill -9 -- -$p; sleep 3; go; fi; fi
  wait $p && say "$j $f to $t done" || say "$j $f to $t FAILED: $(tail -2 $W/run.txt | tr '\n' ' ')"; }
run still play.sh sal-closed 1 1; run kill play.sh dra-open 1 1; for j in sal-open dra-closed tyr-open tyr-closed met-open met-closed; do run none play.sh $j 1 1; done
run still meet.sh ret 1 2; run kill meet.sh str 1 2; run none meet.sh ret 3 6; run none meet.sh str 3 5; for u in 1 52 103 154 205; do run none meet.sh hab $u $u; done; run none meet.sh nor 1 2; run none meet.sh nor 31 32
for b in 1 3 4; do say "read.py, bar $b"; python3 $H/read.py $W/keep $b trial 2>&1 | tee -a $L; done; say "void games: $(cat $W/final1.trial/*/*/void.*.jsonl 2>/dev/null | wc -l), broken starts: $(cat $W/final1.trial/*/*/begun.*.jsonl | grep -c '"died"' || true)"; rm -rf $W/blind; say "$(python3 $H/blind.py $W/keep $W/blind 2>&1 | tail -1)"; say "ALL TRIED"
