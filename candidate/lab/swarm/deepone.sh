#!/bin/bash
# deepone.sh W PARENT GAMES OUTDIR SHARD: one shard of long games (deep.sh, deepgames.sh): 96 steps on three turns in ten, 24 on the others, everything else as in gen.sh. The shard's number is its seed, so any machine makes the same file. A finished shard has a .ok with its checksum.
W=$1; P=$2; G=$3; k=$5; o=$4/deep.$k; [ -s $o.ok ] && exit; cd $W/sal/salamence
target/release/gen $P $W/pool/train_all.txt $o.rec $G 1 $k other=nets/human.bin other=nets/ladder.bin more=$W/pool/own.txt:0.12 more=$W/pool/lad.txt:0.25 odd=30 full=0.3 td=0.75 steps=96 mine=12 inner=5 extra=2 fsteps=24 fmine=8 > $o.log 2>&1 && sync $o.rec $o.rec.val && cat $o.rec $o.rec.val | sha256sum | cut -c1-16 > $o.ok.tmp && mv $o.ok.tmp $o.ok
