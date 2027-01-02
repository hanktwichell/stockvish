#!/bin/bash
# play.sh W MYBRANCH JOB FROM TO: bar 1 of the final test (../docs/FINAL_TEST_DETAILS.md): units FROM to TO of one of its eight matches, 100 pairs (200 games) a unit, in real Showdown through ../match/pairs.js, two games at once, nothing else beside it.
# JOB: ENGINE-SHEETS, ENGINE = sal | dra | tyr | met, SHEETS = open | closed. "new" is our candidate (ours.sh, its own harness), "old" the opponent with its own harness and its release's settings (versus/results/*/run.sh of origin/main 4f2a78ff5; those that only slowed it down to the ladder's machine are left out: no SAL_NOTILES, no MG_NOTILES, no pn=35).
# Real test: FINAL_TEST=1 and TEAMS = the locked file; anything else is a trial: seeds "trial-...", development teams, and no score is printed anywhere. A unit goes to the branch as f1.JOB.U.txz (match.json, games with winners, starts, faults, error logs). Started again after a stop, it goes on at the first unfinished pair.
unset WARM      # no start of a program without the warm-up, whatever the machine has set
W=$1; ME=$2; JOB=$3; FROM=$4; TO=$5; H=$(cd "$(dirname "$0")" && pwd); . $H/ours.sh; M=$H/../match; ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; V=${VS:-$W/vs}; P=${PAIRS:-100}; MS=2000
hub() { [ "$ME" = none ] && { echo "$*"; return; }; python3 $H/../lab/swarm/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "final $JOB: FAILED, $*"; exit 1; }
if [ "$FINAL_TEST" = 1 ]; then SEED=final-1-$JOB; echo "f781c77b46fae4e9361f2d1cfe0abd7d212da9b1ab7115939b19fb541df81ee1  $TEAMS" | sha256sum -c - > /dev/null 2>&1 || die "not the locked teams"; [ $P = 100 ] || die "a unit has 100 pairs"; G=$W/final1/$JOB; T=; else SEED=trial-$JOB; TEAMS=${TEAMS:-$V/m02/metagross/teams/dev.txt}; G=$W/final1.trial/$JOB; T=trial.; fi
mkdir -p $G $W/logs $W/keep; exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit 1; }; rm -f $W/hub.index.lock
{ grep -q amx_tile /proc/cpuinfo || [ "$OLDER" = 1 ]; } && grep -q avx512_vnni /proc/cpuinfo || die "another processor: no AMX or no VNNI"
BASIC=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own; BOOK=$V/book/book.json; N=data/candidates; TYR=${TYR:-t113}
MOVER=${BASIC//:/,},pvgrid=1
echo "f96b90e93154e84b85842cfc282e4ac9c28a0ea5cabfdb1397f9bf851f0d752e  $BOOK" | sha256sum -c - > /dev/null 2>&1 || die "book is another one"
whole() { local f; for f in $(echo "$1" | tr ':,@' '\n\n\n' | sed -n 's/^\(path\|mv\|look\|tp\|w\|h\|rp\|rh\)=//p; s#^lk=[0-9.]*/##p; /^data\//p; /^\/.*\.\(bin\|json\)$/p'); do [ -e "$f" ] || [ -e "$2/engine/$f" ] || die "a file of the spec is missing: $f"; done; }      # every file a spec names is there (an engine that isn't is replaced by a stand-in without a word)
net() { [ "$(sha256sum $W/nets/$1 2>/dev/null | cut -c1-8)" = $2 ] || timeout 900 python3 $H/../lab/swarm/hub.py $W $ROOT $ME $ME get ${3:-claude/garchomp-helper-1} $1 $W/nets/$1; [ "$(sha256sum $W/nets/$1 | cut -c1-8)" = $2 ] || die "network $1"; }; [ -z "$TOP" ] || net ${TOP//:/ }
net r8.bin dcc70495; k=${JOB#*-}; case $k in closed) s=cts;; open) s=ots;; *) die "no job";; esac
# ours: as in the strength test and the clean games
export NEW_NET=$W/nets/r8.bin NEW_SET=$BASIC:w8=1$(top $W/nets/${TOP%%:*}) NEW_BIN=$V/$CDIR/salamence/target/release/salamence-engine
[ $s = cts ] && A_SPEC=eng:$MS:cts:pv=6800:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$BOOK:again=700:path=$M/new.sh || A_SPEC=eng:$MS:ots:pv=6800:ad:mem=MEM:mw=0.9/8/0.35@0.8:own:op:again=700:path=$M/new.sh
# theirs
drago() { echo "eng:$MS:$s:pv=8000:rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:mr=4/0.5/1:mw=$1:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=$2:te=5:path=$V/$5/engine/target/release/engine:op:hb:bk:tp=$BOOK:own:rp=$N/reply_v17.json:ag=1:$3:mv=$V/$4/salamence/target/release/salamence-engine:ms=$MOVER,look=$V/$5/engine/$N/look_v114.bin,lshare=0.3"; }
case $JOB in
  sal-closed) D=v16; B_SPEC=eng:$MS:cts:pv=8000:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$BOOK:path=$M/old.sh;;
  sal-open) D=v16; B_SPEC=eng:$MS:ots:pv=8000:ad:mem=MEM:mw=0.9/4/0.35:own:op:path=$M/old.sh;;
  dra-open) D=d1141; B_SPEC=$(drago 0.9/4/0.35 greedy mb s16d d1141);;
  dra-closed) D=d115; B_SPEC=$(drago 0.9/4 cautious um:mo s16e d115);;
  tyr-closed) D=$TYR; B_SPEC=eng:$MS:cts:pv=7500:ad:mem=MEM:mw=0.9/4:own:op:tp=$BOOK:path=$V/$TYR/tyranitar/ladder/target/release/tyranitar-engine; export TYR_TRUST=0.65/0.05/0.2/0.95;;
  tyr-open) D=$TYR; B_SPEC=eng:$MS:ots:pv=7500:ad:mem=MEM:mw=0.9/4/0.35:own:op:tp=$BOOK:path=$V/$TYR/tyranitar/ladder/target/release/tyranitar-engine; export TYR_TRUST=0.3/0.05/0.5/0.95;;
  met-closed) D=m03; B_SPEC=eng:$MS:cts:pv=8000:ad:mem=MEM:bk:own:tp=$BOOK:path=$G/metagross.sh; printf '#!/bin/bash\nexport MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1 MG_BOOK=%s\nexec %s "$@"\n' $BOOK $V/m03/metagross/target/release/metagross-engine > $G/metagross.sh; chmod +x $G/metagross.sh;;
  met-open) D=m03; B_SPEC=eng:$MS:ots:pv=8000:ad:path=$V/m03/metagross/target/release/metagross-engine;;
  *) die "no job";; esac
