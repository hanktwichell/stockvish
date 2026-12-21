# Ladder opponents, held-out half (Dec 21, 2026)

Held out: a team search must never use these, only report results on them.

The 49 opponents our ladder accounts met at least 20 times in the first 4,099 games, split in two by `scripts/ladder-opponents.py --min-games 20 --split meta/ladder-fit,meta/ladder-hold`. Opponents that share 5 or more species are on the same side. An opponent is one exact team preview; files are named by species, never by player. Slots nobody revealed come from usage data, and all spreads are guesses (each file's header says how many slots were filled).

`meta/ladder-repeat` is an earlier set of 25 from the same games and overlaps both halves, so it is not a clean held-out set for a search that used `ladder-fit`.
