#!/bin/bash
# ../1/run.sh for the form we could ship (`seen`: README.md here); stages ceil1 and ceil2 (one six throughout against the two engines), copy2, switcher2. Changed: the arm, the two checks that it is the right program, the stages' names. The rest is that file.
# run.sh STAGE PART WORKDIR [HUBW]: part PART (0 to 9) of a stage of ../1/STRANGERS.md (ceil1, ceil2, copy2, switcher2; runs, games a run, uncounted first games and seed in size.txt), on one of our machines; WORKDIR is a folder of its own. Fixed steps, but previews go by the clock: nothing else may compute beside it.
# Parts belong to branches: 0 claude/garchomp-track-1, 1 to 8 claude/garchomp-helper-1 to 8, 9 claude/garchomp-track-6. A helper names HUBW, its work folder whose keep/ holds everything on its branch (hub.py rebuilds the branch from it).
# Makes the bench and the program, plays a small fixed set and stops if it comes out differently here (TRY=1: ends there), then plays whole runs, each with both arms on this machine. Goes on after a stop. Shows no score.
# Raw files go unread to the machine's own branch every hour and at the end. ALL DONE is written only once the branch holds the same bytes as this machine.
set -e; cd "$(dirname "$0")"; H=$PWD; G=${1:?}; K=${2:?}; W=${3:?}; V=; unset STEPS SHOW KEEP PV ALL PLACE AUDIT FOG; [[ $W = /* && ${4:-/} = /* ]] || { echo "WORKDIR and HUBW as full paths, please"; exit 1; }; mkdir -p "$W"; W=$(cd "$W" && pwd); [ $(nproc) -ge 4 ]; [[ $K =~ ^[0-9]$ ]]
RO=$(git rev-parse --show-toplevel)
case $K in 0) ME=claude/garchomp-track-1;; 9) ME=claude/garchomp-track-6;; *) ME=claude/garchomp-helper-$K;; esac
if [ $K = 0 ] || [ $K = 9 ]; then [ "$(git branch --show-current)" = $ME ] || { echo "part $K is played on $ME, this checkout stands on '$(git branch --show-current)': git checkout $ME, or take your own part"; exit 1; }
else V=${4:?a helper needs HUBW, the work folder whose keep/ holds its results}; V=$(cd "$V" && pwd); [ -s $V/keep/status.txt ] || { echo "$V/keep/status.txt isn't there: wrong folder, saving from it would wipe $ME"; exit 1; }
  git fetch -q origin +refs/heads/$ME:refs/track1/me || { echo "cannot fetch $ME"; exit 1; }
  # the folder must be this branch's: both status files grow only at the end, so they begin alike; and nothing on the branch may be missing in keep/
  [ "$(git cat-file -p refs/track1/me:swarm/status.txt | head -1)" = "$(head -1 $V/keep/status.txt)" ] || { echo "$V/keep is not the folder of $ME: part $K belongs to that helper alone"; exit 1; }
  for f in $(git -C $RO ls-tree -r --name-only refs/track1/me -- swarm/ | sed 's,^swarm/,,'); do [ -e $V/keep/$f ] || { echo "$f stands on $ME but not in $V/keep: saving would delete it"; exit 1; }; done; fi
grep -q amx_tile /proc/cpuinfo && grep -q avx512_vnni /proc/cpuinfo || { echo "no AMX or no VNNI"; exit 1; }
[ "$(cat src/reader.rs src/main.rs | sha256sum | cut -c1-16)" = "$(cat src.sum)" ] || { echo "not the program of src.sum"; exit 1; }
[ "$(cat ../../lab/src/lib.rs ../../lab/src/sal.rs ../../lab/metagross.patch | sha256sum | cut -c1-16)" = fcc57d5e43a7495b ] || { echo "candidate/lab is not that of track 1's commit"; exit 1; }
bash setup.sh $W/target $W/nets > $W/setup.txt 2>&1 || { tail -5 $W/setup.txt; exit 1; }; grep -q Finished $W/setup.txt || { tail -5 $W/setup.txt; exit 1; }; P=$W/target/release/track1; export NETS=$W/nets
foe() { local c="sal:$H/../../lab/w/mg/salamence/nets/ladder.bin:policy=1:floor=0:pfloor=0:pv=$2"; case $1 in drawer) echo "sal:$NETS/a64.bin:policy=1:floor=0:pfloor=0:pv=$2";; ceil1) echo "mg:$NETS/n76.bin:steps=$3:floor=1:pfloor=0.15:pv=$((3 * $2))";; ceil2) echo "sw:$NETS/a64.bin:steps=$3:pv=$((3 * $2)):people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:learn=1:floor=1:pfloor=1";; copy2) echo "$c";; switcher2) echo "turn;3;mg:$NETS/n76.bin:steps=$3:floor=1:pfloor=0.15:pv=$2;$c";; *) echo "stage $1" >&2; exit 2;; esac; }
# the same program? previews without a clock, 60 steps, trial seed; everything but the seconds
# same.sum: line 1 the old learner, which must still play the games ../1 demanded of it; lines 2 and 3 the two arms, which see only the log
C=$(mktemp -d $W/same.XXXX); Y=$(for a in learn seen twin; do for g in drawer switcher2; do PV=0 $P play $a same "$(foe $g 0 60)" 60 4 5 4 910990 $C/$a.$g; done; for g in drawer switcher2; do sort -n -k1,1 -k2,2 $C/$a.$g; done | sed 's/ | [0-9 ]*$//' | awk '{$6=""; print}' | sha256sum | cut -c1-16; done)
[ "$SUM" != 1 ] || { echo "$Y"; exit 0; }; [ "$Y" = "$(cat same.sum)" ] || { echo "PLAYS DIFFERENTLY: $Y, wanted $(cat same.sum)"; exit 1; }; [ "$TRY" != 1 ] || { echo "same program"; exit 0; }
read -r _ R T _ Z < <(grep "^$G " size.txt); [ -n "$Z" ]; N=$((R / 10)); [ $((N % 4)) = 0 ]
# nothing heavy beside it: over ten seconds the machine must be nine tenths idle
idle() { awk '/^cpu /{print $5 + $6, $2 + $3 + $4 + $5 + $6 + $7 + $8 + $9}' /proc/stat; }; read -r a b < <(idle); sleep 10; read -r c d < <(idle); [ $((10 * (c - a))) -ge $((9 * (d - b))) ] || { echo "something computes here: only $((100 * (c - a) / (d - b)))% idle"; ps -eo pcpu,etime,args --sort=-pcpu | head -5 | cut -c1-120; exit 1; }
exec 8> $W/lock; flock -n 8 || { echo "already running here"; exit 1; }
F=$(foe $G 100 1800); A=$((K * N)); E=$((A + N)); O=$W/$G; mkdir -p $O; say() { echo "$(date -u '+%d %H:%M') $*" | tee -a $O/$G.$K.status; }
# save: packs, sends, fetches the branch and compares; fails if it doesn't hold the same bytes
save() { local r=$O/send f p; mkdir -p $r; cp $O/$G.$K.status $r/; for a in twin seen; do xz -9c $O/$G.$K.$a.txt > $r/$G.$K.$a.txt.xz; done
  if [ -n "$V" ]; then p=swarm; python3 $RO/candidate/lab/swarm/hub.py $V $RO $ME $ME put $r/$G.$K.* >> $W/push.txt 2>&1 || return 1
  else p=candidate/tracks/1/raw/strangers; mkdir -p $RO/$p; cp $r/$G.$K.* $RO/$p/; git add $RO/$p/$G.$K.* 2>> $W/push.txt || return 1; git diff --cached --quiet -- $RO/$p || git commit -qm "Garchomp track 1: raw games of the strangers' test, $G part $K, unread" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>$([ $K != 0 ] || printf '\nClaude-Session: https://claude.ai/code/session_012Cc21WyheBtmSSZGk3XYjC')" -- $RO/$p/$G.$K.* 2>> $W/push.txt || return 1; git push -q origin HEAD:refs/heads/$ME 2>> $W/push.txt || return 1; fi
  git fetch -q origin +refs/heads/$ME:refs/track1/me 2>> $W/push.txt || return 1; for f in $r/$G.$K.*; do [ "$(git cat-file -p refs/track1/me:$p/${f##*/} 2>/dev/null | sha256sum)" = "$(sha256sum < $f)" ] || { echo "$(date -u) differs on $ME: ${f##*/}" >> $W/push.txt; return 1; }; done; }
last() { local i; for i in 1 2 3 4 5 6; do save && return; echo "$(date -u '+%d %H:%M') not on $ME yet, try $i: $(tail -1 $W/push.txt | cut -c1-200)"; [ $i = 6 ] || sleep ${PAUSE:-300}; done; return 1; }
say "$G part $K starts, runs $A to $((E - 1)), $(sha256sum $P | cut -c1-12)"; touch $O/$G.$K.{twin,seen}.txt; Q=$((N / 5 / 4 * 4)); [ $Q -ge 4 ] || Q=4; at=$SECONDS
for ((x = A; x < E; x = y)); do y=$((x + Q)); [ $((E - y)) -ge $Q ] || y=$E; for a in twin seen; do FIRST=$x $P play $a same "$F" 1800 $y $T 4 $Z $O/$G.$K.$a.txt 2>> $O/err.txt || { say "FAILED $a"; save || true; exit 1; }; done; say "runs to $((y - 1))"; [ $((SECONDS - at)) -lt ${EVERY:-3600} ] || { save || say "saving failed, tried again in an hour: $(tail -1 $W/push.txt | cut -c1-200)"; at=$SECONDS; }; done
for a in twin seen; do [ "$(wc -l < $O/$G.$K.$a.txt)" = $((N * T)) ] || { say "FAILED count $a"; exit 1; }; done; say "all games played, $G part $K"
last || { echo "NOT ON THE BRANCH: $G part $K is played, but $ME doesn't hold it. Start the same command again; no game is played twice."; exit 1; }
say "ALL DONE $G part $K, both game files on $ME with the same sha256"; last || { echo "the games are on $ME, the last status line isn't"; exit 1; }
