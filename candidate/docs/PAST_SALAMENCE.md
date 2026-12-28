# What carries us past the newest Salamence?

One page for the manager. Dec 28, 20:55 UTC. Odds are my guesses, everything with ± is measured.

**Bad news first.** Of 12 levers with a finished test, 11 failed and 1 is kept: our taught network, +1.54 ± 0.65 over `c64` at one second. Tonight also closed the rehearsal at preview (-0.17 ± 0.56) and telling an engine in time (68% of 75 needed, 11% of 10 allowed). Our only difference from Salamence is what we teach its networks. I know no third lever with +1 in reach and won't invent one.

**Does v1.7 become our base? Yes,** once it has passed its tests: 8-bit code, all-wide preview, repairs. That's +2.0 ± 1.3 (battle, equal time, its machine) for nothing. It also takes most of our lead away:

| v1.7 fights with | Our lead in the simulator, about | We pass the strength test by Jan 7 |
|---|---|---|
| the narrow network, 8 bits (if its replay at 308 to 500 steps fails) | +1.5: `r8` against `c64`, both 8 bits | 55% |
| the wide network, 8 bits | +0.3 (-1.5 to +2): `r8` with 8 bits against `c128` with 8 bits, never played | 20% |
| **together** | | **about 35%** (40% before) |

**Where points are lost**
- **Preview:** not in choosing among the plans it lists (fresh pairings: even 24 true games a plan pick nothing better, -0.27 ± 0.67). Plans it doesn't list: not measured.
- **Closed or open sheets:** no difference shown; v1.5 in Versus 57.5 and 56.2 against Tyranitar, 55.2 and 54.7 against Dragonite (each ± 2 or so).
- **Judging who wins:** the one place where work has paid. Loss better than `c64`: `r8` 0.0035 (gave +1.5 at one second), `c128` 0.0064. So 0.0023 is worth about a point.

**The levers, best first**

| | 1. Teach the wide network properly | 2. The right network in battle |
|---|---|---|
| Idea | the same teaching that worked, on the better judge | `r8` with 8 bits or `c128` with 8 bits, at equal time |
| Evidence | `r8`'s 0.0035 took eight courses of 12,000 steps; the wide one is getting its first now. Against: Salamence's one course gave +0.0002 ± 0.0025, our rounds 7 and 8 nothing | `r8` +1.54 ± 0.65 with 16 bits; `c128` +2.0 ± 1.3 with 8 |
| Reachable at 1 s | +1 to +1.5 over v1.7's wide network | +0.3, more a choice than a gain |
| Cost | 5 million fresh games 33 machine-hours (5 by the clock on seven helpers), 36,000 steps 3 h, match 24 | 8,000 games, 12 machine-hours |
| Likeliest failure | the wide network has already learned what such games teach | they are level |
| Odds | 30% the loss, 15% the match as well | 25% that a difference shows |

**A change I ask for before anyone sees the first course's number (due about 22:00).** Today's rule closes the wide network unless one course brings 0.0022. I expect 0.0012, and one course never brought the narrow one more than 0.0015 either. So the rule tests a quarter of the idea. Proposed instead:
- **First course below 0.0008, or lower end not above zero:** closed for good.
- **From 0.0008 up:** three more courses on fresh games by `r8`, then one look, together from `c128`: **0.0022 or more with the lower end above zero**, or closed. The bar for the whole stays where it was.
- Then 16,000 games at one second against `c128`, both with 8 bits, lower end above 50.
This is a softer first step and you may well say no; if so, today's rule stands. Said before the reading so that it is no rescue.

**Lever 2's rule:** 8,000 games, given leads, development teams, both 8 bits, one second. Lower end above 50: `r8` fights. Otherwise v1.7's own choice stays.

**Also owed:** the owner's rule wants Showdown at full time for every decision, and `r8` has only simulator games. Proposed for the idle helpers: our build with `r8` against the same build with `c64`, 2 s, closed sheets, 8,000 paired games, about 30 machine-hours. Lower end above 50: shown. Otherwise `r8` stays a candidate and is called "not shown in Showdown".

**Recommendation:** lever 1, with the Showdown check of `r8` beside it. All of it takes about 110 machine-hours; eight helpers have about 1,400 until January 5, so machines aren't short, ideas are. If the wide network fails, I'd say plainly that we are level with Salamence, with a small lead at best.
