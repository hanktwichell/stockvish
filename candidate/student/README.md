# The student exploiter (E2 of the final test's bar 2)

**Rule, written Dec 30, before anything was built or played.** The page asks for an opponent that holds no copy of us, meets us 200 times in a row and learns. It has to prove itself on Metagross v0.2 first. It never meets the candidate or its twin before the final test.

**What it is.**
- **A strong player:** the Salamence search of our bench (`../lab`, no network or setting of the candidate), with five times its opponent's search steps, as the page allows it five times the time.
- **A model of its opponent.** On every turn the search lists the replies it takes seriously, each with four guesses at how likely it is (a ladder player, an engine, a strong player, the best reply) and what each pair of moves is worth. The student learns from all earlier games of the run which of these guesses fits, and what this opponent does more often than they say: protect, switch, aim, repeat, use one move of one Pokémon. It refits after each game, within the 60 seconds.
- **Eight ways of playing:** how far it trusts its model (0, 1/7, ... 1) against the safe answer of its own search. After each game it takes the way that would have been worth most against the replies that really came, on the turns of the earlier games. That is far less noisy than counting wins.

**Its twin** is the same program that never listens (trust 0 throughout): same searches, seeds, teams.

**The test.** 30 runs of 200 games against Metagross v0.2 (`7c52c5f2`), its opponent at 100 steps and it at 500, in the simulator: 15 pairs of development teams, each pair played in two runs with the teams swapped; half the runs open sheets, half closed (then both guess the other's sets). Each player keeps its six for the whole run. Games 101 to 200 count; the interval comes from the 30 run scores. The same again with the twin. 12,000 games, seeds 63000 + run. One look.

**It counts as an exploiter if both hold:**
1. It scores **55% or more** (the page's condition).
2. **Learning is what helps:** its score less its twin's, run by run, has its lower end above 0. This condition is mine and stricter than the page: with five times the steps it could reach 55 without learning anything, and then it would be a deeper player and no student.

If either fails, E2's line in the final test reads "not shown", never "pass", as the page says. **One build, one test.** Until then it may be tried and tuned only against Salamence v1.3 and older and Dragonite v1.8 and older, on seeds 62000 to 62999.

**What this can't say:** steps are not seconds. If it counts here, it still has to meet the 55 at 2 s against 10 s before bar 2 is played, as the page asks.

**Expected:** 54.5 (51 to 58), its twin 53. Learning +1.5 (0 to 3). Odds: 55 or more 45%, learning shown 35%, both 25%. Our earlier tests say that reading an opponent's habits is worth little against a strong engine.

**How it is built (Dec 30).** `../lab/src/student.rs` (the student), `../lab/src/bin/student.rs` (runs of games in a row), `build.sh`. Two things it can also learn are the opponent's fours and leads at team preview, and what it did before with the same four Pokémon on the field: with both sixes fixed for a run, openings come back often. In a first trial against an older Salamence (4 runs of 60 games, seed 62001, faults only) its guess at the reply got better in all four runs.
