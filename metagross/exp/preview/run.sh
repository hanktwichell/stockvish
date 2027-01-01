#!/bin/bash
# Match 1 of README.md: exp/preview/run.sh [FIRST_SEED (501)], from metagross/ after building. Four matches of 500 pairs; finished ones are skipped.
cd "$(dirname "$0")/../.."; O=data/pv; mkdir -p $O; X=mg:nets/metagross.bin:steps=100:floor=1:pv=2000; F=${1:-501}
for s in $(seq $F $((F+3))); do [ -s $O/m$s.txt ] || { target/release/arena $X:share=1 $X 500 4 $s teams/dev.txt > $O/m$s.tmp 2>/dev/null && mv $O/m$s.tmp $O/m$s.txt; }; done
cat $O/m5*.txt
