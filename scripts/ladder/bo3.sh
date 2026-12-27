#!/usr/bin/env bash
# bo3.sh ACCOUNT    the best-of-three ladder (the owner, Dec 24: "get our bots on M-D Bo3 ladder too"), next to the account's games on the normal ladder and in a process of its own.
# Team and settings: $S/bo3/ACCOUNT.json ({version, client, trust?, per, combos: [{file, arm, spec}]}). Stop: touch $S/STOP-ACCOUNT-bo3 (it finishes its matches first). Safe to restart.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; BOT=${1:?stockvishbot|stockvishdragonite|stockvishtyranitar|stockvishsalamence|stockvishmetagross|stockvishy}; C=$S/bo3/$BOT.json; mkdir -p $S/bo3/games
case $BOT in stockvishbot|stockvishdragonite|stockvishtyranitar|stockvishsalamence|stockvishmetagross|stockvishy) ;; *) echo "unknown account $BOT"; exit 2 ;; esac
set -a; . $S/credentials-$BOT.env; set +a
export SHOWDOWN_DIR=$S/ps SHOWDOWN_LIVE=1 NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt NODE_NO_WARNINGS=1
export TYR_TRUST=$(node -p "require('$C').trust||''"); [ -n "$TYR_TRUST" ] || unset TYR_TRUST
export TYR_TURN=0.95   # Tyranitar from v1.11 on: how far a turn counts on predictions (right on the ladder only)
export TYR_LADDER=$(node -p "require('$C').ladder||''"); [ -n "$TYR_LADDER" ] || unset TYR_LADDER   # Tyranitar from v1.12 on: open = what it learned from best of three
cd $S/v$(node -p "require('$C').client")/engine
while :; do
  [ ! -e $S/STOP-$BOT-bo3 ] || { echo "=== stop file"; exit 0; }
  n=$(node -e 'const fs=require("fs"),[S,f,B]=process.argv.slice(1),c=JSON.parse(fs.readFileSync(f)),G=S+"/bo3/games/",n={};
    for(const x of fs.readdirSync(G)){if(!x.startsWith("game-"))continue;try{const m=JSON.parse(fs.readFileSync(G+x)),k=m.arm+m.spec;n[k]=(n[k]||0)+1}catch{}}
    const o=c.combos.map(x=>({file:S+"/teamfiles/"+x.file,arm:x.arm,spec:x.spec,left:Math.max(0,c.per-(n[x.arm+x.spec]||0))}));
    fs.writeFileSync(S+"/bo3/combos-"+B+".json",JSON.stringify(o));console.log(o.reduce((a,x)=>a+x.left,0))' $S $C $BOT)
  [ "$n" -gt 0 ] || { echo "=== all matches played"; exit 0; }
  echo "=== $BOT: $n matches left, at $(date -u +%H:%M:%S)"
  t0=$(date +%s)
  node harness/ladder.js --main --live --search --combos $S/bo3/combos-$BOT.json --format gen9championsvgc2026regmdbo3 --think 1000-3000 --fast-obvious --ots reject --timer --save-replay --concurrent ${CONC:-2} --games $n \
    --logs $S/bo3/games --stop-file $S/STOP-$BOT-bo3 --turn-file $S/bo3/search-turn --turn-ms 45000 --utm-lock $S/utm-$BOT
  # a lost connection: back quickly, games may be waiting for us; slower when it ended soon after starting
  sleep $(( $(date +%s) - t0 > 300 ? 4 : 20 ))
done
