#!/bin/bash
# steps.sh ENGINE: steps a 2 s move takes on this machine, on 3 recorded games (match/cases/moves.txt), four ways of playing battles
cd "$(dirname "$0")/.."; Q=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9
run() { env SAL_NET=nets/$2.bin SAL_SET=$Q$3 "$E" < match/cases/moves.txt | grep -o ' steps [0-9]*' | cut -d' ' -f3 | sort -n | awk -v n="$1" '{a[NR]=$1; s+=log($1+1)} END {print n": moves "NR", median "a[int((NR+1)/2)]", quarter "a[int((NR+3)/4)]", three quarters "a[int((3*NR+3)/4)]", geometric mean "exp(s/NR)}'; }
E=${1:-target/release/salamence-engine}
run "narrow (v1.6)" v15-battle ""; run "wide, 8 bits" v15-preview :w8=1; run "narrow, 8 bits" v15-battle :w8=1; run "narrow (again)" v15-battle ""
