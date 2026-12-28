#!/bin/sh
# Our build with the settings OUR_SET and a named battle network, so that two players of one match can differ in it alone: linked as new.sh and old.sh (show.sh). NEW_NET, OLD_NET: network files; OUR_BIN: the program.
case $(basename "$0") in new.sh) n=${NEW_NET:?};; old.sh) n=${OLD_NET:?};; *) echo "call me new.sh or old.sh" >&2; exit 2;; esac
[ -s "$n" ] || { echo "no network $n" >&2; exit 2; }; SAL_NET="$n" SAL_SET="${OUR_SET:?}" exec "${OUR_BIN:?}" "$@"
