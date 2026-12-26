#!/bin/bash
# hx.sh SPEC1 SPEC2 GAMES SEED [extra battle.js args]: random-format games in the harness
cd /home/user/vgc-engine/engine; export VGC_FORMAT=gen9championsrandomdoublesbattle SHOWDOWN_DIR=/home/user/cache/rand/ps ENGINE_DUMP=/home/user/cache/rand/dump
node harness/battle.js --p1 "$1" --p2 "$2" --games $3 --seed $4 --teams /home/user/cache/rand/teams_js.txt --jobs 4 "${@:5}" 2>&1
