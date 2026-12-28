# What carries us past the newest Salamence?

One page for the manager. Dec 28, 21:00 UTC, corrected 21:10. Odds are my guesses, everything with ± is measured.

**Bad news first.** Of 12 levers with a finished test, 11 failed and 1 is kept: our taught network, +1.54 ± 0.65 over `c64` at one second. Tonight also closed the rehearsal at preview (-0.17 ± 0.56) and telling an engine in time (68% of 75 needed, 11% of 10 allowed). Our only difference from Salamence is what we teach its networks. I know no third lever with +1 in reach and won't invent one.

**Does v1.7 become our base? Yes,** once it has passed its tests: 8-bit code, all-wide preview, repairs.
Its replay at the ladder machine's speed came in at 20:41: wide with 8 bits 51.1 ± 1.3, lower end 49.8, so by its own rule **v1.7 keeps the narrow network in battle** there. That's good for us: our network is the better narrow one, and it loads into the 8-bit code as it is.

| v1.7 fights with | Our lead in the simulator, about | We pass the strength test by Jan 7 |
|---|---|---|
| the narrow network, 8 bits (now likely, 85%) | +1.5: `r8` against `c64`, both 8 bits | 50% |
| the wide network, 8 bits (corrected 21:40: its 52.0 ± 1.3 came from a machine without AMX; on ours it gets 0.57 of `c64`'s steps, on the ladder machine 0.62, where it had 51.1 ± 1.3) | +0.6 (-1.5 to +2.5), never played | 25% |
| **together** | | **about 45%** (40% before); a v1.8 before Jan 5 would lower it |

**What do we have that v1.7 has not?** `r8` with its 8-bit code. If the check passes, a taught wide network with that code, which would be better still on machines like ours.

**Does our +1.54 rest on knowing the teams? Nothing points to it.** I had written that the match used the training games' teams; that was wrong. None of the 100 match teams' sixes stands in the training pools (`swarm/pool.py` takes them out; counted again tonight against 6,949 training sixes). Many are alike, as real teams are: 59 of 100 share five Pokémon with some training team. Pairs with no such team: +1.05 ± 1.55; one: +1.79 ± 0.93; two: +1.42 ± 1.14 (`lab/near.py`). The Showdown check below then adds hidden sets.

**Why did one second show more than quick games? I don't know.** It may be no riddle: the quick 51.1 ± 0.9 was the network after round 5, and round 8's was never played quick against `c64`. The rule "half survives" is dropped, in both directions.

**Where points are lost**
- **Preview:** not in choosing among the plans it lists (fresh pairings: even 24 true games a plan pick nothing better, -0.27 ± 0.67). Plans it doesn't list: not measured.
- **Closed or open sheets:** no difference shown; v1.5 in Versus 57.5 and 56.2 against Tyranitar, 55.2 and 54.7 against Dragonite (each ± 2 or so).
- **Judging who wins:** the one place where work has paid. Loss better than `c64`: `r8` 0.0035 (gave +1.5 at one second), `c128` 0.0064. So 0.0023 is worth about a point.

**Which machines count:** the strength test and, as proposed, the final test run on cloud machines like our helpers: four cores with AMX and VNNI. There the wide network with 8 bits gets 0.52 of the steps of the narrow one with 8 bits (ladder machine: 0.55).

**After this page (22:10):** the wide network's first course brought +0.00228 [0.00202, 0.00255] over `c128`; three more follow on games the helpers still hold. Then 16,000 games against `r8` decide which one fights.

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
