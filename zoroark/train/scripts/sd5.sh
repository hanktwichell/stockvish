#!/bin/bash
# sd.sh NAME_A SPEC_A NAME_B SPEC_B GAMES CONCURRENT TAG : two of our players meet on the ladder of the local Showdown server
cd /home/user/vgc-engine; export NODE_PATH=/home/user/cache/node/node_modules:/home/user/vgc-engine/engine/harness/node_modules SHOWDOWN_DIR=/home/user/smogon/pokemon-showdown PILOTS_MODULE=$PWD/ditto/singles/tools/pilot.cjs DITTO_SINGLES=${PLAY:-/home/user/cache/sin/play4}
L=/home/user/cache/sin/local/$7; mkdir -p $L
go() { SHOWDOWN_USER=$1 node /home/user/cache/wt/main/engine/harness/ladder.js --format gen9randombattle --player pilot:$2 --search --games $3 --concurrent $4 --logs $L/$1 > $L/$1.log 2>&1; }
go $1 $2 $5 $6 & go $3 $4 $5 $6 & wait; tail -q -n 2 $L/$1.log $L/$3.log
