#!/bin/bash
# setup.sh W NAME=COMMIT... (e.g. /tmp/w v16=14e7b1faf6cc... t14=2f1f2624...): everything a match under ladder conditions needs, in W:
# (NAME=COMMIT+COMMIT2:FILE applies the patch FILE of COMMIT2 first, as Dragonite v1.14's mover needs; more patches, in order, with more +COMMIT2:FILE)
# a worktree of each version with its engine built (names starting with t: Tyranitar's program, with s: Salamence's, with m: Metagross's), Pokémon Showdown at the version
# all matches used, and the file of real teams without our own 15. Run it again if a step failed; done steps are skipped.
set -e; cd "$(dirname "$0")"; here=$PWD; W=$1; shift; mkdir -p "$W/book" "$W/sd"
sd=$W/sd/pokemon-showdown; SD=6b6a5c7b17d1d401c508083951078cb94c6a60ee
if [ ! -f "$sd/built" ]; then
  [ -d "$sd/.git" ] || { git init -q "$sd"; git -C "$sd" remote add origin https://github.com/smogon/pokemon-showdown; }
  git -C "$sd" fetch -q --depth 1 origin $SD && git -C "$sd" checkout -qf FETCH_HEAD
  (cd "$sd" && npm install --silent --no-audit --no-fund >/dev/null && node build >/dev/null) && touch "$sd/built"
fi
for v in "$@"; do
  n=${v%%=*} c=${v#*=} p=; case $c in *+*) p=${c#*+} c=${c%%+*};; esac
  git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q --depth 1 origin "$c"
  [ -d "$W/$n" ] || git worktree add -q --detach "$W/$n" "$c"
  if [ -n "$p" ] && [ ! -f "$W/$n.patched" ]; then git -C "$W/$n" checkout -q -f; for f in ${p//+/ }; do git cat-file -e "${f%%:*}^{commit}" 2>/dev/null || git fetch -q --depth 1 origin "${f%%:*}"; git show "$f" > "$W/$n.patch"; git -C "$W/$n" apply "$W/$n.patch"; done; touch "$W/$n.patched"; fi
  (cd "$W/$n/engine/harness" && npm ci --silent >/dev/null)
  if [ "${n:0:1}" = t ]; then cargo build -q --release --manifest-path "$W/$n/tyranitar/ladder/Cargo.toml"
  elif [ "${n:0:1}" = s ]; then RUSTFLAGS="-C target-cpu=native" cargo build -q --release --manifest-path "$W/$n/salamence/Cargo.toml"   # built for this machine's processor, as its docs ask
  elif [ "${n:0:1}" = m ]; then (cd "$W/$n/metagross" && RUSTFLAGS="-C target-cpu=native -C target-feature=-prefer-256-bit" cargo build -q --release)   # the flags of its .cargo/config.toml
  else (cd "$W/$n/engine" && cargo build -q --release); first=${first:-$n}; fi
  any=${any:-$n}
done
(cd "$W/${first:-$any}/engine" && SHOWDOWN_DIR=$sd node tools/held_book.js "$here/results/teams.txt" "$W/book/book.json")
echo "f96b90e93154e84b85842cfc282e4ac9c28a0ea5cabfdb1397f9bf851f0d752e  $W/book/book.json" | sha256sum -c -
echo "ready: $W"
