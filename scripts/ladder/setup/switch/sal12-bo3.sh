#!/usr/bin/env bash
# Salamence's best of three moves to v1.2 between two matches (the owner, Dec 25, in Salamence's session: "yes")
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; B=stockvishsalamence; e=$(( $(date +%s) + 3400 )); touch $S/STOP-$B-bo3
while pgrep -f "^bash $S/bo3.sh $B" >/dev/null; do [ $(date +%s) -lt $e ] || { echo "match still going"; exit 1; }; sleep 2; done
mv $S/bo3/$B.sal12.json $S/bo3/$B.json; mv $S/STOP-$B-bo3 $S/bo3/STOP-used
CONC=1 setsid nohup bash $S/bo3.sh $B >> $S/ladder-$B-bo3.log 2>&1 < /dev/null &
echo "best of three moved $(date -u +%T)"
for _ in $(seq 60); do g=$(ls -t $S/bo3/games/game-*.json | head -30 | xargs grep -l "salamence-v1.2" | head -1); [ -n "$g" ] && break; sleep 30; done
node -e 'const g=JSON.parse(require("fs").readFileSync(process.argv[1]));console.log("first match",g.result||"",g.score||"",JSON.stringify(Object.keys(g)))' "$g"; grep "arm bo3\|match \|error" $S/ladder-$B-bo3.log | tail -4 | cut -c1-170; grep "replay:" $S/ladder-$B-bo3.log | tail -3
