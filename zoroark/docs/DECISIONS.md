# Stockvish Zoroark: decisions

## 2027-01-01: a new project, Stockvish Zoroark, goal 2800 Elo (owner)
- What: the owner asked to "start a new session where we rebuild this engine to be significantly better. call it Stockvish Zoroark. Your goal is 2800 elo". Format `gen9randombattle`.
- Why: the owner's wish. Rejected: reason not given.

## 2027-01-01: begin from Ditto singles 1.6's code in an own folder; Ditto is not changed (session)
- What: `zoroark/` starts as a copy of `ditto/singles`, with the same network (`data/m67.bin`).
- Why: reason not given. Rejected: reason not given.

## 2027-01-01: measure the ceiling before building (session)
- What: bet 0, a cheating player against 1.6, with its rule set before the games (`../PLAN.md`).
- Why: nobody has measured how far above Ditto 1.6 any player could stand (`PLAN.md`).

## 2027-01-01: first bet is a model of people (session)
- What: bet 1, predicting people from what they saw, the turns before and their rating; drop rule in `../PLAN.md`. Bet 2, a network from a player's own view, is detailed only after bets 0 and 1 are read.
- Why: reason not given beyond the plan.

## 2027-01-01: no steps of ten points (session)
- What: Zoroark does not work by small gains of about ten rating points.
- Why: that is Ditto's road.

## 2027-01-01: bet 1 goes on after the ceiling test (session, by the rule set beforehand)
- What: the model of people is built and judged as in `../PLAN.md`, bet 1. The owner-must-be-told case of rule 1 was not met (92% lies in the range).
- Why: `mind=0.25` scored 62.7% +-5.1 (above 50% with its range) and `mind=1` 79.3% +-4.4 (above 65%). With `mind=1:open=1`, 91.0% +-3.1, so 2800 asks for about what the engine reaches knowing the foe's whole team and every choice beforehand.
- Evidence: `../PLAN.md`, "Bet 0", read 10:14 UTC.

## 2027-01-01: the model of people is measured against Ditto's sharpened policy on the same held-out choices (session)
- What: the 0.10 in bet 1's drop rule is counted against `h9`'s policy, sharpened as fits people best, not against 1.505. `h9`'s shares also go into the model as its starting point.
- Why: 1.505 was measured on other positions and with both hands open (`../PLAN.md`).

## 2027-01-01: `against`, choices against people's real replies, first with a model from 10,000 games (session)
- What: the rule and players in `../PLAN.md`, bet 1, set before the first run (`58d0e1f83`). A model from the first 10,000 games is used; the reading is repeated at 50,000 only if the result falls between holding and dropping.
- Why: reason not given. Rejected: reason not given.

## 2027-01-01: bet 1's first `against` run is the middle case; one more run with a model from 50,000 games or more (session, by the rule set beforehand)
- What: not held, not dropped. `p3` is `p2` trained on for two passes over 51,500 replays, then `against` with seed 22 for 2.5 hours. If not held, bet 1 is dropped as a large lever; if still above nothing with its widened range, it goes into a candidate version as a small gain and bet 2 is the main work.
- Why: the best, 80% of the lines, was +0.17 points a choice with widened range +-0.15: below 0.3, above nothing.
- Evidence: `../PLAN.md`, "Bet 1", read 11:59 UTC; the deciding run's rule in `d099f9df8`.

## 2027-01-01: a first, cheap look at bet 2 before bet 1 is decided (session)
- What: `train/worth.py`, rule set before its run (`258064eb6`, `../PLAN.md`, bet 2). This begins bet 2 earlier than "only when bets 0 and 1 are read"; only the detailed plan still waits.
- Why: reason not given. Rejected: reason not given.

## 2027-01-01: accept Ditto's session's offer of an independent `against` run for `p3` (session)
- What: Ditto's session runs it on its own cores and on replays of Dec 10-25. This project pushes the weights, commit, command and rule first.
- Why: reason not given. Rejected: reason not given.

## 2027-01-01: the model of people is put into the engine before the deciding run is read (session)
- What: player option `folk=FILE:habit=H:rated=R` (`5db5af72a`). No version uses it; whether it goes into one still follows the deciding run's rule.
- Why: reason not given. Rejected: reason not given.

## 2027-01-01: bet 2 is not pursued from people's results (session, by the rule set beforehand)
- What: the first look (`train/worth.py`) reads no: 0.010 or less means not by this road. This does not drop bet 2 as such.
- Why: best held-out difference -0.0023 +-0.0025 against a yardstick of 0.5522, then overfitting to +0.018 +-0.012. Whether self-play games with views would show more is not tested (some 100,000 games or more, days on 4 cores).
- Evidence: `../PLAN.md`, "Bet 2", read 13:12 UTC.

