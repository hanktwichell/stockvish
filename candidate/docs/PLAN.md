# Plan (Phase 1, Dec 26)

**Bad news first.** I would put the odds of meeting every bar at about 1 in 100. Bar 1 needs a true 54.5% against all four engines, so we have to become about 4.5 points stronger than Salamence v1.3. Two levers I tested point that way, and neither is proven at full time yet. Most of the others you named gain nothing against engines. All numbers: `EVIDENCE.md`. Raw games and rules: `results/phase1/`, `LOG.md`.

## 1. What is wrong or out of date in the prompt
- The repo is now `vgc-engine`. The newest releases are Dragonite v1.9, Tyranitar v1.10, Salamence v1.3 and Metagross v0.2. Salamence v1.4 is in its final match today.
- **Told the opponent's move: 84.0 ± 2.8, not 79.** But told with the accuracy our best predictor has, it gains nothing between engines (48.8 ± 3.4).
- **The exploiter's 57.5%** was measured in the simulator, open sheets, at a fraction of the thinking time. Nobody has measured it at full time.
- **"Remembering opponents" was only ever shown against versions with no memory.** Three of our four engines already remember.
- **Metagross's untouched team list is not untouched:** 20 of its 125 teams were known elsewhere.
- **500 ladder games can't decide bar 5:** they leave about ±9 points for each engine. Registered bots also meet almost only bots now, so the ladder says little about people.
- Bars 1 and 2 pull against each other. You chose the stronger, readable way of playing for Metagross v0.2.

## 2. What to build from
**Salamence v1.3.** Its predecessor v1.2 leads the newest Dragonite and Tyranitar in all four running matches (@@VS@@). v1.3 is not shown to be stronger than v1.2 (+2.3 [-1.3, +6.0]). Metagross v0.2 is level with Salamence v1.1 (50.0 closed, 47.7 open) and has never met v1.3; that match (1,200 games) starts now, and Metagross becomes the base only if it wins at 95%.
**Setup check:** @@PROOF@@

## 3. The levers, ranked by what we can really reach
Points of win rate. Mine are 600 simulator games at a fraction of full thinking time unless said; expect half to survive in Showdown. "Hours" is one 4-core machine, to build and to decide.

| | Lever | Perfect knowledge | Really reachable | Helps against | Hours | Odds |
|---|---|---|---|---|---|---|
| 1 | **Plan for an opponent who can't see our sets** | 10.8 ± 3.4 | **+4.4 ± 2.5** (1,200 games)@@BLIND@@; Metagross in Showdown +2.6 [-0.2, +5.4] | every engine, closed sheets | 25 | 45% |
| 2 | **Better judge of positions** (learned from playouts) | +8.0 ± 5.2 with 32 playouts@@ROLL@@ | Tyranitar v1.10 did it once: +3.1 ± 2.4 | everyone | 60 | 20% |
| 3 | **Mix only when our best move is Protect** | | @@MIX@@ | an exploiter (bar 2) | 25 | @@MIXODDS@@ |
| 4 | Habits of this opponent, trust earned | 34 | +3 to +6 against human-like players, +0.2 ± 4.6 against Salamence; on top of the people model v1.3 has: +1.1 ± 1.4 | people, bar 3 | 20 | 25% |
| 5 | Returning opponents: shared memory, own turn 1 | 10.8 | sets known as after 1-2 meetings +3.7 ± 3.3; v1.3 has most of it | regulars | 25 | 25% |
| 6 | Copies of our older engines as opponent models | 34 | +4.5 ± 4.7 | engines only | 20 | your call |
| 7 | Longer or exact endgames | | +4.0 ± 3.2, but we already search that deep at 2 s | everyone | 15 | 10% |
| 8 | Preview that learns; best-of-three memory | 7.8 | +1 to +2 a preview; nothing shown in games | regulars | 25 | 10% |

**Closed, by rules written before the tests:** training on only what a player can know (49.1 ± 0.9 over 10,000 games); learning from results (50.1 ± 0.8 after 480,000 games); a network trained against one engine (+3.9 without search, 47.3 ± 3.5 with it), so also a league; noticing that we are being read (takes over 100 games); moves the search never considers (50.2 ± 3.2); @@DEEP@@.
**No test needed:** faster hardware (four times the time buys nothing); more human data (none public for this regulation, no licence); teams and spreads (worth +3.5 to +7.8 in simulation on the ladder, but both sides share teams in bars 1 to 5).

**Would these hours do more elsewhere?** For ladder rating, yes: in better teams. For playing strength, levers 1 and 2 belong in Salamence, whatever it is then called.

## 4. The first lever
**Lever 1**, put into Salamence v1.3's search: 30% of the opponent we answer plays without knowing our sets.
- **One-day test that could kill it:** real Showdown, 2 s a move, closed sheets, development teams, the lever on against off with v1.2's settings (so not one of the frozen versions). 2,000 games, about 8 hours, fresh seeds.
- **Keep** if the lower end is above 50%. **Drop** if the score is under 51% or the upper end under 53%. **Between:** 2,000 more games, once, then drop unless shown. 2,000 games see a true 3 points four times in five.
- Also checked before keeping it: the exploiter with an exact copy gains no more than against v1.3.
- Then lever 2, then 3. If two in a row fail, I stop and report the ceiling.
- **Most likely way the whole plan fails:** simulator gains vanish at full time. Lever 1's test is the cheapest test of that.

## 5. The final test
Written out in `FINAL_TEST.md`: exact commits, sizes, exploiters, hours. About 200 machine-hours before the ladder. The team list is new, from events after the freeze, locked by its hash. My odds, bar by bar:

| Bar | Odds | Why |
|---|---|---|
| 1. Beats all four, open and closed | 4% | open sheets have no lever but the judge; 60% everywhere: under 1% |
| 2. Hard to exploit | 30% | needs mixing, which costs strength |
| 3. Adapts | 45% | memory and habits do help against no memory |
| 4. Plays normal | 75% | |
| 5. Ladder, lower end above 0 | 10% | 500 games can't show under 9 points |
| 6. Clean | 75% | one crash in 30,000 games fails it |

## What I need from you
1. OK to start lever 1?
2. The engine's name.
3. May it carry copies of our older engines as opponent models (lever 6)? I'd say no: it would win matches against ourselves, not against people.
4. The choices marked in `FINAL_TEST.md`, above all: "at least as good" and "loses nothing" with a margin of 2 to 3 points.
