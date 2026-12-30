# Strong players with a habit (for bar 3 of the final test)

**Rule, written Dec 30, before anything was built or played.** The final test may use these players; the candidate and its twin never meet them before it.

**What they are.** Salamence v1.3 (`c281c1019`, two versions older than our base) with its own settings, plus one habit that it keeps on every ordinary turn on which it can. Its search only looks at choices that keep the habit and plays the best of them, so it stays a strong player that can be read. (The old habit players were weak: they drew a random choice when their own broke the habit, and our engines beat them 95 times in 100.)

**The list, in this order.** The eight of Dec 27, then four in reserve:

| | Habit |
|---|---|
| 1 | opens with Protect (turn 1, if one of its Pokémon can) |
| 2 | never protects |
| 3 | single attacks go at the opposing left Pokémon while one stands there |
| 4 | never switches by itself |
| 5 | with a Pokémon under half its health it switches one such out |
| 6 | a Pokémon that stayed in uses the same move again |
| 7 | the left Pokémon protects on odd turns whenever it can |
| 8 | single attacks go at the opponent with the smaller share of its health left |
| 10 | when both attack a single opponent, both attack the same one |
| 11 | when both attack a single opponent, never the same one |
| 12 | uses a move that hits both opponents whenever it has one |
| 14 | when one Pokémon switches, the other protects if it can |

(Numbers 0 and 9 were the old controls. The control now is the same Salamence v1.3 without a habit.)

**A player counts if both hold,** in 2,000 simulator games (100 search steps a turn, same four and leads on both sides, development teams):
1. **Strong:** it scores 40% or more against Salamence v1.3 without a habit.
2. **A real difference:** on turns where it could keep or break the habit, Salamence v1.3 without a habit keeps it by itself at most 80 times in 100.

**The eight for the final test** are the first eight on the list that count. No habit is changed, softened or replaced after its games. If fewer than six count, I report that and stop.

**Is there anything to read?** The same games once more, same seeds, with a Salamence v1.3 that is *told* the habit: on its own turn it only expects choices that keep it. That is about the most a reader could know. The final test needs a true gain of 2.5 points over the eight. So: **if the gain of the told one, all eight together, doesn't have its lower end above 2.5, the habit half of bar 3 can't be passed with these players either, and the owner is told so before he decides.** Each habit's own gain is described only.

**Size:** 12 habits, 2,000 games told and 2,000 not told, 48,000 games, seeds 61000 + 10 x habit (the same for both). One look when all are there. Before the final test: 100 games of each chosen player in real Showdown against Salamence v1.3, faults only.

**Expected:** seven to nine of the twelve count; never protecting and repeating the move are the likeliest to be too weak. Gain of the told one 3 to 6 points; 65% that its lower end is above 2.5.

**How it is built (Dec 30, before the 48,000 games).** `habit.patch` goes on Salamence v1.3 (`c281c1019`): `hab=K` keeps a habit, `told=K` knows the other's. `run.sh` plays, `read.py` takes the one look. Checked in small games: a player with a habit keeps it on every turn where it has the choice (all twelve); the told player never sees a choice it hadn't expected; without a habit the patched program plays the same 200 games as the plain v1.3. "Keeps it by itself" is counted on the player without a habit in the 2,000 games of the first arm.

**Result (Dec 30, 06:16 UTC): four count (1, 2, 4, 8), fewer than six, so stopped.** The told one gains +7.35 ± 1.14 over the four. Table and what follows: [`../docs/LOG.md`](../docs/LOG.md), "Strong habit players".
