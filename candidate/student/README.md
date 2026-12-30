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

**Frozen for the test (Dec 30, 04:50 UTC, before its first game).** The build of this commit, `test.sh`, one look with `read.py`. The student: 500 steps a move, 1 s at preview. Metagross v0.2: 100 steps, 0.2 s at preview, its likeliest move in battle and drawn plans at preview, as it shipped; with closed sheets three tenths of its weight on an opponent who can't see its sets. One seed base, 63000; run r plays the pair of teams r / 2.
- Tuning ended after two runs against an older Salamence (150 steps against 50 in the second). In the second one, 16 runs on new teams, learning gave +12.9 ± 8.9 in games 101 to 200 and the student stood at 66.7 ± 8.1. That opponent is weak and always brings what looks best to it; Metagross draws its plans, so I expect less.
- 24 games against Metagross v0.2 on seed 62900 were played for faults alone; the file was deleted unread. No fault.
- 30 runs stay 30 runs: at the spread seen (17 points a run) they show learning to within about 6 points.
- **Expected now:** student 60 (55 to 65), learning +7 (0 to 14). Odds: 55 or more 80%, learning shown 60%, both 55%.

**Result (Dec 30, 09:28 UTC, one look): it COUNTS.** Student 64.6 ± 8.1, twin 58.5 ± 8.6, learning +6.1 ± 3.9 in games 101 to 200. Log, same date. Next: 55 or more at 10 s against 2 s before bar 2 is played.
