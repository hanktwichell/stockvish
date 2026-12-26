# The ceiling (Dec 26, after two failed levers)

**Two levers in a row failed, so I have stopped building and testing, as you asked.** There is no candidate. Our best engine is still Salamence v1.4.

*A point is one more win in 100 games. x ± y: the truth is very likely within y of x. Not shown: it could still be zero.*

## What failed

| Lever | Result | Rule |
|---|---|---|
| 1. Plan for an opponent who can't see our sets | 49.3 ± 2.4 over 1,200 simulator games at full depth (it had looked like 54.4 at little depth) | under 50: dropped |
| 2. A judge of positions taught by how games really ended | the judge got better (typical error 10.5 → 9.2 points), but Salamence with it scored only **51.1 ± 2.0** over 1,800 simulator games | lower end had to be above 50, it is 49.0: dropped |

Lever 2 may still be worth something between -1 and +3 points. I can't see gains that small at a sensible price, and that is half of the problem (below).

## Where our best engine stands
Full-time games in real Showdown's simulator, Salamence v1.4's score. The first two rows come from the Versus project and are new today.

| Against | Closed sheets | Open sheets | Bar 1 (lower end above 50) |
|---|---|---|---|
| Dragonite v1.9 | 62.8 ± 2.4 | 59.5 ± 2.1 | both met |
| Tyranitar v1.10 | 60.0 ± 2.0 | 54.9 ± 2.1 | both met |
| Metagross v0.2 (1,200 games in all) | 53.0 ± 3.7 | 50.8 ± 3.8 | neither |
| itself | 50 | 50 | neither |

So half of bar 1 is already met by the engine we have. The other half is the wall: a new bot must beat Salamence v1.4 itself and Metagross, and for that it has to be about **4 points better than both**, with closed and open sheets.

## What I think the ceiling is
**1. Playing better against an equal: 0 to 2 points over Salamence v1.4**, with our design, our data and one 4-core machine. That is my judgement, not a measurement.
- Both levers were worth little or nothing at full depth. Learning from results, longer lists of moves, longer thinking and trusting a prediction of the next move showed no gain either.
- Two engines with separate networks, Salamence and Metagross, ended up level. That looks like a limit of the shared design.
- The big numbers belong to things nobody can know: their move (+34), all their sets (+8 to +18).

**2. Against opponents who play like people, there is more room, with closed sheets.** This corrects my plan, which said v1.4 wasn't shown to be better than v1.2. In Versus it is: **+5.7 ± 2.0 points with closed sheets** against Dragonite and Tyranitar together; with open sheets +0.9 ± 2.0, not shown. What v1.3 and v1.4 added is a model of what ladder players choose and bring, and those two engines lean on such models themselves. The gain is there from the first rounds, before any memory fills. I can't tell yet which part made it, or how much is left. Against Metagross, which learned only from itself, v1.4 shows no such lead.

**My odds now:** bar 1 under 1 in 100, your whole list far below 1 in 1,000. "Unbeatable" is out of reach with what we have.

## The second limit: what we can see
Gains now are likely to be 1 or 2 points. This machine plays about 265 full-time games an hour.

| True gain | Games to show it four times in five | Hours on one machine |
|---|---|---|
| 3 points | about 2,000 | 8 |
| 2 points | about 4,400 | 17 |
| 1 point | about 17,500 | 66 |

Four gains of 1 point would make bar 1 possible. Finding them may take fifteen ideas at 66 hours each: 40 days on one machine, 4 on ten.

## What I would do
1. **Stop the new engine and use Salamence v1.4** as our best bot.
2. **If you want one more try, make it the line that paid:** what opponents do and bring, closed sheets. First find out which part of v1.3 and v1.4 made the 5.7 points, against older engines only: about 45 hours, no new code. If it is their picks at preview or their moves, push that part. It would help on the ladder and against people. It would probably not reach bar 1, since Metagross and Salamence itself don't play that way.
3. **Better teams.** Tuned spreads were worth +3.5 to +4.4 and the new Team S +5.9 ± 3.1, all in simulation with Dragonite playing. Nobody has done it with Salamence as the pilot. The last retuning gave nothing (+0.5 ± 0.9), so the easy part may be over. That is the Teams project's work, not mine.
4. **Ten strong players, ten sets each** (`FINAL_TEST.md`, last section). It is the only way to learn how good we are against people, and nobody here has done it.
5. **More machines, only if strength is worth money to you.** Ten like this one for two weeks could find and add up small gains: perhaps 2 to 4 points, a guess. Training on hundreds of times more games is what the programs that made a big jump did. No promise.

## Not tested
- The judge taught by results alone in play against Salamence, and either judge with closed sheets: lever 2 was tested with open sheets and hidden back two.
- Lever 1 inside Salamence: it was tested in Metagross's engine.
- Exact endgames, set guesses from choices not made, and memory of our own first turns, all in Salamence. I expect 1 to 2 points at most from each.
- Anything at all against strong people.
