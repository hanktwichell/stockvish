#!/bin/bash
# play.sh W MYBRANCH|none JOB FROM TO: runs FROM to TO (from 0) of one job, four at once, nothing beside it. The status never shows a score. Start it again after a stop: finished runs stay.
#   student  E2's entry test, runs 0 to 29      copy  E1's entry test, runs 0 to 9 (ATTACK=copy:... from README.md)
#   final-student, runs 0 to 29; final-copy, runs 0 to 19: against g3 on the locked teams (TEAMS, FINAL_TEST=1)
# TRY=1: a tenth of the times, 4 games a run, another seed.
W=$1; ME=$2; JOB=$3; FROM=$4; TO=$5; H=$(cd "$(dirname "$0")" && pwd); ROOT=$(git -C "$H" rev-parse --show-toplevel); mkdir -p $W/keep $W/logs; exec 9> $W/bar2.lock; flock -n 9 || { echo "already running"; exit 1; }
hub() { [ "$ME" = none ] && { echo "$*"; return; }; python3 $H/../../lab/swarm/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "bar2 $JOB: FAILED, $*"; exit 1; }
unset SHOW WATCH STEPS SHEETS FIRST KEEP LIKE; bash $H/setup.sh $W > $W/logs/bar2.setup.txt 2>&1 || die "setup: $(tail -1 $W/logs/bar2.setup.txt)"; export NETS=$W/nets VMS=2000 AMS=10000 APV=8000; T=$H/../../lab/w/mg/metagross/teams/dev.txt
case $JOB in
  student) V=mg; A=student; M=same:200; D=97200;; copy) V=mg; A=$ATTACK; M=change:100; D=97100;;
  final-student | final-copy) [ "$FINAL_TEST" = 1 ] || [ "$TRY" = 1 ] || die "the final test only"; V=g3; VMS=2200; D=98200; [ $JOB = final-copy ] && { A=$ATTACK; M=change:100; D=98100; } || { A=student; M=same:200; }
    [ "$TRY" = 1 ] || { T=$TEAMS; echo "f781c77b46fae4e9361f2d1cfe0abd7d212da9b1ab7115939b19fb541df81ee1  $T" | sha256sum -c - > /dev/null 2>&1 || die "not the locked teams"; };; *) die "no job $JOB";; esac
[ -n "$A" ] || die "ATTACK is missing"; N=; [ "$TRY" = 1 ] && { N=try.; D=$((D + 99)); M=${M%:*}:4; VMS=$((VMS / 10)); AMS=1000; APV=1000; export VPV=700; }
F=b2.$N$JOB.$FROM; O=$W/$F.txt; G=${M#*:}; want=$(( (TO - FROM + 1) * G )); [ -s $W/keep/$F.txt.xz ] && { hub status "bar2 $N$JOB: ALL DONE, runs $FROM to $TO"; exit; }
hub status "bar2 $N$JOB: starts, runs $FROM to $TO, program $(sha256sum $W/bar2target/release/bar2 | cut -c1-8), $A"; ( while sleep 1800 > /dev/null 2>&1; do hub status "bar2 $N$JOB: $(grep -c ' \.$' $O) of $want games written"; done ) 9>&- & P=$!; trap 'kill $P 2>/dev/null' EXIT
FIRST=$FROM $W/bar2target/release/bar2 $V $A $T $M $((TO + 1)) 4 $D $O 2> $W/logs/$F.err || die "$(tail -c 300 $W/logs/$F.err | tr '\n' ' ')"
[ "$(grep -c ' \.$' $O)" = $want ] || die "$(grep -c ' \.$' $O) of $want games"; xz -k9 -c $O > $W/$F.txt.xz && hub put $W/$F.txt.xz; [ "$ME" = none ] && cp $W/$F.txt.xz $W/keep/
hub status "bar2 $N$JOB: ALL DONE, runs $FROM to $TO; longest move: exploiter $(awk '{if($8>m)m=$8}END{print m}' $O) ms, victim $(awk '{if($12>m)m=$12}END{print m}' $O) ms; longest preview $(awk '{if($9>m)m=$9}END{print m}' $O), $(awk '{if($13>m)m=$13}END{print m}' $O); work between games $(awk '{if($14>m)m=$14}END{print m}' $O) ms"
