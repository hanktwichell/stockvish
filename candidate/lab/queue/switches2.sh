#!/bin/bash
# switches2.sh: the full-time run in two arms (LOG.md, "The full-time run: the manager's design"): 10,000 pairs at one second a move, about 29 hours; even pairs: the set of three against none, odd pairs: the set with "answers their likeliest replies" against the set. Start it again after a stop: it plays what is missing. Nothing else may compute beside it.
S=${S:-/tmp/claude-0/s/078040111694/scratchpad}; cd "$(dirname "$0")/.."; D=w/mg/metagross/teams/dev.txt; N=$S/r10; L=w/mg/salamence/nets/ladder.bin; O=$S/many/full.txt
date -u; ARMS=00004500:0,00204500:00004500 MS=1000 $S/many2 100 $D $O 10000 4 7013 $N/b64.bin $N/a64.bin $L 2>> $S/many/slow.txt; date -u; [ $(grep -c ' \.$' $O) = 10000 ] && echo "SWITCHES2 DONE" || echo "SWITCHES2 NOT COMPLETE"
