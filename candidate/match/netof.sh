#!/bin/sh
# Our build with the settings OUR_SET and a named battle network, so that two players of one match can differ in it alone: linked as new.sh and old.sh (show.sh). NEW_NET, OLD_NET: network files; OUR_BIN: the program.
# A side may have its own settings or program: NEW_SET, OLD_SET, NEW_BIN, OLD_BIN (pairs.sh).
case $(basename "$0") in new.sh) n=${NEW_NET:?} s=${NEW_SET:-$OUR_SET} b=${NEW_BIN:-$OUR_BIN};; old.sh) n=${OLD_NET:?} s=${OLD_SET:-$OUR_SET} b=${OLD_BIN:-$OUR_BIN};; *) echo "call me new.sh or old.sh" >&2; exit 2;; esac
[ -s "$n" ] || { echo "no network $n" >&2; exit 2; }; SAL_NET="$n" SAL_SET="${s:?}" exec "${b:?}" "$@"
