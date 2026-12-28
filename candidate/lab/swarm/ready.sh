#!/bin/bash
# ready.sh W MYBRANCH COMMAND ...: makes a fresh helper machine ready (setup.sh, check.sh against reference.txt, the lab folder), then runs COMMAND, for example: ready.sh /root/swarm BRANCH bash candidate/lab/swarm/price.sh /root/swarm BRANCH 0 9999. Again after a stop: skips what is done.
W=$1; ME=$2; shift 2; H=$(cd "$(dirname "$0")" && pwd); LAB=$(dirname $H); ROOT=$(git -C "$H" rev-parse --show-toplevel); mkdir -p $W/{x,keep,logs}; hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "ready: FAILED, $1: $(tail -4 $2 | tr '\n' ' ' | cut -c1-600)"; exit 1; }
exec 8> $W/lock.ready; flock -w 30 8 || { echo "already running"; exit; }
if [ ! -e $W/ready.ok ]; then hub status "ready: start, up since $(uptime -s), $(lscpu | grep -m1 'Model name' | tr -s ' ')"
  bash $H/setup.sh $W > $W/logs/setup.log 2>&1 || die setup $W/logs/setup.log
  [ -s $W/check.txt ] || { bash $H/check.sh $W > $W/check.tmp 2> $W/logs/check.log && mv $W/check.tmp $W/check.txt; }; cmp -s $W/check.txt $H/reference.txt || die "NOT THE SAME PLAY as reference.txt" $W/check.txt
  export CARGO_TARGET_DIR=$W/target; [ -e $LAB/w/mg/salamence/nets/habit.json ] || { mkdir -p $W/labw; [ -e $LAB/w ] || ln -s $W/labw $LAB/w; bash $LAB/setup.sh > $W/logs/lab.txt 2>&1; [ -e $LAB/w/mg/salamence/nets/habit.json ] || die lab $W/logs/lab.txt; }
  touch $W/ready.ok; hub status "ready: same play, going on"; fi
exec 8>&-; "$@"
