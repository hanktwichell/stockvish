# Evidence behind the plan (Phase 1, Dec 26)

The plan is `PLAN.md` (two pages). This file holds the numbers for every idea in the brief: a quick test, or a reasoned no. Raw per-pair files are in `results/phase1/`, rules and corrections in `LOG.md`.

**How to read it**
- "Lab" is our simulator: Metagross's network n122 at 100 search steps, always its likeliest move, development teams, 600 games unless said. Lab gains often shrink or vanish in real Showdown.
- "On record" was measured by an earlier project; the source is named.
- Intervals are 95%. "Not shown" means the interval holds zero.
- **Full** is the score with perfect knowledge, a ceiling. **Real** is the gain with information as good as a real predictor has today.

## 1. Predicting the opponent's next move

| Test (lab) | First guess right | Score | Gain on the same games |
|---|---|---|---|
| Told the move, fully trusted: always right | 100% | 84.0 ± 2.8 | ceiling |
| … right 1 time in 2 | 61% | 60.5 ± 3.5 | |
| … right 1 time in 4 | 41% | 49.0 ± 3.4 | |
| … right 1 time in 10 | 33% | 44.8 ± 3.3 | |
| Right 1 time in 4, half trusted | 41% | 48.8 ± 3.4 | none: closed between engines |
| Our own search in the other seat, against Salamence v1.1 | 34% | 49.3 ± 3.4 | -1.2 ± 4.5 |
| An exact copy of Salamence v1.1, against it | 42% | 55.0 ± 3.6 | +4.5 ± 4.7 |

| Test (lab), new seeds in brackets | Without | With | Gain on the same games |
|---|---|---|---|
| Learned habits against Salamence v1.1 | 50.5 ± 3.4 | 50.7 ± 3.4 | +0.2 ± 4.6 |
| Learned habits against a network that copies people | 85.0 (85.3) | 89.5 (91.5) | +4.5 ± 2.9 (+6.2 ± 3.3) |
| Learned habits against the shared model of ladder players | 90.8 (92.5) | 94.0 (96.0) | +3.2 ± 2.7 (+3.5 ± 2.4) |
| A general model of people against the same | 90.8 (92.5) | 93.8 (95.2) | +3.0 ± 2.5 (+2.7 ± 2.6) |
| Habits on top of that general model | 93.8 (95.2) | 95.0 (96.2) | +1.2 ± 2.3 (+1.0 ± 1.8) |

Salamence v1.3 already leans on a general model of people, so the last row is what habits would add to it: not shown.

- On record: the best predictor of ladder players gains 0.26 nats a choice over a general one (Salamence v1.3, `people=ladder`); in the lab it took 64.2% to 70.2% against a human-like player.
- On record: Metagross's habit learning, 60 ms a move: 82.8 → 92.3 against a simple rule player, 58.5 → 78.2 against a network that repeats its likeliest move, 60.5 → 61.3 against a searching engine.

## 2. Hidden sets

| Test (lab, closed sheets) | Items right | Whole set right | Score against the usual six guesses |
|---|---|---|---|
| Everything known, the back two included | 100% | 100% | 60.8 ± 3.4 |
| Known for 60% of their Pokémon, about what one or two meetings give | 84% | 76% | 53.7 ± 3.3 |
| The usual guesses | 60% | 40% | 50 |

**Planning for an opponent who can't see our sets** (30% of the opponent we answer plays without them):

| Test | Score of the new way against the old |
|---|---|
| Lab, closed sheets, first run, 1,200 games | 54.4 ± 2.5 |
| Lab, closed sheets, new seeds, 600 games | **52.8 ± 3.6** |
| Both together, 1,800 games | 53.9 ± 2.0 |
| On record: Metagross in real Showdown, 0.5 s a move, 1,000 games | 52.6 [49.8, 55.4] |
| Lab, **open** sheets (only the back two hidden), 1,200 games | 47.5 ± 2.8 (the last 200 games still running) |

