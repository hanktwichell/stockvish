#!/bin/sh
# Our build with its own settings, whatever the other side has in SAL_SET: OUR_SET and OUR_BIN (used by real.sh). SAL_NET stays unset: the default is v1.5's battle network.
unset SAL_NET; SAL_SET="${OUR_SET:?}" exec "${OUR_BIN:?}" "$@"
