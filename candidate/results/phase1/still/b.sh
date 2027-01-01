# trial B: real.sh part 0 (and 1), GAMES=3, small: the same four blows
S=SCRATCH; W=$S/still/wb; cd /home/user/vgc-engine; rm -rf "$S/still/wb"; mkdir -p $W; export TRY=1 SMALL=1 VS=$S/vs MG_BIN=$S/series/mgt/release/metagross-engine GAMES=3
go() { setsid bash candidate/tracks/port/real/real.sh 0 $W >> $S/still/b.out 2>&1 & p=$!; }
t() { date -u +%T; }; : > $S/still/b.out; go; until pgrep -f 'series.js 0 read' > /dev/null; do sleep 2; done; sleep 60
echo "$(t) whole group stopped for 8 s"; kill -STOP -- -$p; sleep 8; kill -CONT -- -$p
until pgrep -f 'series.js 1 read' > /dev/null; do sleep 2; done; sleep 60; q=$(pgrep -x metagross-engin | head -1); echo "$(t) the other engine ($q) killed"; kill -9 $q
until pgrep -f 'series.js 2 read' > /dev/null; do sleep 2; done; sleep 60; q=$(pgrep -x metagross-engin | head -1); echo "$(t) the other engine ($q) alone stopped for 12 s"; kill -STOP $q; sleep 12; kill -CONT $q
until pgrep -f 'series.js 3 read' > /dev/null; do sleep 2; done; sleep 60; echo "$(t) everything killed"; kill -9 -- -$p; sleep 2; go; echo "$(t) started again"; wait $p; echo "$(t) part 0 end, exit $?"
bash candidate/tracks/port/real/real.sh 1 $W >> $S/still/b.out 2>&1; echo "$(t) part 1 end, exit $?"
