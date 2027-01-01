#!/bin/bash
# take.sh TRACK COMMIT STAGE FIRST END PART SHA_TWIN SHA_SEEN [WORKDIR]: on the machine that plays part PART, in its checkout, while its program runs: fetches the spare runs FIRST to END - 1 from the track's commit, checks both sums and puts them into the part's two files (../spare_add.py; 20 games a run). Shows no score. Changes nothing if a sum is wrong or a run is there already.
set -e; t=${1:?}; c=${2:?}; g=${3:?}; a=${4:?}; e=${5:?}; k=${6:?}; s1=${7:?}; s2=${8:?}; W=${9:-/root/t1port}; D=$(mktemp -d); cd "$(git rev-parse --show-toplevel)"
git fetch -q origin claude/youthful-thompson-ap1qo2; git show FETCH_HEAD:candidate/tracks/port/spare_add.py > $D/add.py; git fetch -q origin claude/garchomp-track-$t
for x in twin seen; do git show $c:candidate/tracks/$t/raw/spare/$g.$a-$e.$x.txt.xz > $D/$x.xz; [ -s $W/$g/$g.$k.$x.txt ] || { echo "no $W/$g/$g.$k.$x.txt: give your WORKDIR as the ninth word"; exit 1; }; done
echo "$s1  $D/twin.xz
$s2  $D/seen.xz" | sha256sum -c --quiet - || { echo "WRONG SUM, nothing changed"; exit 1; }; echo "both sums right"
for x in twin seen; do python3 $D/add.py $D/$x.xz $W/$g/$g.$k.$x.txt $a $e 20; done; rm -r $D
