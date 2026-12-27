#!/bin/bash
# switches1.sh: first run of all switches (LOG.md, "All switches in one run" and later rules): 34,000 pairs at 100 steps, then 8,500 at 400, about 4 hours each. Fixed numbers of pairs, so a restart changes nothing: start it again and it plays what is missing.
S=${S:-/tmp/claude-0/s/078040111694/scratchpad}; cd "$(dirname "$0")/.."; D=w/mg/metagross/teams/dev.txt; N=$S/r10; L=w/mg/salamence/nets/ladder.bin; O=$S/many
date -u; $S/many1 100 $D $O/run100.txt 34000 4 7011 $N/b64.bin $N/a64.bin $L; date -u; $S/many1 400 $D $O/run400.txt 8500 4 7012 $N/b64.bin $N/a64.bin $L; date -u; [ $(grep -c ' \.$' $O/run100.txt) = 34000 ] && [ $(grep -c ' \.$' $O/run400.txt) = 8500 ] && echo "SWITCHES DONE" || echo "SWITCHES NOT COMPLETE"
