#!/bin/bash
# check.sh W: does this machine play as the first one did? 200 games of fixed seed by c64 and 10 quick match pairs of c64 against b64; prints one line of checksums to compare with reference.txt.
W=$1; rm -rf $W/chk; mkdir -p $W/chk/sp $W/chk/pool; ln -s $W/sal $W/chk/sal; cp $W/pool/*.txt $W/chk/pool/; bash "$(dirname "$0")/gen.sh" $W/chk $W/nets/c64.bin 1 4 50
S=steps=48:mine=14:theirs=14:inner=5:floor=1; cd $W/sal/salamence; m=$(target/release/arena sal:$W/nets/c64.bin:$S sal:$W/nets/b64.bin:$S 10 4 5 teams/dev.txt same | grep -o "[0-9.]*% ± [0-9.]* over [0-9]* games, [0-9.]* turns" | head -1)
echo "tables $(sha256sum < $W/tables.json | cut -c1-16) pools $(cat $W/pool/train_all.txt $W/pool/lad.txt $W/pool/own.txt | sha256sum | cut -c1-16) games $(cat $W/chk/sp/c64.{1,2,3,4}.ok | tr '\n' ' ')match $m"
