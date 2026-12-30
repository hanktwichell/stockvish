#!/bin/bash
# run.sh WORKTREE OUT: the 48,000 simulator games of README.md. WORKTREE is Salamence v1.3 (c281c1019) with habit.patch applied and built
# (RUSTFLAGS="-C target-cpu=native" cargo build --release --bin arena). Finished matches stay when it is started again. Nothing shows a score.
W=$1; O=$2; mkdir -p $O; cd $W/salamence; A=${CARGO_TARGET_DIR:-$W/target}/release/arena; P=${PAIRS:-1000}
N=sal:nets/salamence.bin:steps=100:floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5
for k in 1 2 3 4 5 6 7 8 10 11 12 14; do for arm in plain told; do o=$O/$arm.$k; [ -s $o.txt ] && continue
  [ $arm = plain ] && x=$N:watch=1 || x=$N:told=$k
  EACH=$o.pairs $A $x $N:hab=$k $P 4 $((61000 + 10 * k)) teams/dev.txt same > $o.tmp 2>&1 && grep -q " over $((2 * P)) games" $o.tmp && [ $(wc -l < $o.pairs) = $P ] && mv $o.tmp $o.txt || { echo "$(date -u +%H:%M) FAILED $arm.$k" >> $O/status; exit 1; }
  echo "$(date -u +%H:%M) $arm.$k done" >> $O/status; done; done; echo "$(date -u +%H:%M) ALL DONE" >> $O/status
