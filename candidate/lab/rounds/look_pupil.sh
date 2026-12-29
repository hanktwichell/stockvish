#!/bin/bash
# look_pupil.sh W MYBRANCH H: the one reading of the taught small network (rule: LOG.md, "The taught wide network as a teacher"), on helper 1. Waits until this machine's ten lots of the big match are written and its script has ended, then loss of who won for r8, w4, p1 and p0 on the 150,000 games none of them learned from. H: the folder lab/rounds of the checkout that is there; nothing is checked out, because the match script runs from it.
W=$1; ME=$2; H=$3; SW=$H/../swarm; ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; B=claude/garchomp-helper-6; hub() { python3 $SW/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "look: FAILED, $*"; exit 1; }
until [ $(ls $W/keep/eight/6d5bdcc7/1.*.games | wc -l) = 10 ]; do sleep 30; done; exec 9> $W/lock; flock -w 1800 9 || { echo "something else runs here"; exit 1; }; rm -f $W/hub.index.lock
for x in p1:9c5ffea7 p0:1c90dc37 r8:dcc70495 w4:6d5bda3a; do f=$W/nets/${x%:*}.bin; case $x in p*) hub get $B ${x%:*}.bin $f || die "no $x";; esac; [ "$(sha256sum $f | cut -c1-8)" = ${x#*:} ] || die "$x is another network"; done
hub status "look: reads r8, w4, p1 and p0"
$W/venv/bin/python $H/look.py $W $SW 506 120 r8 w4:w p1 p0 > $W/loss.p1.txt 2> $W/logs/look.p1.err || die "$(tail -1 $W/logs/look.p1.err)"
hub put $W/loss.p1.txt; hub status "look: ALL DONE"
