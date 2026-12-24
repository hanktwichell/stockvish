#!/usr/bin/env bash
# share.sh ACCOUNT FIRST   the account plays its normal ladder rounds (ace.sh) and best of three (bo3.sh) in turns of 45 minutes, FIRST (normal|bo3) first.
# Side by side they starve the normal ladder: Showdown cancels all of an account's searches whenever one of its games starts, and a top-rated account needs a long search
# (Dec 24: 56 cancelled searches and 1 game, against 11 and 13 before). The two accounts take opposite halves, so they don't wait for each other's searches either.
# Each turn ends by the usual stop files, so open games are finished. Stop all: touch $S/STOP-share-ACCOUNT (open games are finished too).
S=${LAD:-/tmp/claude-0/s/101101452924/scratchpad/ladder}; P=${1:?stockvishbot|stockvishtyranitar}; W=${2:?normal|bo3}; TURN=${TURN:-2700}; POLL=${POLL:-5} MIN=${MIN:-60}
case $P in stockvishbot) ACE=stockvishdragonite ;; stockvishtyranitar) ACE=stockvishtyranitar ;; *) echo "unknown account $P"; exit 2 ;; esac
runs() { case $1 in normal) pgrep -f "^bash $S/ace.sh $ACE\$" ;; bo3) pgrep -f "^bash $S/bo3.sh $P\$" ;; esac >/dev/null; }
begin() { case $1 in
  normal) rm -f $S/STOP-$P $S/STOP-$ACE; setsid nohup bash $S/ace.sh $ACE >> $S/ladder-$ACE.log 2>&1 < /dev/null & ;;
  bo3) rm -f $S/STOP-$P-bo3; setsid nohup bash $S/bo3.sh $P >> $S/ladder-$P-bo3.log 2>&1 < /dev/null & ;; esac; }
finish() { runs $1 || return 0
  while runs $1; do case $1 in normal) touch $S/STOP-$P $S/STOP-$ACE ;; bo3) touch $S/STOP-$P-bo3 ;; esac; sleep $POLL; done;   # again and again: a run that is just starting clears the file
  case $1 in normal) rm -f $S/STOP-$P $S/STOP-$ACE ;; bo3) rm -f $S/STOP-$P-bo3 ;; esac; }
over() { [ -e $S/STOP-share-$P ]; }
while :; do
  O=$([ $W = normal ] && echo bo3 || echo normal); finish $O
  over && { finish $W; echo "=== $P: stopped"; exit 0; }
  runs $W || begin $W; echo "=== $P: $W at $(date -u +%H:%M:%S)"; e=$(( $(date +%s) + TURN )); sleep $POLL
  while [ $(date +%s) -lt $e ] && runs $W && ! over; do sleep $POLL; done
  [ $(( e - $(date +%s) )) -lt $(( TURN - MIN )) ] || sleep $MIN   # it had nothing to play
  W=$O
done
