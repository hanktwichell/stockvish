#!/bin/bash
# run.sh K N BASE: machine K of N (1 leads) in the big run: 6 million games in three lots of 2 million, each played by the network that learned from the lots before; then both sizes learn from everything; then narrow against wide at one second, head to head. The winner's deciding match against c64 is started by hand (match.sh).
# RUN (environment, default r1) names the attempt: all its files stand in BASE/RUN here and under RUN/ on the branches. A new attempt gets a new name. Steps are per machine: 3,000, 4,000 and 6,000 for the narrow network after lots 1, 2 and 3, 8,000 for the wide one.
# The rule and the numbers are in ../../docs/LOG.md ("Big run"). Start it again after a stop: finished steps are skipped. The smaller numbers in the environment are for dry runs only.
K=$1; N=$2; BASE=$3; export RUN=${RUN:-r1}; W=$BASE/$RUN; H=$(cd "$(dirname "$0")" && pwd); SW=$H/../swarm; ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; PRE=${PRE:-claude/garchomp-helper-}
G=${GAMES:-10000}; SH=${SHARDS:-25}; LOTS=${LOTS:-3}; S64=(${S64:-3000 4000 6000}); S128=${S128:-8000}; EV=${EVERY:-250}; QP=${QPAIRS:-500}; MP=${MPAIRS:-500}; MS=${MS:-1000}; NEED=${NEED:-$((N > 1 ? N - 1 : 1))}; LATE=${LATE:-600}; LATE0=${LATE0:-1200}; LOT=${LOT:-100}
mkdir -p $W/{x,keep,logs,sp,nets,got}; exec 9> $BASE/lock; flock -w 30 9 || { echo "already running"; exit; }
rm -f $W/hub.index.lock $ROOT/.git/shallow.lock; find $ROOT/.git/refs/hub -name '*.lock' -delete 2>/dev/null      # left by a hard stop
ALL=$(for j in $(seq 1 $N); do echo -n "$PRE$j,"; done); ALL=${ALL%,}; HUB="python3 $H/hub.py $W $ROOT $PRE$K $ALL"; PY=$W/venv/bin/python; AR=$W/sal/salamence
hub() { $HUB "$@"; }; die() { hub status "FAILED: $*"; exit 1; }
hub restore; for f in $W/keep/*.bin; do [ -e $f ] && [ ! -s $W/nets/$(basename $f) ] && cp $f $W/nets/; done; for f in $W/keep/{pick,q}*.txt; do [ -e $f ] && [ ! -s $W/$(basename $f) ] && cp $f $W/; done; for f in $W/keep/*.state.npz $W/keep/state/*.npz; do [ -e $f ] && [ ! -s $W/x/$(basename $f) ] && cp $f $W/x/; done
hub status "start machine $K of $N, run $RUN, up since $(uptime -s)"
[ -n "$DRY" ] || bash $SW/setup.sh $BASE > $W/logs/setup.log 2>&1 || die "SETUP: $(tail -3 $W/logs/setup.log | tr '\n' ' ')"
for f in sal venv pool tables.json; do ln -sfn $BASE/$f $W/$f; done; for f in c64 c128; do [ -s $W/nets/$f.bin ] || cp $BASE/nets/$f.bin $W/nets/; done
[ -s $BASE/check.txt ] || { bash $SW/check.sh $BASE > $BASE/check.tmp && mv $BASE/check.tmp $BASE/check.txt; }; hub status "$(df -BG --output=avail $W | tail -1) free | $(cat $BASE/check.txt)"
cmp -s $BASE/check.txt $SW/reference.txt || die "NOT THE SAME PLAY as reference.txt"
bad() { [ "$(cat ${1%.ok}.rec ${1%.ok}.rec.val 2>/dev/null | sha256sum | cut -c1-16)" = "$(cat $1)" ] || { echo "$1"; rm -f $1; }; }; export -f bad; b=$(ls $W/sp/*.ok 2>/dev/null | xargs -r -P 4 -I{} bash -c 'bad {}' | wc -l); [ $b = 0 ] || hub status "$b shards damaged by a stop, played again"
(while sleep 1800; do hub status "$(ls $W/sp/*.ok 2>/dev/null | wc -l) shards, $(df -BG --output=avail $W | tail -1) free, $(cat $(ls -tr $W/logs/train.*.log 2>/dev/null) /dev/null | tail -n1 | cut -c1-200)"; done) 9>&- & Z=$!; trap "kill $Z" EXIT
train() { # NAME SIZE INIT SOURCES STEPS: three tries, each going on from the last exchange
  for try in 1 2 3; do [ -s $W/nets/$1.bin ] || [ -s $W/x/$1.stop ] && break; $PY $H/part.py $W $W/nets/$1 --net $2 --init $3 --me $K --parts $N --src $4 --local $5 --every $EV --hub "$HUB" --need $NEED --late $LATE --late0 $LATE0 --fade ${FADE:-0} --watch ${WATCH:-3} --lr ${LR:-1e-3} --port ${PORT:-29541} >> $W/logs/train.$1.log 2>&1 || sleep 20; done
  [ -s $W/nets/$1.bin ] || die "TRAINING $1: $(cat $W/x/$1.stop 2>/dev/null) $(tail -2 $W/logs/train.$1.log | tr '\n' ' ')"
  cp $W/logs/train.$1.log $W/train.$1.txt 2>/dev/null || echo "taken from the branch" > $W/train.$1.txt; hub put $W/nets/$1.bin $W/train.$1.txt; hub status "$1 trained; $(tail -n1 $W/train.$1.txt | cut -c1-160)"; }
game() { # NAME A B PAIRS SEED: A's score; both with the settings in Q; in lots of $LOT pairs, lot i of machine K with seed SEED + 100 K + i
  mkdir -p $W/$1.lots; for i in $(seq 1 $(($4 / LOT))); do f=$W/$1.lots/$i; [ -s $W/$1.$K.txt ] || [ -s $f.txt ] || { (cd $AR; target/release/arena sal:$2:$Q sal:$3:$Q $LOT 4 $(($5 + 100 * K + i)) teams/dev.txt same) > $f.tmp 2>&1 && mv $f.tmp $f.txt || die "MATCH $1, lot $i"; }; done
  [ -s $W/$1.$K.txt ] || cat $W/$1.lots/*.txt > $W/$1.$K.txt; hub put $W/$1.$K.txt; }
src=; [ -s $W/nets/p1.bin ] || cp $W/nets/c64.bin $W/nets/p1.bin; from=$W/nets/c64.bin; QUICK=steps=48:mine=14:theirs=14:inner=5:floor=1
for g in $(seq 1 $LOTS); do
  a=$((1000 * g + SH * (K - 1) + 1)); b=$((a + SH - 1)); src=$src${src:+,}p$g:$a:$b; t0=$(date +%s)
  bash $SW/gen.sh $W $W/nets/p$g.bin $a $b $G; [ $(for k in $(seq $a $b); do ls $W/sp/p$g.$k.ok 2>/dev/null; done | wc -l) = $SH ] || die "SELF-PLAY of lot $g"
  hub status "lot $g: games done after $(($(date +%s) - t0)) s, $(du -sBM $W/sp | cut -f1)"
  train g$g big:64:2:2 $from $src ${S64[g - 1]}; from=$W/nets/g$g.bin
  # quick games of the new network against the one that played this lot: only to catch one that got worse (after the last lot only described)
  Q=$QUICK; game q$g $W/nets/g$g.bin $W/nets/p$g.bin $QP $((20000 + 2000 * g)); [ $g = $LOTS ] && break
  if [ $K = 1 ]; then [ -s $W/pick$g.txt ] || { hub gather q$g $N $NEED $LATE; $PY $H/pick.py $W/got/q$g > $W/pick.tmp && mv $W/pick.tmp $W/pick$g.txt || die "PICK $g"; }; hub put $W/pick$g.txt; else [ -s $W/pick$g.txt ] || hub get ${PRE}1 pick$g.txt $W/pick$g.txt; fi
  hub status "lot $g: $(cat $W/pick$g.txt)"; grep -q "^keep" $W/pick$g.txt && die "the new network is clearly worse than its parent; stopped, as the manager's rule says"
  cp $W/nets/g$g.bin $W/nets/p$((g + 1)).bin
done
train w128 ${WIDE:-big:128:3:4} $W/nets/c128.bin $src $S128
Q=ms=$MS; game size $W/nets/g$LOTS.bin $W/nets/w128.bin $MP 30000; hub status "narrow against wide played; ALL DONE"
