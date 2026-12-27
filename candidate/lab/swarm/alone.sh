#!/bin/bash
# alone.sh W MYBRANCH: what one machine reaches without the others: a64 trained on one part's games only (shards 101, 109, 117, 125), 1,500 and 6,000 steps; the better on the OLD held-out games becomes nets/alone.bin and goes to the branch. Finished steps are skipped. Called by third.sh and worth.sh, which hold the lock.
W=$1; ME=$2; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; ST=${STEPS:-6000}; SH=${SHORT:-1500}; PY=$W/venv/bin/python
i=0; for k in 101 109 117 125; do i=$((i + 1)); for e in .rec .rec.val; do ln -sf c64.$k$e $W/sp/one.$i$e; done; done
for n in $SH $ST; do [ -s $W/nets/alone$n.pt ] || $PY $H/apart.py $W $W/nets/alone$n --init $W/nets/a64.bin --files one.{} --shards 1:4 --parts 1 --mine 0 --procs 4 --local $n --every ${EVERY:-250} --port ${PORT:-29533} >> $W/logs/alone$n.log 2>&1 || { tail -2 $W/logs/alone$n.log > $W/alone.txt; exit 1; }; done
[ -s $W/nets/alone.bin ] || { $PY $H/third.py $W pick $W/nets/alone$SH.bin $W/nets/alone$ST.bin > $W/alone.txt 2>&1 && cp $W/nets/alone$([ "$(tail -1 $W/alone.txt)" = 0 ] && echo $SH || echo $ST).bin $W/nets/alone.bin || exit 1; }
cat $W/logs/alone$SH.log $W/logs/alone$ST.log > $W/train.alone.log; python3 $H/hub.py $W $ROOT $ME $ME put $W/alone.txt $W/nets/alone.bin $W/train.alone.log
