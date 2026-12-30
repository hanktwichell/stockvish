#!/usr/bin/env bash
# Plays one bot on the live Showdown ladder: Reg M-D, team S, the player is the version's spec in ladder/versions.json (VERSION, default 1.1), answers 1-3 s after each request;
# closed sheets (declines open team sheets), battle timer on, up to 3 games at once.
#   run-ladder.sh BOT [GAMES]     BOT: stockvish ("Stockvish 1.0") or stockvishy ("Stockvishy")
#   touch $S/STOP-BOT to finish that bot's games in progress and stop
# Both bots write to the same games folder; whichever bot is running records and publishes every 10 minutes (one at a time).
set -euo pipefail
S=/tmp/claude-0/s/101101452924/scratchpad/ladder
BOT=${1:?usage: run-ladder.sh stockvish|stockvishy [GAMES]}
case "$BOT" in stockvish) CRED=$S/credentials.env ;; stockvishy) CRED=$S/credentials-stockvishy.env ;; stockvishtyranitar) CRED=$S/credentials-stockvishtyranitar.env ;; stockvishdragonite) CRED=$S/credentials-stockvishdragonite.env ;; stockvishsalamence) CRED=$S/credentials-stockvishsalamence.env ;; stockvishmetagross) CRED=$S/credentials-stockvishmetagross.env ;; stockvishbot) CRED=$S/credentials-stockvishbot.env ;; *) echo "unknown bot $BOT"; exit 2 ;; esac
VERSION=${VERSION:-1.1}
# each version plays a frozen engine: $S/vVERSION/engine (a git worktree at the version's commit, with its release binary)
# VERSION=pilots: the pilot campaign (the teambuilder's six play styles × our 11 teams); the client is 1.1's, the engine is not used
ENG=$S/v$([ "$VERSION" = pilots ] && echo 1.1 || echo $VERSION)/engine; [ -x $ENG/target/release/engine ] || { echo "no frozen engine for $VERSION at $ENG"; exit 2; }
[ "$VERSION" != pilots ] || [ -f /tmp/claude-0/s/101101452924/scratchpad/ladder/vpilots/teambuilder/showdown/pilots.cjs ] || { echo "pilots: teambuilder/showdown/pilots.cjs is missing (freeze it: git worktree add $S/vpilots COMMIT)"; exit 2; }
cd $ENG
set -a; . "$CRED"; set +a
export SHOWDOWN_DIR=$S/ps SHOWDOWN_LIVE=1 NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt NODE_NO_WARNINGS=1
rm -f $S/STOP-$BOT
# the player for this version: its "spec" in ladder/versions.json (an A/B test when it has '|')
PLAYER=$(cd /home/user/vgc-engine && node -e 'const v = require("./ladder/versions.json").versions.find(x => x.version === process.argv[1]); if (!v || !(v.spec || v.pilots)) process.exit(2); console.log(v.spec || "")' "${VERSION:-1.1}")
# the version this run plays as (ladder/versions.json): set its start, engine commit and add this account, the first time
VERSION=${VERSION:-1.1}
( cd /home/user/vgc-engine && flock $S/publish.lock node -e '
  const fs = require("fs"), f = "ladder/versions.json", d = JSON.parse(fs.readFileSync(f, "utf8"));
  const v = d.versions.find(x => x.version === process.argv[1]); if (!v) { console.error("no version " + process.argv[1]); process.exit(2); }
  v.start ||= new Date().toISOString().slice(0, 19) + "Z"; v.engine ||= process.argv[3];
  if (!/^Stockvish(Tyranitar|Salamence|Metagross)$/.test(process.argv[2]) && !/salamence|metagross/.test(process.env.COMBOS_FILE || "") && !v.accounts.includes(process.argv[2])) v.accounts.push(process.argv[2]);
  if (v.notes === "Not started yet.") v.notes = "";
  fs.writeFileSync(f + ".tmp-run", JSON.stringify(d, null, 1) + "\n"); fs.renameSync(f + ".tmp-run", f);' "$VERSION" "$SHOWDOWN_USER" "$([ "$VERSION" = pilots ] && git -C $S/vpilots log -1 --format=%h || git log -1 --format=%h -- engine)" )
mkdir -p $S/games
publish() { ( cd /home/user/vgc-engine && flock -n 9 || exit 0
    # every bot has this loop, but one save in 9 minutes is enough for all: reading every game takes most of a processor, and the bots answered late beside it
    [ -z "$(find $S/last-record -mmin -9 2>/dev/null)" ] || exit 0; touch $S/last-record
    setsid --wait bash -c 'echo 10 > /proc/self/autogroup; exec nice -n 10 node ladder/record.js "$1"' _ $S/games >/dev/null 2>&1 || true
    git add ladder && git commit -q -m "Ladder: results update" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_012Cc21WUrJ4VMAR48UmsLGY" 2>/dev/null; bash $S/sync-main.sh >/dev/null || true ) 9>$S/publish.lock; }
( while sleep 600; do publish; done ) &
PUB=$!
# ROTATE=1: deal one of our 11 teams per game (teams/showdown-teams.txt); otherwise team S
PLAYERARGS=(--player "$PLAYER")
# a version with "pilots" (name → spec) plays a deck of team × style; MEM is the version's local opponent memory
if [ "$VERSION" != pilots ]; then
  mapfile -t PSPECS < <(cd /home/user/vgc-engine && node -e 'const v = require("./ladder/versions.json").versions.find(x => x.version === process.argv[1]); for (const [k, s] of Object.entries(v.pilots || {})) console.log(k + "=" + s.replace("mem=MEM", "mem=" + process.argv[2]))' "$VERSION" "$S/mem-v$VERSION.json")
  if [ ${#PSPECS[@]} -gt 0 ]; then ROTATE=1; PLAYERARGS=(); for p in "${PSPECS[@]}"; do PLAYERARGS+=(--pilot "$p"); done; fi
fi
# WITH_PILOTS=1: the same deck also deals the teambuilder's six styles (the pilot campaign), one card per team × style each
if [ "${WITH_PILOTS:-0}" = 1 ] && [ "$VERSION" != pilots ]; then
  for st in greedy lookahead aggressive cautious minimax erratic; do PLAYERARGS+=(--pilot "$st=pilot:$st"); done
  export PILOTS_MODULE=$S/vpilots/teambuilder/showdown/pilots.cjs
fi
if [ "$VERSION" = pilots ]; then
  ROTATE=1; PLAYERARGS=(); for st in ${PLAYER//|/ }; do PLAYERARGS+=(--pilot "$st=pilot:$st"); done
  export PILOTS_MODULE=/tmp/claude-0/s/101101452924/scratchpad/ladder/vpilots/teambuilder/showdown/pilots.cjs; [ -f $PILOTS_MODULE ] || { echo "no $PILOTS_MODULE"; exit 2; }
fi
if [ "${ROTATE:-0}" = 1 ]; then TEAMARGS="--team /home/user/vgc-engine/teams/showdown-teams.txt --team-rotate"; else TEAMARGS="--team teams/recommended.txt --team-index 3"; fi
# COMBO_PILOT=NAME=SPEC and COMBO_TEAM=FILE (one team): play only that team × style combo (combo-loop.sh)
if [ -n "${COMBO_PILOT:-}" ]; then
  PLAYERARGS=(--pilot "$COMBO_PILOT"); TEAMARGS="--team $COMBO_TEAM --team-rotate"
  export PILOTS_MODULE=$S/vpilots/teambuilder/showdown/pilots.cjs
fi
# COMBOS_FILE: a shuffled set of team × style combos (qualifier.sh)
if [ -n "${COMBOS_FILE:-}" ]; then PLAYERARGS=(--combos "$COMBOS_FILE"); TEAMARGS=""; fi
# a top-rated account waits longer: Showdown only reaches opponents 300 points away after 60 s
case $BOT in stockvishbot|stockvishdragonite|stockvishtyranitar|stockvishsalamence) TURN_MS=${TURN_MS:-150000} ;; *) TURN_MS=${TURN_MS:-45000} ;; esac
# the same account may play best of three from another process (bo3.sh): they take turns setting the team
LOCK=; grep -q -- '--utm-lock' harness/ladder.js && LOCK="--utm-lock $S/utm-$BOT"
trap "kill \$PUB 2>/dev/null; publish &" EXIT   # in the background: after a lost connection the open games are waiting
node harness/ladder.js --main --live --search "${PLAYERARGS[@]}" --think 1000-3000 --fast-obvious --ots reject --timer --save-replay \
  $TEAMARGS --concurrent "${CONC:-3}" --games "${2:-50}" \
  --logs $S/games --stop-file $S/STOP-$BOT --turn-file $S/search-turn --turn-ms $TURN_MS $LOCK
