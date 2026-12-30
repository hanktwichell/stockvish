#!/bin/bash
# tune.sh W MYBRANCH|none K...: settings number K (1 to 6) of the copy (README.md) against g3 on development teams, a fifth of all times, 1,000 games each, seed 97001, four at once, nothing beside it. One setting a machine.
# Results go to the branch as tune.ASKS.MS.TRUST.txt.xz; the status shows no score. A setting that was finished isn't played again.
W=$1; ME=$2; shift 2; H=$(cd "$(dirname "$0")" && pwd); ROOT=$(git -C "$H" rev-parse --show-toplevel); mkdir -p $W/keep $W/logs; exec 9> $W/bar2.lock; flock -n 9 || { echo "already running"; exit 1; }
hub() { [ "$ME" = none ] && { echo "$*"; return; }; python3 $H/../../lab/swarm/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "bar2 tune: FAILED, $*"; exit 1; }
unset SHOW WATCH STEPS SHEETS FIRST KEEP LIKE; bash $H/setup.sh $W > $W/logs/bar2.setup.txt 2>&1 || die "setup: $(tail -1 $W/logs/bar2.setup.txt)"; export NETS=$W/nets VMS=440 VPV=1360 AMS=2000 APV=1600; ALL=(x 3:400:0.75 3:400:1 6:200:0.75 6:200:1 4:200:0.75 4:200:1)
for k in "$@"; do IFS=: read n t q <<< ${ALL[$k]}; [ -n "$q" ] || die "no setting $k"; f=tune.$n.$t.$q.txt; o=$W/$f; [ -s $W/keep/$f.xz ] && continue; hub status "bar2 tune: setting $k starts, program $(sha256sum $W/bar2target/release/bar2 | cut -c1-8)"
  $W/bar2target/release/bar2 g3 copy:asks=$n:askms=$t:trust=$q:pvasks=3:pvaskms=300 $H/../../lab/w/mg/metagross/teams/dev.txt change:100 10 4 97001 $o 2> $W/logs/$f.err || die "setting $k: $(tail -c 300 $W/logs/$f.err | tr '\n' ' ')"
  [ "$(grep -c ' \.$' $o)" = 1000 ] || die "setting $k: $(grep -c ' \.$' $o) of 1000 games"; xz -k9 -c $o > $W/$f.xz && hub put $W/$f.xz; [ "$ME" = none ] && cp $W/$f.xz $W/keep/; hub status "bar2 tune: setting $k done"; done; hub status "bar2 tune: ALL DONE, settings $*"
