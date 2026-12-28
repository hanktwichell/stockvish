#!/bin/bash
# tell.sh OUT TARGET N76 NETS [GAMES]: the games of the check "Can we tell an engine in time?" (LOG.md), 1,000 games a kind, seed 77, 100 steps, four at a time. No clock in it, so anything may run beside it. Start it again after a stop. Read once with tell.py.
O=$1; T=$2; N=$3; D=$4; cd "$(dirname "$0")"; L=w/mg/salamence/nets/ladder.bin
exec $T/release/tell $D/b64.bin $L w/mg/metagross/teams/dev.txt $O ${5:-1000} 4 77 100 mg:$N:steps=100:floor=1 sal:$D/a64.bin:steps=100 sal:$L:policy=1:floor=0 sal:$D/a64.bin:policy=1:floor=0 sal:$L:policy=1:floor=1 sal:$D/b64.bin:policy=1:floor=0
