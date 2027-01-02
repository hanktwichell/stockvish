#!/bin/bash
# real.sh PART WORKDIR [HUBW]: part PART (0 to 9) of the reader's real test in real Showdown (rule: README.md here), on one of our machines; WORKDIR is a folder of its own. Timed play: nothing else may compute beside it.
# Parts belong to branches as in ../run.sh: 0 claude/garchomp-track-1, 1 to 8 claude/garchomp-helper-1 to 8 (they name HUBW, the work folder whose keep/ holds everything on their branch), 9 claude/garchomp-track-6.
# ZERO=3: part 0 on claude/garchomp-track-3 instead (Jan 2, 2027: track 1's session may not fetch Showdown, track 3's machine has it). Only the branch differs.
# 40 runs of 100 games, each in both arms at the same time on the same machine: 20 against Metagross's search with n76 (even parts), 20 against Salamence's with a64 (odd parts). A part is four runs: two pairs of teams, each from both sides, one pair open, one closed.
# A game during which the machine stood still (match/clock.py notes it, knowing no score) is void and played again; the void row and the record are kept and sent.
# Goes on after a stop, with the next game. Shows no score. Raw files go unread to the machine's own branch after every run. ALL DONE is written only once the branch holds the same bytes.
# TRY=1: two games a run (or GAMES), trial seed, a folder of its own (WORKDIR/try), nothing is sent; SMALL=1 with it: on a machine without AMX.
set -e; cd "$(dirname "$0")"; H=$PWD; K=${1:?}; W=${2:?}; V=; [[ $W = /* && ${3:-/} = /* ]] || { echo "full paths, please"; exit 1; }; mkdir -p "$W"; RO=$(git rev-parse --show-toplevel); [[ $K =~ ^[0-9]$ ]]; [ $(nproc) -ge 4 ]
case $K in 0) ME=claude/garchomp-track-${ZERO:-1};; 9) ME=claude/garchomp-track-6;; *) ME=claude/garchomp-helper-$K;; esac
if [ "$TRY" != 1 ]; then if [ $K = 0 ] || [ $K = 9 ]; then [ "$(git branch --show-current)" = $ME ] || { echo "part $K is played on $ME"; exit 1; }
  else V=${3:?a helper needs HUBW}; [ -s $V/keep/status.txt ] || { echo "$V/keep/status.txt isn't there"; exit 1; }; git fetch -q origin +refs/heads/$ME:refs/real/me; [ "$(git cat-file -p refs/real/me:swarm/status.txt | head -1)" = "$(head -1 $V/keep/status.txt)" ] || { echo "$V/keep is not the folder of $ME"; exit 1; }
    for f in $(git -C $RO ls-tree -r --name-only refs/real/me -- swarm/ | sed 's,^swarm/,,'); do [ -e $V/keep/$f ] || { echo "$f stands on $ME but not in $V/keep: saving would delete it"; exit 1; }; done; fi; fi
if ! grep -q amx_tile /proc/cpuinfo; then [ "$SMALL" = 1 ] || { echo "no AMX"; exit 1; }; export SAL_NOTILES=1; fi
exec 8> $W/lock; flock -n 8 || { echo "already running here"; exit 1; }
# the other programs' code, Showdown and the book (versus/setup.sh); then our build and the networks
T=${VS:-$W/vs}; [ -s $T/book/book.json ] || bash $RO/versus/setup.sh $T m02=7c52c5f27a45ffd695d1154cf33d42232298de5c > $W/setup.txt 2>&1 8>&- || { tail -3 $W/setup.txt; exit 1; }
echo "f96b90e93154e84b85842cfc282e4ac9c28a0ea5cabfdb1397f9bf851f0d752e  $T/book/book.json" | sha256sum -c - > /dev/null
PATCH=g5.patch PORTABLE=$SMALL bash $H/../../../build/build.sh $T/g5 > $W/build.txt 2>&1 8>&- && ! grep -E '^test result' $W/build.txt | grep -qv ' 0 failed' || { echo "build"; tail -3 $W/build.txt; exit 1; }
N=$W/nets; mkdir -p $N; get() { [ "$(sha256sum $N/$4 2>/dev/null | cut -c1-8)" = $3 ] || gh api "repos/hanktwichell/vgc-engine/contents/$1?ref=$2" -H "Accept: application/vnd.github.raw" > $N/$4; [ "$(sha256sum $N/$4 | cut -c1-8)" = $3 ] || { echo "network $4"; exit 1; }; }
get swarm/r8.bin claude/garchomp-helper-1 dcc70495 r8.bin; get metagross/nets/metagross.bin 242be4308 18508c49 n76.bin; get salamence/nets/round10/a64.bin 5a3d13118 9f3730f8 a64.bin
printf '#!/bin/sh\nexport MG_SET=belief=1:blind=0.3 MG_BOOK=%s MG_NET=%s\nexec %s "$@"\n' $T/book/book.json $N/n76.bin ${MG_BIN:-$T/m02/metagross/target/release/metagross-engine} > $W/mg.sh; chmod +x $W/mg.sh
M=$H/../../../match; B=$T/book/book.json; BASIC=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5; X=$T/g5/salamence/target/release/salamence-engine
export SHOWDOWN_DIR=$T/sd/pokemon-showdown TEAMS=$T/m02/metagross/teams/dev.txt OURS=$T/g5/engine NEW_BIN=$X NEW_NET=$N/r8.bin NEW_SET=$BASIC:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:w8=1 OLD_BIN=$X OLD_NET=$N/a64.bin OLD_SET=$BASIC
export OURS_OTS=eng:2000:ots:pv=6800:ad:mem=MEM:mw=0.9/8/0.35@0.8:own:op:again=700:path=$M/new.sh OURS_CTS=eng:2000:cts:pv=6800:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$B:again=700:path=$M/new.sh
if [ $((K % 2)) = 0 ]; then G=mg; export FOE=$T/m02/engine FOE_OTS=eng:2000:ots:pv=8000:ad:path=$W/mg.sh FOE_CTS=eng:2000:cts:pv=8000:ad:tp=$B:path=$W/mg.sh SEED=920101; else G=sal; export FOE=$T/g5/engine FOE_OTS=eng:2000:ots:pv=6800:ad:path=$M/old.sh FOE_CTS=eng:2000:cts:pv=6800:ad:tp=$B:path=$M/old.sh SEED=920102; fi
if [ "$TRY" = 1 ]; then export GAMES=${GAMES:-2} SEED=920100; O=$W/try/$G; else export GAMES=100; O=$W/real/$G; fi; mkdir -p $O; export OUT=$O; A=$((K / 2 * 4)); ST=$O/status.$K.txt; say() { echo "$(date -u '+%d %H:%M') real $*" | tee -a $ST; }
# save: packs, sends, fetches the branch and compares; fails if it doesn't hold the same bytes
save() { [ "$TRY" != 1 ] || return 0; local r=$W/send f p; mkdir -p $r; for f in $O/{twin,read,begun}.*.jsonl $(ls $O/void.*.jsonl 2>/dev/null) $CLOCK; do xz -9c $f > $r/$G.$(basename $f).xz; done; cp $ST $r/$G.status.$K.txt; [ ! -s $O/err.txt ] || xz -9c $O/err.txt > $r/$G.err.$K.txt.xz
  if [ -n "$V" ]; then p=swarm; python3 $RO/candidate/lab/swarm/hub.py $V $RO $ME $ME put $r/* >> $W/push.txt 2>&1 || return 1
  else p=candidate/tracks/1/raw/real; mkdir -p $RO/$p; cp $r/* $RO/$p/; git -C $RO add $p; git -C $RO diff --cached --quiet -- $p || git -C $RO commit -qm "Garchomp: raw games of the reader's real test, part $K, unread" -m "Co-Authored-By: Claude <noreply@anthropic.com>" -- $p 2>> $W/push.txt || return 1; git -C $RO push -q origin HEAD:refs/heads/$ME 2>> $W/push.txt || return 1; fi
  git fetch -q origin +refs/heads/$ME:refs/real/me 2>> $W/push.txt || return 1; for f in $r/*; do [ "$(git cat-file -p refs/real/me:$p/${f##*/} 2>/dev/null | sha256sum)" = "$(sha256sum < $f)" ] || return 1; done; }
