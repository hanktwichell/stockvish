#!/usr/bin/env bash
# ace.sh BOT   one hand-picked team and play style at a time on a model's own account, 250 games each (ace-next.js). Waits for the account's bot rank.
# Salamence's rounds are played on Stockvishy (the owner, Dec 24: "have salamence take over the bo3 account and run best of 1s on ladder") until StockvishSalamence has its rank.
# StockvishDragonite's rounds are played on Stockvish Bot until its own rank comes (the owner, Dec 23: "yeah play on stockvish bot"), then move over mid-round. Safe to restart: counts come from the game files.
S=${LAD:-/tmp/claude-0/s/101101452924/scratchpad/ladder}; BOT=${1:?stockvishtyranitar|stockvishdragonite|stockvishsalamence|stockvishmetagross}; CONC=${CONC:-5}; EVERY=${EVERY:-300}; export SHOWDOWN_DIR=$S/ps TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95
case $BOT in stockvishdragonite) STAND=stockvishbot V=1.9 ;; stockvishsalamence) STAND=stockvishy V=1.9 MEM=none ;; stockvishmetagross) STAND= V=1.9 MEM=none ;; *) STAND= V=1.7 MEM=$S/mem-tyranitar-v1.8.json ;; esac   # V: the folder of the client; Tyranitar's own program runs in v1.7's, Salamence's and (from v0.3) Metagross's in v1.9's, which knows the shared memory and doesn't take a swapped item for the owner's; each names its memory in its spec
MEM=${MEM:-$S/mem-v$V.json}
rank() { curl -s -m 20 https://pokemonshowdown.com/users/$BOT.json | node -e 'let g=0;try{g=JSON.parse(require("fs").readFileSync(0)).group}catch{}console.log(g)'; }
ranked() { [ -e $S/ranked-$BOT ] && return 0; [ "$(rank)" = 10 ] || return 1; touch $S/ranked-$BOT; echo "=== $BOT has the bot rank at $(date -u +%H:%M:%S)"; }
if [ -z "$STAND" ]; then until ranked; do sleep $EVERY; done; fi
# a round planned before the first game starts now
flock $S/publish.lock node -e 'const fs=require("fs"),f="/home/user/vgc-engine/ladder/versions.json",d=JSON.parse(fs.readFileSync(f));for(const v of d.versions)if(v.aces&&v.aces.account.toLowerCase()===process.argv[1])for(const r of v.aces.rounds)r.start||=new Date().toISOString().slice(0,19)+"Z";fs.writeFileSync(f+".tmp-ace",JSON.stringify(d,null,1)+"\n");fs.renameSync(f+".tmp-ace",f)' $BOT
next() { flock $S/publish.lock bash $S/publish-now.sh; flock $S/publish.lock node $S/ace-next.js $BOT; flock $S/publish.lock bash $S/publish-now.sh; }
while :; do
  [ ! -e $S/STOP-$BOT ] || { echo "=== stop file"; exit 0; }
  while [ -e $S/PAUSE-$BOT ]; do sleep 30; done
  n=0; if [ -f $S/ace-$BOT.json ]; then node $S/combos-json.js $S/ace-$BOT.json $S/games $MEM > $S/combos-$BOT.json || { sleep 30; continue; }
    # Dragonite's client is the one of the version whose round it is (v1.12 plays one round between v1.9's)
    [ $BOT != stockvishdragonite ] || V=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1])).version' $S/ace-$BOT.json)
    n=$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1])).reduce((a,c)=>a+c.left,0))' $S/combos-$BOT.json); fi
  if [ "$n" -le 0 ]; then r=$(next 2>&1); echo "=== $BOT: $(echo "$r" | grep "^round\|^empty" || echo "next pick failed: $r")"; echo "$r" | grep -q "^round" || exit 1; continue; fi
  if ranked; then PLAY=$BOT; else PLAY=$STAND; fi
  echo "=== $BOT: $n games left in this round, on $PLAY, at $(date -u +%H:%M:%S)"
  W=; rm -f $S/handover-$BOT
  # on the stand-in: finish its games and stop when the rank comes, or when BOT is told to stop or pause
  if [ "$PLAY" != "$BOT" ]; then ( while sleep $EVERY; do if [ -e $S/STOP-$BOT ] || [ -e $S/PAUSE-$BOT ] || ranked; then touch $S/handover-$BOT $S/STOP-$PLAY; exit; fi; done ) & W=$!; fi
  t0=$(date +%s)
  VERSION=$V COMBOS_FILE=$S/combos-$BOT.json CONC=$CONC bash $S/run-ladder.sh $PLAY $n
  [ -z "$W" ] || kill $W 2>/dev/null
  if [ "$PLAY" != "$BOT" ] && [ -e $S/STOP-$PLAY ] && [ ! -e $S/handover-$BOT ]; then echo "=== stop file for $PLAY"; exit 0; fi
  # a lost connection: back quickly, games may be waiting for us; slower when it ended soon after starting
  sleep ${GAP:-$(( $(date +%s) - t0 > 300 ? 4 : 20 ))}
done
