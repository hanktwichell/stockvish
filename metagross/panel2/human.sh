#!/bin/bash
# Makes the human-like player's network from public replays:  human.sh CACHE_DIR [PAGES] [EPOCHS]
#   CACHE_DIR  keeps the downloaded replays and everything made from them. Keep it OUT of the repository: replays carry
#              player names. Only the network (nets/human.bin: weights, no names, no logs) is committed.
# Steps: 1. the shared fetch tool pages through Showdown's public replay search with its built-in delay (a later run
# fetches only what is new; battles of players named "...bot..." are left out); 2. the shared ingest tool turns each
# open-sheet battle into a position a turn with what each Pokémon did; 3. bin/humanrec makes training records of them;
# 4. train_human.py (Metagross's own model and losses) fits a network of Metagross's shape on them, starting from
# INIT (a published Metagross network, default the first, so that the features' meaning is already learned) for EPOCHS
# passes (default 3), keeping the network that does best on battles held out.
# Needs: SHOWDOWN_DIR (a built Pokémon Showdown, e.g. W/sd/pokemon-showdown of versus/setup.sh), `npm ci` in engine/harness,
# `cargo build --release` here, PyTorch. Downloaded files are data: they are parsed, never run.
set -e
C=${1:?CACHE_DIR}; PAGES=${2:-400}; EPOCHS=${3:-3}; P=$(cd "$(dirname "$0")" && pwd); E=$(cd "$P/../../engine" && pwd); F=${FORMAT:-gen9championsvgc2026regmdbo3}
INIT=${INIT:-/mnt/project-files/metagross/nets/n0.bin}; mkdir -p "$C" "$P/nets"
case "$C" in "$P"/*|"$E"/*) echo "keep the cache out of the repository" >&2; exit 2;; esac
[ -n "$SKIP_FETCH" ] || python3 -I "$E/tools/logs/fetch_replays.py" "$F" "$C/replays.jsonl" --pages "$PAGES" --no-bots --stop-known 3
(cd "$E" && node tools/logs/ingest.js "$C/replays.jsonl" "$C/turns.jsonl")
"$P/target/release/humanrec" "$C/turns.jsonl" "$C/human.rec" ${MIN_RATING:-0}
n=$(($(stat -c %s "$C/human.rec") / 5900))
python3 "$P/bin2pt.py" "$INIT" "$C/init.pt"
python3 "$P/train_human.py" "$C/human" "$C/human.rec" --init "$C/init.pt" --epochs "$EPOCHS" | tee "$C/train.log" | tail -2
cp "$C/human.bin" "$P/nets/human.bin"
{ echo "nets/human.bin, made by human.sh on $(date -u +%F): $n positions from $(wc -l < "$C/replays.jsonl") public $F replays (bots' battles left out),"
  echo "started from $(basename "$INIT") ($(sha256sum "$INIT" | cut -c1-12)), $EPOCHS passes. $(tail -1 "$C/train.log")"; } > "$P/nets/human.txt"
cat "$P/nets/human.txt"
