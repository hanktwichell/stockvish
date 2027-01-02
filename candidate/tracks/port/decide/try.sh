#!/bin/bash
# try.sh WHO W: the deciding match's runner tried on a machine with AMX, before the manager's go: pairs 0, 1 (Dragonite v1.12) and 40, 41 (Tyranitar v1.10), open and closed, 3 games a run in both arms, 48 games, trial seed, nothing is sent.
# On purpose: everything stands still for 8 s in the first pair (games in both arms must be void and played again); everything is killed in pair 40 and started again (must go on). About an hour with building, nothing beside it. Then read_decide.py on it, without the lines that hold a score. Output: W/try.txt.
set -e; WHO=${1:?}; W=${2:?}; [[ $W = /* ]]; H=$(cd "$(dirname "$0")" && pwd); mkdir -p $W; export TRY=1 GAMES=3; O=$W/try; say() { echo "$(date -u '+%d %H:%M:%S') $*" | tee -a $W/try.txt; }; [ ! -e $O ] || { echo "$O is there already: move it away first"; exit 1; }
go() { setsid bash $H/decide.sh $WHO $W - 0 1 40 41 >> $W/run.txt 2>&1 & p=$!; }
begun() { until grep -qs "$1" $2; do kill -0 $p 2>/dev/null || { say "ENDED EARLY: $(tail -3 $W/run.txt | tr '\n' ' ')"; exit 1; }; sleep 1; done; }      # waits for a line in a record of starts
say "starts"; go; begun '"g":0' $O/dra/begun.read.0.jsonl; sleep 50; say "everything stands still for 8 s"; kill -STOP -- -$p; sleep 8; kill -CONT -- -$p
begun '"g":1' $O/tyr/begun.read.0.jsonl; sleep 40; say "everything killed, started again"; kill -9 -- -$p; sleep 3; go; wait $p && say "played" || say "FAILED: $(tail -3 $W/run.txt | tr '\n' ' ')"; grep 'programs' $O/status.*.txt | tail -1 | tee -a $W/try.txt
D=$W/look; mkdir -p $D; for e in dra tyr; do for f in $O/$e/*.jsonl; do cp $f $D/$e.$(basename $f); done; done; say "void games: $(cat $O/*/void.*.jsonl 2>/dev/null | wc -l), error lines: $(cat $O/*/err.txt 2>/dev/null | wc -l)"
RUNS=4 python3 $H/read_decide.py $D 2>&1 | grep -vE 'The reader less its twin|Without [0-9]+ games|Dragonite v1.12:|Tyranitar v1.10:|sheets:|games [0-9]+ to|  points:' | tee -a $W/try.txt; say "TRIED"
