#!/bin/bash
# run.sh K N W: machine K of N (1 leads) in the big run: 6 million games in three lots of 2 million, each played by the network that learned from the lots before; then both sizes learn from everything; then narrow against wide at one second, head to head. The winner's deciding match against c64 is started by hand (match.sh).
# Steps are per machine: 3,000, 4,000 and 6,000 for the narrow network after lots 1, 2 and 3, 8,000 for the wide one.
# The rule and the numbers are in ../../docs/LOG.md ("Big run"). Start it again after a stop: finished steps are skipped. The smaller numbers in the environment are for dry runs only.
K=$1; N=$2; W=$3; H=$(cd "$(dirname "$0")" && pwd); SW=$H/../swarm; ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; PRE=${PRE:-claude/garchomp-helper-}
G=${GAMES:-10000}; SH=${SHARDS:-25}; LOTS=${LOTS:-3}; S64=(${S64:-3000 4000 6000}); S128=${S128:-8000}; EV=${EVERY:-250}; QP=${QPAIRS:-500}; MP=${MPAIRS:-500}; MS=${MS:-1000}; NEED=${NEED:-$((N > 1 ? N - 1 : 1))}; LATE=${LATE:-600}; LATE0=${LATE0:-1800}
mkdir -p $W/{x,keep,logs,sp,nets,pool,got}; exec 9> $W/lock; flock -n 9 || { echo "already running"; exit; }
ALL=$(for j in $(seq 1 $N); do echo -n "$PRE$j,"; done); ALL=${ALL%,}; HUB="python3 $H/hub.py $W $ROOT $PRE$K $ALL"; PY=$W/venv/bin/python; AR=$W/sal/salamence
hub() { $HUB "$@"; }; die() { hub status "FAILED: $*"; exit 1; }
hub status "start machine $K of $N, up since $(uptime -s)"
bash $SW/setup.sh $W > $W/logs/setup.log 2>&1 || die "SETUP: $(tail -3 $W/logs/setup.log | tr '\n' ' ')"
[ -s $W/check.txt ] || { bash $SW/check.sh $W > $W/check.tmp && mv $W/check.tmp $W/check.txt; }; hub status "$(tail -2 $W/logs/setup.log | tr '\n' ' ') | $(cat $W/check.txt)"
cmp -s $W/check.txt $SW/reference.txt || die "NOT THE SAME PLAY as reference.txt"
(while sleep 1800; do hub status "$(ls $W/sp/*.ok 2>/dev/null | wc -l) shards, $(df -BG --output=avail $W | tail -1) free, $(cat $W/logs/train.*.log 2>/dev/null | tail -n1 | cut -c1-200)"; done) 9>&- & Z=$!; trap "kill $Z" EXIT
train() { # NAME SIZE INIT SOURCES STEPS
  [ -s $W/nets/$1.pt ] || $PY $H/part.py $W $W/nets/$1 --net $2 --init $3 --me $K --parts $N --src $4 --local $5 --every $EV --hub "$HUB" --need $NEED --late $LATE --late0 $LATE0 --port ${PORT:-29541} >> $W/logs/train.$1.log 2>&1 || die "TRAINING $1: $(tail -2 $W/logs/train.$1.log | tr '\n' ' ')"
  cp $W/logs/train.$1.log $W/train.$1.txt; hub put $W/nets/$1.bin $W/train.$1.txt; hub status "$1 trained"; }
game() { # NAME A B PAIRS SEED: B is the network to beat; both with the settings in Q
  [ -s $W/$1.$K.txt ] || { (cd $AR; target/release/arena sal:$2:$Q sal:$3:$Q $4 4 $5 teams/dev.txt same) > $W/$1.tmp 2>&1 && mv $W/$1.tmp $W/$1.$K.txt || die "MATCH $1"; }; hub put $W/$1.$K.txt; }
src=; [ -s $W/nets/p1.bin ] || cp $W/nets/c64.bin $W/nets/p1.bin; from=$W/nets/c64.bin
for g in $(seq 1 $LOTS); do
  a=$((1000 * g + SH * (K - 1) + 1)); b=$((a + SH - 1)); src=$src${src:+,}p$g:$a:$b; t0=$(date +%s)
  bash $SW/gen.sh $W $W/nets/p$g.bin $a $b $G; [ $(for k in $(seq $a $b); do ls $W/sp/p$g.$k.ok 2>/dev/null; done | wc -l) = $SH ] || die "SELF-PLAY of lot $g"
  hub status "lot $g: games done after $(($(date +%s) - t0)) s, $(du -sBM $W/sp | cut -f1)"
  train g$g big:64:2:2 $from $src ${S64[g - 1]}; from=$W/nets/g$g.bin
  [ $g = $LOTS ] && break
  # quick games of the new network against the one that played this lot: only to catch one that got worse
  Q=steps=48:mine=14:theirs=14:inner=5:floor=1; game q$g $W/nets/g$g.bin $W/nets/p$g.bin $QP $((8000 + 100 * g + K))
  if [ ! -s $W/pick$g.txt ]; then
    if [ $K = 1 ]; then hub gather q$g $N $NEED $LATE; $PY $H/pick.py $W/got/q$g > $W/pick$g.txt || die "PICK $g"; hub put $W/pick$g.txt; else hub get ${PRE}1 pick$g.txt $W/pick$g.txt; fi
  fi
  hub status "lot $g: $(cat $W/pick$g.txt)"; grep -q "^keep" $W/pick$g.txt && die "the new network is clearly worse than its parent; stopped, as the manager's rule says"
  cp $W/nets/g$g.bin $W/nets/p$((g + 1)).bin
done
train w128 ${WIDE:-big:128:3:4} $W/nets/c128.bin $src $S128
Q=ms=$MS; game size $W/nets/g$LOTS.bin $W/nets/w128.bin $MP $((9100 + K)); hub status "narrow against wide played; ALL DONE"
