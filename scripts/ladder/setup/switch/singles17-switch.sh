#!/usr/bin/env bash
# Ditto singles 1.7 takes over from 1.6 after the open games (the owner, Dec 27: "replace the version of the bot playing each time a new bot is available"). 1.6’s folder, program and network are kept.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; W=$S/ditto/ditto-singles-1.7; [ -x $W/ditto/singles/target/release/play ] && [ -s $W/ditto/singles/target/release/pool-40000.bin ] || exit 2
sed 's#ditto/ditto-singles-1\.6;#ditto/ditto-singles-1.7;#; s#:net=ditto/singles/data/net\.bin:ms=2000#:net=ditto/singles/data/net.bin:mates=1:folk=ditto/singles/data/folk.net:habit=0.5:rated=2300:ms=2000#' $S/ditto-singles.sh > $S/ditto-singles.sh.new; grep -q 'ditto-singles-1\.7;' $S/ditto-singles.sh.new && grep -q 'again=1:net=ditto/singles/data/net.bin:mates=1:folk=ditto/singles/data/folk.net:habit=0.5:rated=2300:ms=2000 ' $S/ditto-singles.sh.new && [ -s $W/ditto/singles/data/folk.net ] || exit 3
touch $S/STOP-ditto-singles
for i in $(seq 3600); do pgrep -f "bash $S/ditto-singles.sh" >/dev/null || break; sleep 1; done
pgrep -f "bash $S/ditto-singles.sh" >/dev/null && { echo "still running after an hour"; exit 1; }
mv $S/STOP-ditto-singles $S/used-stop-ditto-singles-17
cp $S/ditto-singles.sh $S/ditto-singles.before-17.sh; mv $S/ditto-singles.sh.new $S/ditto-singles.sh
CONC=2 setsid nohup bash $S/ditto-singles.sh >> $S/ladder-stockvishditto-singles.log 2>&1 < /dev/null &
sleep 3; echo "SWITCHED $(date -u +%T)"
