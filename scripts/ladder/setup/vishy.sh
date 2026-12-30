#!/usr/bin/env bash
# vishy.sh   Stockvishy: Dragonite v1.14.1 with three teams, 250 games each, dealt together (vishy-setup.js wrote vishy.json). Safe to restart: counts come from the game files. Stop: touch $S/STOP-stockvishy
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; BOT=stockvishy; CONC=${CONC:-3}; export SHOWDOWN_DIR=$S/ps
while :; do
  [ ! -e $S/STOP-$BOT ] || { echo "=== stop file"; exit 0; }
  while [ -e $S/PAUSE-$BOT ]; do sleep 30; done
  node $S/combos-json.js $S/vishy.json $S/games none > $S/combos-vishy.json || { sleep 30; continue; }
  n=$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1])).reduce((a,c)=>a+c.left,0))' $S/combos-vishy.json)
  if [ "$n" -le 0 ]; then
    flock $S/publish.lock node -e 'const fs=require("fs"),f="/home/user/vgc-engine/ladder/versions.json",d=JSON.parse(fs.readFileSync(f));for(const r of d.versions.find(v=>v.version==="1.14.1").side.rounds)r.end||=new Date().toISOString().slice(0,19)+"Z";fs.writeFileSync(f+".tmp-vishy",JSON.stringify(d,null,1)+"\n");fs.renameSync(f+".tmp-vishy",f)'
    flock $S/publish.lock bash $S/publish-now.sh; echo "=== stockvishy: all matches played at $(date -u +%H:%M:%S)"; exit 0; fi
  echo "=== $BOT: $n games left at $(date -u +%H:%M:%S)"; t0=$(date +%s)
  VERSION=1.14.1 COMBOS_FILE=$S/combos-vishy.json CONC=$CONC bash $S/run-ladder.sh $BOT $n
  sleep $(( $(date +%s) - t0 > 300 ? 4 : 20 ))
done
