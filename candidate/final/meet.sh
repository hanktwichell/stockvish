#!/bin/bash
# meet.sh W MYBRANCH JOB FROM TO: bars 3 and 4 of the final test (../docs/FINAL_TEST_DETAILS.md): units FROM to TO of a job in real Showdown through meet.js. A unit is played by two arms at the same time, with the same teams, sides and dice; nothing else beside it.
#   ret  units 1 to 6: returning opponents. 200 games in a row against one opponent, both sides with one team throughout. Arms cand, twin.
#   hab  units 1 to 408: strong players with a habit. 50 games in a row against one player with a new name each unit, teams change every two games. 1-51 habit 1, 52-102 habit 2, 103-153 habit 4, 154-204 habit 8, 205-408 the same player without a habit. Odd units closed, even open. Arms cand, twin.
#   str  units 1 to 120: strangers, a new name in every game, 100 games. Five opponents in turn; units 1 to 60 closed, 61 to 120 open. Arms cand, twin.
#   nor  units 1 to 60: normal play. 50 games against the rule-based player (odd units) or the human-like one (even); units 1 to 30 closed, 31 to 60 open. Arms cand, best (Salamence v1.6).
# cand: our candidate as in play.sh. twin: the same program and networks without its memory and adaptation (no ad, mem, mw, own, op, bk).
# FINAL_TEST=1 and TEAMS as in play.sh, else a trial (GAMES may be smaller, seeds "trial-..."). A unit goes to the branch as f1.JOB.U.txz. The status never shows a score. Start it again after a stop.
unset WARM      # no start of a program without the warm-up, whatever the machine has set
W=$1; ME=$2; JOB=$3; FROM=$4; TO=$5; H=$(cd "$(dirname "$0")" && pwd); . $H/ours.sh; M=$H/../match; ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; V=${VS:-$W/vs}; MS=2000
hub() { [ "$ME" = none ] && { echo "$*"; return; }; python3 $H/../lab/swarm/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "final $JOB: FAILED, $*"; exit 1; }
case $JOB in ret) L=200 NAMES=200 FIX=1 ARMS="cand twin";; hab) L=50 NAMES=50 FIX=0 ARMS="cand twin";; str) L=100 NAMES=1 FIX=0 ARMS="cand twin";; nor) L=50 NAMES=50 FIX=0 ARMS="cand best";; *) die "no job";; esac
if [ "$FINAL_TEST" = 1 ]; then SEED=final-1-$JOB; echo "f781c77b46fae4e9361f2d1cfe0abd7d212da9b1ab7115939b19fb541df81ee1  $TEAMS" | sha256sum -c - > /dev/null 2>&1 || die "not the locked teams"; G=$W/final1/$JOB; T=; else SEED=trial-$JOB; TEAMS=${TEAMS:-$V/m02/metagross/teams/dev.txt}; G=$W/final1.trial/$JOB; T=trial.; L=${GAMES:-$L}; fi
mkdir -p $G $W/logs $W/keep; exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit 1; }; rm -f $W/hub.index.lock
{ grep -q amx_tile /proc/cpuinfo || [ "$OLDER" = 1 ]; } && grep -q avx512_vnni /proc/cpuinfo || die "another processor: no AMX or no VNNI"
BASIC=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own; OSET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5; BOOK=$V/book/book.json
echo "f96b90e93154e84b85842cfc282e4ac9c28a0ea5cabfdb1397f9bf851f0d752e  $BOOK" | sha256sum -c - > /dev/null 2>&1 || die "book is another one"
whole() { local f; for f in $(echo "$1" | tr ':,@' '\n\n\n' | sed -n 's/^\(path\|mv\|look\|tp\|w\|h\|rp\|rh\)=//p; s#^lk=[0-9.]*/##p; /^data\//p; /^\/.*\.\(bin\|json\)$/p'); do [ -e "$f" ] || [ -e "$2/engine/$f" ] || die "a file of the spec is missing: $f"; done; }      # every file a spec names is there (an engine that isn't is replaced by a stand-in without a word)
net() { [ "$(sha256sum $W/nets/$1 2>/dev/null | cut -c1-8)" = $2 ] || timeout 900 python3 $H/../lab/swarm/hub.py $W $ROOT $ME $ME get ${3:-claude/garchomp-helper-1} $1 $W/nets/$1; [ "$(sha256sum $W/nets/$1 | cut -c1-8)" = $2 ] || die "network $1"; }; [ -z "$TOP" ] || net ${TOP//:/ }; net r8.bin dcc70495
unset SAL_NET SAL_SET SAL_NOTILES MG_NOTILES MG_SET MG_NET MG_BOOK TYR_TURN TYR_LADDER TYR_TRUST; export SHOWDOWN_DIR=$V/sd/pokemon-showdown REF=$V/m02/engine TEAMS LOGS=1 ENGINE_DEBUG=1 ENGINE_STDERR=1 HL_NET=$V/m02/metagross/panel2/nets/human.bin NAMES FIX
export NEW_NET=$W/nets/r8.bin NEW_SET=$BASIC:w8=1$(top $W/nets/${TOP%%:*}) NEW_BIN=$V/$CDIR/salamence/target/release/salamence-engine OLD_NET=$V/v16/salamence/nets/v15-battle.bin OLD_SET=$BASIC OLD_BIN=$V/v16/salamence/target/release/salamence-engine
[ "$OLDER" = 1 ] || [ "$(sha256sum $OLD_NET | cut -c1-8)" = 46a47ab6 ] || die "Salamence's network"
printf '#!/bin/bash\nexport SAL_SET=%s\nunset SAL_NET\nexec %s "$@"\n' $OSET $V/s13/salamence/target/release/salamence-engine > $G/s13.sh
printf '#!/bin/bash\nexport MG_SET=belief=1:blind=0.3 MG_BOOK=%s\nexec %s "$@"\n' $BOOK $V/m02/metagross/target/release/metagross-engine > $G/m02.sh      # Metagross v0.2 with closed sheets, as in versus/results/metagross8
for k in 0 1 2 4 8; do printf '#!/bin/bash\nexport SAL_SET=%s:hab=%s\nunset SAL_NET\nexec %s "$@"\n' $OSET $k $V/s13h/salamence/target/release/salamence-engine > $G/hab$k.sh; done; chmod +x $G/*.sh
arm() { # ARM SHEETS -> folder|spec
  local m=0.9/8@0.8 c=":bk:tp=$BOOK" t=":tp=$BOOK"; [ $2 = ots ] && m=0.9/8/0.35@0.8 c= t=
  case $1 in cand) echo "$V/$CDIR/engine|eng:$MS:$2:pv=6800:ad:mem=MEM:mw=$m:own:op$c:again=700:path=$M/new.sh";; twin) echo "$V/$CDIR/engine|eng:$MS:$2:pv=6800$t:again=700:path=$M/new.sh";;
    best) [ $2 = ots ] && echo "$V/v16/engine|eng:$MS:ots:pv=8000:ad:mem=MEM:mw=0.9/4/0.35:own:op:path=$M/old.sh" || echo "$V/v16/engine|eng:$MS:cts:pv=8000:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$BOOK:path=$M/old.sh";; esac; }
[ "$OLDER" != 1 ] || { . $H/older.sh; OLD_BIN=$V/s13/salamence/target/release/salamence-engine; eval "real_$(declare -f arm)"; arm() { [ $1 = best ] && { older sal $2; echo "$V/s13/engine|$B_SPEC"; return; }; real_arm "$@"; }; }      # a rehearsal without the four: Salamence v1.3 as the best engine
foe() { # NAME SHEETS -> folder|spec|program; older engines at the settings of their own matches (versus/results, metagross/match/mg.sh, metagross/panel2)
  local N=$V/d18/engine/data/candidates w=0.9/4 t=":tp=$BOOK"; [ $2 = ots ] && w=0.9/4/0.35
  case $1 in
    d18) [ $2 = ots ] && t=; echo "$V/d18/engine|eng:$MS:$2:pv=8000:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=$w:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=$V/d18/engine/target/release/engine:op:hb$t:own:rp=$N/reply_v17.json:ag=1|$V/d18/engine/target/release/engine";;
    t18) echo "$V/t18/engine|eng:$MS:$2:pv=7500:ad:mem=MEM:mw=$w:own:op:tp=$BOOK:path=$V/t18/tyranitar/ladder/target/release/tyranitar-engine|$V/t18/tyranitar/ladder/target/release/tyranitar-engine";;
    s13) [ $2 = ots ] && t= || t=":bk$t"; echo "$V/s13/engine|eng:$MS:$2:pv=8000:ad:mem=MEM:mw=$w:own:op$t:path=$G/s13.sh|$V/s13/salamence/target/release/salamence-engine";;
    hab*) [ $2 = ots ] && t= || t=":bk$t"; echo "$V/s13/engine|eng:$MS:$2:pv=8000:ad:mem=MEM:mw=$w:own:op$t:path=$G/$1.sh|$V/s13h/salamence/target/release/salamence-engine";;
    m02) [ $2 = ots ] && t="path=$V/m02/metagross/target/release/metagross-engine" || t="tp=$BOOK:path=$G/m02.sh"; echo "$V/m02/engine|eng:$MS:$2:pv=8000:ad:$t|$V/m02/metagross/target/release/metagross-engine";;
    human) echo "$V/m02/engine|eng:$MS:$2:pv=8000:path=$V/m02/metagross/panel2/target/release/hl_engine|$V/m02/metagross/panel2/target/release/hl_engine";;
    rules) echo "$V/m02/engine|heuristic$([ $2 = cts ] && echo -cts)|$V/m02/engine/harness/players.js";; esac; }
harness() { python3 $M/harness.py "$@" | tr '\n' ' ' | sed 's/ $//'; }; sum() { sha256sum "$@" | cut -c1-8 | tr '\n' ' ' | sed 's/ $//'; }; s2k() { [ $1 = cts ] && echo closed || echo open; }
hub status "final $T$JOB: starts, units $FROM to $TO, ours $(sum $NEW_BIN)"
export CLOCK=$G/clock.$FROM.jsonl; python3 $M/clock.py $CLOCK 9>&- & CW=$!; trap "kill $CW 2>/dev/null" EXIT; sleep 1      # notes when the machine stands still, knowing no score; such a game is void and played again (meet.js)
for u in $(seq $FROM $TO); do n=f1.$T$JOB.$u; [ -s $W/keep/$n.txz ] && continue; o=$G/$u; mkdir -p $o; s=$([ $((u % 2)) = 1 ] && echo cts || echo ots)
  case $JOB in
    ret) l=(x d18 t18 s13 m02 human human); k=(x cts ots ots cts cts ots); f=${l[$u]}; s=${k[$u]};;
    hab) [ $u -le 51 ] && f=hab1 || { [ $u -le 102 ] && f=hab2 || { [ $u -le 153 ] && f=hab4 || { [ $u -le 204 ] && f=hab8 || f=hab0; }; }; };;
    str) l=(d18 t18 s13 m02 human); f=${l[$(((u - 1) % 5))]}; s=$([ $u -le 60 ] && echo cts || echo ots);;
    nor) f=$([ $((u % 2)) = 1 ] && echo rules || echo human); s=$([ $u -le 30 ] && echo cts || echo ots);; esac
  [ -n "$f" ] || die "no unit $u"; IFS='|' read -r B B_SPEC bin <<< "$(foe $f $s)"; [ -e "$bin" ] || die "not built: $f"; export B B_SPEC TYR_TRUST=$([ $s = ots ] && echo 0.3/0.05/0.5/0.95 || echo 0.65/0.05/0.2/0.95)
  specs=; hs=; for a in $ARMS; do x=$(arm $a $s); hs="$hs ${x%%|*}"; whole "${x#*|}" "${x%%/engine|*}"; specs="$specs$a=$x "; done; whole "$B_SPEC" "${B%/engine}"
  python3 - $o/match.json $JOB $u "$SEED-$u" $L $NAMES $FIX $f $s "$(sum $bin)" "$(sum $NEW_NET)" "$(sum $NEW_BIN) $(sum $OLD_BIN)" "$(sha256sum $TEAMS | cut -c1-8)" "$(runner meet)" "$V" "$specs" "$B_SPEC" "$BASIC:w8=1$(top $(echo $TOP | cut -d: -f2))" "$OLD_SET" "$ME" "$CAND" "$(harness $hs $B)" <<'P' || die "match.json"
import sys, json
f, job, u, seed, games, names, fix, foe, s, fb, net, progs, teams, run, V, specs, b, st, old, me, build, hs = sys.argv[1:]
json.dump(dict(job=job, unit=int(u), build=build, seed=seed, games=int(games), names=int(names), fix=int(fix), foe=foe, sheets={'cts': 'closed', 'ots': 'open'}[s], foe_program=fb, net=net, programs=progs, teams=teams, runner=run, harness=hs.split(), machine=me.split('/')[-1], arms={x.split('=', 1)[0]: x.split('=', 1)[1].replace(V, 'V') for x in specs.split()}, foe_spec=b.replace(V, 'V'), set=st, old_set=old), open(f, 'w'))
P
  ask=$(python3 $H/read.py $o/match.json check $([ "$FINAL_TEST" = 1 ] || { [ "$OLDER" = 1 ] && echo older || echo trial; }) 2>&1) || die "unit $u: the reader wouldn't take it, nothing played: $(echo "$ask" | tail -1)"; case $ask in *"real test would end here") hub status "$ask";; esac
  one() { local x; x=$(arm $1 $s); A=${x%%|*} A_SPEC=${x#*|} KEY=$1 OUT=$o SEED=$SEED-$u GAMES=$L again $o/begun.$1.jsonl $o/err.$1.log; }
  again() { local c n; while :; do c=0; n=$(cat $1 2>/dev/null | wc -l); node $H/meet.js 2>> $2 9>&- || c=$?; [ $c = 75 ] && continue; [ $c = 0 ] || python3 $M/died.py $1 $n $c; return $c; done; }
  for t in 1 2 3; do w=(); for a in $ARMS; do one $a & w+=($!); done; wait ${w[@]}; [ "$(cat $o/games.*.jsonl 2>/dev/null | wc -l)" -ge $((2 * L)) ] && break; done
  [ "$(cat $o/games.*.jsonl | wc -l)" = $((2 * L)) ] || die "unit $u: $(tail -qc 300 $o/err.*.log | tr '\n' ' ')"
  cp $CLOCK $o/clock.jsonl; python3 $M/hunt.py unit $o $s > $W/logs/f1.$JOB.unit.txt 2>&1 || die "unit $u: $(tail -1 $W/logs/f1.$JOB.unit.txt)"
  tar -C $G -cJf $G/$n.txz $(cd $G; ls $u/match.json $u/games.*.jsonl $u/begun.*.jsonl $u/clock.jsonl $(ls $u/void.*.jsonl 2>/dev/null) $u/faults.json $u/err.*.log) && hub put $G/$n.txz; [ "$ME" = none ] && cp $G/$n.txz $W/keep/; [ -n "$KEEPLOGS" ] || rm -f $o/logs.*.jsonl; hub status "final $T$JOB: unit $u of $TO done, $(cat $W/logs/f1.$JOB.unit.txt)"; done
hub status "final $T$JOB: ALL DONE, units $FROM to $TO"