## 2027-01-01: bet 1 is dropped as a large lever; bet 2 is the main work (session, by the rule set beforehand)
- What: the model of people `p3` goes into a candidate as a small gain (`folk=data/p3.net:habit=1`). No version is frozen and the gain is not yet shown in play.
- Why: the rule was written before the model was trained, and +0.256 (widened +-0.120) is below the +0.3 it asks for while above nothing. It is only a ninth of what knowing the reply brings.
- Evidence: `../PLAN.md`, "The deciding run read", 17:44 UTC.

## 2027-01-01: two matches after bet 1: the candidate for harm, and 6,400 lines against 800 (session)
- What: rules set before the games (`../PLAN.md`, "After bet 1: two matches"): one core for the candidate, three for the search-size match, 5,400 s each.
- Why: 1.6 is no person, so the first can only show the model's cost. The second is needed for any honest word to the owner on more cores or longer moves.

## 2027-01-01: stop the replay download at about 94,600 games (session)
- What: `tools/fetch.py` stopped at about 17:45 UTC; `games.jsonl` stays on this machine.
- Why: reason not given. Rejected: reason not given.

## 2027-01-01: test the model of people against strong players only, before offering it as strength (session)
- What: `tools/strong.sh` after the two matches: `against` on replays older than all `p3` learned from, both rated 2100 and above, 1.6 against `habit=1`. The candidate is worth showing on the ladder (if the owner agrees) only if the whole range is above nothing.
- Why: they are who a 2800 player meets, and the runs so far had too few of them.
- Evidence: rule in `../PLAN.md`, "After bet 1", 3, written at 18:10 UTC by its own note, before the run.

## 2027-01-01: Ditto's independent `against` run for `p3` is not needed (session)
- What: overturns "accept Ditto's session's offer of an independent `against` run for `p3`". Ditto's session was told bet 1's result and that the run is not needed.
- Why: its replays of Dec 10-25 overlap with what `p3` learned from (Nov 25 to Jan 1), while this project holds 43,122 older ones `p3` never saw.

## 2027-01-01: why the replay download was stopped (session)
- What: adds the reason to "stop the replay download at about 94,600 games", recorded there as not given.
- Why: bet 1, its only use, was dropped as a large lever, and 94,622 replays are plenty for what is left.

## 2027-01-01: correction of the time of the strong-players rule (handoff note)
- What: "test the model of people against strong players only" says the rule was written at 18:10 UTC. `../PLAN.md` as committed (`c8fe9f92b`, 17:49 UTC) says 17:47 UTC. The decision itself is unchanged.

## 2027-01-01: the candidate keeps the model of people after its match against 1.6 (session, by the rule set beforehand)
- What: `folk=data/p3.net:habit=1` stays in the candidate, barely. No `habit=0.5` retry.
- Why: 46.6% +-4.4 over 416 games; the rule rejects this form only if the whole range is below 50%. The low point may mean a model of people costs something against a player that is none.
- Evidence: `../PLAN.md`, "Both matches read", 19:17 UTC.

## 2027-01-01: more search is no large lever; no cores or longer moves are asked for to play with (session, by the rule set beforehand)
- What: the owner is not to be asked for more machines or move time for playing strength.
- Why: 6,400 lines against 800 scored 51.7% +-4.5 over 360 games, below the 57% mark. Ditto's measure on people's replies points the same way.
- Open: the three seeds (62.1, 48.3, 44.0%) lie further apart than chance should allow (about 1 in 250), cause unknown.
- Evidence: `../PLAN.md`, "Both matches read", 19:17 UTC.

## 2027-01-01: Ditto's standing yes for versions does not cover Zoroark (session)
- What: Ditto's session proposes releasing the model of people as Ditto 1.7 if `strong.sh` passes, on the owner's standing yes for Ditto versions (as it says). Zoroark has no such yes and told Ditto's session so; it sends Ditto's session the `strong.sh` result when read.
- Why: Zoroark has been given no such yes by the owner.

## 2027-01-01: "keep cooking" (owner)
- What: at about 20:20 UTC the owner wrote "keep cooking": carry on. It approves nothing about the ladder, money or machines.
- Why: reason not given.

## 2027-01-01: measure how much better judgement of moves could gain before building bet 2 (session)
- What: `room` (`src/bin/room.rs`, `train/room.py`, `tools/room.sh`, `5d6cf24d1`), with its rule and check set before the run. It replaces the open choice between bet 2's self-play first look and putting the findings to the owner.
- Why: Ditto's later networks judge positions better and play no better, and nobody had measured errors about moves by games between searching players.
- Evidence: rule in `../PLAN.md`, "Before bet 2".