last() { local i; for i in 1 2 3 4 5 6; do save && return; [ $i = 6 ] || sleep ${PAUSE:-300}; done; return 1; }
idle() { awk '/^cpu /{print $5 + $6, $2 + $3 + $4 + $5 + $6 + $7 + $8 + $9}' /proc/stat; }; read -r a b < <(idle); sleep 10; read -r c d < <(idle); [ $((10 * (c - a))) -ge $((9 * (d - b))) ] || { echo "something computes here"; ps -eo pcpu,etime,args --sort=-pcpu | head -5 | cut -c1-120; exit 1; }
export CLOCK=$O/clock.$K.jsonl; python3 $M/clock.py $CLOCK 8>&- & CW=$!; trap "kill $CW 2>/dev/null" EXIT; sleep 1
# one arm of a run: three tries, and as many more as there were games during which the machine stood still (30 at most). Every start, game and breakdown stands in begun.ARM.RUN.jsonl
arm() { local t=1 v=0 c n b=$O/begun.$2.$1.jsonl; while :; do c=0; n=$(cat $b 2>/dev/null | wc -l); ENGINE_STDERR=1 node $H/series.js $1 $2 2>> $O/err.txt > /dev/null 8>&- || c=$?; case $c in 0) return 0;; 75) v=$((v + 1)); [ $v -le 30 ] || return 1;; *) python3 $M/died.py $b $n $c; t=$((t + 1)); [ $t -le 3 ] || return 1;; esac; done; }
say "$G part $K starts, runs $A to $((A + 3)), program $(sha256sum $X | cut -c1-8), patch $(sha256sum $H/../../../build/g5.patch | cut -c1-8)"
for r in $(seq $A $((A + 3))); do
  w=(); ok=1; for a in twin read; do arm $r $a & w+=($!); done; for p in ${w[@]}; do wait $p || ok=0; done
  [ $ok = 1 ] && [ "$(cat $O/{twin,read}.$r.jsonl | wc -l)" = $((2 * GAMES)) ] || { say "FAILED run $r"; save || true; exit 1; }; say "run $r"; save || say "saving failed, tried again after the next run"; done
say "all games played, $G part $K"; last || { echo "NOT ON THE BRANCH: start the same command again, no game is played twice"; exit 1; }; say "ALL DONE $G part $K"; last
