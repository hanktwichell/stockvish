#!/bin/bash
# switches2.sh: the full-time run (LOG.md, "Proposed rule: the second run at full time"): 10,000 pairs at one second a move, about 29 hours. A fixed number of pairs: after a stop start it again and it plays what is missing. Nothing else may compute beside it.
S=${S:-/tmp/claude-0/s/078040111694/scratchpad}; cd "$(dirname "$0")/.."; D=w/mg/metagross/teams/dev.txt; N=$S/r10; L=w/mg/salamence/nets/ladder.bin; O=$S/many/full.txt
date -u; ONLY=50204580 MS=1000 $S/many1 100 $D $O 10000 4 7013 $N/b64.bin $N/a64.bin $L; date -u; [ $(grep -c ' \.$' $O) = 10000 ] && echo "SWITCHES2 DONE" || echo "SWITCHES2 NOT COMPLETE"
