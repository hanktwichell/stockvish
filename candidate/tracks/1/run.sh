#!/bin/bash
# run.sh STAGE PART WORKDIR: part PART (0 to 9) of a stage of STRANGERS.md (drawer, copy, switcher; runs, games a run, uncounted first games and seed in size.txt), on one of our machines; WORKDIR is a folder of its own. Fixed steps, but previews go by the clock: nothing else may compute beside it.
# Makes the bench and the program, plays a small fixed set and stops if it comes out differently here, then plays whole runs, each with both arms on this machine. Goes on after a stop. Shows no score. Raw files go unread to the branch this machine is on, every hour and at the end.
set -e; cd "$(dirname "$0")"; H=$PWD; G=${1:?}; K=${2:?}; W=${3:?}; unset STEPS SHOW KEEP; mkdir -p "$W"; W=$(cd "$W" && pwd); [ $(nproc) -ge 4 ]; [[ $K =~ ^[0-9]$ ]]
B=$(git branch --show-current); [[ $B =~ ^claude/garchomp-(helper-[1-8]|track-[16])$ ]] || { echo "branch $B"; exit 1; }
grep -q amx_tile /proc/cpuinfo && grep -q avx512_vnni /proc/cpuinfo || { echo "no AMX or no VNNI"; exit 1; }
[ "$(sha256sum src/reader.rs | cut -c1-16)" = 66e53977adcd9e9b ] || { echo "not the learner of the ceiling"; exit 1; }
[ "$(cat ../../lab/src/lib.rs ../../lab/src/sal.rs ../../lab/metagross.patch | sha256sum | cut -c1-16)" = fcc57d5e43a7495b ] || { echo "candidate/lab is not that of track 1's commit"; exit 1; }
bash setup.sh $W/target $W/nets > $W/setup.txt 2>&1 || { tail -5 $W/setup.txt; exit 1; }; grep -q Finished $W/setup.txt || { tail -5 $W/setup.txt; exit 1; }; P=$W/target/release/track1; export NETS=$W/nets
foe() { local c="sal:$H/../../lab/w/mg/salamence/nets/ladder.bin:policy=1:floor=0:pfloor=0:pv=$2"; case $1 in drawer) echo "sal:$NETS/a64.bin:policy=1:floor=0:pfloor=0:pv=$2";; copy) echo "$c";; switcher) echo "turn;3;mg:$NETS/n76.bin:steps=$3:floor=1:pfloor=0.15:pv=$2;$c";; *) echo "stage $1" >&2; exit 2;; esac; }
# the same program? previews without a clock, 60 steps, trial seed; everything but the seconds
C=$(mktemp -d $W/same.XXXX); for g in drawer switcher; do PV=0 $P play learn same "$(foe $g 0 60)" 60 4 5 4 910990 $C/$g; done; Y=$(for g in drawer switcher; do sort -n -k1,1 -k2,2 $C/$g; done | awk '{$6=""; print}' | sha256sum | cut -c1-16)
[ "$Y" = "$(cat same.sum)" ] || { echo "PLAYS DIFFERENTLY: $Y, wanted $(cat same.sum)"; exit 1; }; [ "$TRY" != 1 ] || { echo "same program"; exit 0; }
read -r _ R T _ Z < <(grep "^$G " size.txt); [ -n "$Z" ]; N=$((R / 10)); [ $((N % 4)) = 0 ]
# nothing heavy beside it: over ten seconds the machine must be nine tenths idle
idle() { awk '/^cpu /{print $5 + $6, $2 + $3 + $4 + $5 + $6 + $7 + $8 + $9}' /proc/stat; }; read -r a b < <(idle); sleep 10; read -r c d < <(idle); [ $((10 * (c - a))) -ge $((9 * (d - b))) ] || { echo "something computes here: only $((100 * (c - a) / (d - b)))% idle"; ps -eo pcpu,etime,args --sort=-pcpu | head -5 | cut -c1-120; exit 1; }
exec 8> $W/lock; flock -n 8 || { echo "already running here"; exit 1; }
F=$(foe $G 100 1800); A=$((K * N)); E=$((A + N)); O=$W/$G; mkdir -p $O; say() { echo "$(date -u '+%d %H:%M') $*" | tee -a $O/$G.$K.status; }
save() { local r=$H/raw/strangers; mkdir -p $r; cp $O/$G.$K.status $r/; for a in twin learn; do xz -9c $O/$G.$K.$a.txt > $r/$G.$K.$a.txt.xz; done; git add $r; git commit -qm "Garchomp track 1: raw games of the strangers' test, $G part $K, unread" || true; for i in 1 2 3 4; do git push -q origin HEAD 2>> $W/push.txt && return; sleep $((2 ** i)); done; say "push failed"; }
say "$G part $K starts, runs $A to $((E - 1)), $(sha256sum $P | cut -c1-12)"; touch $O/$G.$K.{twin,learn}.txt; Q=$((N / 5 / 4 * 4)); at=$SECONDS
for ((x = A; x < E; x = y)); do y=$((x + Q)); [ $((E - y)) -ge $Q ] || y=$E; for a in twin learn; do FIRST=$x $P play $a same "$F" 1800 $y $T 4 $Z $O/$G.$K.$a.txt 2>> $O/err.txt || { say "FAILED $a"; save; exit 1; }; done; say "runs to $((y - 1))"; [ $((SECONDS - at)) -lt 3600 ] || { save; at=$SECONDS; }; done
for a in twin learn; do [ "$(wc -l < $O/$G.$K.$a.txt)" = $((N * T)) ] || { say "FAILED count $a"; exit 1; }; done; say "ALL DONE $G part $K"; save
