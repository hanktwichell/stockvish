#!/bin/bash
# abl.sh TAG HARNESS_SPEC ENGINE_KEYS [OPP] [TEAMS] [SEED]: one fast closed-sheet arm, 300 pairs
cd /home/user/stockvish/metagross; export MG_BOOK=/home/user/w/book/book.json
R=/home/user/res; O=${4:-d18}
MG_SET="belief=1:blind=0.3$3" MG_SPEC="$2" TEAMS=${5:-/home/user/dbg/pool6.txt} SEED=${6:-pool} MS=500 PV=2000 bash match/mg.sh /home/user/w mg $O 300 $R/abl-$O-$1 2 > $R/abl-$O-$1.txt 2>&1
