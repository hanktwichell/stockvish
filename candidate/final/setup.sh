#!/bin/bash
# setup.sh W: the engines of the final test in the folder W (made or added to by versus/setup.sh of origin/main 4f2a78ff5, which knows patches), each at its frozen commit, built for this machine's processor.
# d1141 + s16d: Dragonite v1.14.1 and its mover; d115 + s16e: Dragonite v1.15 and its mover; t113 (or t112, see TYR): Tyranitar; m03: Metagross v0.3; v16: Salamence v1.6 as it is; g3, g4 or g6: our candidate (ours.sh, ../build/build.sh), with told.patch if ours.sh says g4t or g6t.
# OLD=1 also builds the older engines of bars 3 and 4: d18, t18, s13, m02, and the players of metagross/panel2. Run it again after a stop; done steps are skipped.
set -e; W=$1; H=$(cd "$(dirname "$0")" && pwd); R=$(git -C "$H" rev-parse --show-toplevel); VS=4f2a78ff51dd751952f5756660249712ab318d86; mkdir -p "$W"
S16=8b0896f8ad117529aa256e08ba48906280168b40 D1141=669ed34fa3804d9d5fa88f9a904460c2aae04f43 D115=30ceec1c2c858c2c729b51198ab9971f480eed33 M03=54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c
M02=7c52c5f27a45ffd695d1154cf33d42232298de5c; T112=fb5280ef8c84b9f03cd882c9067837fdb8edb90e T113=b259b8a74de990c1cee66cba4e1f930a700ec943; TYR=${TYR:-t113}; [ $TYR = t113 ] && T=$T113 || T=$T112
{ grep -q amx_tile /proc/cpuinfo || [ "$OLDER" = 1 ]; } && grep -q avx512_vnni /proc/cpuinfo || { echo "no AMX or no VNNI here" >&2; exit 3; }
[ "$OLDER" != 1 ] || { D1141= D115= M03= T=; export PORTABLE=$(grep -q amx_tile /proc/cpuinfo || echo 1); }      # OLDER=1: a rehearsal (older.sh): none of the four is fetched or built
for c in $VS $S16 $D1141 $D115 $M03 $T; do git -C "$R" cat-file -e $c^{commit} 2>/dev/null || git -C "$R" fetch -q --depth 1 origin $c; done
[ "$(git -C "$R" cat-file -t $VS:versus/setup.sh)" = blob ]; mkdir -p "$W/versus.src"; git -C "$R" archive $VS versus/setup.sh versus/results/teams.txt | tar x -C "$W/versus.src"
# setup.sh works in a checkout: it calls git worktree from its own folder
sed "s|^set -e; cd \"\$(dirname \"\$0\")\"; here=\$PWD;|set -e; here=$W/versus.src/versus; cd $R;|" "$W/versus.src/versus/setup.sh" > "$W/versus.src/run.sh"; grep -q "here=$W/versus.src/versus; cd $R" "$W/versus.src/run.sh"
if [ "$OLDER" = 1 ]; then bash "$W/versus.src/run.sh" "$W" m02=$M02 d112=c4dcef458b26f68b84c15c54fca088e4c74f5567 t110=c1970a17d1890a5bf64061f40e3d8431628a3ad0 t19=a47ea9f045a007ec1902784da81d9dc81350bfe3
else bash "$W/versus.src/run.sh" "$W" d1141=$D1141 "s16d=$S16+$D1141:engine/patches/salamence_v16_look.patch" d115=$D115 "s16e=$S16+$D115:engine/patches/salamence_v16_look.patch+$D115:engine/patches/salamence_v16_preview_time.patch" $TYR=$T m03=$M03 m02=$M02
PLAIN=1 bash "$H/../build/build.sh" "$W/v16" > "$W/v16.build.txt" 2>&1; fi; . "$H/ours.sh"; PLAIN=0 PATCH=$CAND_PATCH bash "$H/../build/build.sh" "$W/$CDIR" > "$W/$CAND.build.txt" 2>&1
! cat "$W/$CAND.build.txt" $([ "$OLDER" = 1 ] || echo "$W/v16.build.txt") | grep -E '^test result' | grep -qv ' 0 failed'
[ "$OLD" = 1 ] || { echo "ready: the frozen engines"; exit 0; }
# bars 3 and 4: older engines, the strong player with a habit (Salamence v1.3 with ../habit/habit.patch and showdown.patch), the human-like player of metagross/panel2 (in m02)
D18=47d7aeb9d6e9f3bd6d0701ad46b700f07f3ea6a4 T18=dd98905115b9f663da342480fec3a6573dbe7c02 S13=c281c101944afd7d0ad973a315e079b50c87b5c4
bash "$W/versus.src/run.sh" "$W" d18=$D18 t18=$T18 s13=$S13
[ -d "$W/s13h" ] || { git -C "$R" worktree add -q --detach "$W/s13h" $S13; git -C "$W/s13h" apply "$H/../habit/habit.patch" "$H/../habit/showdown.patch"; }
RUSTFLAGS="-C target-cpu=native" cargo build -q --release --manifest-path "$W/s13h/salamence/Cargo.toml" --bin salamence-engine
(cd "$W/m02/metagross/panel2" && RUSTFLAGS="-C target-cpu=native -C target-feature=-prefer-256-bit" cargo build -q --release --bin hl_engine)
echo "ready: the older engines too"