So it is a lever for closed sheets only, and must stay off with open ones.
- On record: guessing whole teams gets an unseen item right 60 to 70% of the time; after 1 to 4 meetings 90%, after 5 to 19 meetings 98% (Dragonite's log).
- Set guessing from damage, speed and items is already in Dragonite, Tyranitar and Salamence (`mend`, points read from damage). From choices not made: Metagross tried a mirror of this kind, 48.4 [45.5, 51.3] over 1,000 fast games.

## 3. Training on only what a player can know
Twins with the same network, start, seeds and time, 480,000 games each, learning from results. The one that saw only what a player can know scored **49.1 ± 0.9** against the one that saw everything (10,000 games). Closed by its rule (upper end under 52).

## 4. Learning from results, leagues, exploiters
- The same twins against their starting network: 50.1 ± 0.8 with both on their likeliest move; inside the search 46.8 ± 3.3. No strength gained in 480,000 games.
- On record: Metagross's farm of 1.14 million games stopped paying early: its last network scored 49.2% against the 43rd of 122 (600 games). Learning from deeper searches 47.0 to 48.9 (800 games each). Tyranitar's judge did gain from results: 600,000 quick games, v1.10 over v1.9 53.1 ± 2.4, but nothing shown against other engines.
- Published: the projects where this worked used far more. Stratego: 163 million games and 3,072 GPU-hours. StarCraft's league: thousands of processor-years. 
- **An exploiter that learns from results** (lab): taught only against n122's likeliest move, 360,000 games in 26 minutes, it scored 53.9 ± 0.8 with no search on either side. Inside the search it scored 47.3 ± 3.5 against n122. What it learned did not survive the search.
- So a league of this kind is closed at our scale. An exploiter trained for a day stays in the final test as a judge of us.

## 5. Mixing, and noticing that we are being read
- On record (lab, open sheets, exact copy): the exploiter scores 57.5 ± 1.9 against the likeliest move, 54.2 ± 2.8 at half mixing, 51.4 ± 1.9 against the full mix. The full mix costs 6 to 9 points against engines. Six middle settings were tried and none is free.
- **Noticing it** (lab): what a player sees while an exact copy reads it (-0.0226 a turn) is almost what it sees in an ordinary match (-0.0264, spread 0.10). With 1 false alarm in 100 it takes more than 100 games. Dropped by its rule.
@@MIXEV@@

## 6. Memory
- No memory or adaptation feature in any engine has been shown in games to beat a baseline that already remembers. Metagross's +7.7 [+2.7, +12.6] and Salamence v1.2's gains were over versions with no memory at all.
- What Salamence v1.3 lacks: memory shared by all our bots (+1.0 [+0.3, +1.6] points a preview on replays, in v1.4), a model of ladder players' picks (+1.4 ± 0.6, in v1.4), its own turn-1 results (a forecast of +2 to +4 where leads repeat), habits after turn 1.
- In the final test a 50-pair memory meets an earlier opponent team in about 31% of games, so bar 1 rewards memory very little.

## 7. Team preview
- On record: told the opponent's exact plan, 57.8 ± 3.3. Real predictors: the first guess at the leads is right 22 to 30% of the time against regulars, about 5% against strangers.
- Preview that learns from results: Salamence's `learn` +1.5 [-3.9, +6.9]; not shown.

## 8. Moves never considered, endgames, deeper search
- Their real choice always on our menu (lab): 50.2 ± 3.2. Closed.
- 1,600 steps against 100 (lab): 61.5 ± 5.9 over 200 games. Our engines already make about 2,400 at 2 s.
- 1,600 steps only in endgames, five Pokémon or fewer (lab): 54.0 ± 3.2. Whether 12,800 would help there is still to be played.
- On record: 5 s against 2 s 45.0 [40.9, 49.1] (Metagross); 2,000 against 500 ms 50.9 ± 4.2 (Salamence). Exact endgames at five Pokémon or fewer: about +1 point a game on replayed positions.

## 9. Teams and spreads
- On record: Team S +7.8 ± 2.0 in simulation; tuned spreads +3.5 to +4.4 in simulation, +55 ± 67 Elo on the ladder. The team builder already does this with our engines as pilots.
- It cannot help bars 1 to 5: both sides play the same teams there. It does help the ladder rating itself.

## 10. Best of three
- On record: no rise from game 1 to game 3 for any engine except Dragonite v1.8 with open sheets (+6.1 ± 4.4 and +4.1 ± 4.0 in later games). Memory inside a set: +1.7 points a preview on replays; 49.6 ± 2.2 in games.
- Untested: set-memory weights tuned for Salamence.

## 11. More human data
A public set of 146,306 replays exists for the two earlier regulations, none for the current one, and with no licence. Salamence's human model already learns from 17,446 ladder games. The published bots that learn from people play below the ones that search.

## 12. Better hardware
Four times the thinking time buys nothing we can measure, so faster machines will not make the moves better. More machines do shorten the tests: about 250 games an hour on 4 cores at 2 s a move.

## 13. Published work, checked
- Obscuro (Fog-of-War chess, 2506.01242): its evaluation mattered most, limited mixing second.
- Stratego (2511.07312): strong result, about a thousand times our budget.
- VGC-Bench: exploiters beat its trained agents 95 to 98% of the time.
- PokaiTrainer: an informed best response wins 77.7% against likeliest-move play and 52.3% against a mixed player. That matches our own exploiter numbers.
- Best self-reported doubles bot: 248-110 on the ladder, not checked by anyone else.
