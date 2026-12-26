# Plan (Phase 1, Dec 26)

**Bad news first.** No idea I tested clears +3 points on top of what our best engine, Salamence v1.3, already does. Bar 1 needs about that much: at a true 53.5% against every engine it is a coin flip, at 53% one in five. I put it at 2%, and all six bars together at well under 1 in 1,000.
**What the work can realistically buy:** about 120 machine-hours of building and testing, for an even chance of one improvement worth 1 to 3 points. If that isn't worth it to you, say so now.

*x ± y: the truth is very likely within y of x. Not shown: that range includes no gain. Numbers and sources: `EVIDENCE.md`, `FINAL_TEST.md`.*

## 1. What is wrong or out of date in the prompt
- The repo is `vgc-engine` now. Newest releases: Dragonite v1.9, Tyranitar v1.10, Salamence v1.3, Metagross v0.2. Salamence v1.4 is in its final match; if it is released before you accept the final test, it becomes both the base and the opponent.
- **Told the opponent's move:** your 79% is a ceiling (I get 84.0 ± 2.8). Told as well as our best predictor could, it gains nothing between engines (48.8 ± 3.4).
- **The exploiter's 57.5%** is a simulator result with open sheets and little thinking time. Nobody has measured it at full time.
- **Remembering opponents** was only ever shown to beat the same engine without memory. Three of our four engines already remember.
- **Metagross's untouched team list isn't:** 20 of its 125 teams were known elsewhere.
- **500 ladder games can't decide bar 5.** They leave ±9 to ±13 points on the difference, and nearly all opponents there are bots now.

## 2. What to build from
**Salamence v1.3.** The version before it leads the newest Dragonite and Tyranitar in all four running matches (54.8 to 57.0%, each ± 2.4 to 2.7). v1.3 itself has met neither, nor Metagross v0.2. Its match with Metagross, 1,200 games, comes next; Metagross becomes the base only if it wins at 95%.
**Setup check:** two recorded simulator results reproduced to the digit. @@PROOF@@

## 3. The levers, ranked by what we can really reach
Simulator tests with little thinking time, mostly 600 games; those find a true 5 points four times in five, so 3 points usually ends "not shown". In real Showdown I expect half of a gain to survive (my guess). Hours are for one 4-core machine, to build and decide.

| | Lever | Ceiling | Reachable against engines | Against human-like bots | Hours | Odds |
|---|---|---|---|---|---|---|
| 1 | **Plan for an opponent who can't see our sets** | – | closed sheets **+2.8 ± 3.6** on new seeds (+4.4 ± 2.5 before)@@OPEN@@ | not measured | 45 | 35% |
| 2 | **Teach the network that says who is winning from finished games** | +8.0 ± 5.2 | Tyranitar v1.10: +3.1 ± 2.4 over itself, nothing shown against others | not measured | 60 | 20% |
| 3 | **Draw our move at random only when it's a Protect** (bar 2) | | exploiter @@MIX@@; cost -0.8 ± 4.4 | not measured | 25 | 20% |
| 4 | Learn this opponent's habits | +34 | +0.2 ± 4.6 | +1.1 ± 1.5 on top of the general model of people v1.3 already has (+3 to +6 only over an engine with no such model) | 20 | 20% |
| 5 | Memory: shared by all our bots, own first turns | +10.8 | +1.4 ± 0.6 a preview on replays, already in v1.4 | same | 25 | 20% |
| 6 | Better set guessing | +10.8 | 1 to 2 points at most (my estimate); three engines already read damage, speed and items | same | 30 | 10% |
| 7 | Longer or exact endgames | | +4.0 ± 3.2, but at 2 s we already search that deep | not measured | 15 | 10% |

**Closed at our scale:** training on only what a player can know (49.1 ± 0.9); learning to play from results (50.1 ± 0.8 after 480,000 games); a league or a trained counter-network (53.9 ± 0.8 without search, 47.3 ± 3.5 with it); noticing that we are being read (takes over 200 games); moves the search never considers (50.2 ± 3.2).
**No, with reasons:** longer thinking or faster hardware (0.5 to 2 s: 50.9 ± 4.2); preview that learns and best-of-three memory (nothing shown in games so far); more human data (we already use the public replays); teams and spreads (both sides share teams in bars 1 to 5). Published systems that learned from results used about a thousand times our computing.
**Better use of the hours?** For ladder rating probably better teams, though that isn't shown there either. For strength, levers 1 and 2 are improvements to Salamence, whatever we call the result.

## 4. The first lever
**Lever 1:** when the engine works out the opponent's reply, 30% of the weight goes to a version of them that has to guess our sets.
- **One-day test that can kill it, with nothing to build:** Metagross v0.2 already has the switch. On against off, real Showdown, 2 s a move, closed sheets, 4,000 games, about 16 hours.
- **Keep** if the lower end is above 50% (a score of about 51.5%). **Otherwise drop it;** there is no in-between. This finds a true 3 points nearly always and a true 1.5 points half the time.
- If kept, I build it into Salamence v1.3, and the same test decides again there, then against older Dragonite and Tyranitar versions. It must not help an exploiter who knows our sets by 3 points or more.
- Then lever 2. If two in a row fail, I stop and tell you the ceiling.
- **The likeliest way this fails:** three earlier levers of this kind gained in the simulator and showed nothing at full time. This test is the cheapest check of that.

## 5. The final test
`FINAL_TEST.md` has the exact commits, sizes, exploiters and pass marks. One build with one settings line plays every part. About 200 machine-hours before the ladder. The teams come from events after the freeze; their fingerprint is published before the first game.

| Bar | My odds | Why |
|---|---|---|
| 1. Beats all four, open and closed | 2% | needs +3.5 to 4.5 points over v1.3, open sheets too. 60%: under 1% |
| 2. Hard to exploit | 5% | needs random moves, which cost strength in bars 1 and 4 |
| 3. Adapts | 25% | needs lever 4 as well |
| 4. Plays normal | 75% | about 15% if we mix as much as bar 2 wants |
| 5. Ladder | 5% | too few games to show a real lead |
| 6. Clean | 50% | one crash or late preview in 30,000 games fails it |

## What I need from you
1. Accept or change `FINAL_TEST.md`; your choices are marked there. I build nothing before that.
2. OK for lever 1's test?
3. The engine's name.
4. May it carry copies of our older engines to predict them (+4.5 ± 4.7, not shown)? I'd say no: that beats ourselves, not people.