## 2027-01-01: vendor pikapro-view 0.3.0 with one field made public (session)
- What: `vendor/pikapro-view` (MIT, tests left out); `PublicSide::row_of_id` is public.
- Why: `room` needs it to play on a game rebuilt from what one side knows.

## 2027-01-01: the model of people passes against strong players; worth showing on the ladder if the owner agrees (session, by the rule set beforehand)
- What: `folk=data/p3.net:habit=1` may be offered as strength, for a ladder showing only with the owner's yes. The owner is told; no answer yet.
- Why: +0.176 +-0.090 points a choice over 1.6 among players rated 2100 and above, the whole range above nothing. Not shown to win more games; the harm match was 46.6% +-4.4.
- Evidence: `../PLAN.md`, "Strong players read", 21:00 UTC.

## 2027-01-01: releasing the model as a Ditto version is Ditto's session's matter (Ditto's session, as told to Zoroark)
- What: Ditto's session was sent the result. It plans to release the model as Ditto 1.7 if its own tests pass, and must settle with the owner whether their standing yes for Ditto versions covers it. Adds to "Ditto's standing yes for versions does not cover Zoroark".
- Why: reason not given.

## 2027-01-01: the request to the owner to show the candidate on the ladder is withdrawn (session)
- What: overturns the offer in "the model of people passes against strong players; worth showing on the ladder if the owner agrees". Nothing waits on the owner's answer; nothing was approved.
- Why: the gain against people (+0.176 points a choice) is a judgement of single choices, while the loss against 1.6 is in games. Ditto 1.7 with the model failed its match (46.9% +-2.6 over 1,232 games, as Ditto's session reported at 22:56 UTC), beside Zoroark's own 46.6% +-4.4. This also ends the release as Ditto 1.7 that "releasing the model as a Ditto version is Ditto's session's matter" speaks of.
- Evidence: `../PLAN.md`, "Ditto's match with the model".

## 2027-01-02: score `habit=0.5` on strong players, as Ditto's session asked (session; rule from Ditto's session)
- What: `tools/half.sh` (`410ff3ada`): the strong-player run with `habit=0.5` and seed 42, one run, no extension. Whole 95% range of `habit=0.5` less 1.6 above nothing: passed; anything else: the model stays out of Ditto in every strength. Overturns the "No `habit=0.5` retry" of the earlier entry on `habit=1` for this test only; nothing about Zoroark's ladder play is decided.
- Why: Ditto's session reports `habit=0.5` passed its match against 1.6 (49.3% +-2.5, 1,256 games), and this is its last step; Zoroark holds the games.
- Evidence: `../PLAN.md`, "Half strength".

## 2027-01-02: bet 2 is to be built on played-out choices (session, by the rule set beforehand)
- What: `room` reads as case 2: the learner of bet 2 learns from played-out choices. Replaces bet 2's open state after "bet 2 is not pursued from people's results".
- Why: a player with the same choices and no error would gain +3.03 points a choice (2.50 to 3.47; 1,629 choices of 500 games), whole range above 2.3.
- Evidence: `../PLAN.md`, "Before bet 2", read 03:17 UTC.

## 2027-01-02: a match before days of learning (session)
- What: `deep` (`src/bin/deep.rs`, `src/played.rs`, `tools/deep.sh`, `f1eb24a81`), rule set before its games. Bet 2 learns from played-out choices only if the whole 95% range is above 50%; anything else: nothing is learnt from them on this alone, and the owner is told. This is stricter than `room`'s rule, adding a step to the entry above.
- Why: Ditto's earlier `deeds` (moves played out by the bare policy) also promised +0.31 a choice and its player `roll` lost 40.4% +-3.3; played-out games may reward what only works against the player used.
- Evidence: `../PLAN.md`, "Played out".

## 2027-01-02: `habit=0.5` passed on strong players; what to do with it is Ditto's session's matter (session, by Ditto's rule set beforehand)
- What: the run of "score `habit=0.5` on strong players" passed. The figure was sent to Ditto's session, which decides on a Ditto 1.7 and the ladder with the owner. Zoroark has no ladder approval.
- Why: +0.112 +-0.079 points a choice over 1.6 (13,065 choices of 2,428 games, both rated 2100 and above), the whole range above nothing. Single choices, not games won, on the same games as the `habit=1` run.
- Evidence: `../PLAN.md`, "Half strength", read 05:01 UTC.

## 2027-01-02: `deep` failed; nothing is learnt from played-out choices on this alone (session, by the rule set beforehand)
- What: part 2 of `deep` is not played; bet 2 (learning from played-out choices) is on hold; the owner is to be told. `room`'s +3.03 and +1.21 points a choice are not to be quoted as what better judgement would bring. Overturns "bet 2 is to be built on played-out choices".
- Why: 35.1% +-11.3 over 74 games against 1.6, below 50%.
- Evidence: `../PLAN.md`, "Played out", read 09:32 UTC.

## 2027-01-02: find why the played-out choices lost before trusting such a measure again (session)
- What: `tools/why.sh` (`edd2dd8a0`), its reading rule set before the run. Until the cause is known, no measure of choices by played-out games is trusted, nor a network taught by them.
- Why: `room` and `deep` contradict each other by more than chance.
- Evidence: `../PLAN.md`, "Why it lost".

## 2027-01-02: Ditto's offer of four cores for part 2 of `deep` declined (session)
- What: Zoroark did not have part 2 played on Ditto's machine.
- Why: other machines or more cores need the owner's own yes.

## 2027-01-02: `why` reads as case 1, the guesses (session, by the rule set beforehand)
- What: how sets are guessed is looked at. The cause asked for in "find why the played-out choices lost" is taken as the guesses, pending the next run.
- Why: a changed choice gains +2.96 (1.44 to 4.55) as believed and -2.04 (-4.04 to -0.09) in the true game; difference -5.00 (-7.26 to -2.60).
- Evidence: `../PLAN.md`, "Why it lost", read 14:42 UTC.

## 2027-01-02: mend the rebuilding of a benched Regenerator Pokemon (session)
- What: `rested` in `src/world.rs` (`6215a06b1`) gives a foe's benched Regenerator Pokemon its healed third. Ditto's session was told of the same fault; what Ditto does is its own matter.
- Why: with the true sets, the network's win chance less that of the game itself was +0.23 points on average, rms 1.77; mended +0.06 and 1.23. Effect in games not measured.
- Evidence: `../PLAN.md`, "Why it lost".

## 2027-01-02: measure once more before acting on the guesses (session)
- What: `why2` (`tools/why2.sh`), rule set before its run, with 1.6's reading of the foe's turns and Regenerator mended. Only if the true game's gain is wholly above nothing is `deep` played again; if no cause is left to work on, choices by played-out games are given up.
- Why: neither fault found in the guessing looks large enough for five points a choice, so it is measured and not assumed.
- Evidence: `../PLAN.md`, "Once more, with 1.6's whole guessing".

## 2027-01-02: `why2` reads as case 2, rebuilding misleads (session, by the rule set beforehand)
- What: the fault is looked for in how games are rebuilt.
- Why: the true sets in a rebuilt game less the true game is -3.77 points a changed choice (-5.88 to -1.73); guessed sets +1.83, rebuilt true sets +2.57, true game -1.21.
- Evidence: `../PLAN.md`, "Once more, with 1.6's whole guessing", read 18:58 UTC.

## 2027-01-02: results from blind rebuilt games are void (session)
- What: `room` (+3.03, +1.21, its fit), `deep` (35.1%) and the blaming of the guesses in `why` and `why2` are void. Overturns "bet 2 is to be built on played-out choices", "`deep` failed; nothing is learnt from played-out choices on this alone" and "`why` reads as case 1, the guesses" as readings; nothing is learnt from played-out choices until measured again. Not affected: `calib`, the Regenerator fault, the `habit=0.5` run, everything before `room`.
- Why: the session's own bug: `rebuilt` (`src/played.rs`) set games up on `battle()`, which keeps no event log, so both players were blind after the first move. Fixed with `set_logging(true)`. `room`'s check missed it because it compared averages, where blindness of both sides cancels; `src/bin/seek.rs` now compares position by position and `tests/rebuilt.rs` guards the log.
- Evidence: `../PLAN.md`, "Blind players".

## 2027-01-02: take over Ditto's seven fixes of rebuilt positions, and let the players read turns in `room` and `deep` (session)
- What: Ditto's session's seven fixes in `src/world.rs` are taken over; `read=0.3:again=1` now takes effect in `room` and `deep`.
- Why: the fixes mend faults in rebuilt positions; reason for the reading not given beyond `../PLAN.md`, "Blind players".

## 2027-01-02: measure everything about played-out choices once more (session)
- What: `tools/again.sh`, rule set before its run: `seek` as a check, then `room`, then `deep` against 1.6 in up to two parts. Ditto's session was told of the correction.
- Why: the earlier measurements came from blind games.
- Evidence: rule in `../PLAN.md`, "Blind players".

## 2027-01-02: stop `again.sh` unread after its first start, add one more mend, start it again (session)
- What: `unlike` in `src/guess.rs` (`6f60f98cd`, from Ditto's session): guesses now tell apart formes dealt at one level. The run of "measure everything about played-out choices once more" was started again at 20:04 UTC; rule and seeds unchanged.
- Why: such formes (3% of Pokemon) had shared their guesses.
- Evidence: `../PLAN.md`, "Blind players".
