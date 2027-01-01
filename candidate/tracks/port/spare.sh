#!/bin/bash
# spare.sh PORT STAGE FIRST END WORKDIR: a free machine plays runs FIRST to END - 1 of a stage for a slower one: the same program, runs, seeds and steps as run.sh, both arms here. PORT: candidate/tracks/port of a worktree at the commit the stage is played with. Nothing else may compute beside it. CHUNK=N: runs between two lines (8; a multiple of 4).
# Writes WORKDIR/spare/STAGE.FIRST-END.{twin,seen}.txt.xz and shows no score. The slower machine puts them into its own files with spare_add.py before it gets there; its program skips runs it has.
set -e; cd "${1:?}"; H=$PWD; G=${2:?}; A=${3:?}; E=${4:?}; W=${5:?}; unset STEPS SHOW KEEP PV ALL PLACE AUDIT FOG SUM TRY; [[ $W = /* ]] || { echo "full path, please"; exit 1; }; mkdir -p "$W/spare"
grep -q amx_tile /proc/cpuinfo && grep -q avx512_vnni /proc/cpuinfo || { echo "no AMX or no VNNI"; exit 1; }
[ "$(cat src/reader.rs src/main.rs | sha256sum | cut -c1-16)" = "$(cat src.sum)" ] || { echo "not the program of src.sum"; exit 1; }
[ "$(cat ../../lab/src/lib.rs ../../lab/src/sal.rs ../../lab/metagross.patch | sha256sum | cut -c1-16)" = fcc57d5e43a7495b ] || { echo "another bench"; exit 1; }
bash setup.sh $W/target $W/nets > $W/setup.txt 2>&1 || { tail -5 $W/setup.txt; exit 1; }; grep -q Finished $W/setup.txt || { tail -5 $W/setup.txt; exit 1; }; P=$W/target/release/track1; export NETS=$W/nets
eval "$(grep '^foe() ' run.sh)"; C=$(mktemp -d $W/same.XXXX); Y=$(eval "$(grep '^C=\$(mktemp' run.sh | sed 's/^C=[^;]*; Y=\$(\(.*\))$/\1/')")
[ "$Y" = "$(cat same.sum)" ] || { echo "PLAYS DIFFERENTLY: $Y, wanted $(cat same.sum)"; exit 1; }; echo "same program $(sha256sum $P | cut -c1-12)"
read -r _ R T _ Z < <(grep "^$G " size.txt); [ -n "$Z" ] && [ $A -lt $E ] && [ $E -le $R ] && [ $(((E - A) % 4)) = 0 ]; F=$(foe $G 100 1800); O=$W/spare/$G.$A-$E; echo "$(date -u '+%d %H:%M') runs $A to $((E - 1)) of $G"
for ((x = A; x < E; x += ${CHUNK:-8})); do y=$((x + ${CHUNK:-8})); [ $y -le $E ] || y=$E; for a in twin seen; do FIRST=$x $P play $a same "$F" 1800 $y $T 4 $Z $O.$a.txt 2>> $W/spare/err.txt; done; echo "$(date -u '+%d %H:%M') runs to $((y - 1))"; done
for a in twin seen; do [ "$(wc -l < $O.$a.txt)" = $(((E - A) * T)) ] || { echo "FAILED count $a"; exit 1; }; xz -9c $O.$a.txt > $O.$a.txt.xz; done; echo "$(date -u '+%d %H:%M') ALL PLAYED"; sha256sum $O.*.xz
