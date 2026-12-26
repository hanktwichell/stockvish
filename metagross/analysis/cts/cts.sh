#!/bin/bash
# closed-sheet headroom matches: n122 against itself in the real harness, 400 steps a move, floor=1, 600 pairs each, SEED=cts1
# cts.sh [NAME...]: only the named matches; W (versus/setup.sh's folder), OUT (records), SEED; n122 is nets/metagross.bin
cd "$(dirname "$0")/../.."; M=$PWD; W=${W:-/home/user/w}; OUT=${OUT:-$M/analysis/cts/fixed}; ONLY=" $* "
export MG_NET=$M/nets/metagross.bin MG_BOOK=$W/book/book.json MG2_BIN=$M/analysis/cts/mg2.sh MG2_EXE=$M/target/release/metagross-engine THINK=1 LOGS=1 SEED=${SEED:-cts1} MS=2000 PV=1000
F="floor=1:steps=400"; B="belief=1:blind=0.3:$F"
run() { # name, A sheets, A set, B set, cheat
  [ "$ONLY" != "  " ] && [[ $ONLY != *" $1 "* ]] && return
  [ -f $OUT/$1/done ] && return; mkdir -p $OUT
  MG_SHEETS=$2 MG_SET=$3 MG2_SET=$4 MG_CHEAT=$5 bash match/mg.sh $W mg mg2 600 $OUT/$1 4 > $OUT/$1.txt 2>&1 && touch $OUT/$1/done
}
run open_belief ots "$F" "$B" ""
run open_plain ots "$F" "$F" ""
run belief_plain cts "$B" "$F" ""
run items_belief cts "$B" "$B" items
run moves_belief cts "$B" "$B" moves
run abil_belief cts "$B" "$B" abil
run backs_belief cts "$B" "$B" backs
run sp_belief cts "$B" "$B" sp
# honest chances (sharpen=1) against the default (sharpen=2, the belief says more than it knows)
MG_BELIEF=sharpen=1 run honest_belief cts "$B" "$B" ""
# how the guesses are used: sixteen guessed worlds a move against the default six; beliefs without the blind opponent against with it
run worlds16 cts "$B:worlds=16" "$B" ""
run noblind cts "belief=1:$F" "$B" ""
