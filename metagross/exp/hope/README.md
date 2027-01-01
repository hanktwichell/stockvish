# A plan that keeps losing (from v0.5's first ladder round, Jan 1)
v0.5 went 129-121 with Team S (v0.4 151-99). The integrator asked what its losses to two bots have in common. From `ladder/games.json` on main:
- **Against the worst of them (28-56) v0.5 brought the same four behind the same lead in 77 of 84 games**, and the bot led the same two in 78 of 84. By quarters of the round: 9-12, 10-11, 7-14, **2-19**.
  Our other engines on the same six lead otherwise and win: Salamence v1.7 58-32, Dragonite v1.16 54-21, Garchomp's build 47-11.
- In groups of 15 games or more against one opponent and team, the commonest lead's share: v0.3 74%, v0.4 83%, **v0.5 92%** (Salamence 55 to 68%, Dragonite 62 to 72%). Not every repeating engine loses: Tyranitar repeats 85% too.
- **The fault:** `own=1` should turn the preview away from plans that lose. `own_bonus` measures a plan against *our average* in the pairing. A plan we always play is that average, so it gets nothing:
  after 7-23 in the last 30 games the bonus was -0.016. Against an even chance it would be -0.25. Every version since v0.3 has it, and it fits the match of Dec 30 in which switching `own` off changed nothing (-0.3 ± 5).
- **The mend:** `hope=1` (`setmem::own_hope`) measures against what the preview itself expects to win. Nothing else changes; strangers are played as before.

## Rule (written Jan 1, 12:20 UTC, before any game)
`run.sh`, v0.5's network and settings, closed sheets, both sides with memory; Team S against the two bot teams of `../../analysis/ladderbot/teams.txt`, so that one pairing comes back a hundred times as on the ladder.
1. `mirror`: with `hope=1` against without, 400 steps, 500 pairs. Under 50%: dropped.
2. `arms`: with and without, each against Salamence v1.3 (it remembers us), 0.5 s a move, 600 pairs an arm, the same pairs. No score is read before both are full. Passed if `hope` is not behind on the same pairs and the low end of the 95% range is above -4; called a gain only if the whole range is above 0.
3. `full`: 40 games at full time on the development teams: no illegal, late or fallback moves of its own making.
Passed: offered as v0.5.1 (the same network), for the normal ladder.
What it can't tell: the ladder's bots may learn in other ways than these two opponents.

**Result (Jan 1, 12:53 UTC): `mirror` 49.6% [46.6, 52.6] over 1,000 games: dropped by the rule** (`arms` was started too early, stopped and thrown away unread). Its plans were a little more spread, and that won nothing. `hope=1` stays in the code, off.
Against ourselves no plan keeps losing as on the ladder, so this says little about that bot. What did it there is the turn after the preview: [`../open/README.md`](../open/README.md).
