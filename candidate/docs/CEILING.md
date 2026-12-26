# The ceiling (draft, written while lever 2's test is still open)

This becomes the report if lever 2 fails its kill test. If it passes, it is rewritten.

## What I think the ceiling is
**With our design, our data and one 4-core machine: 0 to 2 points over Salamence v1.4.** A point is one more win in 100 games. That is my judgement from these results, not a measurement:
- Lever 1, the best new idea by the first tests, was worth nothing at full depth: 49.3 ± 2.4.
- Lever 2, a judge of positions taught by how games really ended: the judge got clearly better (its typical error fell from 10.5 to 8.8 points on fresh positions), and in games that was worth: RESULT OF THE KILL TEST.
- Our two best engines are level: Salamence v1.4 against Metagross v0.2 51.9 [49.3, 54.6] over 1,200 full games in real Showdown.
- None of the last four releases or trials was shown to beat its forerunner against other engines: Salamence v1.4 over v1.3 -0.2 ± 3.6, v1.3 over v1.2 +2.3 ± 3.6, Tyranitar v1.10 over v1.9 against others between -0.8 and +1.5, Metagross's later networks level with the 43rd.
- Learning from results, longer lists, longer thinking and trusting a predictor gave nothing we could show.
- The big numbers belong to things nobody can know: their move (+34), all their sets (+8 to +18).

So a bot built here would beat the newest Dragonite and Tyranitar with about 55 to 57%, and stand level with Salamence and Metagross. **Bar 1 needs about 4 points more than that**, and bar 5 can't be decided with 500 games.

## The second limit: what we can see
Real gains now are likely to be about 1 point each. This machine plays about 265 full-time games an hour.

| True gain | Games to show it four times in five | Hours on one machine |
|---|---|---|
| 3 points | about 2,000 | 8 |
| 2 points | about 4,400 | 17 |
| 1 point | about 17,500 | 66 |

Four 1-point gains in a row would make bar 1 possible, but finding them means testing perhaps fifteen ideas at 66 hours each: about 40 days on one machine, 4 days on ten.

## What more of each thing could change

| More of | What it could change | What I'd expect |
|---|---|---|
| Machines for testing (ten like this one) | small gains become visible and can be added up | the surest way to more strength: perhaps 2 to 4 points in a week or two. A forecast |
| Machines for training (hundreds of times our games) | learning from results, which failed at our scale | the only known way to a large jump. The published programs that did it needed that much. No promise |
| Faster machines at the table | nothing shown from longer thinking | nothing |
| Games of strong people | better models of what people do | helps on the ladder and against people, not in bar 1 |
| Strong players' time | shows weaknesses our own engines can't show, because all share one design | cheap, and I found no sign that we ever tried it in an organised way |
| Better teams and spreads | ladder rating and people; not bars 1 to 5, where both sides share teams | see below |

## What I would do with the hours instead
1. **Stop chasing bar 1 on this machine.** Two failed levers are a fair sign, and every further one costs a day or more to see.
2. **Teams and spreads with Salamence v1.4 as the pilot.** Tuned spreads were worth +3.5 ± 1.2 and +4.4 ± 1.6 and the new Team S +5.9 ± 3.1, all with Dragonite as the pilot. Nobody has done it with our strongest engine. Honest warning: the last retuning of Team A Fake Out gave nothing (+0.5 ± 0.9), so the easy part may be over. About 20 to 40 hours. It belongs to the Teams project, not to me.
3. **Ladder memory: leave it alone and watch.** Salamence v1.4 and Dragonite v1.9 have the shared memory now. Its worth shows only over many games.
4. **Ten strong players, ten sets each** (`FINAL_TEST.md`, last section). It costs few hours, and it is the only way to learn how good we are against people.
5. If you want strength above all: **ten machines for two weeks**, one small idea after another. That needs your yes to extra sessions or money.
