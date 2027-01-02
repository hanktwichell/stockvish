# What they did on turn 1 before (`open=1`)
From the logs of v0.5's first ladder round (Jan 1; `ladder/logs` on main), the bot that beat it 56-28, games in which both sides led as usual (Ninetales + Raichu against Basculegion + Raichu):
- **It opened with Wave Crash at Ninetales and Raichu's Protect in 70 of 71 games.**
- v0.5 answered with Freeze-Dry and Raichu's Protect 48 times and went **5-43**; with Freeze-Dry and Raichu out for Kingambit 20 times and went **17-3**. (A choice seen after the fact, but not a small one.)
- v0.4 mostly opened with Blizzard and Raichu's Protect: 33-13.

Metagross remembers their sets, leads and back two, never what they did. The harness has kept it all along (`op`, `oppOpenings`: every earlier turn 1 with both sides' leads); our other engines read it.

**`open=S`** (`setmem::opening`, `go` in `main.rs`): on turn 1 against a player who led this pair before, a forecast of its choice from those games (each later game takes 7% off an earlier one; a quarter if we led another pair).
The search answers a mixture: share S·n/(n+2), at most 0.9, plays as forecast, the rest as well as it can. What is forecast is always on the menu searched for them. No change against strangers, or after turn 1.

## Rule (written Jan 1, 13:03 UTC, before any game)
`run.sh`, v0.5's network and settings, closed sheets, both sides with memory, `open=1`; Team S against three teams of two ladder bots (`teams.txt`: the bot above, rebuilt from its logs, moves seen, stat points guessed; and `../../analysis/ladderbot/teams.txt`), so that pairings come back often, as on the ladder.
1. `mirror`: with against without, 400 steps, 500 pairs. Under 50%: dropped.
2. `arms`: with and without, each against Salamence v1.3 (it remembers us and may change what it does), 0.5 s a move, 600 pairs an arm, the same pairs. No score is read before both are full.
   Passed if `open` is ahead on the same pairs and the low end of the 95% range is above -3. Called a gain only if the whole range is above 0.
3. `full`: 40 games at full time on the development teams: no illegal, late or fallback moves of its own making.

Passed: offered as v0.5.1 for the normal ladder, the same network, player line `mem=FILE:bk:own:op:`.
What it can't tell: both opponents here are engines of ours; how often ladder bots repeat themselves is known only from the logs.

**`mirror` (Jan 1, 13:36 UTC): 51.9% [48.9, 54.9]**, 1,000 games, clean: goes on to `arms`. The range holds 50%, so no gain is shown by it.

**`arms` (Jan 1, 15:54 UTC): passed.** Against Salamence v1.3, 1,200 games an arm, clean: with 54.9% [52.1, 57.7], without 51.1% [48.3, 53.8]; **+3.8 [-0.1, +7.8] points** on the same pairs. The range touches 0, so by the rule not called a gain. On to `full`.

**`full` (Jan 1): clean.** 40 games, 21-19, no illegal, late or fallback moves; slowest preview 8.07 s. All three passed: offered as v0.5.1 on PR 3.

**Versus (Jan 2, closed sheets, 2,250 games each, no AMX):** v0.5.1 minus v0.5: Dragonite v1.17 -0.5 ± 2.7, Salamence v1.7 +3.2 ± 2.6, Tyranitar v1.14 +0.8 ± 2.8; mean +1.2 ± 1.6. No gain shown, no harm.
