#!/bin/bash
# record.sh: starts REAL_BIN and keeps a copy of all it is told in REC, one file a start, so that a fault can be played again (pairs.sh, job cleanh). The program is the unchanged one.
exec "${REAL_BIN:?}" "$@" < <(exec tee -a "${REC:?}/$(date +%s%N).$$.txt" 2> /dev/null)
