# The ceiling (Dec 26, ideas updated Dec 27)

**Two levers in a row failed, and there is no new bot.** Salamence v1.4 stays our best engine in matches between our engines, though it isn't shown to be stronger than Metagross v0.2.

**My judgement of the ceiling: with this kind of engine and one machine, a new bot would win 50 to 52 games in 100 against Salamence v1.4. You asked for 60.** The numbers below are measured; that sentence is my reading of them.

*A point is one more win in 100 games. x ± y: the truth is very likely within y of x; the lower end is x minus y. Not shown: it could still be zero. Where each number comes from: `CEILING_SOURCES.md`.*

## Measured

| Lever, played in our own fast simulator | Result | Rule |
|---|---|---|
| 1. Plan for an opponent who can't see our sets | 49.3 ± 2.4 with a long search (54.4 with a short one) | under 50: dropped |
| 2. A new judge (the network that says who is winning), taught half by how quick practice games ended | It judges better, but Salamence with it scored only **51.1 ± 2.0** in 1,800 games | lower end 49.0, not above 50: dropped |

Lever 2 is *not shown*, which is not "worthless": its true gain is somewhere between -1 and +3.

| Salamence v1.4 on real Showdown, 2 seconds a move | Closed sheets | Open sheets |
|---|---|---|
| against Dragonite v1.9 | 62.8 ± 2.4 | 59.5 ± 2.1 |
| against Tyranitar v1.10 | 60.0 ± 2.0 | 54.9 ± 2.1 |
| against Metagross v0.2 | 53.0 ± 3.7 | 50.8 ± 3.8 |

So v1.4 already clears two of the four engines in bar 1. The wall is Metagross and v1.4 itself. To pass nine times in ten, a new bot must be about **4 points better than both**, closed and open. At 3 points it passes a bit under half the time, at 2 almost never.

## My judgement
- **Against an equal: 0 to 2 points are left.** Longer thinking and longer lists of moves showed nothing. Three releases of Salamence, v1.2 to v1.4, moved its score against Metagross by only +0.8 ± 3.2.
- **Against Dragonite and Tyranitar more was possible, with closed sheets.** v1.2 gained 10.9 ± 2.3 points on v1.1, and v1.4 gained 5.7 ± 2.0 on v1.2 (on our 15 teams). My plan said v1.4 wasn't shown to be better; that was wrong. Why it gained isn't known: models of ladder players, memory and the match program changed together. Whether it helps against people isn't shown either.
- **The best sign that I'm too low:** today the Salamence project taught its network with 300,000 more games, and it beat the old one 52.4 ± 1.2. That was with very short thinking, where lever 1 also looked good.

## Your six bars

| Bar | Can it be met? | My odds |
|---|---|---|
| 1. Beats all four | Not with what I have now | 1% |
| 2. Hard to exploit | Only by mixing moves, which costs points in bar 1. Always playing the likeliest move loses 57.5 to 42.5 against a copy of itself | 5% |
| 3. Adapts | Perhaps, if I build it for its own sake (then 20%) | 5% |
| 4. Plays normal | Yes | 75% |
| 5. Real ladder | 500 games can't show a lead this small | 5% |
| 6. Clean | Yes, with a shorter preview (6.8 s) | 50% |

All six together: far below 1 in 1,000.

## Better uses of the hours, best first

| | Could gain | Cost | First cheap test | Keep or drop |
|---|---|---|---|---|
| **1. Choosing the four and the leads better.** Every network we have is worst right after the leads come in; three of them averaged do better there. The Salamence project gained 1.5 ± 1.5 with a bigger network for the preview alone | 0 to 2 points, against everyone; 1 in 4 to pass its check | a night of machine time | the plan it picks against today's, 400 pairings, each plan played to the end 24 times | goes on if it gains 1 point or more, clear of zero; dropped if it can't be that much |
| **2. Ten strong players, ten sets each.** *Needs your yes* | no strength, but the only way to learn how good we are against people | a few hours, and people's time | three players first | none: it is a measurement |
| **3. Teams and spreads with Salamence playing** (the Teams project's work) | tuned spreads gave +3.5 to +4.4 with Dragonite playing; the last retuning only +0.5 ± 0.9. Helps the ladder, not bars 1 to 5 | 20 to 40 hours | one tuned team against its original, 4,000 fast games | kept if the lower end is above 0 on fresh opponents |

**More machines: not now.** They would show small gains sooner (1 point takes 17,500 games, 66 hours here), but they don't create any.

**Closed since the first version (the night of Dec 26): one network taught by several.** Its check said no without a single match: averaged across engines, our networks are 16 to 18% nearer to how strong games end, and I had asked for 25%. The same check showed that every network we had then is about 14 points off, against perfect knowledge (its "r8", 14.8 points, is Salamence v1.4's network, not the `r8` that `g3` plays with, which was never measured; corrected Dec 30). That isn't room we know how to use: every known way takes a small slice of it.

## What would change my mind
- **Up:** idea 1 or Salamence's next version beats v1.4 at one second a move or more with the lower end above 50, and a second step then does it again.
- **Down:** the new Salamence network loses its gain at full time, or strong players beat v1.4 easily.

## Not tested
Lever 2's other version, taught by results alone, against Salamence (it lost to the first 295 to 305). Either version with closed sheets. Lever 1 inside Salamence. Anything against strong people. Copies of our own engines inside the bot, which is your decision; I'd still say no, since they beat only ourselves.
