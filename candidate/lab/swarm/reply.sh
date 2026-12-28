#!/bin/bash
# reply.sh W OUTDIR WITH FOE PAIRS SEED: the lever "answer their likeliest reply" (LOG.md, Dec 28). b64 with (WITH=1) or without (0) the setting against FOE, one second a move, open sheets, random fours, development teams, both sides seeing everything. FOE: mg (Metagross's search with the older n76) or people (the network that copies ladder players, drawing its moves). Resumable; a clock, so nothing beside it. NOT to be started before its rule stands in the log.
W=$1; O=$2; R=$3; F=$4; N=$5; SEED=$6; cd "$(dirname "$0")/.."; Z="ms=1000:floor=1"; mkdir -p $O
case $F in mg) B="mg:$W/nets/n76.bin:$Z";; people) B="sal:w/mg/salamence/nets/ladder.bin:policy=1:floor=0";; *) exit 2;; esac
${CL:-$W/target/release/cl} "sw:$W/nets/b64.bin:$Z:ph=0:pe=0:ps=0:cap=0:reply=$R" "$B" $N 4 $SEED w/mg/metagross/teams/dev.txt $O/$F.$R.$SEED.txt same > $O/$F.$R.$SEED.log 2>&1