unset SAL_NET SAL_SET SAL_NOTILES MG_NOTILES MG_SET MG_NET MG_BOOK TYR_TURN TYR_LADDER; c64=$V/v16/salamence/nets/v15-battle.bin; [ "$OLDER" = 1 ] || [ "$(sha256sum $c64 | cut -c1-8)" = 46a47ab6 ] || die "Salamence's network"
export OLD_NET=$c64 OLD_SET=$BASIC OLD_BIN=$V/v16/salamence/target/release/salamence-engine
[ "$OLDER" != 1 ] || { . $H/older.sh; older ${JOB%-*} $s; }      # a rehearsal without the four (older.sh)
export A=$V/$CDIR/engine CAND B=$V/$D/engine REF=$V/m02/engine A_KEY=new B_KEY=old A_SPEC B_SPEC SHOWDOWN_DIR=$V/sd/pokemon-showdown TEAMS PAIRS=$P BLOCK=50 LOGS=1 ENGINE_DEBUG=1 ENGINE_STDERR=1
case $D in s13|d112|t19|m02) ;; v16) bins="$OLD_BIN";; d1141|d115) bins="$V/$D/engine/target/release/engine $V/$([ $D = d115 ] && echo s16e || echo s16d)/salamence/target/release/salamence-engine";; t1*) bins=$V/$D/tyranitar/ladder/target/release/tyranitar-engine;; m03) bins=$V/m03/metagross/target/release/metagross-engine;; esac
for f in $NEW_BIN $bins; do [ -x $f ] || die "not built: $f"; done; whole "$A_SPEC" $V/$CDIR; whole "$B_SPEC" $V/$D; sum() { sha256sum "$@" | cut -c1-8 | tr '\n' ' ' | sed 's/ $//'; }
harness() { python3 $M/harness.py "$@" | tr '\n' ' ' | sed 's/ $//'; }; head=$(git -C $V/$D rev-parse HEAD); hub status "final $T$JOB: starts, units $FROM to $TO, ours $(sum $NEW_BIN), $D ${head:0:9} $(sum $bins)"
export CLOCK=$G/clock.$FROM.jsonl; python3 $M/clock.py $CLOCK 9>&- & CW=$!; trap "kill $CW 2>/dev/null" EXIT; sleep 1      # notes when the machine stands still, knowing no score; such a pair is void and played again (../match/pairs.js)
for u in $(seq $FROM $TO); do n=f1.$T$JOB.$u; [ -s $W/keep/$n.txz ] && continue; o=$G/$u; mkdir -p $o
  python3 - $o/match.json "$JOB" $u $k "$SEED-$u" $P "$(sum $NEW_NET)" "$(sum $NEW_BIN)" "$BASIC:w8=1$(top $(echo $TOP | cut -d: -f2))" "$head" "$(sum $bins)" "$(sha256sum $TEAMS | cut -c1-8)" "$(runner play)" "$ME" "$(harness $A $B)" <<'P' || die "match.json"
