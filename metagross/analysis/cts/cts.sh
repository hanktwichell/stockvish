#!/bin/bash
# closed-sheet headroom matches: n122 against itself in the real harness, 400 steps a move, floor=1, 600 pairs each, SEED=cts1
cd /home/user/stockvish/metagross
export MG_NET=/home/user/nets/n122.bin MG_BOOK=/home/user/w/book/book.json MG2_BIN=/home/user/bin/mg2.sh THINK=1 LOGS=1 SEED=cts1 MS=2000 PV=1000
F="floor=1:steps=400"; B="belief=1:blind=0.3:$F"
run() { # name, A sheets, A set, B set, cheat
  [ -f /home/user/cts/$1/done ] && return
  MG_SHEETS=$2 MG_SET=$3 MG2_SET=$4 MG_CHEAT=$5 bash match/mg.sh /home/user/w mg mg2 600 /home/user/cts/$1 4 > /home/user/cts/$1.txt 2>&1 && touch /home/user/cts/$1/done
}
run open_belief ots "$F" "$B" ""
run open_plain ots "$F" "$F" ""
run belief_plain cts "$B" "$F" ""
run items_belief cts "$B" "$B" items
run moves_belief cts "$B" "$B" moves
run abil_belief cts "$B" "$B" abil
run backs_belief cts "$B" "$B" backs
run sp_belief cts "$B" "$B" sp
