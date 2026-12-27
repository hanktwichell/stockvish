#!/bin/bash
# gen.sh W NET FIRST LAST GAMES: self-play shards FIRST..LAST, GAMES each, one thread a shard, four at a time; the shard's number is its seed, so any machine makes the same file. Salamence's settings for round 10. A finished shard has a .ok with its checksum; an unfinished one starts again.
W=$1; NET=$2; F=$3; L=$4; G=$5; export W NET G
one() { k=$1; o=$W/sp/$(basename $NET .bin).$k; [ -s $o.ok ] && return; cd $W/sal/salamence
  target/release/gen $NET $W/pool/train_all.txt $o.rec $G 1 $k other=nets/human.bin other=nets/ladder.bin more=$W/pool/own.txt:0.12 more=$W/pool/lad.txt:0.25 odd=30 full=0.3 td=0.75 steps=24 mine=12 inner=5 extra=2 fsteps=6 fmine=8 > $o.log 2>&1 && sync $o.rec $o.rec.val && cat $o.rec $o.rec.val | sha256sum | cut -c1-16 > $o.ok.tmp && mv $o.ok.tmp $o.ok; }
export -f one; seq $F $L | xargs -P 4 -I{} bash -c 'one {}'