import sys, json, os
f, job, u, k, seed, p, net, prog, st, head, bins, teams, run, me, hs = sys.argv[1:]; V = os.environ['A'].rsplit('/', 2)[0]
json.dump(dict(job=job, unit=int(u), build=os.environ['CAND'], sheets=k, seed=seed, pairs=int(p), net=net, program=prog, set=st, opponent=head, opponent_programs=bins, teams=teams, runner=run, harness=hs.split(), machine=me.split('/')[-1], a_spec=os.environ['A_SPEC'].replace(V, 'V'), b_spec=os.environ['B_SPEC'].replace(V, 'V'), old_set=os.environ['OLD_SET'], tyr_trust=os.environ.get('TYR_TRUST')), open(f, 'w'))
P
  ask=$(python3 $H/read.py $o/match.json check $([ "$FINAL_TEST" = 1 ] || { [ "$OLDER" = 1 ] && echo older || echo trial; }) 2>&1) || die "unit $u: the reader wouldn't take it, nothing played: $(echo "$ask" | tail -1)"; case $ask in *"real test would end here") hub status "$ask";; esac
  for t in 1 2 3; do [ "$(cat $o/games.*.jsonl 2>/dev/null | wc -l)" -ge $((2 * P)) ] && break; seq 0 1 | OUT=$o SEED=$SEED-$u xargs -P 2 -I{} sh -c "b='$o/begun.{}.jsonl'; while n=\$(cat \$b 2>/dev/null | wc -l); node '$M/pairs.js' {} 2 2>> '$o/err.{}.log'; r=\$?; [ \$r = 75 ]; do :; done; [ \$r = 0 ] || python3 '$M/died.py' \$b \$n \$r; exit \$r" > $W/logs/f1.$JOB.$u.txt 2>&1 9>&-; done
  [ "$(cat $o/games.*.jsonl | wc -l)" = $((2 * P)) ] || die "unit $u: $(tail -c 300 $W/logs/f1.$JOB.$u.txt $o/err.*.log | tr '\n' ' ')"
  cp $CLOCK $o/clock.jsonl; python3 $M/hunt.py unit $o $s > $W/logs/f1.$JOB.unit.txt 2>&1 || die "unit $u: $(tail -1 $W/logs/f1.$JOB.unit.txt)"
  tar -C $G -cJf $G/$n.txz $(cd $G; ls $u/match.json $u/games.*.jsonl $u/begun.*.jsonl $u/clock.jsonl $(ls $u/void.*.jsonl 2>/dev/null) $u/faults.json $u/err.*.log) && hub put $G/$n.txz; [ "$ME" = none ] && cp $G/$n.txz $W/keep/; rm -f $o/logs.*.jsonl; hub status "final $T$JOB: unit $u of $TO done, $(cat $W/logs/f1.$JOB.unit.txt)"; done
hub status "final $T$JOB: ALL DONE, units $FROM to $TO"
