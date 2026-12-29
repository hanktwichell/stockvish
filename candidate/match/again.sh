#!/bin/bash
# again.sh W MYBRANCH SEED PAIR TIMES: looks for a fault, measures nothing. Plays pair PAIR of show.sh's match with seed SEED again and again, 2 x TIMES pairs, with everything the engine says when an answer is refused or replaced, and sends the troubled games' logs to the branch as again.SEED.PAIR.txz. Needs show.sh's setup in W/vs. Same teams and dice, but play by the clock differs each time.
W=$1; ME=$2; SD=$3; P=$4; T=$5; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; V=${VS:-$W/vs}; G=$W/again.$SD.$P; hub() { python3 $H/../lab/swarm/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "again: FAILED, $*"; exit 1; }
mkdir -p $G $W/logs; exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit 1; }; rm -f $W/hub.index.lock
export NEW_NET=$W/nets/r8.bin OLD_NET=$W/nets/c64.bin OUR_BIN=$V/g0/salamence/target/release/salamence-engine; eval "$(grep -o 'OUR_SET=[^ ]*' $H/show.sh | head -1 | sed 's/^/export /')"; [ -x $OUR_BIN ] || die "no program"
S=eng:${MS:-2000}:cts:pv=6800:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$V/book/book.json:path=$H
export A=$V/g0/engine B=$V/g0/engine A_KEY=new B_KEY=old A_SPEC=$S/new.sh B_SPEC=$S/old.sh SHOWDOWN_DIR=$V/sd/pokemon-showdown TEAMS=$V/m02/metagross/teams/dev.txt REF=$V/m02/engine PAIRS=$((P + 1)) BLOCK=50 SEED=$SD LOGS=1 ENGINE_DEBUG=1
hub status "again: $SD pair $P, 2 x $T times"
one() { for i in $(seq $T); do o=$G/$1.$i; [ "$(cat $o/games.*.jsonl 2>/dev/null | wc -l)" = 2 ] && continue; mkdir -p $o; OUT=$o node $V/m02/metagross/match/match.js $P $((P + 1)) 2> $o/err.log 9>&-; done; }; one a & one b & wait
cd $G; ls -d */ | wc -l > pairs.txt; L=pairs.txt; for o in */; do grep -qE '"(fallbacks|illegal|corrected|rejected|errors|timeouts|crashes|trapped)"' $o/games.*.jsonl && L="$L ${o%/}"; done
tar -cJf $W/again.$SD.$P.txz $L && hub put $W/again.$SD.$P.txz; hub status "again: $SD pair $P ALL DONE, $(($(echo $L | wc -w) - 1)) of $(cat pairs.txt) pairs with a word"
