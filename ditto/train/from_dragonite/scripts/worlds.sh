#!/bin/bash
# after tune_s2: how many guesses at the hidden sets, in Showdown with sets hidden, 1 s a move
R=/home/user/cache/rand
until [ "$(tail -1 $R/tune_s2.txt 2>/dev/null)" = done ]; do sleep 5; done
for n in 4 16; do bash $R/hx.sh eng:1000:cts:ad:path=$R/dw$n.sh eng:1000:cts:ad:path=$R/dw8.sh 400 $((900+n)) > $R/worlds_$n.log; done
echo done > $R/worlds.done
