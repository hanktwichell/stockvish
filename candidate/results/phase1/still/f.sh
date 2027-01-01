# trial F: final/meet.js against the rule-based player, portable g4, 4 games: stopped for 5 s in game 1, made to throw in our player in game 2, killed in game 3
S=SCRATCH; while pgrep -f "still/e.sh" > /dev/null; do sleep 3; done; R=/home/user/vgc-engine; cd $R; V=$S/vs; rm -rf $S/still/wm; mkdir -p $S/still/wm/throw; cd $S/still/wm
B='floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:w8=1'
export SAL_NOTILES=1 SHOWDOWN_DIR=$V/sd/pokemon-showdown REF=$V/m02/engine TEAMS=$V/m02/metagross/teams/dev.txt LOGS=1 ENGINE_STDERR=1 NAMES=4 FIX=1 GAMES=5 OUT=$PWD/u KEY=cand SEED=trial-f NEW_NET=$S/pairsrun/nets/r8.bin NEW_SET=$B NEW_BIN=$V/g4p/salamence/target/release/salamence-engine A=$V/g4p/engine B=$V/m02/engine B_SPEC=heuristic-cts CLOCK=$PWD/clock.jsonl
export A_SPEC=eng:2000:cts:pv=6800:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$V/book/book.json:again=700:path=$R/candidate/match/new.sh THROW=$PWD/throw NODE_OPTIONS="--require $R/candidate/results/phase1/still/throw.js"
python3 $R/candidate/match/clock.py $CLOCK & CW=$!; sleep 1; n() { cat u/begun.cand.jsonl 2>/dev/null | wc -l; }; t() { date -u +%T; }
( while :; do c=0; k=$(n); node $R/candidate/final/meet.js 2>> err.txt || c=$?; echo "$(t) meet.js exit $c"; [ $c = 75 ] && continue; [ $c = 0 ] && break; python3 $R/candidate/match/died.py u/begun.cand.jsonl $k $c; done ) & p=$!
until [ $(n) -ge 2 ]; do sleep 1; done; sleep 9; q="$(pgrep -f final/meet.js) $(pgrep -x salamence-engin) $CW"; echo "$(t) stopped for 5 s"; kill -STOP $q; sleep 5; kill -CONT $q
until [ $(wc -l < u/games.cand.jsonl) -ge 2 ]; do sleep 1; done; sleep 9; touch throw/ours; echo "$(t) ours made to throw"
until [ $(wc -l < u/games.cand.jsonl) -ge 3 ]; do sleep 1; done; sleep 9; echo "$(t) meet.js killed"; kill -9 $(pgrep -f final/meet.js); wait $p; kill $CW
