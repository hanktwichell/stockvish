# The final test, fixed in advance

Written on Dec 25, before any candidate is near the bar, so that nothing in it can be chosen by looking at results. It is run **once**, on a
frozen commit. If something in the harness breaks and a match must be repeated, that is said in the report with both results. A change to this
file after the first game of the test has been played is not allowed; a change before it is logged in `LOG.md` with the reason.

## What is frozen before the first game
- One commit of this branch: engine, network file, settings. Its hash goes in the report. No `MG_SET` beyond what that commit's defaults say.
- The opponents: the newest release of Salamence, Dragonite and Tyranitar on `main` at that moment, built by `versus/setup.sh` from their
  release commits, with each one's own release settings as `match/mg.sh` passes them (today: s11 58886938b, d18 47d7aeb9, t18 dd989051).
- The book of real teams the engines may read (`tp=`): made by `engine/tools/held_book.js` **without** any team of `teams/final.txt`.

## The six matches (bar 1)
- Opponent × sheets: {Salamence, Dragonite, Tyranitar} × {closed (`SHEETS=cts`), open (`SHEETS=ots`)}.
- Real Showdown through `match/mg.sh`, `MS=2000`, `PV=8000`, `TEAMS=teams/final.txt` (125 teams from events of Dec 23-24 that nothing was trained,
  tuned or played on), `BLOCK=50` (a memory of the opponent lasts 50 pairs, as in the releases' own matches).
- **1,000 pairs = 2,000 games each**, in ten shards of 100 pairs with `SEED=final-1-0` … `final-1-9`. Every shard is run and every finished
  pair is counted; no shard is dropped or rerun because of its score. In a pair both sides play the same two teams, swapped.
- `PARTS=2` on a 4-core machine with AMX and nothing else running on it. Shards may run on several such machines at once.
- Score: wins plus half the ties over games; 95% interval from the pairs (`match/score.py`).
- **Pass**: in all six, the interval's lower end is above 50%. **Goal**: 60% or more in each.

## Hard to exploit (bar 2)
- `exploit/`: an exploiter trained against the frozen candidate with the budget written in `exploit/README.md` (set before the freeze), on the
  training teams; then 2,000 paired games against the candidate on `teams/final.txt`, sets open, in the simulator at the candidate's shipped settings.
- **Pass**: the exploiter's score is at most 55%.

## Not just an engine-killer (bar 3)
- `panel2/`'s panel (human-like player, older versions, heuristic players), in Showdown, the same games for the candidate and for our best
  engine (the one with the highest panel score on the dev teams at the freeze; today Salamence v1.1), on `teams/final.txt`.
- **Pass**: the candidate's panel score is at least the best engine's, or below it by less than the 95% interval of the difference.

## Clean (bar 4)
- Over every game of the above: no illegal move, no fallback move, no timeout, no crash (`score.py` counts them from the logs). **Pass**: all zero.

## Report
One table: each match's games, score, interval, pass or fail; the three other bars with their numbers; the commit. If any line fails, the
candidate stays a candidate and the report says so first.
