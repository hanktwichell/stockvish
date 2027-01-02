# Garchomp manager: decision log

Reviews of the "Stockvish Engine - Garchomp" builder session. Newest entry last. Times are UTC.
Each entry: question, answer, evidence, decision. "Not shown" is a result.

## 2026-12-26 07:10: start
- **Status:** the builder is gathering evidence for its Phase 1 plan. No plan and no candidate yet.
- **Read:** the brief, README, WORKING_TOGETHER, Metagross's log, final test, belief, exploiter, panel and gap results; the second
  half or so of Salamence's log. Not yet read: Dragonite's (`engine/docs/`), Tyranitar's and Ditto's logs, the Versus results.
- **Approval:** the owner delegated managing the builder. Nothing on the ask-first list is approved.
- **Points the plan must answer** (sent to the builder):
  1. Starting engine: Metagross was measured against Salamence v1.1 only. Rated now: Salamence v1.2 1913 ± 21, v1.1 1832 ± 21 (`versus/elo/elo.json`).
  2. Memory gains count only over a baseline that also remembers.
  3. Reachable gain at a real predictor's accuracy, apart from the perfect-knowledge ceiling.
  4. Power: 600 games give about ±4 points; levers of 2 to 3 points need more.
  5. Cost: bar 1 is 16,000 games, about 67 machine-hours at 4 games a minute.
  6. Strength and exploitability at the same settings; today they are measured in different conditions.
  7. Held-out teams never played, trained or tuned on, with a hash.
  8. The likeliest reason the direction fails, and its cheapest test.
  9. What failed in Phase 1, and whether the hours are better spent on Salamence or on teams.
- **Decision:** wait for the plan; fallback check in 60 minutes.

## 2026-12-26 07:20: no idling; starting engine
- **Owner:** the builder is not to sit idle. Passed on, quoted. It is to use the review time for approved Phase 1 work and keep long jobs resumable.
- **Question:** which engine should it start from? **My reading:** Salamence v1.2. Closed sheets, 2,250 games each: 60.2% ± 2.3 against
  Dragonite v1.8 and 57.3% ± 2.0 against Tyranitar v1.9; open sheets, 2,025 each: 59.1% ± 2.0 and 58.7% ± 2.1 (`versus/README.md`).
- **Not shown:** v1.3 is no worse than v1.2 but not shown better (+2.3 [-1.3, +6.0]). Metagross with likeliest-move play has not been
  measured against v1.2 or v1.3, only v1.1: 47.7% open (1,200 games), 50.0% [46.9, 53.1] closed (800).
- **Decision:** ask the builder to start from Salamence v1.2/v1.3 unless its own evidence says otherwise.
- **Read since:** the end of Tyranitar's player log and the first part of the Versus README. Still unread: Dragonite's docs and Ditto's log.

## 2026-12-26 07:40: first status from the builder
- **Role:** at 07:34 the owner told the builder in its own session to treat this session's plan approval and keep-or-drop decisions as his.
  Ladder play, spending, extra sessions, pull requests, merging, the name, the goals and the final test stay with him.
- **Claim: prediction is worth far less than 79%.** Simulator, engine against itself, 600 games each, full trust: knows nothing 41.3% ± 3.3, right 1 in 10
  44.8% ± 3.3, 1 in 4 49.0% ± 3.4, 1 in 2 60.5% ± 3.5, always 84.0% ± 2.8. Matches the builder's log; its expectation (55-58% at 1 in 4) was wrong and logged so.
  Not recomputed from raw games: nothing is pushed yet. **Verdict:** a lead. Synthetic signal, self-play, full trust only; the lever is neither kept nor dropped.
- **Claim: memory +7.7 [+2.7, +12.6].** Found in Metagross's log (fast, closed, Dragonite v1.8, six returning teams, 300 pairs each). **Verdict:** real there, but
  three engines already have memory, so it is not a new gain on a Salamence base.
- **Claim: bar 1 needs about 54.5% true strength; bar 5 shows only gaps of 6 to 9 points.** Recomputed: agrees.
- **Claim: starting engine is Salamence v1.2/v1.3.** Agrees with my reading, but it has not played Metagross v0.2. **Asked for** that match.
- **Asked for:** push rules and raw results now; a real predictor at capped trust; human-like and engine-like opponents apart; a freeze date for
  the four opponents (Salamence v1.4 is in its final match); a replay of the best lever on new seeds.
- **Read since:** Ditto's log and Dragonite's `STATUS.md`. Not read: `ENGINE.md` in full.
- **Decision:** no approval yet. Plan expected by about 10:30.

## 2026-12-26 08:10: review of commit 2ae786ef6 (`claude/youthful-thompson-ap1qo2`)
- **Recomputed:** all 12 pushed result files; scores and intervals match the builder's log. Raw files for `menu` and the bare-network duels are not pushed; asked for.
- **Rules before tests:** base match and real-predictor tests pushed before they run. The twins' rule was pushed 40 minutes into the run, with a
  one-third reading already known; the builder says so in its log.
- **Claim withdrawn by the builder:** training by results looked like 65% against n122. It was less randomness, not strength: 48.7% ± 3.2 with search. **Verdict:** no gain.
- **`menu` (their real move always listed):** 50.2% ± 3.2. Closed by the builder's rule; up to +3.4 is not excluded.
- **Held-out teams:** 125 distinct sixes, sha256 `c0e25c40...603c174`. No exact six in 1,186 team files or 19,228 ladder games (checkout of 07:02);
  a planted check found 100 of 100. Not checked: the public ladder logs Salamence learned from, which are not in the repository.
- **Error found:** the base rule says Salamence v1.3 beat the newest Dragonite and Tyranitar. It played v1.7 and v1.6. Interim, unfinished Versus counts for
  Salamence v1.2: Dragonite v1.9 56.5% open, 54.8% closed; Tyranitar v1.10 57.4% open, 55.2% closed (about 1,300 games each).
- **Final-test draft, faults:** strangers and panel checks would fail a truly equal candidate 2 to 3 times in 4; bar 2's pass rule contradicts itself;
  returning-opponent game count is off by two; hours given for bar 1 only (my count for all: about 26,000 Showdown games, 90 to 120 hours, plus a 24-hour exploiter).
- **Decision:** base match and predictor tests may run. Final test not accepted; its bars and margins go to the owner with the plan.

## 2026-12-26 08:45: review of commit 7a564030f
- **My error:** at 08:10 I found no overlap for `metagross/teams/final.txt`. That check left out the event lists and `ladder/bo3.json`. With them, 14 of 125
  sixes were seen before Dec 23 or are in other stores; the builder finds 20 with more stores. **The list is not untouched.** Decision: a new list from events after the freeze.
- **Recomputed:** all 31 result files match.
- **Training on what a player can know:** 49.1% ± 0.9 over 10,000 games (bare networks). Rule written before the result. **Drop.**
- **Training by results, 480,000 games:** 50.1% ± 0.8 against its start, both playing the likeliest move. **No gain shown.** The log's "more games than any engine" is wrong (Metagross had over 1,142,000).
- **Made-up move prediction, right 1 in 4, half trust:** 48.8% ± 3.4. **Dropped between engines;** human-like opponents still running.
- **Knowing all hidden sets:** 60.8% ± 3.4. A ceiling, not a reachable gain.
- **Copy of Salamence as predictor, against Salamence v1.1:** 55.0% ± 3.6 against a base of 47.3% ± 3.4. **A lead only.** Replay on seed 702, with an equal-time control;
  told to decide on 702 alone, because 701 is where it was picked. Whether copies count is the owner's question; until answered they don't.
- **Final test, second version:** contradictions gone, hours stated (about 185 before the ladder). Still open: E2's interval by run, "not shown" when an exploiter is too weak,
  strangers in the simulator, the base descending from an opponent. **Not accepted yet.**

## 2026-12-26 08:45: fixes in commit 93ee8928e
- **Checked:** all eight points are in. The copy's replay rule was rewritten to decide on seed 702 alone; no seed-702 results are in the repository.
- **Result-trained network with search on:** 46.8% ± 3.3 against n122 (600 games, recomputed). **Drop.**
- **Asked for:** correct clock times in the log; a 98% interval if the copy replay is extended to seed 703.
- **Decision:** the final-test proposal (about 200 machine-hours before the ladder) can go to the owner with the plan. Only he can accept it.
- **Open with the owner:** whether wins using copies of our older engines count. Treated as no until he answers.

## 2026-12-26 08:45: the copy result corrected
- The builder ran the proper base (same games, seats and seed): 50.5% ± 3.4 against Salamence v1.1, not 47.3%.
- **Copy of Salamence as predictor:** +4.5 ± 4.7 on the same 300 pairs. **Not shown;** no longer called a lead. Own search as predictor: -1.2 ± 4.5, not shown.
- Recomputed from `mg_sal`, `ask_copy` and `ask_own`. **Decision:** the seed-702 replay decides, by its rule.

## 2026-12-26 09:10: hourly check (commit 68f093f5c)
- **Status:** on track, tests running, plan being drafted. Nothing sent to the builder.
- **Learned habits:** nothing against Salamence v1.1 (+0.2 ± 4.6); against the shared model of ladder players +3.2 ± 2.7, a general model of people +3.0 ± 2.5.
  Fresh-seed replays running under a rule written first. Salamence v1.3 already leans on such a general model, so only a gain on top of it is new.
- **Noticing that we are being read:** takes more than 100 games at the median. Dropped by its rule.
- **To check with the plan:** the raw files of the result-trained exploiter (53.9% ± 0.8), not pushed yet.

## 2026-12-26 09:20: milestone at commit 60fe4a5a8
- **Learned habits against a network that copies people:** +4.5 ± 2.9, then +6.2 ± 3.3 on new seeds. Holds, but over an engine with no model of people. On top of a
  general model: +1.2 ± 2.3, **not shown**. Salamence v1.3 already has such a model.
- **More search in endgames:** 54.0% ± 3.2 at 1,600 against 100 steps. Our engines already search that deep at 2 s; the test at 12,800 against 1,600 decides.
- **Plan:** now about 10:45. Accepted. Asked for the exploiter's raw files, and for the exploiter to be tuned against the Protect-mixing rule before it is called safe.

## 2026-12-26 10:10: plan draft (commit fecbbe5d8), reviewed, not approved
- **Builder's odds:** under 1 in 100 for all bars together; bar 1 about 3%.
- **Base:** Salamence v1.3, unless Metagross v0.2 beats it over 1,200 full-time games (not started).
- **Lever 1, planning for an opponent who can't see our sets:** simulator, closed sheets, 54.4% ± 2.5, then 52.8% ± 3.6 on new seeds; open sheets 47.0% ± 3.3 (half the games). Recomputed.
- **Lever 2, a judge taught by playing positions out:** 58.0% ± 5.2 over 200 games for the playouts themselves; not yet a taught network.
- **Dropped by rule:** a network trained against one engine (47.3% ± 3.5 with search), and so a league at this scale; playouts in place of the search (37% over 200 games).
- **Gaps sent back:** lever 1 is already in Metagross v0.2; a number for "no easier to
  exploit"; a cheap kill test for lever 2; open sheets have no lever but lever 2; no building before the base match ends.
- **My error, corrected with the builder at once:** I said its 45% odds for lever 1 didn't fit its numbers. Simulated, its two-step rule keeps a true +1.4 points 45% of
  the time, as it said. With no real gain it keeps the lever 3.7% of the time; with 98% intervals 33% and 1.6%. Either rule is acceptable if written first.

## 2026-12-26 10:10: the builder's own reviewers broke parts of the draft
- **Withdrawn:** the open-sheet test of lever 1 (47.0% ± 3.3 above). It pictured an opponent who can't read our open sheet. Being rerun; until then open sheets are **unknown** for this lever.
- **Corrected:** noticing an exploiter takes more than 200 games, not 100 (pairs were counted as games). Still dropped. I had passed on the 100.
- **Not new:** mixing on Protect turns is close to Metagross's `pmix`.
- **Not shown alone:** the 52.6% on record for lever 1 was measured together with Metagross's set guessing. It has never been played alone in Showdown.
- **First line of the plan to be:** no lever clears +3 on top of Salamence v1.3. Plan now expected about 11:15; the delay is accepted.

## 2026-12-26 10:27: early ladder play
- **Owner, 10:23, in the integrator's session (read there):** "let garchomp onto the ladder as early as necessary to make it perfect".
- **Reading:** a candidate may play before the final test, started by the integrator. The final test, copies, sessions, spending and the name stay open.
- **Asked the builder for:** a first build (base plus lever 1, if the full-depth test doesn't drop it), a health check of about 200 games against each of the three
  newest engines (±7 points, can only stop a broken build), a written ladder plan, a handover, and a date. Development games on the ladder never count for the final test.
- **Estimate given to the integrator:** not before this evening UTC. No firm date.
- **Second independent check of the plan** found, before any game was played, that the match script left Metagross without its book of known teams. Fixed by the builder (997268881).

## 2026-12-26 10:27: Protect-only mixing, and the odds
- **Mixing only on Protect turns:** exploiter 59.2% ± 3.3 to 56.2% ± 3.2 over 600 games each, on the same games -3.0 ± 3.9; cost against Salamence -0.8 ± 4.4.
  Recomputed. **Not shown** either way; it can't meet the 55% bar alone. Its rule is met with nothing to spare, so it stays a lead only.
- **Lever 1's Showdown rule is now** one look at 4,000 games, 95% interval. Recomputed: keeps a true +1.4 about 46% of the time, a useless lever about 2.5%. Accepted.
- **Builder's odds for every bar at once:** far below 1 in 1,000. The per-bar odds in its draft multiply to about 1 in 4,400 if the bars were independent.
- **Next:** four short tests, the setup check, then the plan.

## 2026-12-26 11:10: plan reviewed (commit 3bd9072b2)
- **Recomputed and matching:** lever 1 with open sheets 50.7% ± 2.4; its simpler half 54.2% ± 2.5; playout judge on new seeds 54.5% ± 6.4; better set guesses 54.2% ± 3.3;
  weak plan guess 46.2% ± 3.6; longer move lists -1.5 ± 4.5 against Salamence and -3.7 ± 2.7 against a model of ladder players.
- **Builder's odds:** all bars far below 1 in 1,000; bar 1 about 1 in 100; lever 1 35%, lever 2 15%. Levers 1 and 2: 105 machine-hours. Final test: 240 to 330 hours before the ladder.
- **Approved under the owner's delegation, once the setup check passes:** order of work (full-depth test of lever 1, base match, lever 1, lever 2 with a kill test, lever 3) and the rules for levers 1 and 2.
- **Not approved:** the final test. Only the owner can accept it, and nothing is built before he does.
- **Changed:** lever 1 is tested on v1.2's settings, so no frozen version is used in development; a drop at an early test counts as a failed lever.
- **Closed:** longer move lists; trusting a weak guess at their plan.

## 2026-12-26 11:12: Salamence v1.4 replaces v1.3
- **Fact, checked in its log and `ladder/versions.json`:** v1.4 (`a2f16218e`) is released, level with v1.3 on the same 1,200 games (-0.2 [-3.8, +3.3]), same main network.
- **Decision, before the base match starts:** v1.4 plays Metagross v0.2, is the possible base, the ladder partner and the proposed final opponent.
  Lever 1's on-against-off match moves to v1.3's settings, now an older version.
- **Memory on the ladder:** a file each for candidate and partner. Our bots' shared memory needs the owner's yes.
- **Open with the owner:** accepting the final test. His brief freezes it before any candidate exists, so a ladder build waits for it unless he says otherwise.

## 2026-12-26 11:20: Phase 1 plan complete (commit fdc1bb2a9)
- **Setup check, real Showdown:** Salamence v1.2 against Dragonite v1.8, 60 pairs, 67-53, 55.8% ± 7.8. Recomputed from the raw games. Holds the 60.2% on record, no faults.
  **Passed** by its rule; it says the machine and scripts are sound, nothing about strength.
- **My approval of the order of work is now in force** (it depended on this check).
- **Running since 11:19:** lever 1 at 1,600 search steps, 1,200 games, about 2 hours. Under 50%: dropped.
- **Then:** Salamence v1.4 against Metagross v0.2. The pushed plan still says v1.3; the builder received the change at 11:19:53 and is making it. To check before the match counts.
- **Waiting for the owner:** the final test. No candidate is built before that.

## 2026-12-26 12:08: hourly check (commit 53e67351e)
- **Status:** on track, nothing sent to the builder. Lever 1's full-depth test was a third done at 11:44, expected to end about 12:35.
- **Base match:** `match/base.sh` now names v1.4 `a2f16218e`; its settings line and memory match those in v1.4's own log. Not started.
- **Lever 2's kill test:** rule pushed at 11:44, before any data: 600,000 quick games, then 1,200 games at 1,600 steps on new seeds; goes on only if the lower end is above 50%.
- **Waiting for the owner:** the final test.

## 2026-12-26 12:30: lever 1 DROPPED (commit 31743376c)
- **Planning for an opponent who can't see our sets, 1,600 search steps, closed sheets:** 49.3% ± 2.4 over 1,200 games. Recomputed from the raw files. Rule written beforehand: under 50% drops it.
- **Expected by the builder:** 51 to 52. At 100 steps it had 54.2% ± 2.5; the difference between shallow and deep is 4.9 ± 3.5.
- **Not ruled out:** a gain of up to 1.7 points. Not worth 16 hours of matches.
- **Lesson:** gains at 100 steps are not leads until repeated at full depth, and ideas closed at 100 steps were closed for shallow search only.
- **Failed levers in a row: 1 of 2.** If lever 2 fails its test, the builder stops and writes the ceiling.
- **Ladder:** no build to play. Integrator told.
- **Changed for lever 2:** choose between its two versions at 1,600 steps, not 100.
- **Running since 12:27:** base match, Salamence v1.4 against Metagross v0.2, until about 17:15.

## 2026-12-26 12:35: lever 2's choice moved to full depth; ceiling draft (commit 2901b8e27)
- **Checked:** lever 2's version is picked at 1,600 steps on seeds 751-754, the kill test stays on new seeds 761-768. Written before any of its games.
- **Reopened, not rerun:** drawing on Protect turns, and the copy (which doesn't count unless the owner says so). They were closed at shallow search only.
- **Ceiling draft, a judgement and not a measurement:** 0 to 2 points over Salamence v1.4 with this design, data and one machine. A true 1-point gain needs about 17,500 games, 66 hours.
- **To check if the note becomes final:** the source of "last retuning of Team A Fake Out +0.5 ± 0.9"; I didn't find it on main by that text.
- **Next:** closed-sheet half of the base match, about 14:50.

## 2026-12-26 14:50: base match, closed half (commit 0349c1d1b)
- **Salamence v1.4 against Metagross v0.2, real Showdown, full time, closed sheets:** 318-282, 53.0% ± 3.7 over 300 pairs. Recomputed from the raw games: whole pairs, sides and teams swapped, right settings, no faults. **Salamence is not shown to be ahead.** Interim: the base is decided over all 1,200 games.
- **For Metagross to become the base** it would need about 58% of the open half.
- **The builder saw a score early** (54.3 after 247 pairs, when its clock stopped the script). It said so, and nothing was decided on it.
- **Preview time:** Salamence took over 8,000 ms in 434 of 600 games, longest 8,222; Metagross in 2. The brief says under 8 s. The proposed final test uses a 6.8 s budget, which has not been played yet.
- **Question to the builder:** lever 2's kill test is on Metagross's network, but the base will probably be Salamence. What does a pass or a fail mean there? Asked for a written answer before the first lever 2 game, and for the test to move to Salamence's own network if that costs about 2 hours or less. Same games, seeds and rule.
- **Next:** open half, about 17:05.

## 2026-12-26 15:00: lever 2's rules, changed before any data or game (commit 6364b9bf8)
- **Which engine:** the test is played in the base. If that is Salamence, its own network is taught and tested, and a fail counts against Salamence.
- **Faults the builder's fresh readers found before the run:** the teaching data left out positions where a fainted Pokemon is replaced, and the test never used the judge at preview. Both fixed.
- **Approved:** 1,800 games instead of 1,200 (seeds 761-772, one look, lower end above 50%). Checked: a useless judge passes 2 or 3 times in 100, a true gain of 2 points about 40 to 50 times.
- **Approved:** the two versions play each other directly, 600 games, a draw goes to J0.
- **Approved with limits:** the teaching must cut the judge's error by 0.7 points, with one free repair. The mark is read on positions not used to pick the learning rate; cause named first, at most 3 hours, never after a game score.
- **Refused:** the same number of search steps on both sides. The taught version asks two networks (seen in `metagross.patch`, `Search::values`), which costs time in a real game. Each side gets the steps it makes in 1 s.
- **Corrected:** "one second is full depth" is not shown (50.9 ± 4.2, 340 games of an early Salamence). A pass must still hold in real Showdown at 2 s.
- **Builder's odds of a pass:** 1 in 5.
- **A fail, or a second missed teaching mark,** is the second failed lever in a row: stop and write the ceiling.

## 2026-12-26 17:08: base match done, the base is Salamence v1.4 (commit 7769e2ffd)
- **Open sheets:** Salamence v1.4 305-295 against Metagross v0.2, 50.8% ± 3.8 over 300 pairs.
- **Both halves:** 623-577, 51.9% ± 2.7 over 1,200 games. Recomputed from the raw games: whole pairs, sides and teams swapped, right settings, no faults, closed half unchanged. **Salamence is not shown to be the stronger one.**
- **Decision by the rule written beforehand:** Metagross only if ahead with the lower end above 50%. It isn't ahead, so the base is Salamence v1.4.
- **Restart at 15:54 in the open half:** the two unfinished games were played anew, according to the builder; the files show 300 whole pairs, none missing or doubled.
- **Preview:** longest 8,455 ms, over the brief's 8 s. Any candidate uses the 6.8 s budget.
- **What it means for bar 1:** the two best engines are about level, so a candidate must beat both by a margin that nothing so far has shown.
- **Now running:** lever 2 in Salamence: data and teaching, then the 0.7-point mark, then the choice, then 1,800 games.

## 2026-12-26 18:08: lever 2, the teaching worked; games now by the clock (commit 1ff001f1d)
- **Teaching mark, 0.7 points:** met by both versions on 9,099 fresh positions. Salamence's own judge is off by 10.45 points; J0 by 1.70 less [1.46, 1.94], J0.5 by 1.29 less [1.15, 1.42]. Checked against the raw logs, not recomputed. No repair used. **It says nothing about winning games.**
- **My ruling on steps had the wrong form:** one second is about 1,350 steps on the first turns and 36,000 with two or three Pokemon left (medians recomputed from the raw file). A fixed number fits neither.
- **Approved instead:** one second on the clock for every move, both sides. The second network then pays for its own time: about 2% fewer steps early, 3 to 12% later. Games can't be repeated move for move.
- **The builder started the choice match on the clock before my answer,** said so, and kept the score closed. Both sides cost the same there, so I let those games count.
- **Running:** J0 against J0.5, 600 games, until about 19:05. Then the kill test, 1,800 games, about 3 hours, one look, lower end above 50%.

## 2026-12-26 19:03: lever 2, J0.5 goes into the kill test (commit 4d0ed84af)
- **J0 against J0.5:** 49.2% ± 3.6 over 600 games, 295-305. Recomputed from the raw pairs. Not shown to differ, and it says nothing about either against Salamence.
- **A gap in the rule:** "a draw goes to J0" never said what a draw is. The builder read it as an equal score and told me. I agree: calling 295-305 a draw afterwards would change the rule after the score.
- **Set now, before any kill-test score:** if J0.5 fails, lever 2 has failed. J0 gets no second try.
- **Running since 19:00:** J0.5 against Salamence as it is, 1,800 games, seeds 761-772, one second a move, one look, about 21:50.

## 2026-12-26 21:53: lever 2 FAILED; two in a row, the builder stops (commit 4705a9dd9)
- **J0.5 against Salamence as it is:** 919-881, 51.06% ± 2.01 [49.04, 53.07] over 1,800 games, seeds 761-772, one second a move. Recomputed from the raw pairs: 900 pairs, none missing or doubled, same settings on both sides but for the judge, clocks equal (1,003.2 against 1,003.3 ms a turn).
- **Rule written beforehand:** lower end above 50%. It isn't, so **lever 2 is dropped.**
- **Not shown is not "no effect":** the true gain lies between about -1 and +3 points.
- **Failed levers in a row: 2 of 2.** By the owner's brief the builder stops building and testing. No second try for J0.
- **Next:** the builder finishes `CEILING.md`; I check it and bring it to the owner with better uses for the hours.

## 2026-12-26 21:54: the owner wants the work to go on
- **The owner, in this session, after hearing that lever 2 failed:** "you need to keep cooking. tell me as soon as the ceiling report is ready. do not give up on this engine"
- **My reading:** the stop after two failures has served its purpose; testing goes on with a third lever. It approves no spending, machines, sessions, ladder play, pull request, merge, final test or change of goals. Quoted to the builder word for word, with my reading marked as mine.
- **Order given:** the ceiling report first, not softened; at the same time choose lever 3 for Salamence v1.4, with its rule sent to me before the first game. Tests at one second a move from the start. J0.5 stays dropped.

## 2026-12-26 22:06: the ceiling report checked (commit e51b3d3b2); lever 3 sent back
- **The builder's judgement:** a new bot of this kind on one machine would score 50 to 52% against Salamence v1.4. Bar 1 needs about 4 points more than both Salamence and Metagross. Marked as a judgement in the report.
- **Checked against the sources:** v1.4 against Dragonite v1.9 62.8% closed, 59.5% open; against Tyranitar v1.10 60.0% and 54.9%; gain on v1.2 +5.7 ± 2.0 closed, +0.9 ± 1.9 open (on 15 teams); Salamence's new network 52.4 ± 1.2 (short thinking); Team A Fake Out's retuning +0.52 ± 0.89 (ENGINE.md, line 1824; my open question is answered); chances to pass at 2, 3 and 4 points 5%, 45%, 88%; 1 point takes about 17,300 games.
- **Correction taken in:** v1.4 is better than v1.2 with closed sheets against the newest two. The plan had said this wasn't shown.
- **Lever 3 as proposed, one network taught by several: not approved yet.** The report left out older evidence against it: Metagross tried averaging twice, Dragonite once (48.8 ± 4.9), Salamence found little, and the builder had taken it off its own list. Lever 2 cut the judge's error by 1.28 points and that was worth 51.1 ± 2.0 in games.
- **Asked for:** that evidence in the log and report, a first mark in numbers (at least twice lever 2's cut, or data showing why less is enough), a comparison with Salamence's running work on v1.5, and the runners-up.
- **To watch:** if Salamence v1.5 passes its own test, it becomes the base and an opponent in the final test.

## 2026-12-26 22:14: lever 3's first check approved with one more condition (commit 027501ed9)
- **The builder corrected itself before my message reached it:** averaging failed three times on record within one engine family; its odds for lever 3 go from 1 in 5 to 1 in 10. The report says so now. Averaging Salamence's with Metagross's network has not been tried.
- **The check, no matches:** 3,000 positions, eight games each to the end by searching engines (half Salamence, half Metagross, 100 steps). Go on only if an average has a quarter less squared error than Salamence's network, clear of zero, and at least twice what lever 2's judge gains here. Rule pushed 22:13, before any number.
- **Added by me:** half of the truth is played by Metagross, which can favour an average with its network in it. The same average must also be better on Salamence's own games alone, clear of zero.
- **Also:** better judges are closed as a whole only if the upper end of today's error is under 4 points.
- **Builder's guess:** 2 in 3 that this closes lever 3. It would not count as a failed lever, as no match is played.
- **Next:** result about 23:45.

## 2026-12-26 22:34: lever 3's check on track, a second check queued (commit 18e8a0054)
- **My conditions are in the builder's log and its script,** written before any number was looked at. I read `lab/truth.py`: it takes the games' own luck out correctly and gives Salamence's and Metagross's games apart.
- **Later than planned:** 649 of 3,000 positions at 22:35; result near midnight.
- **Second check, rule first (22:26):** how much win chance a one-second search gives away when it is split over six guesses at the hidden Pokemon. 0.3 points a turn or less in both halves closes "a better search"; 0.5 or more in either makes it the next candidate. No matches. Runs after the first.
- **Nothing sent:** on track.

## 2026-12-26 23:50: lever 3 closed by its check, no match played (builder's commit 08a7c56f8)
- **Question:** does an average of several networks judge positions enough better than Salamence's own (r8) to be worth teaching to one network?
- **Rule, written before:** a quarter less squared error than r8, and at least twice what lever 2's judge gains, on all games and on Salamence's games alone.
- **Happened:** r8 with Metagross's network -16% [-20, -11]; with lever 2's judge added -18% [-22, -14]. On Salamence's games alone -14% and -16%. Lever 2's judge alone -11%. I reran the builder's script on the raw file (3,000 positions, 24,000 games) and got the same numbers.
- **Decision: closed.** Better, but not enough. No match was played, so it isn't a third failed lever.
- **The surprise holds:** r8 is typically 14.8 points [14.0, 15.6] off on how strong games end. The part shared by both engines' games is 14.0 [13.1, 15.0] by my own script. Better judges are not closed.
- **Claim corrected:** "misses about half of what decides an opening" is too strong. r8 explains 64% of the differences between openings and misses 36%; over all positions it explains 84%.
- **What it does not show:** that the 14.8 can be learned. r8 was already taught by searched games. Salamence's 300,000 new ones took 0.0045 to 0.005 off its loss, and its wide network 0.007 to 0.010. On our positions lever 2's judge takes off 0.0054 and the three together 0.0093 (my script). Different positions, so only a rough comparison.
- **Asked of the builder:** score Salamence's newer networks on the same positions if they can be had; for the preview check, choose with one set of games and score with another; a good result of the one-second check must repeat on new positions before any match.
- **Next:** one second against four, about 01:05. Then what a search repairs, and the preview.

## 2026-12-26 23:51: Salamence's newer networks can be measured
- **Salamence's session put a64, b64 and a128 on its branch** (commit 5f23bf2da), for measuring only. It wants to be asked before any goes into another engine.
- **Asked of the builder:** score them on the same 3,000 positions, with its expectation written first. If none cuts r8's squared error by more than about 20%, the known ways of teaching don't reach most of the 14.8 points. At 25% or more, judging is open again. It reopens no rule for lever 3.
- **Caution:** they were taught on games with ladder teams and our own 22, so overlap with our positions must be stated.
- **Integrator** asked whether Hank had the report due after two failed levers. Yes: the ceiling report, and he had written "you need to keep cooking".

## 2026-12-27 00:03: rules for the next checks (builder's commit 722d065dc)
- **Order:** one second against four (running, about 01:10); Salamence's new networks on the 3,000 positions; 900 positions again with stronger play (400 steps); drawn moves (C); preview.
- **Preview check approved.** Candidate way: three networks averaged for the team preview only, inside 6.8 s. 400 new pairings, seed 25. Pass: 1.0 point or more, 95% interval clear of zero, above nothing in each engine's games. Dropped if the upper end is under 1.0. I read the program: no plan is scored by the games that chose it. Builder's odds: 1 in 4.
- **Added by me:** the interval must allow for teams coming back (100 sixes, 400 pairings). A pass earns a repeat and then a place in a bundle of small gains, because no Showdown match we can afford sees 1 point. It isn't a candidate.
- **Drawn moves (C):** was r8 taught by the wrong kind of games? I found a hole: looser play pulls results toward 50%, so the error shrinks by itself. The unexplained share must fall by a third too.
- **Stop sign:** if stronger play confirms under 60% of r8's squared error, the 14.8 is withdrawn as a guide and the last two checks wait.
- **Builder's expectation for the new networks:** a64 -9%, b64 -12%, a128 -16%; written before any number.

## 2026-12-27 00:07: additions checked (builder's commit 6059808b0)
- **All my additions are in the log and the program,** written before the tests started. I read the changes to leads.rs and leads.py.
- **My question found a real gap:** v1.4 leans on its ladder model at preview, and the test program did not. It does now.
- **Way 4 added by the builder, accepted:** today's preview without the ladder model, same rule as way 1, about 20 minutes. It speaks only about opponents like v1.4 itself, which the builder says in its log.
- **Teams:** Salamence's session says none of our 100 development sixes was in its training pools; 59 share five or more species with one.

## 2026-12-27 00:27: queued tests repaired before they ran (builder's commit d3d4c61e9)
- **Fresh reviewers inside the builder's session found real faults,** no result seen yet. I read the new rules and agreed.
- **Stronger-play check:** its games would have reused the dice of the first ones and looked too well confirmed. Fixed; the 60% stop stays.
- **Drawn moves (C):** now Salamence's games only, all 3,000 positions, two columns: drawn moves at 100 steps, and play about as quick and random as in r8's own training. Error and unexplained share must both fall by a third. Builder expects neither to pass.
- **Preview:** 600 pairings, half against Metagross's own preview. A pass needs a gain against both opponents. The perfect-knowledge part is out: it could hardly ever have said "closed". About 6 hours; a true 1-point gain passes about half of the time.
- **My conditions:** a pass in C stops the queue, because its next step goes before a 6-hour test of 1 point. "Not shown" at preview means the back of the queue, no second long run without a new reason.

## 2026-12-27 01:16: "a better or faster search" closed, no match played (builder's commit a048aa7b3)
- **Question:** how much win chance does one second a move give away against four?
- **Rule, written before:** closed if the upper end is under 0.25 points a turn with open and with closed sheets.
- **Happened:** open 0.09 ± 0.08 (320 positions), closed 0.02 ± 0.07 (207). I reran the script on the raw files: same numbers.
- **Decision: closed.** Four times the thinking would be worth about 0.35 points a game (open) and 0.2 (closed). The tidier dice gain nothing that shows. A quarter of a second is clearly worse: 0.33 ± 0.16 and 0.33 ± 0.19 a turn.
- **Limits:** all searches share network, menus and depth. And the loss is counted against near-perfect play by the other side, where near-equal moves cost little; it doesn't show what more time wins from weaker players.
- **Belief now:** at one second the clock isn't what holds v1.4 back. What is left is judging, preview and knowing the opponent.
- **Passed on:** Salamence's wide network lost at half a second a move; at the full 2 s its cost should hurt less. Salamence's decision.
- **Running since 01:14:** new networks on the 3,000 positions, then 900 positions with stronger play, C, preview.

## 2026-12-27 01:39: Salamence's newer networks scored: not decided (builder's commit df47972a3)
- **Question:** do more training games or a wider network move the 14.8 points of judging error?
- **Rule, written before:** about 20% less squared error or under: known ways don't reach most of it. 25% or more: judging is open again.
- **Happened (against r8):** a64 -9% [-12, -6], b64 -13% [-17, -9], a128 (wider, twice as slow) -22% [-27, -17]. Rerun by me: same output. On the error both engines' games share I get -10%, -15% and -25% [-30, -19].
- **Decision:** not decided, by the rule. Width helps more than games do. On teams far from the training teams a128 keeps -19% [-32, -6].
- **The search repairs half of the error by itself:** -53% [-59, -48] at one second. The builder expected a third. About 10 points remain.
- **Next measurement, approved:** does a better network still help once the search has done its part? The same positions, one second, r8 against b64 and a128. At least 11% less error: worth pursuing. Under 7% or not clear of zero: judging alone is argued against. After C, about 50 minutes.
- **Asked first:** what would Garchomp add that Salamence v1.5 won't have? Without an answer it is Salamence's road, not ours.

## 2026-12-27 01:40: what Garchomp would add on judging: nothing v1.5 won't have (builder's commit 6aa452200)
- **Builder's answer, written before the number:** cheaper width only buys time, which is worth little; averaging adds 4% at most; a far wider network is Salamence's to build.
- **Decision, fixed beforehand:** if a better judge survives the search and C doesn't pass, we wait for Salamence v1.5. It isn't a Garchomp lever.
- **Preview check:** will use Salamence's newest wide network if it is ready by 05:15 UTC, otherwise a128. Rules unchanged.
- **Asked of the builder:** prepare "reading the opponent" on paper meanwhile: what the record says, the reachable gain, which bar it serves, the likeliest failure and its cheapest check.

## 2026-12-27 02:09: reading the opponent can't reach bar 1 (builder's commit a563969e7)
- **Question:** what could better reading of the opponent gain, and for which bar?
- **Answer:** 0 to 1 point a game against engines at full time. Best evidence: Salamence with networks fitted to each opponent won 736 against 738 of the same 1,200 games, -0.2 ± 3.4. Builder's odds that reading alone passes bar 1: 1 in 200. It can serve bar 3 (20% if built, 5% if not).
- **Two corrections by the builder to its own record:** Metagross's memory gain (+7.7, +10.2) came from fast games; at full time it is +1.1 [-4.4, +6.7], not shown. And "prediction pays only when right half the time" is not shown either.
- **Decision:** an add-on for bar 3, not a lever for strength. Not checked by me beyond reading the paper.
- **Check 1 approved** (sets of three: does the loser of a game change its leads, and is that worth points?). It runs beside C on one core. The effect was found among about 40 cuts of the same matches, so a pass is only a lead. Each match is judged without its own data.
- **Check 2 approved in outline** (players with one fixed habit). The habits come to me first, with two controls.
- **Said plainly by the builder:** if preview ends "not shown", it knows no direction that reaches bar 1 with this kind of engine on one machine.
- **Asked for:** half a page on using this machine for the road that did move the judge, wider networks and more games, together with Salamence's project. Joining projects or adding machines is Hank's decision.
- **Restart:** my container restarted about 01:54; the builder's did not, nothing lost.

## 2026-12-27 02:16: rules of both opponent-reading checks written before they run (builder's commit 8c5f69c5f)
- **Sets of three:** all my additions are in. Two controls added by the builder: the choice when told the real plan (ceiling), and one that expects the wrong thing (must not gain). Builder expects 0.3 points a game: closed or put aside.
- **Fixed habits:** eight habits and two controls listed. First our engine without the habit reader, numbers to me, then with it. Dropped if not clear of zero or under 2 points. Accepted as sent; builder expects a drop.
- **Not checked by me yet:** the scripts.

## 2026-12-27 02:21: the judging error is real under stronger play (builder's commit 1d377ef51)
- **Question:** is the 14.8 points only an effect of our quick 100-step reference games?
- **Rule, written before:** if games at 400 steps confirm under 60% of r8's squared error, the number is withdrawn and the queue stops.
- **Happened:** 95% confirmed [79, 113] on 900 positions. The builder's script gives me the same output, and my own calculation the same 95% [79, 113].
- **Also holds there:** the wide network a128 -18% [-31, -5], r8's one-second search -49% [-72, -31]. a64 (-1%) and b64 (-6%) can't be told from zero on so few positions.
- **Decision:** the queue goes on. C is running, due about 03:45. Then "does a better judge survive the search", about 04:35.
- **Limit:** 400 steps are about a third of a second. It says nothing about winning more games.

## 2026-12-27 03:27: learning from results, a road closed too early; odds that need explaining
- Read: the builder's events up to 02:40 UTC and commit b73f55367 (evidence file corrected). No new result yet; the drawn-moves check is due about 03:45, the best-of-three check is overdue.
- Question: the builder now says bar 1 is about 1 in 6 if v1.4 is the frozen opponent; the ceiling report said far below 1 in 1,000. My own sum: a true gain of 2 points passes all eight matches 5 to 21% of the time, 3 points 45 to 67%, 4 points about 90%. The arithmetic holds; the assumed gain is nearly all Salamence's own progress, measured at few steps. Asked for the gain, its interval and its source. Which version counts is the owner's decision.
- Question: is learning from results alone really out of reach on this machine? The builder's log: 480,000 games in 60 minutes and 360,000 in 26 minutes, each on one core. On four cores that is about 46 to 80 million games a day with a small network (my arithmetic, not tested). The tests that closed this road had under half a million games and no league. So it is untested at size, not refuted. Evidence against it: three networks trained this way lost their gain inside the search (48.7, 46.8, 47.3).
- Checked: the forum thread on the hobby bot was read in full by a helper. The figures are there (8.7M weights, about 330M games, 48.3 hours on one card, 1857 and first place on another regulation's ladder), all the author's own claims. Best of one, ten teams, one reported hole, nothing public.
- Decision: queue unchanged. The builder is to propose a free test with a rule written first, and may not train before I have read it. No money is asked for.

## 2026-12-27 03:37: drawn moves (C) dropped by its rule
- Question: did Salamence's judge learn from the wrong kind of games? Rule written before: squared error and unexplained share both a third lower or better, each clear of zero.
- Answer (commit 889c902d0, 3,000 positions): squared error -25% [-40, -8] with drawn moves and -23% [-38, -6] with moves as in self-play; unexplained share -21% [-35, -6] and -16% [-31, 0]. Neither passes. The builder had expected -15% and -30%.
- Checked: reran its script from the raw files, same output; my own calculation gives -25% [-40, -8], -23% [-38, -4], and unexplained -21% [-35, -6], -16% [-30, +1].
- The other three networks drop about as much (20 to 32%), so loose games may simply be easier to judge.
- Corrected: "at most a quarter" is the best estimate, not a ceiling; the interval reaches 40%.
- Decision: DROP. No match was played, so not counted as a failed lever. The one-second test runs since 03:36. The builder also checked my speed point: about 130 games a second a core including learning, about 46 million a day on four cores if it scales; it corrected its evidence file. It found that networks taught this way start 1 to 3 points down inside the search, so the test needs a second match against the starting network. Rule due before 05:15.

## 2026-12-27 03:48: rule for the free test of learning from results (commit b5e7cb4e7), accepted with changes
- Proposed: a 40-minute gate on networks already here (2,000 games for each half of the 480,000-game twin inside the search, and its squared error); then, only with my OK, 1 and 8 million games from Metagross's network, 4,000 games each for 8M against 1M and 8M against the start.
- The builder's odds, its judgement: preview check about 1 in 4 to pass, worth about a point; training run about 1 in 20 to say "goes on".
- Checked: its pooled 47.2 is the mean of 48.7, 46.0, 46.8 and 47.3, but that is three networks in four tests, not four networks. My simulation of the run's rule: true gain nothing, closed 83% and goes on under 1%; one point in both matches, 14% and 10%; two points, goes on 72%.
- Changes asked: a stop at the gate only moves the run back, since 0.48 million games can't speak for 50 million; "closed" means no money on this evidence, not that the road is closed; equal pay per doubling is an assumption, not generous; explain, if cheap, how much the never-taught slots cost.
- Decision: gate in the gap after the one-second test, preview check by 05:15, no training run without my OK.

## 2026-12-27 04:20: a better judge survives a one-second search (A3): PASSED, not a Garchomp lever
- Question: does the wide network's better judgment last once every bot has searched for a second? Rule written before: 11% less squared error than today's network or better, clear of zero, is worth pursuing; under 7% or zero inside argues against.
- Answer (commit 5e83b560a, 3,000 positions, same second for all): a128 -16% [-23, -9], b64 -11% [-17, -6]. Today's search is 10.1 points off, a128 9.3, b64 9.5. The builder had expected 10%.
- Checked: reran its script from the raw files, same output; my own calculation gives -15.8% [-22.6, -8.7] and -11.2% [-17.0, -5.5], and on the error both players' games share -20% [-30, -11] and -14% [-22, -7].
- Not shown: that width beats newer games (a128 against b64 -5% [-12, +3]); any gain for a128 from turn 5 on (-8% [-21, +8]); more wins of any kind.
- Decision, as fixed beforehand: the drawn-moves check failed, so this means "wait for Salamence v1.5". Its session gets the result for its choice of battle network. The queue goes on: gate, then the preview check by 05:15. The owner had asked to know at once; told him.

## 2026-12-27 04:45: sets of three (check 1) passes as a lead; the gate meets its stop condition
- Question: our engines keep their leads after a win about nine times in ten. Is knowing it worth points at the next preview? Rule before: 2.5 or more a preview after their win, lower end above 1, both judges.
- Answer (commit 3725bba6d, 10,800 recorded previews): +3.48 ± 0.69 and +3.20 ± 0.75. The simple rule "same plan after a win, other leads after a loss" gets +3.36 and +3.12, about 1.1 and 1.0 points a game over a set. The builder had expected 0.3 a game.
- Checked: same output from the raw file; my own calculation +3.48 [2.7, 4.3] and +3.20 [2.3, 4.2]; simple rule +3.36 [2.5, 4.3] and +3.12 [2.1, 4.1].
- Weak points I found: (1) the control, which should lose, gains in game 3 with both judges (+0.98 [0.3, 1.7], +1.06 [0.1, 1.9]); (2) the new rules also trust the forecast more, so trust and knowledge are mixed; (3) half of the searches were sent to the plans they really brought, which play can't know. All three can flatter the gain.
- It is a habit of our own older engines; nobody has shown it in people. Estimated win chances, not games won.
- Decision: a LEAD for best of three and returning opponents, not for beating the four engines. Next, rule first: do people do it (public best-of-three replays, counting only)? Only then new sets.
- Gate for learning from results: the twin's judge after 480,000 games is no better than after 80,000 (+2% [-2, +6], reproduced) and 23% worse than the network it came from. Stop condition met; the training run goes to the back of the queue, not out. Matches of the two halves still to come.

## 2026-12-27 04:56: gate says stop; the choice of road goes to the owner
- Gate for learning from results (commit dce8004c5), 2,000 games each: the twin's moves with the parent's win chance 47.1 ± 1.8, the parent's moves with the twin's win chance 49.5 ± 1.8, first guesses read from the own seat 47.6 ± 1.9. Recomputed from the raw files, same. Both stop conditions met. The training run goes behind everything with better odds; not ended.
- By-product: a judge with 23% more squared error lost only 0.5 ± 1.8 points. So the wide network's 16% should not be read as many points.
- Half page (commit f0e30603e): the builder found nothing this machine does better alone than on Salamence's road; there it adds about 0.3 points (0 to 1.5). It would test for Salamence. Checked: Salamence's c64 beat b64 with 51.8 ± 1.3 at quick thinking, as quoted. My simulation of all eight matches with a gain of 2 (0 to 4.5): 20 to 33%, the builder says 1 in 5. That holds only against v1.4 frozen, and it would be Salamence's progress. The prices are estimates without a trial.
- Decision: the road is the owner's choice. Until he writes it, nothing of the four roads starts. After the preview check: own small checks (habits, people in sets of three, c128 against c64 at one second).

## 2026-12-27 05:02: habits step 1; rule for "do people keep what won" accepted with changes; preview check running
- Preview check runs since 04:59:55 with c128, result about 11:00.
- Habits, step 1 (commit d052e0f06, reproduced): without a reader the engine already wins 94.6% ± 0.9 against the eight habit players, 93.5 ± 1.9 against the one without a habit. Room at most 5.4 points. Step 2 approved with 900 games a habit and 1,800 a control, same rule, decided before anyone saw it.
- Do people keep their plan after a win? Rule written before counting. Holds only if the plan is kept clearly more often than v1.4 expects and that is worth a point or more a preview. The builder gives it 15%. Changes: 4,000 public replays instead of 7,500 and 1,000 instead of 2,467 of ours; no second helping; a pass only means testing on real people's previews, since the points per kept plan come from a test with three flaws that flatter it. Fetching may run beside the preview check.
- Salamence plays c128 against c64 itself (about 1,400 games at one second, about ± 2.6). So the first job I named to the owner for the shared road shrinks; told him.

## 2026-12-27 05:10: proposal "how far is our move from the best one", accepted as a question, not as designed
- Question: judges have been measured against how games end, the moves chosen never. On 600 turns play the best five moves out many times; how much better is the best one, and can anything known at the time tell? 6 to 7 hours, no money (commit 1e7cc62ba). Could explain why better judges win so little.
- Checked by simulation: choosing on one half of 64 games and reading the other half gives far too little: with a real room of 1.97 points a turn it says -0.11 ± 0.70. The rule "upper end under 0.5 closes the road" could close an open road. Taking the best of five at face value gives 4.9, far too much.
- Also: the rule for free mixing can't pass at ± 1.2 and picks among many kinds of turn; half of the replies came from v1.4, which may be a frozen opponent, so fitting on them would break the brief; a fixed mix of replies shows room even for a perfect player.
- Decision: next long run after the preview check, the habits and the count of people's repeats, but only with a method that returns the right answer on made-up turns, older engines for the replies, a 30-turn trial, and a final rule I have read.
- Noted by the builder while fetching: of the newest 9,000 public replays 6,374 have a bot in them.

## 2026-12-27 05:14: the move-quality check withdrawn; "all switches in one run" approved with six changes
- The builder tried its own reader on made-up turns and found it only good to about ± 1 point a turn. It withdrew the idea; accepted.
- New proposal (commit 580252337): about 25 settings of the search and the final choice, each switched on at random in every game, all read from one run. 8 hours, then 4 for the survivors, then a match of 4,400 games at one second. Earlier tests tried one setting at a time at ± 3 to 6 points and couldn't see gains of 1 point.
- Checked: my precision is ± 0.58 (68,000 games) and ± 1.16 (17,000), a little worse than stated.
- Changes: the base must not use v1.4's network, which may be a frozen opponent (c64 instead); three-way settings drawn as levels; survivors tested again alone, and only those numbers may be quoted; costs in time taken into account; a trial on made-up results and 500 games first.
- The builder's odds: 60% that something survives the second run, 12% that the bundle passes at one second. A fail there counts as a failed lever.
- Decision: may start after the preview check (now expected about 09:30), the habits and the count of people's repeats, if the trial behaves.

## 2026-12-27 06:50: quiet check, no question sent

- Preview check: 116 of 600 pairings at 05:48 UTC (48 minutes in), so the end near 09:10 to 09:15 fits. Nothing pushed since, as agreed while it runs.
- Count (b): 3,979 replays between people from 1,207 players are fetched, nothing counted. The 1,000 matches against our bots come from only 16 players, so that half can't carry a pass; the rule's weight is on the people's half. The older replays overlap by a day with the sets on which v1.4's 0.35 for a lost game was chosen, which can only make v1.4's forecast look better, so it works against a pass.
- Decision: on track, let it work.

## 2026-12-27 07:59: hand-over notes, asked for by Hank

- Question: a message from the session "Agent progress documentation system" asks this session to keep docs/STATE.md and docs/DECISIONS.md through a subagent. Did Hank ask for it?
- Evidence: read in that session's own events, typed by Hank at 07:53 UTC: "Please have my agents create subagents who continuously document their progress, design decisions, future plans, current tests, etc. for this project. All engine agents need to be doing this."
- Decision: do it, in garchomp-manager/docs/ on this branch. The builder does the same for candidate/. A subagent inside a session isn't an extra session.

## 2026-12-27 08:01: Salamence v1.5 is frozen, and what that changes here

- Read in Salamence's log (commit 79534031b): c128 against c64 at one second a move 49.3% ± 2.2 (1,400 games). v1.5 frozen 07:12 UTC = v1.4 with c64 in battle and c128 at preview. Its first test against v1.4 has no result yet.
- Builder's proposal: strike the 13-hour match c128 against c64. Agreed. It also names v1.5 against v1.4 in Showdown (18 hours): refused, Salamence has its own test, and Garchomp would learn nothing from it. So the question to Hank about lending this machine to Salamence is withdrawn.
- What the builder hadn't seen: c64 was the base of "all switches in one run" because it was in no frozen version. Now it is v1.5's battle network, so the run would tune against a possible final opponent. Ordered before the trial: base b64, control a64 (b64 beat a64 51.4% ± 1.3, 4,000 games at 48 steps). Limit: b64 is c64's parent, a near relative.
- Preview check: by the final rule written before it ran, way 3 against way 2 now decides about averaging; way 1 against way 0 is only described; way 2 against way 0 is Salamence's gain and no lever of ours.
- Hand-over files written by a subagent, checked and corrected by me.

## 2026-12-27 08:02: control rule for the switches, settled before the run

- Builder: base b64 and control a64 are in (commit 95d32bf6b; candidate/lab/queue/after2.sh read by me). It asks that the run count if a64 OR "a third fewer steps" is clearly below zero in the first half, because a64 is a weaker control.
- Check: with a64 (lost by 1.4 ± 1.3) and an interval of ± 0.58, 13% of sound runs would be thrown away; with b64 it was 5%. Confirmed. With either control a blind tool passes 4.9% of the time instead of 2.5%.
- Decision: accepted, no number seen yet. Added: neither control clearly above zero in either half; if "a third fewer steps" isn't clear itself, slower switches are corrected with the dear end of its interval and faster ones get no credit; the rate comes from the half it is applied to; both controls are always reported.
- Hank asked how good Garchomp will be. Answer: about Salamence's level, 50 to 52% against v1.4, no candidate yet, the brief's bars very unlikely on this machine.

## 2026-12-27 08:05: Hank sets a date and allows a swarm

- Hank, in this session, 08:03 to 08:05 UTC: "keep cooking. even if it can't meet our benchmarks, i want this bot to come out and be better than salamence. even if it requires iteration. let's cook"; "swarm it if necessary"; "only change the aim if you think it will result in a better bot. i want the best by the second week of january. i don't care if it needs a first version now or in two weeks"
- Decision on the aim: unchanged. A lower aim would only bring an early release, which Hank doesn't need. The six bars stay, and the final test still needs Hank's yes before a final candidate exists. Being better than the newest Salamence is the least the bot must show.
- Date: Jan 8 to 14. Plan: final candidate frozen about Jan 8, final tests Jan 8 to 11, the rest reserve.
- Helper sessions are now allowed where needed; at most eight for now, none before the builder's page is checked. Not covered: money, rented hardware, more ladder play, pull requests, merging to main, the name.
- Internal versions may be built and compared from now on. Two failed levers in a row no longer stop the work; they're still logged as failed.
- Why the odds may change: the ceiling report assumed four cores. Eight helpers are up to about 30 million quick-search games a day (estimate from 45 games a second in Salamence's log), and searched self-play gained three times running (+2.4, +1.4, +1.8, each ± 1.2 to 1.3, 48 steps). Whether that carries to full time isn't known.
- Asked of the builder: one page with the plan, first kill point, calendar and new odds. A first version of the message failed to send; the second replaces it.

## 2026-12-27 08:42: the swarm plan checked (builder's commit 19b6e5489, candidate/docs/SWARM.md)

- Plan: helpers train where they play and average their weights every 500 steps (6 million games weigh 160 GB and can't travel). Two helpers test that first, about 4 hours. Networks 64 and 128 wide. First kill point about Dec 29. Builder's odds: 50% shown better than Salamence v1.5 by Jan 8, 20% for bar 1 against v1.5, all six bars far under 1%.
- Approved: the two-helper test; switches confirmed on our own network; at most two strength tests (the second at 99%).
- Changed: (1) loss margin 0.001 was as large as a whole round's gain (b64 beat a64 by 0.0011 to 0.0019), so training apart must keep 75% of the gain, lower end above 50%; (2) 16,000 quick games, not 4,000; (3) as many weight exchanges in the test as in the real run; (4) disk, speed and usage measured.
- Asked: three generations of 2 million games instead of 6 million by one network, because every gain on record came from a new player. Kill point: 8,000 games pick, 16,000 on new seeds decide. A true +1.3 then passes about 97% of the time, against 66% if two 8,000-game matches must both be clear.
- Hole: Salamence expects our networks back. Then it rises with us. The newest Salamence stays the opponent; the builder asks it to wait until after our strength test (Jan 7 at the latest).
- Usage: seven reading agents hit the account's 5-hour limit; the builder stood still from about 08:10 to 08:40. At most one or two at a time from now on.
- Six more helpers only after the two-helper result has been checked. The updated final test is due from the builder by Dec 30 and goes to Hank.
- Salamence v1.5 beat v1.4 in the simulator, 53.4% ± 1.5 (3,600 games, its log); its Showdown match started at 08:05.

## 2026-12-27 08:43: faults in the switches' tools, found before any run (builder's commit 8925d09ec)

- Read the diff. Five faults fixed: the second run could not have been corrected for time; one switch did almost nothing; the base was described wrongly (no model of ladder players in it); intervals now computed one way; cut-off lines ignored. No threshold changed.
- Decision: accepted. Added: both empty switches also in the second run, with the 99% rule; the control network isn't needed there.

## 2026-12-27 09:09: preview check, averaging DROPPED, no ladder model NOT SHOWN (builder's commit facb8321a)

- Recomputed from the raw file (600 pairings, 1,390 plans played, 24 games each) with my own program. Points a game:
  - averaging on top of c128 against c128 alone: -0.40 ± 0.92 (v1.4's games +0.26, Metagross's -1.06). Upper end +0.52, under 1.0: dropped.
  - preview without the ladder model: +0.56 ± 1.09 (+0.37 / +0.74): not shown, back of the queue.
  - only described: averaging on v1.4's network +0.46 ± 0.97. Salamence's own gain: c128 against v1.4's network +1.07 ± 1.04.
- Intervals: redrawing the teams of both sides, less the pairings' share counted twice, gives ± 0.91 for the first. The builder's hold.
- Limits: open sheets, 100 steps, 100 development teams.
- Decision: averaging leaves the bundle. A small idea dropped, not the main lever.
- Two-helper test: rule in the builder's log (08:45 UTC) accepted as written. Start network a64, games by c64, share of the gain at least 75% with the lower end above 50%, 6 weight exchanges (about 10 in the real run, each part there with six times the games), 16,000 quick games. Hank told the builder directly to start the two helpers when ready.

## 2026-12-27 09:17: two helpers started

- 09:17 UTC, branches claude/garchomp-helper-1 (trains together) and claude/garchomp-helper-2 (trains apart), test.sh at commit 03eace5c4. The builder ran it in miniature first and fixed four faults. Result expected between 13:15 and 14:15.
- To check when it ends: both pass the same-play test, checksums of the 35 game files agree, then the share and the match from the raw files.

## 2026-12-27 09:22: one helper machine swapped

- The first helper 1 had a processor without the matrix unit (AMX) and stopped at its own check; the builder closed it and opened a new one at 09:19 with the same job and branch. Neither helper has reported "same play" yet.
- Decision: the limit is eight sessions running at once. Swaps are allowed, one after another, at most 14 opened for the first eight; after that the builder asks.

## 2026-12-27 09:37: habit reader DROPPED; bar 3 has a fault; numbers of the big run (builder's commit 566003a18)

- Recomputed from the raw files (5,400 pairs, whole runs resampled): +0.92 ± 0.62 points over the eight habits (7,200 games an arm), 2 needed: dropped. Against the player without a habit +1.9 ± 0.85, changing halfway +0.7 ± 1.6. Eight less none -1.0 ± 1.05: it learns how a weak player plays, not a habit. One strength of the reader, one engine.
- Bar 3, habit half: the engine wins 95.0% there without any reader, so 5 points are left and 800 games a side can't show a likely gain. The builder's "no bot can pass it" goes too far: with 7,200 games this reader has a lower end above 0, without reading habits. Asked for a proposal to Hank: habits over a strong player, the gain larger than without a habit, enough games.
- Both helpers passed the same-play check; 57 GB free on each.
- Final test, fourth version: opponents now Tyranitar v1.11 and Metagross v0.3 (both released today), Salamence v1.5 if it passes. Builder's odds for bar 1: 15%. It says openly that our networks start from those inside v1.5. To Hank once v1.5's result is in, with the choice on bar 3.
- Fresh teams: 148 unused sixes since Dec 24; 250 to 450 expected by Jan 7.
- Big run: three lots of 2 million games, about 10 hours. Changed: the two sizes play each other (8,000 games at one second) to pick, not both against c64; then the winner plays c64 once, 16,000 games on new seeds, lower end above 50. Stops if a new player is clearly worse after a lot. Nothing starts before the two-helper result is checked.

## 2026-12-27 09:38: count (b), do people keep a plan that won: FAILS (builder's commit 600058fb2)

- 1,620 sets, 1,165 players. After a win the whole plan is kept 38.3% [32.3, 43.9] of the time; v1.4 expects 25.2%. Worth +0.99 [0.54, 1.45] points a preview by E and +0.60 / +0.43 [0.03, 0.81] by G; +1.0 was needed from all three. The last upper end is under 1.0, so a fail by the rule.
- Checked: the arithmetic from the totals. The counting itself can't be redone here, because the replays stay out of the repo.
- Decision: no new sets by engines. The builder's small idea (a share of 0.28 for "the same plan after a win", best of three only, about 0.3 points a game) goes on the list for the last build if its forecast gain holds on sets played after Dec 27 04:59 UTC with the share fixed now, if single games stay unchanged, and marked "not shown in games". One look, about Jan 3.

## 2026-12-27 09:43: how the helpers' networks are averaged, changed before any number

- Builder: a reader found that the carried-over step (momentum 0.9, the published value) can overshoot in runs as short as ours. Proposal: train once more with a momentum that fades to zero; use fading as the one repair and as the default for the big run.
- Checked with my own small model (quadratic directions, the formula of apart.py): overshoot in the worst direction +64% at 6 exchanges and +32% at 32, against +12% and +4% with fading. But the share of the one-place gain kept is 85% fixed against 83% fading at 6 exchanges, 98% against 86% at 32. A toy without noise: it decides nothing, but gives no reason to prefer fading unseen.
- Decision: the extra training with fading runs (about 45 minutes on the same games). It is the one repair if the fixed one doesn't work. For the big run the better held-out loss decides if the difference is clear; otherwise the fixed one. Quick games can only veto. The big run logs the held-out loss after every exchange and stops training if it gets worse three times running.
- The switches' trial ran without faults; the first run started 09:41, end about 17:45, one look.
- About ten faults in the big run's restart code are being repaired; I read that diff before it runs on eight machines.

## 2026-12-27 10:17: big-run scripts read (builder's commit a322cc45d)

- Read, not run: all of candidate/lab/big and candidate/lab/swarm. The builder lists 14 repaired faults and five breakdown trials with two tiny machines that end in the same networks. Not tried: eight machines, real sizes.
- Two things to repair before the start: (1) the first push of the big run would delete the two-helper test's results from the helper branches; they must be copied to the builder's branch first. (2) My rule "three times worse in a row stops the training" is too eager, because a restart lifts the learning rate and the loss may rise at first. Now: only in the second half of the schedule; before that only if the loss is more than 0.01 above the start.
- About 1.6 GB of pushes a run by my count: size of the repository to be noted before and after.
- Status 09:55: 8 of 35 shards done on each helper, 54 GB free.
- Hank asked for v1.0's Elo: about 1990 (1950 to 2035) on the project's table, against 1962 ± 25 for v1.4. A projection.

## 2026-12-27 10:29: repairs to the big-run scripts read, accepted

- Read the diff from a322cc45d: the new stop rule is right (three worse in a row only in the second half; more than 0.01 above the start at any time), the leader keeps its momentum to itself, texts corrected. The two-helper results are copied to candidate/results/phase1/swarm/ before any helper starts the big run.
- Traffic about 0.6 GB a run by the builder's count (my 1.6 GB assumed the networks twice as large). Repository 761 MB before the run.
- Left before the start: the two-helper result, the fading comparison, my check of both.

## 2026-12-27 10:47: Hank lets the six other helpers start when the test passes

- Hank, typed in the builder's session at 10:46 UTC (read there): "keep cooking, start the other six when the test passes".
- So the six start as soon as the two-helper test passes its rule, or its one repair by the same marks, without waiting for my check. This overturns "six more only after that result is checked".
- My check goes on beside it: the six first make games for about 1 h 35 that don't depend on the averaging. If the reading is wrong, I tell the builder before the first training starts. Raw files are copied to the builder's branch first.
- Limits unchanged: eight running at once, 14 opened at most.

## 2026-12-27 12:08: two-helper test between, not passed; rule for one separate test

- Result (builder's commit 10de15362): share of the gain kept by training apart 61% [46, 75]; asked at least 75% with the lower end above 50%. 16,000 quick games against training together: 49.70 ± 0.64, that condition met. Expected 60 to 95%.
- Checked: both checksum lists identical (35 shards), the share from the printed losses, both match files, logs, status. Not checked: the interval of the share, because the games lie only on the helpers.
- Decision by the rule: the one repair (fading momentum) runs since 12:07, end about 12:55, same marks. The six other helpers don't start.
- Builder asks, before the repair's number is known, for a separate test if it misses: 8 parts of 6,000 steps, since steps are cheap on real machines. Allowed once, with a harder rule: 24 exchanges, one variant; judged on 60,000 new held-out games; must keep at least 75% of the gain (lower end above 50%), have clearly lower loss than one machine training alone on its eighth, and beat that one in 32,000 quick games with the lower end above 50. Any miss drops training apart for good. If it passes, the big run takes over those steps and exchanges.
- The owner's yes to the six was for "the test". A pass of only the separate test needs a new yes; asked.
- Seen in Salamence's log (11:45): one illegal answer in v1.5's final match at 954 of 1,200 games, 585 won. By its rule "without faults" that counts against v1.5 whatever the wins. Cause unknown. Builder told to cover the position in its own fault check.

## 2026-12-27 12:16: do eight times the games help at all, and games packed small

- Builder's two points, before the repair's number: (1) a game packs to 2.0 kB instead of 27, so games could be brought to one training machine; 2 million are 3 to 4 GB, or about 1.2 GB thinned. (2) Nobody has measured whether eight times the games give a stronger player.
- (2) approved, right after the repair is read: training together on 320,000 games against one machine's 40,000, 32,000 quick games. Upper end below +0.5 points: no big training, new plan. Lower end above 50: go on. In between: go on only from +0.5 points; below that a cheaper plan first. It flatters the big run, because here the weaker a64 learns from the stronger c64's games.
- (1) If the repair misses: the builder compares both roads (hours, GB, what is unproven) and the manager picks. The separate test stays allowed once but isn't compulsory. Gigabytes in the repository only with the owner's yes.

## 2026-12-27 12:38: the repair missed; games are brought together instead of weights

- Result (builder's commit 3a1df6465, read in the raw files): fading momentum keeps 64% [53, 75] of the gain, 75% asked: MISSED. Quick games 50.7 ± 0.9 against training in one place, 8,000 games. Fading less fixed on loss -0.00007 [-0.00025, +0.00012], not clear. The six don't start.
- Roads compared by the builder for three lots of 2 million games: weights 1.0 GB, learning unproven after two misses; whole games 10.9 GB, nothing unproven, disk too small without a moving window; thin games 3.3 GB, to be tested (75% of the gain, 55 minutes). One full shard packs to 1,817 bytes a game and back byte for byte the same (builder's measurement).
- Decision: bring the games together. Thin if it passes its rule, else whole. The separate test of training apart is parked. Files go as GitHub release files, deleted after each lot, only after the owner's yes; the repository is public.
- Two machines alone make 2 million games in about 5.5 hours, so six more helpers buy about two days; the builder counts what that is worth before the owner is asked.
- Running since 12:36: do eight times the games help; end about 13:25.
- Salamence v1.5's final match: 733 of 1,200 won (715 needed), +1.5 points [-2.0, +5.0] against v1.4 on the same games, one illegal answer, so its rule isn't met by its wording. v1.4 stays base and opponent until that is settled.

## 2026-12-27 12:43: two machines first, ten small rounds, games through a draft release

- Builder's count: two machines have 6 million games trained by about noon on Dec 28 and make about 45 million by Jan 4, eight about 230 million; the extra is guessed at half a point. The six matter more for the tests in January (final test about 4 days against 1.3).
- Decision: start with two if the test of eight times the games allows it. Ten rounds of 600,000 games, 12,000 steps on the newest 1.2 million, instead of three lots of 2 million. Conditions: a round is thrown out only if clearly worse (2,000 games, no evidence of gain); one look after round 5 against c64 that can only stop the run; the kill point stays as written and takes the last network, not the best.
- Sending: a draft release (seen only by people with write access, never published, files deleted after use). No upload before the owner's yes; asked now.
- Builder reports that none of the 11,195 teams in these games is in a locked, development or held-out list. Not checked by me.

## 2026-12-27 13:39: eight times the games passes, with a weak comparison; one check added

- Result (builder's commit 61bf08065, read in both match files): training on 320,000 games against training on 40,000: 51.5% ± 0.45 over 32,000 quick games. Lower end above 50: PASSED, go on. The builder saw one half seven minutes early; nothing depended on it.
- Weak spot, named by the builder: the network from 40,000 games judges worse than its own parent (loss 0.3831 against 0.3812), so part of the 1.5 points is damage from too few games. Whether 320,000 games beat the parent was never played.
- Decision: 16,000 quick games against the parent a64 before round 1. Lower end above 50: start. Upper end below +0.5 points: round 1 doesn't start. In between: start, the kill point decides.
- Without the owner's yes to the draft release, helper 1 starts alone at half speed after the thin test, rounds still 600,000 games. Games of a player more than two rounds back are not used.

## 2026-12-27 14:18: training on 320,000 games beats its own parent; round 1 may start

- together against a64, 16,000 quick games, seed 7501: 51.3% ± 0.6, read in the match file. Lower end above 50: by the rule set at 13:43, round 1 may start once the thin test has decided the kind of games.
- So most of the 1.5 points against "alone" were real gain. Not answered: whether c64 gains from its own games, because a64 learned here from a stronger player.
- Salamence's session traced the illegal answer to its own disguised Zoroark, not Encore; v1.4 has the fault too (told by the builder, not checked). Repairs and the position go into the builder's build and fault check.

## 2026-12-27 14:51: thin games dropped, round 1 started with whole games

- Result (builder's commit bd1347587, read in the raw file): thin games keep -4% [-29, 15] of the gain, 75% asked, on 60,000 games not looked at before. DROPPED, no second recipe. The builder had given it 60%. Likely reason: 25 passes over few positions, learned by heart.
- Training on whole games held its gain on the new games (loss 0.37765 to 0.37468).
- Round 1 of ten started on helper 1 alone, whole games by c64, 600,000, about 4 hours. Alone, ten rounds take about 40 hours: deciding match from the morning of Dec 29. With the draft release about half that from the round helper 2 joins; about 0.6 GB a round, deleted on arrival.
- To watch: 34 GB of games against 15 GB of memory may slow the training from round 2 on; the builder reports the speed before round 2.

## 2026-12-27 16:12: the aim moves; calendar of the final test

- Builder's report, not checked by me: Tyranitar v1.11 is level with Salamence v1.4 with open sheets (v1.4 at 50.4 ± 2.2) and 3.9 points behind with closed ones; Dragonite plans a version that plays v1.4's moves. Bar 1 gets harder.
- The final test takes 3.5 to 4.6 days on three machines, 1.1 to 1.5 with six more helpers. With a freeze on Jan 8 the ladder part ends around or after Jan 14: to be settled when the final test goes to the owner (earlier freeze, or six helpers for the test).
- Round 1 is slower than planned: games ready about 19:10 UTC. Switches' run done about 17:35, one look.

## 2026-12-27 17:26: Salamence runs a small self-play round of its own

- Agreement of 08:43: larger self-play is Garchomp's; Salamence runs small rounds only when its own three items are used up, after telling us. It started one (300,000 games by c64) with two items still open, and corrected that itself.
- Decision: no objection, it may finish and go into v1.6 if it passes Salamence's rules. Seeds, pool and commit in its log; a second round only after telling both of us. Both sessions told.
- Effect: the engine to beat may be about a point stronger. Builder's odds of showing "better than the newest Salamence" by Jan 8: 40%, was 50%.

## 2026-12-27 17:50: switches' first run counts, four leads; the second run tests a whole set at full time

- Read once by the builder, recomputed by me from both raw files (34,000 and 8,500 pairs, none missing) with my own regression: same values. Controls hold: a third fewer steps -1.04 ± 0.48 and -1.15 ± 0.96, both empty switches level. The run COUNTS.
- Four go on by the rule: new throws twice as fast, two throws of every cell first, cheap extra throws, best win chance among moves with half the top share. Leads only; no number of this run is a gain. 0.45 to 0.82 false ones expected in such a run.
- Without the pairs that shared the machine the time costs are the same; "new throws twice as fast" at 400 steps falls to +0.34 ± 1.58.
- Builder asks to replace the 400-step second run by a full-time run (one second a move, 10,000 pairs on b64, about 29 hours), before any game. Agreed, with another design: single switches at ± 0.82 would most likely miss gains of 0.5. Arm 1: the set of two throws first, cheap throws and best win chance against none, 5,000 pairs, 95% lower end above zero or the lever is closed. Arm 2: the same set with "answers their likeliest replies" against without, 5,000 pairs, 99%.
- Then one match of the set on our own network after round 10, 8,000 games at one second, lower end above 50. Only that number may be quoted.
- Drawing moves in four kinds of turn shows no cost (worst -0.30 ± 0.40): leads for bar 2, next step an exploiter with a copy.

## 2026-12-27 18:24: full-time run started; the exploiter against drawing, rule changed before the first game

- Full-time run of the switches (two arms) started about 17:58, seed 7013, done about 23:00 UTC on Dec 28. Builder's odds: arm 1 50%, last match 30%.
- Helper 2 finished its 600,000 games and is idle. Builder proposes the next step for the drawing leads on it: an exploiter with an exact copy, 10,000 pairs, b64.
- Agreed with three changes: (1) a control without the copy, because the exploiter searches four times as long as its victim and may win by that alone; it counts only if the copy adds at least 3 points; (2) a kind of drawing goes on only if it lowers what the copy adds, by a point or more; (3) in the second step the exploiter's best trust counts, at most 53 with the upper end below 55, and it again searches longer than the victim.
- The training goes first if the owner allows the draft release.

## 2026-12-27 20:01: round 1 of ten plays level with its parent

- Round 1 (600,000 games by c64, 12,000 steps): 49.8% ± 1.8 against c64, 2,000 quick games, read in the raw files. By the rule it plays on; no evidence either way. Builder expected +0.8; odds for the kill point 45%, were 50%.
- Pace corrected: 5.1 to 5.4 hours a round on helper 1 alone, round 10 about 21:00 UTC on Dec 29, kill point about noon on Dec 30. With the draft release about 19 hours sooner. Training 46 minutes, 60 to 70 expected from round 2.
- Added, for information only: after each round the loss of parent and new network on held-back games and on the next round's first 40,000 games before training. If the second shows no improvement for rounds 1 and 2, manager and builder decide whether the rest is worth its hours.
- Exploiter's test runs on helper 2 since 18:32, done about 03:00. Full-time run at 674 of 10,000 pairs, time equal on both sides.

## 2026-12-27 20:25: round 1 did learn something, but little

- Loss on games nobody trained on, builder's reading, seen in the raw file: held-back games by the parent better by 0.00065 [0.00021, 0.00108], next games by the new network better by 0.00147 [0.00111, 0.00179]. By the one yardstick we have (0.0029 for +1.3 quick points) worth +0.3 to +0.65 points, too little for the 2,000-game match.
- The stop condition for rounds 1 and 2 can't be met any more. New, before round 2's reading: two rounds in a row with neither reading clear of zero: manager and builder decide about the rest. At round 5 the player is read against c64 on c64's own held-back games; below 0.0015 they weigh the last five rounds against other uses. Neither can count as a success.
- Builder's odds for the kill point: 47%.

## 2026-12-27 23:41: more helpers

- **Question:** may more helper sessions start although the six-helper test missed its bar?
- **Answer:** the owner wrote in this session: "add some morehelpers." No number given; read as up to six, only as many as have work ready.
- **Not covered:** storing game files in a draft release is still unanswered, so new helpers can't feed the training yet.
- **Decision:** builder asked to start them for work with small results: the rest of the full-time switches run (only if it splits by pair number and the machines are equally fast), the fault check, bar 3's habit half, later the deciding match. Rules, totals and single looks unchanged.

## 2026-12-27 23:42: game files may go through a draft release

- **Question:** may the builder store training game files temporarily in an unpublished draft release and delete them after use?
- **Answer:** the owner wrote in this session: "yes builder may store the training game files temporarily in an unpublished draft release on your stockvish repository, and delete them after use".
- **Decision:** relayed with the quote. One small file first (up, down, checksum, deleted). Helpers join only at a round's start with fresh seeds; size of a round, rules and looks unchanged. The exploiter test may finish if new helpers cover the next round's games.

## 2026-12-27 23:44: better than Salamence is the must

- **Owner, this session:** "giga cook with this. garchomp must be better than salamence". Confirms the minimum; no rule or permission changes.
- **Question to the builder:** a written plan for the saved days, for a pass and for a miss of the deciding match, with rule, hours and odds; and how much gain over c64 is needed by Jan 5, since Salamence keeps training too.

## 2026-12-27 23:45: four helpers created, split accepted

- **Question:** is the full-time switches run still fair when five machines share it?
- **Evidence:** builder's 9de9ad5b0 (LOG, pairs.sh, speed.py, join.py), read by me. Fixed ranges, no overlap, both sides of a pair on one machine, arms alternate, joiner prints no score. A machine joins only with 200 identical games and 0.126 to 0.208 s a choice; that band is wide, so depth can differ a little, for both sides alike.
- **Decision:** accepted; total, arms, rule and single look unchanged. Helpers 3 to 6 created 23:44, setup not confirmed. They join game making at round 4, helper 2 at round 3 if its test has ended. Five machines for games, because from four on training is the limit.
- **Builder's estimates (UTC):** exploiter test 01:00, switches 05:15 on Dec 28; round 10 about 21:00 on Dec 28; deciding match about 3.5 h on seven machines.

## 2026-12-27 23:47: draft release refused by the cloud sessions

- **Happened (builder's message, its log 6c2e00963):** the first call was refused before any file was sent: "Creating, editing, or deleting releases is not permitted for this session type. (HTTP 403)". Nothing stored.
- **Correction:** a round is 1.4 GB (22.8 MB a shard), about 1.1 GB of it travelling with five machines, about 8 GB for seven rounds. The 0.6 GB a round given to the owner by me was too low. I also gave the owner new dates before the transfer was tried.
- **Decision:** helper 1 goes on alone; round 10 about 18:00 UTC on Dec 29, deciding match that evening. A private repository made by the owner only for these files is acceptable if the owner says yes to exactly that and the sessions get access the normal way; one small file first, stop at any refusal.

## 2026-12-28 00:46: an exact copy wins 66 in 100; drawing goes on; round 2 shows no gain

- **Question:** does an exploiter with an exact copy beat us, and does drawing the move at random protect?
- **Evidence:** builder's 5dce8cc6d, 10,000 pairs, seed 7601, recomputed by me from the raw lines. Without drawing 52.4 (ignores the copy) against 65.9 at the best trust: +13.5 [11.2, 15.7]. With drawing the highest is 58.8. What reading gains falls from +13.0 to +2.6, change -10.4 [-13.1, -7.7]. Price of drawing against an exploiter that ignores the copy: 3.4 [1.0, 5.8] points.
- **Decision, by the rule written first:** the run counts, drawing goes on to the second step (4,000 pairs, seed 7602, lead if the highest is at most 53 with upper end below 55; about 06:15 UTC, builder's odds 8%). Bar 2 (at most 55) is not met by the present engine.
- **If that misses:** one other form may be tested, price in normal play first (out if it loses more than 1 point), then the exploiter.
- **Open check:** the trust levels under drawing are uneven (1,169 to 1,343 pairs); builder to confirm that the draws are separate.
- **Round 2:** 50.3 ± 1.9 against its parent, goes on; loss reading awaited. The builder expects round 10 about 15:00 UTC on Dec 29.
- **Helpers 3 to 6:** builder reports the 200 check pairs identical, 0.165 to 0.190 s a choice, runs since 23:58 (not checked by me).

## 2026-12-28 00:48: uneven trust levels were chance; rule for the price of drawing

- **Check (builder's e676e4428, its report):** drawing, trust and dice are separate draws, made before the game; redrawing from the seed gives the same pairs. The open check is closed.
- **Rule, before any game:** all four kinds against none, 400 steps each, 20,000 pairs, seed 7603, about ± 0.41. Out if it loses more than 1 point; cheap enough if the whole interval is above -1; otherwise builder and manager decide. Accepted unchanged. About 08:30 UTC; builder's odds 45% out, 25% between, 30% cheap enough.

## 2026-12-28 00:54: training games travel over temporary branches

- **Owner, builder's session, 00:50 UTC (read by me there):** "keep cooking, just make a branch instead of a new repo". No new repository.
- **Evidence:** builder's 83d21cb40; it reports one 3 MB file up and down unchanged. Deleting a branch is refused to these sessions, so each is emptied at the end and the owner deletes the names. The repository is public (checked), so the files are too while they wait: self-play numbers only.
- **Decision:** accepted. Helpers 3 to 6 make games from round 4 with helper 1; 600,000 to about 760,000 new games a round, the rest unchanged. Stop sending if GitHub complains about size (it holds 0.9 GB now, about 8 GB may pass). Helpers 7 and 8 start for the price of drawing; eight is the limit. The exploiter's second step is shared by helper 2 and the builder's machine, read about 10:00 UTC.
- **Builder's estimates (UTC, Dec 28):** round 3 about 05:20, then 2 hours a round, round 10 about 19:30, deciding match in the night to Dec 29.

## 2026-12-28 00:55: no extra branches; games wait on the helpers' own branches

- Builder's b19814e14 (code read by me): games wait in `swarm/games/` on each helper's own branch, one commit replaced each time; damaged files are refused by checksum. Helper 1 had declined to push to a second branch, rightly. Not yet tried through GitHub in this form; the first real files are the trial.
- Left for the owner to delete: `claude/garchomp-games-trial-1` and `-2`, both empty. Helper branches may weigh over 100 MB while games wait: read their status with `gh api`, not with a fetch.

## 2026-12-28 01:04: round 2 learned a little, less than round 1

- **Evidence (builder's 4dab63401, printed result read, not redrawn):** held-back games better by 0.00054 [0.00023, 0.00082], new games by 0.00097 [0.00072, 0.00121]; both clear of zero, so the warning doesn't apply. Round 1: 0.00065 and 0.00147.
- **Rough worth:** round 2 +0.25 to +0.45 quick points. Ten rounds: +2.5 to +4.5 if the pace holds, +1.5 to +2 if it keeps slowing; about half of that at one second. Builder's odds of the deciding match stay 47%.
- **Decision:** goes on, by the rule.

## 2026-12-28 04:55: Salamence's own round gained nothing; odds of the deciding match 40%

- **Evidence (builder's 25a073191, quoting Salamence's log at 29cf5636d; not recomputed):** 300,000 games by the same recipe: narrow network 50.0 ± 1.2 over 4,000 quick games, held-out loss no better (-0.0003 ± 0.0016); wide one +0.0002 ± 0.0025. Salamence stops rounds of this kind.
- **Reading:** no contradiction with our small loss gains, which its smaller sample couldn't see. But three rounds of this kind have now shown no gain in games. Builder's odds of the deciding match 40% (47% before).
- **Decision:** the ten rounds go on by the rule; round 5's look and the checkpoint on c64's games decide earlier if it brings too little. For the 06:00 plan: longer searches for the training games, and a faster wide network (Salamence: 52.4 ± 1.3 at equal search size, 49.3 ± 2.2 at equal time).
- **Helpers 3 to 6** finished their pairs 04:43 to 04:46, no slow choice, and make training games since.

## 2026-12-28 05:09: switches at full time FAIL; one new lead gets its own test

- **Question:** do the changes to how a move is picked still help at one second a move?
- **Evidence:** builder's 1b0e36f17, 10,000 pairs, seed 7013, counts redone by me from the raw file. Set of three against none 50.24 ± 0.83: misses (lower end above 50 asked). "Answers their likeliest replies" on top 54.25, 99% [53.17, 55.33]: passes its mark. 1.005 s a choice on all machines, no choice over 1.15 s.
- **Decision, by the rule:** lever closed as failed; the match on round 10's network isn't played. The gains of quick games were gone at full time.
- **New lever, "lean on their likeliest move":** the 54.25 was against an exact twin that always plays its likeliest move, with the chosen four known: the best case. New test before anything is claimed: the switch alone, one second, against Metagross's search with n76 (5,000 pairs with, the same 5,000 without) and against the copy of people (2,500 and 2,500, raised by me from 1,500). Goes on if the first gain is clear of zero and the second doesn't lose clearly (upper end not below zero, estimate not under -1). One look, no second strength tried. Builder's odds 40%.
- **Round 3:** 50.8 ± 1.8 against its parent, goes on; loss reading awaited.
- **Asked for the plan:** longer searches in the training games; the faster wide network, not built twice with Salamence.

## 2026-12-28 06:01: round 3 learned a little, each round less

- **Evidence (builder's 29214a1db, result file read):** held-back games better by 0.00033 [0.00003, 0.00066], new games by 0.00073 [0.00049, 0.00097]. Rounds 1 to 3: 0.00065, 0.00054, 0.00033 and 0.00147, 0.00097, 0.00073: falling. No warning by the rule. Builder's odds of the deciding match 37%.
- **Leaning test** runs since 05:16 with my changes in the rule (bcf8ca90b), result about 18:30 UTC. **8-bit weights:** Salamence builds them and reports either way.
- **Decision:** goes on by the rule; the look after round 5 stays the place to stop.

## 2026-12-28 06:11: drawing costs too much, OUT; plan for after the deciding match accepted

- **Price of drawing (builder's d10488259, recomputed by me from 20,000 raw pairs):** -1.71 ± 0.41 points in normal play; more than 1 is out. **Decision, by the rule: OUT.** Neither other form is tested: drawing every turn must cost more, and drawing only once we are read notices it after more than 200 games (builder, tested Dec 26). **Bar 2 is not met and no way to it is known that keeps bar 1.** It stays in the final test. The exploiter's second step is finished for knowledge only.
- **Needed over c64 at full time by Jan 5 (builder's simulation, guesses):** +1.3 for an even chance in the strength test, +1.8 for five in six. Ten rounds alone: +0.4 expected.
- **Plan accepted:** (1) in both cases one test of longer searches in the training games, 300,000 at 96 and 24 steps against 1.2 million at 24 and 6, 32,000 quick games, lower end above 50; odds 30%; may start before round 10. (2) Deciding match passed: five more rounds, then 16,000 games against round 10's network; end by Jan 3. (3) Missed: no more rounds of this kind, base back to v1.5's networks, first lever "lean on their likeliest move".
- **Asked:** whether the table's odds already include the chance that each lever holds; the 40% for the strength test depends on it.

## 2026-12-28 06:23: longer searches start today; the 40% stands

- **Builder's answers:** the table's rows include the chance that each lever holds; first try alone. With a second try 44%, called about 40%. Accepted.
- **Longer-search test, rule before any game:** 96 and 24 steps cost 2.6 times as much, not 4 (measured), so 450,000 long games against 1.2 million normal ones at equal machine time. Made from about 09:20 on the builder's machine by the newest player, 12,000 training steps, 32,000 quick games against the next ordinary round's player, seeds 7801 to 7804, lower end above 50, one look. Odds 30%, about 16:45 UTC. Accepted unchanged.
- **Fault check** of our build (Salamence's v1.6 candidate with the Zoroark repairs) runs, v1.4 as the control that should fail.

## 2026-12-28 07:22: round 4 shows no clear learning; what happens at round 5 is set beforehand

- **Evidence (result file read):** (a) -0.00012 [-0.00046, 0.00020], (b) +0.00024 [-0.00000, 0.00049], neither clear; match 50.3 ± 1.8. Builder's odds of the deciding match 30%.
- **Decision before round 5 is known:** the rounds stop after round 5 if its reading isn't clear either, or c64's own games are better by less than 0.0015, or the 8,000-game look has its upper end below 50.5. Then round 6 is trained only as the other side of the longer-search test, helpers 3 to 6 make long games for it, and the deciding match is talked over first. Otherwise round 6 goes on.
- **Fault check (builder's report):** our build 1,200 games with Zoroark teams at 200 ms, no fault; v1.4 as control failed in 1 of 200. Full time still to come.

## 2026-12-28 08:44: Showdown match for "lean on their likeliest move" is a guard, not a proof

- **Question (builder, 473c5a132, before the lab result is known):** may the Showdown step decide by a rule that can't prove a gain of one point?
- **Evidence:** 4,000 games an arm leave ± 2.1 and cost 30 machine-hours; a true +1 would be shown only 16% of the time (builder's sums).
- **Decision:** yes, only if the lab test passes. 2,000 pairs an arm against Metagross v0.2, Dragonite v1.8, Salamence v1.3 (none in the final test), half open and half closed sheets, 2 s. Into the candidate if the difference is above zero, without Salamence not below -1, no new faults; "shown" only if the lower end is above zero. Added by me: open and closed reported apart, and not used on a kind of sheet where it is clearly worse; a new fault stops it. Known price: a useless change gets in about half the time. The strength test stays the proof.
- **Pace:** the lab test ends about 20:15 to 21:15 UTC by the helpers' status lines, not 18:45.

## 2026-12-28 09:36: round 5 passes its check, the rounds go on

- **Evidence (builder's 72662019c, result files read; games only on helper 1):** look against c64 51.1 ± 0.9 over 8,000 quick games (stop if the upper end is below 50.5). Five rounds together, loss against c64: better by 0.00321 [0.00265, 0.00379] on new games, 0.00191 [0.00127, 0.00258] on c64's own (0.0015 asked). Round 5 alone: (a) 0.00034 [0.00006, 0.00059] clear, (b) 0.00007 [-0.00017, 0.00030] not clear; against its parent 50.3 ± 1.8.
- **Decision, by the rule:** none of the three stop conditions holds, round 6 goes on. No claim of strength: quick games only, and gains have halved or vanished at one second before. New learning is nearly gone in rounds 4 and 5.
- **Builder's odds:** deciding match 40% (30% before); it expects about +0.5 at one second now, +1.3 is needed for the strength test.
- **Longer-search test:** the builder's machine makes all 450,000 long games alone from round 5's player, against round 6.

## 2026-12-28 09:40: exploiter's second step, no lead

- **Evidence (builder's 405f37547, recomputed by me from 4,000 raw pairs, seed 7602):** with both sides thinking four times as long, an exact copy still scores 59.0 [57.3, 60.7] at its best level against drawing; at most 53 asked. The first step had 58.8.
- **Decision, by the rule:** no lead. Drawing was already dropped for its price. Bar 2 not met.
- **Longer-search test:** games since 09:39, result about 19:30 UTC.

## 2026-12-28 11:17: round 6 read, goes on

- **Evidence (builder's 972fb1032, its summary files read, not recomputed from single games):** 51.9 ± 1.8 against round 5 in 2,000 quick games. Loss (a) better by 0.00033 [0.00008, 0.00062], (b) by 0.00033 [0.00010, 0.00059], both clear.
- **Decision, by the rule:** goes on, no warning; player 304b8391, round 7 runs. The loss gain is worth about +0.15 quick points, so most of the +1.9 is probably luck. Odds unchanged: 40% for the deciding match.
- **Dates (builder's):** longer-search test about 18:20 UTC (8 of 45 shards at 11:15), leaning test about 18:30 to 18:45.

## 2026-12-28 13:23: round 7 shows nothing new; the deciding match may come forward

- **Evidence (builder's 17c9f21dd, summary files read, no single games there to recompute):** 50.0 ± 1.8 against round 6. Loss (a) 0.00021 [-0.00007, 0.00048], (b) 0.00002 [-0.00023, 0.00028], neither clear. Goes on by the rule, player 7863906f; first of the two in a row for the warning. Builder's odds for the deciding match: 35% (40% before).
- **Question (builder):** if round 8 has neither clear as well, end the rounds and play the deciding match with round 8's network?
- **Decision, before round 8 is read:** yes. Same opponent, 16,000 games at one second, new seeds, lower end above 50, one look; it replaces the match after round 10. If either reading is clear, on to round 10. The match doesn't wait for the longer-search test. No one-second result of these rounds was seen, and an earlier network makes passing no easier.
- **Asked of the builder, before either reading:** what happens if the match is missed and the longer searches pass (a new lever with its own rule and match); single games of the deciding match committed.

## 2026-12-28 13:40: deciding match plan checked; the open case is settled before any reading

- **Match (builder's 07031a47a, scripts read):** 80 lots of 100 pairs on helpers 1, 3, 4, 5, 6, seeds 40101 to 40616, about 4.8 hours, single games committed; half way it can only stop for failure (upper end under 50.5). Accepted.
- **Question:** match missed, longer-search test passed: are rounds with longer searches allowed?
- **Decision:** yes, as a new lever: only if the match's estimate is above 50.0; five rounds from the test's own network; about 64 machine-hours with its match; ends after two rounds in a row clearly worse or without clear learning, or on January 3; one match of 16,000 games at one second against c64, seeds from 41000, 97.5% interval because it is a second try. **Added by me:** after its third round 8,000 quick games against c64, estimate under 51.5 ends it. Builder's odds: 30% if we get there, 12% that we get there.
- **Not a proof against the newest Salamence:** that stays with the strength test, still at most two tries.
- **Reply test:** 18:45 only if the people pairs run twice as fast (not measured), otherwise about 21:00.

## 2026-12-28 15:20: round 8 teaches nothing, the ordinary rounds end, the deciding match starts

- **Evidence (builder's 4217ca78b, summary files read):** 49.5 ± 1.7 against round 7, not thrown out by its own rule. Loss (a) -0.00029 [-0.00056, -0.00002], a little worse; (b) 0.00014 [-0.00008, 0.00035], not clear. Second round in a row without a clear gain.
- **Decision, by the rule of 13:23:** no rounds 9 and 10. Round 8's network dcc70495 plays c64, 16,000 games at one second, one look. Round 7's network may be as good or better; changing to it now would be picking, so it isn't done.
- **Dates:** half look about 18:00 UTC (stop or go on, no score), end about 20:30. Builder's odds 30% (35% before).

## 2026-12-28 18:08: longer searches in the training games DROPPED; no more rounds even after a pass

- **Evidence (builder's 848f99865, its four match summaries read and averaged by me; no single games):** 49.9, 49.9, 50.6, 50.0 (each ± 0.9), together 50.10 ± 0.45 over 32,000 quick games against round 6. Lower end above 50 asked. On unseen games a little worse, even on its own kind: -0.00052 [-0.00099, -0.00001].
- **Decision, by the rule:** dropped, one try. The open case of 13:40 can't happen any more.
- **Question (builder, before the deciding match is read):** passed, still five more rounds? **Decision: no.** Neither kind of games teaches anything now. Passed: round 8's network goes into the candidate. Missed: base back to v1.5's networks. Training of this kind is closed either way.
- **Deciding match:** half look 17:52 said go on, no score seen; end about 20:15 UTC.
- **Asked of the builder for tonight:** at most three levers other than self-play that could carry us past the newest Salamence, with evidence, reachable gain, cost and first test.

## 2026-12-28 18:18: new lever, rehearsing our plans at preview: first check allowed

- **Idea (builder's a31950104, nothing has run):** in our own preview, play the few best plans out in very quick games without search and let that correct the choice of four and lead.
- **Evidence:** old preview games looked at again: plans differ by 9.5 points (standard deviation) where our ways disagreed, the networks see almost none of it. A hint found afterwards, not a strength.
- **Rule:** 600 new pairings, seed 31, about 6 machine-hours; on if the corrected choice gains at least +1.0 a game with the lower end above zero; one look; then a match with own previews, 8,000 games at one second. Builder's odds: 35% for the check, 20% for the match.
- **Decision:** may start when machines are free. Conditions: decided with the number of rehearsals that really fits into the preview, not 2,000 a plan; gain over all pairings; the two opponents shown apart.
- **The bar rises:** Salamence's log says its v1.7 candidate (wide network, 8-bit weights) beats v1.6's battle play 52.0 ± 1.3 at equal time, 4,000 games (its number, unchecked; second test running). Asked the builder what that means for our base.

## 2026-12-28 18:22: teaching the wide network, only if the deciding match is passed

- **Reading (builder's b632a0006, not recomputed, no games):** on 40,000 unseen games the wide network judges better than c64 by 0.0064 [0.0057, 0.0070], ours after eight rounds by 0.0035 [0.0029, 0.0042].
- **Question:** may c128 learn 12,000 steps from round 8's games (2.5 hours on helper 1; on if at least 0.0022 better on unseen games, lower end above 0)? Builder's odds 20%.
- **Decision, before the match is read:** missed: no, training is closed and a smaller gain in loss promises nothing. Passed: once, after helper 1's part of the guard match; a pass only earns a match at equal time.
- **Rehearsal check:** the builder found that it could pass on c128's look alone. Added: corrected choice must beat the look alone by at least 0.5 (estimate), otherwise the rehearsal is not shown.

## 2026-12-28 18:38: answering their likeliest reply is DROPPED

- **Evidence (builder's b896d124f, recomputed by me from the raw pairs):** against the copy of ladder players 81.5 without, 70.6 with: -10.86 ± 1.35 (2,500 pairs each). Against Metagross's search with n76 52.9 without, 56.8 with: +3.84 ± 1.08 (5,000 pairs each). Same signs on all three machines.
- **Decision, by the rule (at most -1 against people):** dropped, one look; no Showdown guard match. Expected were +1.0 and 0, both far off.
- **What it teaches:** it pays only if the opponent is an engine of that kind with better than about 74%. The builder will propose a check whether we can tell the kind of opponent in time; that would be a new lever with its own rule, nothing allowed yet.
- **Rehearsal check runs** on helpers 2, 7 and 8 since about 18:35, decided on 850 quick games a plan (measured on the slowest helper), result about 20:40 UTC.

## 2026-12-28 18:42: new lever "tell an engine in time": the check may run

- **Idea (builder's 26ff09417, nothing counted):** lean on the likeliest reply only when the opponent's moves have shown it is an engine (+3.84 against one, -10.86 against people).
- **Rule:** 1,000 games against each of five opponents, no strength measured; on if after three known games both engines are leaned on in at least 75% of the turns, the copy of people in at most 3% and drawn first guesses in at most 10%; one look. Builder's odds: 45% for the check, 15% into the candidate.
- **Decision:** may run tonight. Conditions: networks older than the finalists' if at hand, nothing fitted on them; also shown: an opponent that changes its way after three games, and the value by meeting.
- **My reading of the bars, to be put to the owner with the final test:** a memory of an opponent's play is allowed (the final test gives both sides 50 pairs, bar 3 asks for it), only from moves seen; no names, versions, answer times or team lists. A gain that exists only through the memory is reported apart from strength at first meeting.
- **Real players' moves:** the builder may ask Salamence's session for games kept back; no names or raw replays in the repository.

## 2026-12-28 18:43: "tell an engine in time": reader made stricter before the run

- **Flaw found by the builder in a small trial (1621d7d4b):** the reader told engines from the copy of people, but took a player who draws good moves for an engine.
- **Decision:** such a player (a64's drawn guess) is taught as "don't lean"; a second one not taught (b64's) must stay under 10% too. Thresholds unchanged, frozen before the run, fresh seed, no third form. Builder's odds 25% (45% before).
- **Also allowed:** what leaning costs against a player who draws well (2,000 pairs each, 400 fixed steps), a price only; it can't loosen the 10%.

## 2026-12-28 20:30: the deciding match is PASSED, first lever kept

- **Evidence (builder's 6b9848510, recomputed by me from all 16,000 single games):** round 8's network dcc70495 against c64, one second a move: 51.54 ± 0.65 [50.88, 52.19], 8,000 pairs, 80 different seeds, 1,111 ms a turn on both sides; the five machines 51.9, 51.2, 51.0, 52.1, 51.4.
- **Decision, by the rule (lower end above 50, network fixed beforehand, one look):** KEEP, into the candidate's battles. Expected were +0.4 to +0.7 at odds of 30%.
- **Not shown:** real Showdown, other teams than the development teams that the training games used too, people, or anything against Salamence v1.7, whose candidate reports 52.0 ± 1.3 against the same c64 battle play.
- **Next:** no more rounds; the wide network is taught once on helper 1 (rule of 18:22). Asked of the builder: a check on teams no training game used, before the strength test.
- **Fault check (builder's report):** our build at full time, 600 games, no fault, slowest preview 7.1 s.
- **Count:** 10 levers finished, 1 kept.

## 2026-12-28 20:55: two more levers dropped; the plan past the newest Salamence

- **Rehearsing plans at preview: DROPPED.** -0.17 ± 0.56 points a game over 600 pairings (+1.0 asked). Even 24 searched games a plan find nothing better (-0.27 ± 0.67): the hint from old games didn't hold. Builder's raw files run through its reader by me, same numbers.
- **Telling an engine in time: DROPPED.** After three games leaned on in 68% of the turns against Metagross's search (75 asked), drawn guesses 11% (10 allowed). Same check by me. No third form.
- **Count:** 12 levers finished, 1 kept.
- **Page (builder's fe703c87e, candidate/docs/PAST_SALAMENCE.md):** v1.7 becomes our base once it has passed; our only own difference is what we teach the networks. Builder's odds of passing the strength test by Jan 7: 55% if v1.7 fights with the narrow network, 20% if with the wide one, 35% together. Salamence's log of 20:41: the wide one failed at the ladder machine's ratio (51.1 ± 1.3), so narrow there.
- **Decisions, before any number of the wide network's first course is seen:**
  1. First course under 0.0008 or not clear: closed. Otherwise three more courses, one look, 0.0022 in all, or closed. A softer first step than this afternoon's (0.0022 at once); reason: none of eight courses of the narrow network brought more than 0.0015.
  2. No 5 million fresh games: courses 2 to 4 use the older games already on helper 1. Saves 33 machine-hours and about 11 GB through the public repository (GitHub counts 2.5 GB).
  3. Showdown check of round 8's network against c64 tonight on helpers 2 to 8: 8,000 paired games, 2 s, closed sheets, one look, lower end above 50; half with development teams, half with teams no training game used.
  4. After that round 8's network against the wide one, both 8 bits, 8,000 games at one second.

## 2026-12-28 20:58: correction: the deciding match's teams were NOT training teams

- **Correction (builder's e9ddec08d; pool.py and gen.sh read by me):** the training games take their teams from three pools from which every development and locked team is taken out. The builder's log line and my entry of 20:30 were wrong. 59 of the 100 match teams share five of six Pokemon with a training team; the gain doesn't follow that (neither close +1.05 ± 1.55, one +1.79 ± 0.93, both +1.42 ± 1.14; described only).
- **Decision:** the Showdown check needs no half with fresh teams: all 8,000 paired games with development teams. New teams come with the strength test.
- **Builder's odds** of passing the strength test by Jan 7: 45% (50% against a narrow v1.7, 20% against a wide one).

## 2026-12-28 22:06: the wide network learns: first course +0.00228, goes on

- **Evidence (builder's reading, result file read, not recomputed; no games played by it):** after one course c128 judges 150,002 unseen games better by 0.00228 [0.00202, 0.00255]. Asked: 0.0008; this afternoon's stricter 0.0022 is met too.
- **Decision, by the rule:** three more courses, one after another on helpers 3, 4 and 5, which still have the older games; the network travels, not the games. They start after the Showdown check (about 01:10), done about 05:30. Then one look.
- **Gap closed before course 2:** the last network plays the match if the look passes; if not, the first course's network w1 plays, having met the stricter rule. Never both.
- **The match that decides (changed before any game):** taught wide against r8, both 8 bits, one second, 16,000 games, lower end above 50 = the wide one fights, otherwise r8. It replaces 16,000 games against c128. If r8 loses to c128, c128 is the opponent.
- **r8 against c128, both 8 bits, 8,000 games:** helper 1 and the builder's machine start now, one look at the end. On our machines the wide one makes about 0.52 of r8's steps.
- **Price of leaning against a player who draws well:** -11.15 ± 1.47 (builder's number). The lever stays closed.
- **Showdown check of r8:** no fault so far, done about 01:10 UTC.

## 2026-12-29 01:27: our network is SHOWN in real Showdown, by a hair; one real fault found

- **Evidence (recomputed by me from all 8,000 single games):** dcc70495 against c64 in the same build, real Showdown, 2 s, closed sheets, development teams, 40 seeds: **51.08 ± 0.98 [50.10, 52.05]**, 4,000 complete mirrored pairs; ± 0.94 by unit; think time 1,714 against 1,711 ms. Helpers 2 to 8: 51.3, 49.7, 51.6, 51.4, 52.2, 50.8, 50.3.
- **Weak spot, stated:** the builder's reader refused at first because 12 of 40 units carry another program file (compiled for another processor); that check was changed after the machines' scores had been printed. By file: 51.14 ± 1.17 (28 units), 50.92 ± 1.77 (12 units).
- **Decision, by the rule of 20:53:** shown, network kept. The rule asks for the same program on both sides, which holds in every pair; the change adds and removes no game. Dropping or replaying units after seeing scores would be worse. Size: about one point, thin.
- **From now on:** refusals are printed before any score; files may differ between machines, never inside a pair.
- **A real fault:** one of 8,000 games (unit 11, pair 71, the c64 side, shared code) had seven refused choices around a trap, then the illegal answer "move 1", and the stand-in chose. Bar 6 fails on that. Two more games had one refused switch each. Slowest move 2,441 ms, slowest preview 7,765 ms (limit 8,000).
- **Asked of the builder:** cause, repair and a test that fails before the repair; tell Salamence; helpers 2 and 8 hunt for faults with trapping teams; at least 4,000 games instead of 600 in the fault check before the strength test; explain the preview time beyond 6.8 s.
- **Builder's odds** of passing the strength test by Jan 7: 45%, unchanged.

## 2026-12-29 01:50: no Salamence v1.7; the bug's cause is found; the strength test gets 16,000 games

- **No v1.7 (read in Salamence's log, 01:32 UTC; its games not recomputed):** wide network with 8 bits against v1.5's battle play on a machine with AMX 50.4 ± 1.3; at the ladder machine's ratio 51.1 ± 1.3; narrow with 8 bits 50.2 ± 1.3. v1.6 (`8b0896f8a`) is the newest and our base; it is approved for the ladder there.
- **The fault:** Farigiraf against a Farigiraf that used Imprison: our guess at its fourth move seals the one move that is open, and the ally beside it then picks a sealed move. 80 replays: trouble in 6, an illegal answer in 2. v1.6 has a repair; the builder added a test with an ally. **Not yet proven:** both tests must fail without the repair, the same 80 pairs must be clean with it.
- **Asked by the builder:** 16,000 games instead of 8,000 and an earlier start. **Decision, before any game:** yes to both. Half closed and half open sheets, one verdict over all, one look, lower end above 50, second try at 99%. Start only when the network is picked, the build is final, 4,000 games of that very build are clean and the rule is committed. Opponent: v1.6 with its best settings for our machines (v1.5's play plus repairs). Separate fresh teams for the final test, the first and the second try.
- **Builder's odds** of passing by Jan 7: 70% with 16,000 games (55% with 8,000, 45% before). The rise comes from a stronger opponent falling away, not from a better Garchomp.
- **Open, asked:** the ladder machine has no AMX and our build refuses such machines, so what plays there and does the gain hold? A one-point edge passes one sheet kind of bar 1 at 2,000 games only about 1 time in 6. Two next levers by about noon UTC.

## 2026-12-29 01:49: repair proven by tests, two next levers approved with rules

- **Repair (builder's report):** both tests for sealed moves pass with it and fail without it. The 80 replays with the repaired build are still playing.
- **Slowest preview explained (builder's count over 16,000 previews):** 35 over 7,000 ms, 34 of them in the first game of a freshly started program, which reads its networks then. **Decision:** both engines answer once on an invented position before the first clock; the time for the preview stays.
- **Lever 13, the taught wide network teaches the small one:** two courses side by side with and without the teacher, helpers 3 and 4, once the wide one has passed its look. Goes to a 16,000-game match if better than dcc70495 by 0.0022 and than its twin, both lower ends above zero; 0.0012 to 0.0022: one more course; below: closed. Read on the games' own target and on games none of them learned from. The twin is never a candidate. Odds of both steps: builder 20%, manager about 1 in 6.
- **Lever 14, the taught wide network at preview:** 16,000 games, one look, lower end above 50, after the battle network is picked. Odds 20%.
- **Order:** battle network, preview, pupil, final build with 4,000 clean games, strength test. No new lever in front of the strength test after that; what slips past Jan 2 stays out.
- **Size of the final test (builder's table, two cells checked by me):** with a true edge of 1.1 points both sheet kinds against Salamence pass 4 times in 100 at 2,000 games each, 35 at 8,000, 88 at 20,000. Proposal of 20,000 each goes to the owner with the final test; not approved.
- **Fresh teams (builder's count):** 171 sixes since Dec 24, about 30 more a day; planned 100 for the final test, about 75 for each try.

## 2026-12-29 02:03: the illegal answer is closed; a refused turn may still take too long

- **Evidence (raw files counted by me):** the faulty pairing 80 times with each program. Old: 2 illegal answers, 26 filled-in choices. Repaired: none of either, 17 refusals because of a hidden Imprison, each answered legally at the second asking. The tests fail without the repair. **Closed.**
- **Still open:** a refused turn takes two thinking times, up to about 4 s; bar 6 says 1 to 3 s. Asked: the second answer gets only what is left, both together under 3 s, and the 4,000-game check counts time per turn.
- **Lever 13:** both courses run on helper 6 one after the other, as they need the same games and the teacher hasn't learned from those. Rule unchanged; shards named beforehand.

## 2026-12-29 04:35: our network against Salamence's wide one: not shown; no known road to 60%

- **Evidence (recomputed by me from all 8,000 games):** dcc70495 against c128, both 8 bits, one second: **50.50 ± 0.92 [49.58, 51.42]**, 40 seeds, equal time. Asked: lower end above 50. **Not shown.** It didn't lose either, so by the rule it stays the one the taught wide network has to beat.
- **Next match, rule and split written before any score (builder, 03:43):** taught wide against dcc70495, 16,000 games on eight machines, seeds from 45101, about 3 h 10 after the look at course 4 (about 05:00). Whichever wins fights with 8 bits. Builder's odds for the wide one: 25%, down from 45%.
- **Final build tried (builder's report):** 80 games, no fault, slowest whole turn 2.19 s, slowest preview 6.88 s. 600 clean games so far; they count only if dcc70495 fights.
- **Builder's page on larger gains (LARGER_GAINS.md, no tests):** nothing known is worth more than a point. Best idea: practice games played by the taught wide network, 1 in 4 for more than a point. Forecast for mid January: 1 to 2 points better than Salamence v1.6; the 60% goal is out of reach by all it knows.
- **Decision:** that idea is to be prepared with a rule, not started; only on spare machines, never in the strength test's first try. Rounds with the narrow network stay closed.

## 2026-12-29 05:07: the taught wide network passes its look and plays for the place in battle

- **Evidence (builder's result file read, not recomputed):** after four courses `w4` (`6d5bda3a`) judges 150,002 unseen games better than c128 by 0.00366 [0.00337, 0.00396]. Asked: 0.0022, lower end above zero. **Passed.** It judges better; that it plays better isn't shown.
- **Running since 05:01:** w4 against dcc70495, 16,000 games, one look about 09:00, lower end above 50 = w4 fights. Builder's forecast before any game: 50.7, 40%.
- **Lever 13 (w4 teaches the small one):** starts on helper 6 after its hunt; one look about 08:30.
- **Plan for practice games played by w4 (`candidate/docs/WIDE_ROUNDS.md`):** rule accepted: two rounds at most, 50.5 after the first, lower end above 50.5 after the second, then 16,000 games at one second. Odds 1 in 7 (builder). Not started; needs the manager's word after the big match, and falls away if w4 scores under 50.0 there and the pupil hasn't passed.
- **Clean games of the final build:** 800, no fault. One fault line of the old program is to be confirmed as the known case.

## 2026-12-29 05:43: fault hunt over, nothing new

- **Evidence (raw files run through the builder's reader by me):** 4,160 Showdown games, half the teams with something that seals, traps, locks or disguises. Repaired program, 1,920 games: nothing illegal, nothing filled in, slowest turn 2,367 ms, slowest preview 7,025 ms. Old program, 2,240 games: the known sealed-move case once.
- **Limit:** a fault as rare as 1 in 640 games isn't ruled out; 4,000 clean games bring that to about 1 in 1,300. The final test plays many more games than that, so a rare fault can still show there.
- **Running:** the big match on eight machines, look about 09:00; the teacher courses on helper 6 since 05:35.

## 2026-12-29 08:25: the wide network can't teach the small one: DROPPED

- **Evidence (builder's result file read, not recomputed):** on 150,002 unseen games the pupil is better than dcc70495 by 0.00023 [0.00009, 0.00037]; its twin without a teacher by 0.00009 [-0.00006, 0.00022]; the teacher itself by 0.00604. Asked: 0.0022 for a match, 0.0012 for one more course. **Dropped, no match.** Builder had expected 0.0015. The small network looks full.
- **Count:** 13 levers finished, 1 kept.
- **Plan of 04:42 (practice games by w4):** now needs w4 at 50.0 or more in the big match, and the manager's word.
- **Fresh teams:** Showdown rejects 21 of 191 new sixes for typing slips; 170 usable. Proposed by the manager: 100 for the final test, all others for the first try (at least 70), the second try only with sixes that turn up later.

## 2026-12-29 08:58: the taught wide network isn't shown better: dcc70495 fights in the final build

- **Evidence (recomputed by me from all 16,000 games):** w4 against dcc70495, both 8 bits, one second: **50.35 ± 0.65 [49.70, 51.00]**, 80 lots, 1,110 against 1,111 ms a turn. Asked: lower end above 50. **Missed.** Builder had expected 50.7 at 40%. By machine 48.5 to 52.5, about 1 in 17 by chance.
- **Decision, by the rule:** the small network dcc70495 fights with 8 bits. The wide one judges better and loses nearly all of it again by making half the steps.
- **Count:** 14 levers finished, 1 kept. Left before the strength test: w4 at preview, 16,200 games, running since 08:53, about 7 hours.
- **Practice games played by w4: approved by the manager,** after the first try of the strength test and not before: two rounds at most, rule as in `WIDE_ROUNDS.md`, over by Jan 4. Builder's odds 1 in 7.
- **Strength test may start** once the preview match is read, 4,000 clean games are there, 70 teams are left after the final's 100 and the rule file is committed; perhaps tonight. The builder sends build, settings, teams, seeds and split first; the manager checks before the first game.

## 2026-12-29 10:20: Draft rule of the strength test reviewed
- **Read:** the builder's `STRENGTH_TEST.md`, runner, reader, team draw and build script (commit f639ca731). Sides swap inside pairs, both sides use the same harness, Salamence is built without our patch, no score shows in the status lines.
- **Asked for, before the first game:** the reader checks the exact networks, settings, time and team file, not only that units agree; what happens if the interval by memories and the one by pairs disagree; replayed pairs after a crash are counted; the rule says that a pass is about the whole build, not `r8` alone.
- **Decision:** no go yet. Open: preview match, 4,000 clean games, team draw, build commit.
- **Preview match:** two of nine lots done on each of the eight helpers at 10:00, no fault line; no score read.

## 2026-12-29 10:22: The four additions are in (ba3898b7c)
- **Read in the diff:** the reader holds networks, settings, times, counts and team hash by hand and refuses anything else; every start of a game is recorded and replayed pairs are listed before the score; the two intervals stand in one line if they disagree; the rule says what a pass shows and what not.
- **The builder corrected me:** the shorter second asking is given to both sides, so it is no part of our lead. Right. The sides differ in `r8` and the 8-bit weights only.
- **Not shown yet:** the new record was tried with stand-ins only; clean unit 20 is its first real use.
- **Decision:** clean units 1 to 19 count. The change to the runner only writes notes; engine, networks, settings and times are the same.

## 2026-12-29 13:35: Preview match missed; the final build is fixed
- **Question:** does the taught wide network (`w4`) choose four and leads better than Salamence's `c128`, with `r8` fighting on both sides? Rule written before: 16,200 games at one second, one look, lower end above 50.
- **Happened:** 50.43 ± 0.69 [49.74, 51.12], recomputed by me from all 81 files (8,100 pairs, 81 seeds, 1,123 against 1,122 ms a turn). Expected 1 in 6.
- **Decision:** MISSED, `c128` stays at preview. No more games for this pair.
- **Count:** 15 levers finished, 1 kept (the builder counts `w4` in battle and at preview as one: 14, 1 kept).
- **Final build fixed:** `g2`, `r8` (`dcc70495`) with 8 bits, `c128` (`aff47bdc`) at preview. No change until the first try of the strength test is over, except for a fault.
- **Next:** clean units 20 to 40 (running since 13:30, about 14:45), team draw once, the builder's package, my check, go.

## 2026-12-29 14:12: Teams drawn, checked
- **Drawn once by the builder (13:53):** 175 usable fresh teams since Dec 24; 100 for the final test by hash order, 75 for the first try (at least 70 asked).
- **Checked by me:** hash of `try1.txt`, 75 different sixes, no overlap with any team file on the builder's branch, Salamence's branch or v1.6 (3,016 known sixes). That no six is in both parts is the builder's word; the reserved teams aren't public.
- **Risk raised:** the reserved 100 exist only on the builder's machine. Asked for everything needed to draw the same 100 again to be committed (event ids, command, commits, hash).
- **Clean games:** units 20, 23, 26, 29, 32, 34, 36, 38, 40 without a fault; rest running.

## 2026-12-29 14:40: Go for the strength test's first try
- **Test:** build `g2` (`r8` with 8 bits, `c128` at preview) against Salamence v1.6 (`8b0896f8a`), 16,000 paired games in real Showdown, 2 s a move, half closed, half open sheets, 75 fresh teams, seeds `strength1` + unit, nine machines, 6 to 7 hours. Commit `0afe0c6af`, rule `candidate/docs/STRENGTH_TEST.md`.
- **Rule:** one look with all 80 units, by pairs; passed if the lower end is above 50; if the interval by memories reaches 50 that is said in the same sentence.
- **Clean games recounted by me from the raw files:** 4,100 games (2,100 closed, 2,000 open), 86,963 moves, no fault, slowest move 2,444 ms, preview 6,980 ms, nothing begun again.
- **Opponent checked:** settings equal those on Salamence's state page for machines with AMX; network files' hashes as in the rule; no newer version (v1.7 failed).
- **Reserved teams:** the draw is recorded in `teams/draw1.json` and can be repeated; the builder repeated it with the same bytes.
- **Expected:** builder 65% to pass. True edge 1.0: passes about 8 times in 10; 0.5: about 3 in 10.

## 2026-12-29 14:43: Strength test running; ladder-machine plan accepted
- **Running** on all nine machines since 14:40 to 14:43, commit `0afe0c6af`, end about 21:30.
- **Ladder-machine plan read** (`candidate/docs/LADDER_MACHINE.md`, 7d7f4360a): same settings there, preview fits by Salamence's own timing (median 32 searches, at most 7.34 s); whether `r8`'s gain holds at 1,600 to 1,800 steps a move has never been played.
- **Decision:** the check (16,000 simulator games by fixed steps, about three hours, lower end above 50) is approved. After a passed strength test it runs before the practice games by the wide network; after a missed one, after them. It changes nothing in the build. No ladder play is approved.

## 2026-12-29 15:27: One fault on our side in the strength test; the match goes on
- **What (builder's report from faults only):** unit 46, pair 77, second game, turn 10: a Pokemon locked into a used-up move could only Struggle; the engine named a target, the harness filled in the one legal answer. The game wasn't changed. Likely cause, not proven: a move's uses counted wrongly under Pressure, in code shared with Salamence v1.6.
- **Decision, before any score is known:** the match goes on by its rule. Its result counts for the repaired build only if the repair touches nothing else, a test fails without it, and both programs give the same answers at fixed steps in at least 1,000 recorded turns without a used-up move. Otherwise a new strength test. The 4,000 clean games start again either way.

## 2026-12-29 16:11: Second fault in the strength test, on Salamence's side; the repair rule made exact
- **What (builder's report):** unit 74, pair 17, first game, turn 10: Salamence's Tinkaton, encored on Gigaton Hammer, had struggled; the Hammer was open again, the engine answered Struggle, the stand-in chose. Shared code, so ours has it too. 3,400 of 16,000 games done when it was logged, one fault on each side.
- **Asked:** does the rule for carrying the result over to the repaired build cover this repair?
- **Read by me:** the patch beside `main.rs`. The Struggle repair acts only where nothing fits. The second one also acts in turns the old program mends by itself, against the builder's own description.
- **Decision, no score known:** covered, if it moves into a step that runs only where the old program found no fitting choice. Condition 1 now reads: different answers only in turns the old program marks "odd". Two tests, 1,000 recorded turns with equal answers, plus all "mended" turns that can be found. Otherwise a new strength test.
- **Also asked:** the verdict once more without the pairs that had a fault, described only.
- **Disclosed by the builder:** while reading the fault's log it saw how one game was going. No score seen.

## 2026-12-29 21:08: STRENGTH TEST PASSED at the first try
- **Question:** is our build (`0afe0c6af`: Salamence v1.6 with `r8` and 8-bit weights) better than Salamence v1.6 on fresh teams in real Showdown at 2 s? Rule before: 16,000 paired games, one look, lower end above 50.
- **Happened:** **50.78 ± 0.68 [50.09, 51.46]**. Closed sheets 50.46 ± 0.99 (not shown alone), open 51.09 ± 0.95.
- **Recounted by me** with an own script from the 80 raw files (committed before the look, fa960006b): same numbers; by memories 50.77 ± 0.66; by matchups [50.07, 51.48]; without the two pairs with a fault the same; leaving out any one team 50.67 to 50.93; thinking time 1,689 and 1,686 ms; nothing begun again; settings and networks as in the rule.
- **Faults:** one on each side (Struggle answered with a target; an encored Gigaton Hammer), both in shared code; repairs written.
- **Decision:** PASSED, by a hair. Wording: "beats v1.6 by 0.8 ± 0.7 points on fresh teams, on machines with AMX, both sheet kinds together". Not a version, not the final test, nothing about the ladder machine.
- **Belief now:** edge about 0.8, down from 1.1.
- **Next:** repair and its proof; check at the ladder machine's steps (helpers, go given); 4,000 clean games of the repaired build; then the practice games by the wide network only if a winner could still be tested before Jan 8; the final test's page for the owner by Dec 30, evening.

## 2026-12-29 21:18: Repair compiles, wide practice games approved with a last date
- **Repair (builder's word):** six tests pass, each repair's test fails without it; recorded turns are being compared. The "mended" turns of past games weren't kept, so new games and turns bent on purpose stand in; both counts to be reported.
- **Check at the ladder machine's steps:** on nine machines since 21:11, commit 54fb6b2eb, about 00:15. Builder's odds 60%.
- **Practice games by the wide network: yes.** Builder's odds 1 in 7, about 80 machine-hours, no money. Start by Jan 2 at the latest, over by Jan 4. A winner replaces the tested build only with everything read by Jan 7 (Showdown check, clean games, strength test at 99% on later teams); otherwise tonight's repaired build is the candidate.
- **Final test, builder's first odds at an edge of 0.8:** bar 1 as written about 1 in 100; 20,000 games a sheet kind against Salamence 15 in 100; also against Dragonite with open sheets 29 in 100. Dragonite v1.15 is out for closed sheets. Not checked by me yet; goes to the owner with the page.

## 2026-12-29 22:57: The repaired build (g3) keeps the strength test's result; one condition missed by its letter
- **Question (builder, ffbab97ce):** does 50.78 ± 0.68, won by `0afe0c6af`, count for the build with both repairs?
- **Condition 1, holds, read by me:** the new step runs only if nothing fits the request after the old mending, the same check on the same position that makes the old program say "odd". If the new step finds nothing either, the position stays as the old one left it. g3 is exactly g2 plus `open_moves.patch` (rebuilt from the base and compared).
- **Condition 2, holds, run by me:** six tests pass; without `unbar` only the Hammer's test fails, without `starve` only the Struggle's.
- **Condition 3, first half holds:** 8,618 recorded turns and 808 previews, none differs (builder's outputs, sums checked). **Second half missed by its letter:** 6,571 turns bent on purpose were mended; in one file of eight 680 of them differ (and 11 plain turns, 85 previews), all after its one odd turn. There the repaired program had a single choice and drew no random number, so every later draw shifted. With that turn left out for both, none differs. No natural mended turn was found.
- **Decision, made after the score was known:** the result carries over. My condition 3 overlooked the shared random stream; it was meant to find other changes in play, and there are none. A shifted draw is another draw of the same kind, not another way of playing. Whoever reads the result should see this exception with it.
- **Not shown:** the comparison with `c128` at preview (the patch doesn't touch the preview's code); why c128's previews don't always repeat.
- **Next:** 4,000 clean games of g3 when the ladder-steps check is over.

## 2026-12-30 00:24: Check at the ladder machine's number of steps: NOT SHOWN, by a hair
- **Question:** is our build better than Salamence v1.6 at the ladder machine's steps (1,822 against 1,623)? Rule before: 16,200 simulator games, one look, lower end above 50.
- **Happened:** **50.66 ± 0.69 [49.98, 51.35]**. Recounted by me from the 81 raw files (committed before the look, e5007d7f4; checksums right, 81 different seeds, 8,100 whole pairs): same number.
- **Decision:** "not shown there". No games added, nothing changed in the build. Not a lever, the count of levers stays.
- **Belief now:** the edge there is probably about the same as elsewhere, 0.7; expected odds were 60%.
- **Running:** 4,100 clean games of `g3` (27b96dbdd), over about 02:00.
- **Then:** the wide rounds may start. Seeds and shards were written before (9958340c7), the rule is unchanged; eight helpers instead of four change only the time.

## 2026-12-30 01:37: Draft of the final test's page read, odds recomputed
- **Checked (4002666d3):** the builder's odds for bar 1 are 1 (as written), 16 (A: 20,000 games a sheet kind against Salamence) and 34 (B: also against Dragonite, open sheets) in 100. My own exact calculation with the same assumptions: 0.8 / 16.0 / 34.1.
- **Doubt:** the assumptions are kind. If the edge doesn't carry over to other engines at all: 0.3 / 6 / 17. If the true edge is 0.5 ± 0.55: 0.2 / 6 / 14. Asked for ranges on the page.
- **Also asked:** the details file brought up to date (it still names Salamence v1.4), the habit players' state, one recommended choice with price and wording.
- **Present view, not a decision:** B. Only the owner can change the test.
- **Clean games of g3:** three helpers done, no fault in the status lines so far; to be recounted.

## 2026-12-30 02:11: Clean games of g3: no fault; the final test goes to the owner
- **Clean games:** 4,100 of 4,100 (2,100 closed, 2,000 open), 88,123 moves, no trouble of any kind, slowest move 2,448 ms, slowest preview 6,966 ms. Games, faults and slowest move recounted by me from the 41 raw units; the error logs hold only the 82 warm-up lines. Mended 0, odd 0: these games never used the repair. A fault as rare as one in 16,000 games would be missed about three times in four.
- **Decision:** `g3` (27b96dbdd) is clean and stands as the candidate.
- **Final test's page read again (40bb8f2af):** all six remarks worked in, page and details agree. Released to the owner. Manager's advice: B (20,000 games a sheet kind against Salamence and against Dragonite with open sheets, 2,000 elsewhere). His yes is needed by Jan 7; until then nothing of it is played.
- **Wide round 1** ordered 02:10 (22b98eaa6), one look about 07:00: 50.5 or more goes on, else closed.

## 2026-12-30 02:28: Two opponents for the final test: rules read, no objection; a deletion was refused
- **Strong habit players** (d24a18c29, a4e9dc13a): Salamence v1.3 plus one habit. Count if 40% or more against plain v1.3 and plain v1.3 keeps the habit at most 80 times in 100. A version that is told the habit must gain more than 2.5 points (lower end), otherwise the habit half of bar 3 can't be passed by anybody and the owner hears it before he decides. Builder's odds 65%. 48,000 games running, one look about 06:00. A trial hinted that habits 10, 11 and 14 won't count; the rule wasn't changed.
- **Student exploiter** (117dfae31): 55 or more against Metagross v0.2 and better than its own twin that never learns. The second condition is new, added after the page went to the owner; it can only lead to "not shown".
- **Helper 1** is short of disk. Its safety check refused to delete old practice games, and it asked the owner there. Nothing deleted. Helper 8, with room, does the learning step instead; same shards, steps, seed.

## 2026-12-30 05:15: Wide round 1 goes on; the student exploiter looks able
- **Wide round 1:** `cb68851a` against its parent `w4`: **51.19 ± 0.64 [50.55, 51.82]**, 16,000 quick games (48 steps). Rule: 50.5 or more goes on. Recomputed from the eight machines' printed results (committed before the look, 4ffb06b1f; single games aren't kept in this test). **GOES ON.** Not a keep: quick games, own parent. `w4` had 50.35 ± 0.65 against `r8` at one second.
- **Round 2** runs, over about 08:30: 16,000 games against `w4`, lower end above 50.5. Builder's odds 60%, and 30% for the match at one second.
- **Student exploiter, tuning only** (70faaf25b), against an old weak Salamence: learning +4.6 ± 13.9 (8 runs), after a change +12.9 ± 8.9 (16 runs, new teams). A lead, best of two designs. Test frozen before its first game (30 runs and the twin against Metagross v0.2).

## 2026-12-30 06:17: Strong habit players: only four of twelve count; the question to the owner is amended
- **Rule before:** 40% or more against Salamence v1.3, a real habit, eight wanted, fewer than six = stop.
- **Happened (48,000 simulator games, raw committed before the look, 9423579ca; rerun by me from the raw pairs):** four count: opens with Protect 45.75 ± 1.88, never protects 44.00 ± 1.86, never switches 44.50 ± 1.87, attacks the weaker one 40.70 ± 1.86 (just over the line). Five are too weak, three aren't different from the plain player. **STOP by the rule; the builder had expected seven to nine.**
- **There is something to read:** an engine told the habit gains 7.35 ± 1.14 over the four (more than 2.5 needed).
- **Consequence:** the repair of bar 3 that was put to the owner at 02:15 can't be played as described. Builder's proposal: these four with 2,550 games each instead of eight with 1,275, same pass line. Changed after seeing the players' results, before any game with the candidate.
- **My advice to the owner: take the four.** The likely result stays a miss (5 in 100 for bar 3): our habit reader failed before.

## 2026-12-30 08:21: Wide rounds CLOSED; g3 is the candidate
- **Round 2:** `0edf09ba` against `w4`: **50.52 ± 0.64 [49.89, 51.16]**, 16,000 quick games. Rule: lower end above 50.5. **MISSED, idea closed** (builder's odds had been 60%). Recomputed from the eight printed results, committed before the look (730afe4b7). Round 1's network (51.19 ± 0.64) isn't sent on instead: that would be picking after the look.
- **Count: 16 levers finished, 1 kept.** No second strength test; `g3` with `r8` is the candidate unless a repair is needed.
- **Helpers:** 16,000 more clean games of g3, faults only, no score read. None in all 20,100 would put the fault rate below about 1 in 6,700.
- **Next idea, on paper only:** memory of a returning opponent; ceiling, smallest test, drop rule and calendar first.
- **Our network for Salamence:** due by the agreement of Dec 28 (after our strength test or Jan 7). Held back openly until the owner has answered on the final test, Jan 7 at the latest, because a Salamence with `r8` would turn part of bar 1 into a match against ourselves. Salamence's session is told the reason. The owner is asked to fix the opponents as of today.

## 2026-12-30 09:04: THE OWNER APPROVED THE FINAL TEST
- **The owner's words, in this session:** "yes. i approve everything", in answer to: "Do you approve running the final test, without the ladder part, with those changes and with today's versions as the opponents?"
- **What it covers:** 20,000 games in both Salamence matches and the open-sheet Dragonite match, 2,000 in the other five; four strong habit players instead of eight, same total, gain larger than against the same player without a habit; strangers in the simulator; bar 4 passes with a lower end above -3 points; opponents Salamence v1.6 `8b0896f8a`, Dragonite v1.14.1 `669ed34f` (open) and v1.15 `30ceec1c` (closed), Tyranitar v1.12 `fb5280ef`, Metagross v0.3 `54f7c92e`; our network goes to Salamence now.
- **Not covered:** ladder games (separate yes), money, pull requests, merging, the name.
- **Before the first game:** rules commit read by me, 16,000 clean games and the student's look read, all runners and readers tried in miniature, build frozen by hash. Jan 8 at the latest, earlier if the memory idea can't be proved by Jan 7.

## 2026-12-30 09:05: The owner wants a much larger swarm
- **The owner's words, in this session:** "mega swarm development". No number, no details.
- **Read as:** more hands on development, extra helper sessions included. **Set by the manager:** up to eight more, 16 in all; helpers develop one idea each instead of only playing games. Not covered: money, rented hardware, ladder, pull requests, merging, the final test's rules.
- **No early freeze:** development until Jan 7, freeze Jan 8. `g3` stays the candidate unless something beats it.
- **Against luck with many tracks:** ceiling test first (at least 1 point possible, or no building); screening only chooses; kept only by a second match, 16,000 games at one second against `g3`, new seeds, 99% interval above 50, started by Jan 4; winners tested together; then Showdown check, 4,000 clean games and a strength test at 99% on new teams by Jan 7.
- **Asked:** one page with 6 to 10 tracks, helpers proposing independently first, before a new helper builds anything.

## 2026-12-30 09:10: The approved list held an old Tyranitar; the rules aren't frozen yet
- **Found by the builder, confirmed by me on main:** Tyranitar v1.13 (`b259b8a7`) came out at 01:42 today, seven hours before the owner's yes. The question said "today's versions" and named v1.12. Neither the builder nor I had checked again.
- **Asked of the owner:** v1.13 (the harder one, and what "newest" means), 8,000 games instead of 2,000 in its two matches, and bar 2's exploiters in the simulator (the details said so, his question didn't).
- **Odds of bar 1, recomputed by me:** v1.13 with 2,000 games 22 down to 7 in 100 (3 if both assumptions are wrong); with 8,000 games 29 down to 11 (5).
- **Ruled by me, closer to the brief than what was approved:** habits and strangers on real Showdown; strangers keep the margin of -2 points with 12,000 games a side, not -4 with 3,000.

## 2026-12-30 09:18: Everything in which the final test's details differ from the brief
- **Builder's list of 13, read.** Asked of the owner now, in one question: Tyranitar v1.13 with 8,000 games a match; bar 2 in the simulator; "1 to 3 seconds" read as "at most 3"; a refusal for something no player could see is listed, not counted.
- **Ruled by me, the harder reading each time:** without a qualified student bar 2 can't pass; a cell whose wider interval reaches below 50 is never reported as a plain pass.
- **To be said with every result:** bar 5 and best of three aren't played in this run.
- **Cost corrected:** 700 to 790 machine-hours, 3.2 to 3.7 days on nine machines, 1.8 to 2.1 on sixteen, and half a day for breakdowns. The "two to three days" told to the owner was too low for nine.
- **Swarm:** eight helpers write independent proposals, due 10:20.

## 2026-12-30 09:29: The student counts as an exploiter; six tracks for the mega swarm
- **Student exploiter:** games 101 to 200 against Metagross v0.2: **64.6 ± 8.1** (55 needed), its twin that never learns 58.5 ± 8.6, learning **+6.1 ± 3.9** (lower end above 0 needed). Rerun by me from the raw files. **It counts.** So bar 2 can now end in "fail" instead of "not shown". It never met `g3`.
- **Mega swarm page read (7679f0737):** (1) give g3 the student's learning, (2) tell the network what a Mega will become, (3) wrong beliefs of the search, among them Leech Seed lost at every rebuild, (4) what the search gives away, (5) draw moves only where it costs nothing, (6) deeper cells in the plan table. Builder's odds that anything worth a point is kept by Jan 7: 1 in 3; for plain strength no idea above 1 in 6. About 355 machine-hours if all go to the end.
- **Decision: GO, six new sessions (14 in all).** Track 1 reopens a closed lever because of new evidence, with its own deciding match against engines never met before, a twin with g3's memory, and a check that it isn't easier to fool.
- **Repairs that change ordinary turns** come in only as one build: 16,000 games against g3 with a lower end above 49, clean games, strength test.
- **Teams for a second strength test:** 30 or more new ones on Jan 3, otherwise the first 75 with new seeds, said openly. Fixed now.

## 2026-12-30 10:05: Six tracks have their rules; two runner faults; a correction to the 14.8
- **Rules read** (pages of tracks 1, 3, 4, 5 in full, 2 and 6 by the builder's summary), all committed before the first counted game. By the tracks' own odds about 1 in 4 that anything is kept.
- **Refused:** Dragonite v1.8 and Tyranitar v1.8 as track 1's deciding engines. Both are returning opponents in bar 3 of the final test, and v1.8 stands in earlier match scripts of ours. Two others are to be named before the ceiling is read.
- **Runners of the final test, tried in miniature:** two faults found by the builder that would have weakened opponents quietly (a wrong network name for Salamence v1.6, a broken path for Dragonite). No counted game touched. Checked by me: the strength test's records name the right network of v1.6 (`46a47ab6`). Asked: the same check for the earlier Showdown match, and a proof that each opponent plays as released.
- **Correction:** the "14.8 points off" of the ceiling report (Dec 27) was measured on Salamence v1.4's network, not on the one `g3` uses. It never was a number about Garchomp.

## 2026-12-30 11:20: The rules page read (not frozen); a real fault found by track 3; one rule of track 5 is out
- **`FINAL_TEST.md` and its details (4ccaaba71) read against the owner's yes:** they match it, both open points are marked, and it says up front that bar 5 and best of three aren't played. I read them again at the freeze.
- **Not allowed without the owner:** the builder proposed to skip the network trained for 24 hours against us (second copy of bar 2) if the copy's line already reads "fail". It is part of the accepted page, so it stays, played last.
- **Gap in the proof that opponents are whole** (`final/whole.py`, read by me): both sides of its comparison use the same folders on disk, and files git doesn't track aren't looked at. A wrong network file or a badly built program would look the same twice. Asked: hashes of networks and books against each release's own record, and programs built with the release's own command.
- **Track 3, repairs:** 66 of 8,484 side-turns rebuilt wrongly in g3 (0.78 in 100 [0.27, 1.28]), 0.13 after the repairs; 0.65 can be repaired, 0.5 was needed, so it goes on, narrowly. Largest cause: every forme taken in battle (Palafin-Hero, Mimikyu-Busted) is forgotten at each rebuild. The corrected patch is due about 12:30. Its true spreads match runs. (Figures from its log, not recounted by me.)
- **Track 5:** rule 2 (best worst case) dropped by its rule, 8.2 ± 0.7 in 100 choices where 10 were needed. Rule 1's value filter removes nothing, so it is plain drawing, which has cost strength before; its price match decides.
- **Track 1:** deciding engines are now Dragonite v1.12 and Tyranitar v1.10, named before any score.
- **Clean games of g3:** the latest unit on each of the eight helpers has no fault. Full recount after about 16:00.

## 2026-12-30 11:55: Final test ready to play except for the owner's answer; who gets the helpers at 16:00
- **Builder reports** (its message, crossing mine of 11:20): miniature of bars 1, 3 and 4 complete, no fault on our side, slowest move 2.36 s, preview 7.07 s; the opponents' live programs, arguments and settings equal to their releases' in all eight matches. Still open: hashes of the network files against the releases' own records, and Dragonite v1.14.1's own preview program, which never started because its book didn't know our teams.
- **About one answer in six comes in under a second**, so "1 to 3 seconds" read word for word fails for certain. That is one of the four points with the owner.
- **Helpers after the clean games:** the student's entry test for bar 2 first (6 to 7 hours), unless track 3's repair patch has passed its new audit by then; the repairs then go first, since they decide which build is frozen.

## 2026-12-30 12:25: The check of the opponents found a real fault; bar 1's opponents are whole
- **Found through the hash check:** two older engines of bar 3 ran below their own settings with closed sheets (Metagross v0.2 without its beliefs and book of teams; Salamence v1.3, and the habit players built on it, without its memory of who waits in the back). Both arms would have met the same weakened players. Repaired before any counted game; trials are run again.
- **Bar 1's opponents** (builder's report, clean rerun to be committed): all seven programs rebuilt from the releases' commits come out bit for bit the same, and every file they open is byte for byte the release's.
- **Dragonite v1.14.1** starts its own preview program only with a setting `book=` (checked by me in its code). None of its published matches had it, nor does ours. On the ladder it may be a little stronger than in any of our matches. To be said beside its open-sheet result.
- **Second copy of bar 2** may train before the freeze if no score is read and no track loses a machine; trained again if another build is frozen.

## 2026-12-30 13:10: Track 5 is closed; the first of the six is out
- **Rule 1 (draw among the good moves) loses 1.82 ± 0.73 points** in 12,000 simulator games, recounted by me from the raw file; it had to cost at most 0.7. Rule 2 went out at 10:14 (8.2 in 100 choices, 10 needed). Track 5 is closed, no new form. What an opponent gains by reading rule 1 wasn't measured.
- **Bar 1's and bar 3's opponents:** clean rerun committed (75c34e10b): every file opened is the release's, and all settings are those of the published matches. That condition for the final test is met.
- **Clean games of g3:** no fault in the latest units; closed sheets are running now. One look when complete.
- **Track 5's machine** goes to track 3's repair match, or until then to the student's entry test.

## 2026-12-30 13:45: Track 3's repairs become the build g4; its match may start
- **Checked by me:** the whole patch read (sha256 88b12f78). Four of its repairs taken out one at a time on a rebuilt copy: each time exactly its own test fails (formes, percentage, traced ability, who planted a Leech Seed or bound), with all of them 12 of 12 pass. Not rerun by me: the harness tests (needs packages I don't have here).
- **New audit, new seed, recounted from the raw files:** g3 68 of 8,694 side-turns off, 0.78 in 100 [0.26, 1.31]; repaired 6, 0.07 [-0.03, 0.17].
- **It isn't a small patch:** the opponent's health is rebuilt slightly differently in three quarters of all positions, so it can change ordinary turns.
- **Rule, written before the first game:** g4 against g3, 16,000 Showdown games at one second, 95% lower end above 49; then 4,000 clean games; then the strength test at 99% on new teams. An equal build passes the first step about 4 in 5.
- **Said beforehand:** the last step is the hard one. If g4's edge over Salamence v1.6 is the 0.8 points measured for g2, a 99% test of 16,000 games passes only about 4 times in 10. So g4 takes g3's place in about 1 case of 3, even if it is the better build. The rule stays: it stands on the page the owner accepted.
- **The student's entry test** moves to tonight.

## 2026-12-30 14:50: Track 2 is closed; the second of the six is out
- **Idea:** tell the network what a Pokémon will become when it Mega Evolves. **Dropped by its rule**, rerun by me from the raw files with the same numbers: on boards where both sides can still evolve the network errs 9.7% less than on the others [-47.8, +44.8], at least 5% more was asked. The test was about three times less precise than promised, so this is "not shown", not "it reads them well".
- **The second line passed:** a small correction takes 4.4% off the squared error [+1.5, +7.1], 2% was asked. Both lines were needed. The track kept to the rule after seeing this. Right.
- **Not followed up:** averaging in the network's answer to the evolved board takes 5.0% off [+2.3, +7.6]. It was a line for information, the best of several, costs a second network call, and by the builder's estimate is worth about 0.3 points at equal search. No match of ours in the time left could show that.
- **First number for the network g3 uses:** typically 12.6 points off how games end, on 13,000 positions of its kind of play at 100 steps. (The 14.8 of Dec 27 was another network's.) Not known how much of that can be won.
- **Its machine** has no AMX and can't play timed matches; it stays free.

## 2026-12-30 16:00: g3 has played 20,100 games without a fault
- **Recounted by me from the raw files** (f361c9a0d, committed before the look): 16,000 new games and the 4,100 of last night, all complete, no trouble of any kind on either side, nothing but warm-up lines in the error logs. Slowest move 2,448 ms, slowest preview (builder's count) 7,007 ms.
- **What it says:** a fault is rarer than 1 in 6,700 such games (95%). Bar 6 asks for none in 100,000 games or more, against other opponents and teams, so its chance stays at about 1 in 4.
- **Condition for the final test met.** Still open for it: the owner's answer to the four changes, my reading of the frozen rules, the freeze itself on Jan 8.
- **g4 against g3** runs on nine machines, over about 20:15.

## 2026-12-30 19:59: repair1 recounted (g4 passes "no harm"), track 4 closed
- **Question:** does g4 (g3 with the repairs) do no harm against g3? Rule before the games: 95% lower end above 49.
- **Evidence:** raw bf8909b4f, committed before the look. Own script: 160 units, 8,000 pairs, every pair complete with teams and seats swapped, 160 different seeds, only the program differs. **50.29 ± 0.69** (± 0.64 by unit); 2 refusals a side for a hidden trap, nothing else; slowest move 1,588 ms, preview 7,013 ms; no game begun twice.
- **Decision:** passed. No gain is shown. g4 goes to 4,000 clean games, then the 99% strength test against Salamence v1.6 on new teams. g3 stays the candidate until both are passed.
- **Track 4** (what the 2 s search gives away): reader rerun, same numbers. Cut moves +0.24 ± 0.40, endgames -0.12 ± 0.29, dice and time +0.42 ± 0.46, inner lists +0.18 ± 0.24, all together +0.72 ± 0.46 points a game. Rule: one cause at least 1.0 in the middle with the lower end above 0. None: dropped, nothing built. A 60 s limit cut the widest searches short, so inner lists and "all together" may be understated; accepted without a rerun. The reader was mended after the raw files were in; I read the one changed line, it only picks the judge's line.
- **Student's entry test:** did not compile on seven helpers (older bench); only setup.sh changed (caa9f475c), no game played before that. All eight helpers have started it by 19:56.
- **Track 4's machine:** clean games of g4, all 40 units if it gets there before the helpers are free. No new lever.

## 2026-12-30 20:49: track 3 part B, ceiling recounted (told the foe's true stat points)
- **Rule, written before:** stop if the upper end is under +2 points.
- **Evidence:** raw 53efbb0e3, before the look 3c25d347f. Own script: 2,000 complete pairs, swapped, no fault. **+1.52 ± 1.49 [+0.03, +3.02]**, open sheets, 1 s, seed 930100. At 99% it is not above 0.
- **Decision:** passes, so the real test may follow. This is perfect knowledge; only a part is reachable, and only with open sheets. At a true +0.5 a 16,000-game match at 99% keeps it about 1 time in 8.
- **Added before any data of the real test:** first count offline, on the audit's recorded open-sheet games, how much of the turns that go wrong through stat points `infer.js` puts right at the same decision. Under one third (the middle): stop, no match. The page's own bar (upper end under +1) lets a zero through about 3 times in 4, so it can't do that job.

## 2026-12-30 20:50: track 3 part B, the bar for the count is one half
- The builder had set the same count with a stricter bar before my message arrived. Its bar holds: under one half of the wrong turns recovered, B stops. No count has been made yet.

## 2026-12-30 21:00: track 3 part B closed by the count
- **Rule (a7ccee42d, before the count):** under one half of the wrong turns recovered, B stops.
- **Evidence (e5850adef):** 1,318 turns, 139 games. Order or knock-out wrong in 15.9 in 100 [14.3, 17.6] as g3 draws, 18.0 [16.2, 19.8] with `infer.js`; recovered -0.13 [-0.24, -0.02]. I read the script and the output, and did not rerun it (needs the recorded games and a build). The track's leak test: all true spreads changed, output the same byte for byte.
- **Decision:** B stops, no games. Track 3 has nothing left but its repairs (g4). The idea seen afterwards (the same evidence applied to g3's own draws) is not counted now: a second try on the same records, a ceiling of 1.5 points on open sheets only. It goes on the list for after the final test.
- Open tracks: 1 and 6. Track 3's machine plays g4's clean games, units 21 to 32; 33 to 40 go to the helpers.

## 2026-12-31 03:28: the owner approves an early ladder test of g3
- **Asked:** "Do you approve putting the current Garchomp build on the public Showdown ladder as an early test, once those two checks pass?" **Answer:** yes, on whichever of our two bot accounts isn't playing as Ditto (names left out here).
- **Checks first:** 600 clean games with `SAL_NOTILES=1` (builder, rule before the games); timing on the ladder machine (integrator). Then the integrator starts it.
- **Not covered:** g4, other accounts, tournaments, bar 5 of the final test, the four open points. The games are no final-test evidence and nothing is tuned on the score.
- **Student's builds:** both processor types play the same 60 fixed-step games (e8af004493aa4d5b), told by the builder; the student's test may be read when all 30 runs are in.

## 2026-12-31 03:29: ladder test, the account is settled
- Neither of the two accounts plays as Ditto any more (integrator), so the owner was asked again and chose the one now playing Dragonite v1.15. Garchomp follows when that round reaches 250 games. Both are registered as bots (integrator's word).
- First round: normal ladder only, 250 games whatever the score, a team that v1.15 or v1.6 has played there. Added to the hand-over: portable build, memory per process, own memory file, never the shared memory.

## 2026-12-31 04:06: the student's entry test counts
- **Rule:** 55 or more in the middle, games 101 to 200, against Metagross v0.2. **Recounted from the raw files (9eaa11ea7):** 69.57 ± 8.23 over 30 runs of 200 games; open 72.8 ± 10.1, closed 65.9 ± 14.7; first hundred games 64.1; learning +5.47 ± 2.10 (described only). Exploiter 10 s, victim 2 s, no answer late.
- **Decision:** the student counts as an exploiter in the final test. It says nothing about g3.
- **Found by me:** runs 2k and 2k+1 are the same teams with sides swapped, so the 30 runs aren't independent. Over the 15 pairs of runs: ± 3.77. For the final test this would move a clear pass from about 47 to about 51 and a clear fail from about 63 to about 59. Builder asked to check it. It changes how a line of the final test is read, so only the owner can decide it.
- **Ladder test:** hand-over page 735d5fe09 read, complete but for the fault check, memory use and timing. 600 clean games of the portable build running.

## 2026-12-31 04:07: the student's interval, a fifth point for the owner
- The builder confirms it: runs 2k and 2k+1 are one pair of teams swapped, correlation -0.82. Over the 15 pairs ± 3.77 instead of ± 8.23. The accepted text says "the interval comes from the 30 runs", so it stays the verdict until the owner says otherwise; the reader prints the paired interval as "NOT THE VERDICT" (9acc25fd0).
- Put to the owner now as point five, with the two caveats: noticed after seeing data of the entry test (none of g3), and it makes a pass and a fail both easier to reach (about 51 and 59 instead of 47 and 63).

## 2026-12-31 04:20: the owner approves the five changes to the final test
- **Asked:** "Do you approve these five changes to the final test?" **Answer:** "yes, i approve all five changes".
- (1) Tyranitar v1.13 with 8,000 games in both its matches; (2) the exploiter part in the simulator; (3) any move within 3 s is fine; (4) refusals nobody could foresee are listed, not counted; (5) the student's 30 runs read as 15 pairs, told to be found after the entry test was read and to make both verdicts easier to reach.
- **Next:** the builder writes them in, one commit for the rules only; I read it against the five points. Freeze on Jan 8. Bar 5 and best of three stay unplayed and are named beside every result.

## 2026-12-31 04:36: rules commit read, g4's clean games recounted, two newer opponents
- **Rules** (f02419b4f): read line by line, the five approved points and nothing more. Accepted, not frozen. 28380a90b takes the word "newest" out of what may be claimed.
- **Newer releases:** Tyranitar v1.14 (fa6ba893b) went live 13 minutes before the owner's yes, whose question called v1.13 the newest; Metagross v0.4 (ef59aac2) came on Dec 30 after the first yes. By the rule accepted on Dec 30 later releases don't count, so v1.13 and v0.3 stay. The owner is told and can change it.
- **g4's clean games** (f965b42bc), recounted: 4,000 games, 40 units, 85,455 moves, no fault, no refusal; slowest move 2,335 ms, preview 6,959 ms. Passed. Left for g4: the strength test at 99% on new teams. g3 stays the candidate.
- **Ladder test:** 600 clean games of the portable build still running.

## 2026-12-31 04:47: ladder test, fault check passed, handed to the integrator
- **Rule before the games:** no illegal or stand-in move, timeout or crash; no move over 3 s, no preview over 8 s. **Recounted (2a2907987):** 600 games of the portable build without tiles, 300 closed and 300 open, 12,950 moves, nothing; slowest move 2,234 ms, preview 6,991 ms. Two turns followed Showdown's request where it didn't fit ours; no fault by the rule. A fault in up to 1 game of 200 is still possible.
- **Hand-over page** cbc8fc22c read, sent to the integrator. Left: timing check on the ladder machine, one practice game with the recording, the running round of the account. Then 250 games, normal ladder, no strength claim.

## 2026-12-31 05:02: ladder test armed (integrator's report, not recounted: the files stay on its machine)
- Timing beside live games: 18 previews, median 45.5 searches (lowest 28), slowest 7.06 s; 38 moves twice, slowest 2.12 s. No `pvgrid=1` needed. Practice with the real client on a local server: 12 games, no fault, slowest move 2.56 s, preview 7.12 s, every choice recorded.
- Its program was built with another compiler version than the one of the 600 clean games (same source and networks), so those games cover it by source, not by file. The guard stops the account at the first fault.
- Starts by itself when the account's running round reaches 250, about 08:00 UTC. d-00, normal ladder, 250 games, up to 3 at once, own memory file.

## 2026-12-31 06:24: comparison for the ladder round; idle helpers look for rare faults
- **Comparison** (18112ce0f, builder's count, not recounted): 200 closed games of the ladder build against the human-like player. First guess right: both moves without targets 21.8% [18.8, 24.7], leads 13.0% [8.3, 17.7], leads and back 5.0% [2.0, 8.1]. The guess got 33.7% in the forecast, so it is too sure of itself against this player. A model, not a person: no lever.
- **Helpers idle since about 02:42 to 05:30.** Proposed: clean games of g4 in units until Jan 3, stopping for anything with a date. Rule: every fault read by hand, mended in both builds if possible, no score read. Why: bar 6 falls with one fault in 118,600 games, and only 1 in about 6,700 is ruled out.

## 2026-12-31 07:01: settings of the copy chosen
- **Rule:** the highest middle of six. **Recounted (ae89433f8):** 62.0, 65.3, 67.6, 68.3, 69.5 and 72.2, each ± 2.6 over 500 pairs, against g3 at a fifth of the times. Taken: 6 questions of 1 s, trust 0.75.
- **What it means:** the best of six is too high as a number and isn't quoted as the copy's strength. But all six are above 55 with their whole intervals, so bar 2 can't be expected to pass, if the copy passes its entry test. No way to stop an exact copy without losing strength is known.
- **Entry test** begun: ten runs on the machines of tracks 3, 4 and 5, one look after all ten, about 11:00 UTC.
- **Fault search:** first units on seven of eight helpers, no fault (builder).

## 2026-12-31 08:19: Salamence's next version carries our network

- **Read:** builder's log to 07:03, helpers, tracks, integrator's and Salamence's pages. The fault search's latest unit on each of the eight helpers shows no fault. The copy's entry test and the ceilings of tracks 1 and 6 are running. The ladder round had not started when last seen (Dragonite v1.15 at 232 of 250 at 07:36).
- **Found:** Salamence's v1.7 candidate (`a8775b4bb`) is v1.6 plus repairs plus our network r8 with 8 bits in battle: 51.5 ± 0.65 against v1.6's battle network over 16,000 games (their count, not recounted). Its match with v1.6 is due about 13:30 UTC.
- **Meaning:** our 50.78 ± 0.68 over v1.6 doesn't show that we are better than v1.7. Expected: close to even. The final test stays as approved, against v1.6.
- **Asked of the builder:** what still differs from v1.7 and what each part is worth; if v1.7 passes, a separate match of g4 against it with the rule written first; what could put us clearly above it by January 7. Also whether the third program file of the copy's entry test comes from the same commit and compiler.

## 2026-12-31 08:34: The ladder round has begun

- **Read:** the integrator's message: first ladder game of the Garchomp test build (`g3`) at 08:33 UTC. A win in 7 turns, all 9 decisions its own, no fault, slowest move 1,987 ms, preview 6,809 ms, recording complete.
- **Rule (unchanged):** 250 games with team d-00 whatever the score; any fault stops it; nothing is tuned on the score and no strength is claimed. Same team before: Dragonite v1.14.1 181-69, v1.15 152-98 (integrator's counts).

## 2026-12-31 08:38: g4 and Salamence's v1.7 candidate are the same engine; no match between them

- **Question (mine, 08:19):** what still differs, and is a match worth it?
- **Answer (builder, `candidate/docs/SALAMENCE_17.md`, 9d7161c89):** the same engine but for the rounding of the preview and ladder networks; on 944 recorded choices with the same rounding none differs. Nothing in hand to get clearly ahead by January 7: about 1 in 30, a guess.
- **Checked:** I compared the source files myself (v1.6 with g4's patch against `a8775b4bb`). They differ in the rounding setting, the shorter time for a second asking, a switched-off option and tests. The 944 choices were not rerun; script and output asked for.
- **Decision:** no match. Expected 50.0 with ± 0.68; nobody would act on the result.
- **May be said:** Garchomp beat Salamence v1.6 by 0.8 ± 0.7 points. It isn't shown to be better than v1.7's candidate and isn't expected to be.
- **Next step:** a page by 18:00 UTC on at most three larger ideas worth 1.5 points or more, each with a check of one day at most.
- **To the owner:** does "better than Salamence" mean v1.6 or always the newest version?

## 2026-12-31 08:54: Larger ideas: one check approved, on idle machines

- **Read:** `candidate/docs/BIGGER_IDEAS.md` (76ab1cd0d). The builder knows of nothing its own numbers let reach 1.5 points against strangers with the same teams. One idea isn't ruled out: a judge taught by about 20 times more games, 1 in 10 by its own reckoning, about 900 machine-hours.
- **Decision:** only its check (about 75 machine-hours) is approved, on the idle track machines; the fault search keeps its helpers. A wider team screen helps all the owner's bots alike and is another project's field: no work now. Reading a player within the first game waits for track 1's told arm.
- **Found:** the bar of +3 doesn't fit the page. Half of a perfect judge, halved again at one second, is about +0.75, not 1.5. The bar becomes 6 or the page shows why the second halving doesn't apply; written before the first game. Also asked: a small part replayed at one second, only new games counted, the interval by game.

## 2026-12-31 10:08: Rule of the perfect-judge check accepted

- **Read:** `candidate/judge/README.md` (f75bacfc4), pushed before the first game that counts; four trial games had been seen. Bar **7.2 points a game**, up from 3: 1.5 divided by the 21% of the remaining error that 20 times more games would remove. That share is measured from one step (five times the games: 12% [4, 19]) and carried on, which is a guess.
- **Accepted:** 2,000 games, one turn each, interval by game, one look, only new games counted, development teams, seed 95100. A pass is only a reason to talk about the 900 machine-hours. Not a pure upper limit; the page says why.
- **Builder expects** 4 (1 to 9), 1 in 5 to pass. Read on January 1.

## 2026-12-31 10:17: Fault search, first look: no fault in 8,000 games

- **Read:** raw e20739b05f, output `candidate/results/phase1/cleanh/look1.txt`: g4, 8,000 Showdown games, half closed; 162,117 moves, no fault, slowest move 2,370 ms, preview 7,031 ms. I recounted the raw files: the same.
- **Meaning:** at most one fault in about 2,670 games (95%); with g4's earlier 4,000 games one in about 4,000. The final test has about 100,000 or more, so bar 6 stays open. The search goes on; next look at 16,000.

## 2026-12-31 10:43: The copy's entry test counts

- **Rule (written before):** 1,000 games against Metagross v0.2 at full times; counts at 55 or more in the middle; one look, after the same-game check on all three machines.
- **Result (raw f020374362, recounted by me):** 71.60 ± 2.42, 500 pairs. Counts. The builder had expected 58, far too low.
- **Meaning:** both exploiters count in the final test. The copy scored between 62 and 72 against g3 in its tuning games at a fifth of the times. Bar 2 (at most 55) will almost surely read "not met"; the odds stay under 2 in 100. The 71.60 is against Metagross v0.2, not against us.

## 2026-12-31 11:09: Track 6 (deeper searches at preview) dropped at its ceiling

- **Rule (on its page before the run):** g3 with 400 steps a cell against g3 with 40, eight times the preview time, 4,000 games, open sheets; under 51.0 in the middle: stop.
- **Result (raw on `claude/garchomp-track-6`, 6a16f483d, committed before reading; recounted by me):** 50.30 ± 1.35. Expected +0.3, happened +0.3.
- **Decision:** dropped. Not covered: closed sheets, more cells instead of deeper ones. A gain up to about 1.6 with eight times the time isn't ruled out, but no real preview has that time.
- **Belief now:** tracks 2 to 6 are closed; only track 1 is open, its last arm due about 12:15 UTC.
- **Idle machine (track 6):** joins the fault search until something with a rule needs it.

## 2026-12-31 12:16: Track 1 (learning in g3): one part closed, one goes on

- **Rules (written before):** teams change every pair: a reading fitted beforehand less the twin, under +2 in the middle: closed. One six throughout: the better of two learners less the twin, under +3: closed.
- **Result (raw 1cbbce907 on `claude/garchomp-track-1`, 26,400 games, recounted by me):** changing teams **-0.38 ± 1.66: closed**, and with it the idea of reading a player within the first game. One six **+6.71 ± 2.88 (learn), +5.56 ± 2.76 (full): goes on** with learn. With pairs of runs as the unit ± 2.60.
- **Against it:** the better of two arms; simulator; 1,800 steps; opponents that remember nothing and never change; the first 20 games alone give +4.79 ± 4.84.
- **Next:** people's copy, a player who draws, one who changes after three games; lower end no worse than -1 against each; likeliest killer first, a failure ends it. Track 6's machine and helpers may be used. Learner frozen, no retuning. If all pass: the Showdown test and the deciding match, which has to start by January 4.
- **Odds of being kept:** low, 8 in 100 on the track's page before the ceiling.

## 2026-12-31 12:26: Track 1's test against three players made larger before any score was seen

- **Page (870dd2f12):** learner less twin against a drawer, people's copy and a switcher; 400 steps, 20,000 games a side each; lower end at least -1 each. By its own reckoning a harmless learner would miss one of three in half to two thirds of all tries.
- **Asked by the builder:** 1,800 steps and 40,000 games a side, on nine or ten machines, 12 to 13 hours. Stage 1 had started at 12:23 and was told to stop; no score read (builder's word).
- **Decision: yes.** The bar stays. New seeds, stopped games pushed and not counted, change written into the page before the first counted game. First miss ends the track.

## 2026-12-31 12:35: Track 1's test: 80,000 games a side, last change of size

- **Builder's correction before any counted game:** the 8 in 10 I decided on counted dice alone. In the ceiling a run of 100 games scattered by 9.9 points, not 6.9. With that scatter a harmless learner holds all three players in 14 of 100 tries at 40,000 games a side and in 54 at 80,000 (checked: ± 0.97 and ± 0.69).
- **Decision: 80,000 a side, bar unchanged (lower end at least -1).** About 24 hours on ten machines; the fault search gives way for a day. The size isn't changed again. Interval by runs.

## 2026-12-31 13:19: Track 1's test against three players has begun

- **Read:** page (c8518e2db) and reader on `claude/garchomp-track-1`: conditions of 12:35 and 12:40 are in; unit is the pair of runs; new seeds; learner by checksum the ceiling's; one look a stage; "lower end at least -1" is coded as written.
- **Expected by the track:** drawer -0.8, copy -0.3, switcher -1; all three together 25 in 100.
- **Dates:** drawer about 22:00 UTC tonight, the rest by the evening of January 1 if none fails. The fault search's second look is taken when the helpers' units are in.

## 2026-12-31 13:27: Salamence v1.7 is out, with our network

- **Read:** Salamence's log (d70d57468), rule of December 30 and result; its raw games not recounted. v1.7 is `a8775b4bb`: 1,345 wins against v1.6's 1,339 on the same 2,400 games, +0.25 [-2.4, +2.9]. It passed "at least as many wins"; Showdown doesn't show it to be stronger.
- **Meaning:** our newest build and v1.7 are the same engine but for the rounding of two networks. We beat v1.6 by 0.8 ± 0.7; we aren't shown to beat v1.7 and don't expect to.
- **Known before the freeze:** v1.7 scored 58.6% [55.9, 61.3] against Dragonite v1.15 and 53.5% [50.9, 56.1] against Tyranitar v1.13, closed sheets, 1 s. Two of bar 1's eight matches are hinted at; no choice of ours rests on it.
- **Accepted:** Salamence's 210 new teams count as spent for g4's strength test.

## 2026-12-31 13:45: Fault search, second look: no fault in 16,600 games

- **Raw 2eb327d89, recounted by me with my own script:** same games, moves and times as the builder's look, no fault. Under one in 5,500 games (95%), one in 6,800 with g4's earlier 4,000. It is g4 against itself: faults that only other engines bring out aren't covered.
- Paused while track 1 uses the machines.

## 2026-12-31 15:56: the copy's own training found nothing better than its start
- **Question:** did 24 hours of training against g3 make the exact copy stronger, and does g4 need its own 24 hours?
- **Answer (builder, 15:54):** ten rounds of 16,000 games, nine trained networks; the script's rule took round 0, the start (r8, dcc70495). So the copy "with its own network" is the copy we had. Scores unread until the final test.
- **Evidence:** the builder's page `candidate/results/phase1/e1b/README.md` (d137baad6). Not recounted: the scores are locked by my own condition.
- **Belief:** this training found nothing. It doesn't show that g3 is hard to exploit. Bar 2 stays almost surely "not met" (under 2 in 100).
- **Decision:** the 1,000 tuning games finish; the entry test 71.60 ± 2.42 stands for both names. No second 24 hours if g3 and g4 are shown to make the same moves on the same seeds (at least 200 games, preview covered too), by Jan 3; otherwise 24 hours against g4, starting by Jan 4.
- **Track 1 at 15:56:** results seen from five machines; helpers 1, 3, 4 and 8 have pushed nothing since 13:34 to 13:42. The builder says all ten play; asked it to confirm.

## 2026-12-31 16:00: track 1 is five hours later; the g3 = g4 test is written down
- **Track 1's new times (builder, 16:00):** drawer about 03:00 UTC Jan 1 (said 22:00 before), people's copy about 16:00 Jan 1, switcher about 08:00 Jan 2. Basis: helper 4 had 2,600 of 16,000 games after 2.1 hours, about 13 hours in all; my own sum agrees. Six machines have saved games, helper 4 runs by its record, helpers 1, 3 and 8 are not confirmed. Nothing is read before all 80,000 a side are there.
- **g3 = g4:** rule read before the test (`candidate/final/twobuilds/README.md`): 240 games, preview covered, a trap build and a control that has to differ. Accepted. It covers the simulator only, which is where bar 2 is played. Starts about 18:00 UTC.

## 2026-12-31 17:13: g3's ladder round is over, no fault
- **Question:** does the test build play 250 ladder games without a fault?
- **Answer (integrator, 17:11):** yes. 2,914 of 2,914 decisions its own, no stand-in move, timeout or crash; slowest move 2,082 ms (bar 3 s), slowest preview 7,377 ms (bar 8 s). Not recounted by me: raw games stay out of the repo.
- **Score 165-85, written down only.** Only 9 opponents, all of them bots by Showdown's rank. So it says nothing about people and is no strength claim.
- **Consequence:** the first-guess counts against people can't be had from this round; the group without the bot rank is empty. The reading runs, totals come once. Nothing is tuned.
- **Next:** Stockvish Bot is idle until the owner chooses.

## 2026-12-31 17:36: Salamence plans another round of self-play from r8; no split
- **Question (Salamence's session):** does a round for v1.8 clash with our plans, and does our builder carry the narrow network on?
- **Decision:** no clash, on its own machine. No split: our narrow rounds ended after round 8, the wide rounds are closed (50.52 ± 0.64), the taught wide network at preview was not shown better (50.43 ± 0.69), and nothing new enters the build of Jan 8. Advised to wait for the perfect-judge check or to write a drop rule first.
- **Also reported by it, not recounted:** v1.7 beat v1.6 in 1,091 of 2,000 best-of-three sets, 54.5 ± 1.9 (Showdown, open sheets, 1 s a move). First games 53.9 ± 2.2. More than our +0.78 ± 0.68; the conditions differ. Asked both sessions for the open and closed split of games that exist.

## 2026-12-31 17:38: open against closed sheets, from games that exist
- **Answer (builder, strength test of Dec 29, Showdown, 2 s):** against Salamence v1.6 open sheets 51.09 ± 0.95, closed 50.46 ± 0.99 (not shown), both 50.78 ± 0.68. Won by the build before the repairs. v1.7's first games (53.9 ± 2.2, open, 1 s) are 2.8 ± 2.4 above our open ones: just outside chance, not explained.
- **Decision:** nothing changes, nothing may be chosen because of it. g4's strength test on new teams decides.
- **Track 1:** all ten machines have saved games (last at 16:19).

## 2026-12-31 17:40: Salamence drops its self-play round
- It read our closed rounds and waits for the perfect-judge check (January 1); I owe it that result either way.
- It replays the same 2,000 best-of-three sets with closed sheets, about 4 hours. Asked for the reading rule first and one line a set for a recount of both runs.

## 2026-12-31 17:42: correction: the gap to v1.7's result is within chance
- The builder corrects itself: our strength test was played without the repairs, which gave 50.66 ± 0.95 with open sheets (not shown). Added up, about 51.75 ± 1.3; v1.7's 53.9 ± 2.2 is then 2.2 ± 2.6 higher, within chance. My own sum agrees. It adds two results, so it is a reckoning, not a measurement. No decision changes.

## 2026-12-31 18:06: the ladder round's one reading
- **Source:** the integrator's printed totals, not recounted (recordings stay on its machine). 249 of 250 games; one game left out because a reconnection split its recording.
- **First meetings, 9 games:** move 22.2% of 54, leads 11.1%, leads and back 12.5% of 8. Reference with the human-like player: 21.8, 13.0, 5.0. Far too few to say anything.
- **Later meetings, 240 games against the same 9 bots:** move 32.3% of 1,515, leads 48.3%, leads and back 40.4% of 228. No interval (9 opponents). Expected: learning helps against returning bots. Shown: only that the guesses are right more often there. Whether learning or the bots' own regularity does it can't be told without a twin that doesn't learn.
- **Decision:** the round is closed. No fault. No claim on strength or on people, nothing tuned.

## 2026-12-31 18:21: g3 and g4 are the same player in the simulator: shown
- **Expected:** same games, 98 in 100. **Happened:** 240 games, 2,701 pairs of choices, the same checksum in all 24 runs for g3, g4 and the trap build; the control differs. Rule pushed at 15:59, read at 18:20; only the copying step of the script changed in between.
- **Checked by me:** the four output files line by line, the script and the change to it.
- **Decision:** no second 24 hours of training against g4; the exploiters' results count for both builds. It says nothing about Showdown, where they differ on purpose.
- **The copy's line in bar 2 is played by E1a** (tuning read once, no number shown). The builder reported its own slip openly: a script changed one line of the bench through a link, before any game; restored.
- Machine 0 plays fault-search games until about 03:00 UTC.

## 2026-12-31 20:39: the builder's machine came back on another processor
- Restart at 20:35; no matrix tiles (AMX), so the fault search stops there. Kept: 600 more games of g4 without a fault (17,200 in this search by the builder's count, not recounted by me). Next look when the helpers go on.
- It plays 600 games of g4 against itself in real Showdown instead (`cleanp`), the check g3 passed before its ladder round. No step toward the ladder by itself; that stays the owner's.
- Track 1 and the perfect-judge check run elsewhere. One part of the latter is slower (about 05:00); the look stays on the morning of January 1.

## 2026-12-31 22:14: Salamence v1.7 beats v1.6 in best of three, open and closed: recounted
- **Recounted by me from one line a set (ffc0d4363 on Salamence's branch), 1,000 pairs a run:** open 54.55 ± 1.90, closed 53.85 ± 1.89, open minus closed +0.70 ± 2.68. Its rule: open sheets aren't shown to matter. Both runs together 54.20 ± 1.34 of sets, first games alone 52.65 ± 1.47 (my own sum, not planned beforehand).
- **Conditions:** Showdown, 1 s a move (half time), same teams in both runs; the interval doesn't cover other teams.
- **Belief now:** g4, the same engine but for rounding, is probably also better than v1.6. The strength test at full time on new teams still has to show it; this doesn't replace it and no choice rests on it.

## 2026-12-31 22:50: g4's 600 games in real Showdown, no fault
- **Rule (pushed before the first game) and result, from the builder's output:** 600 games against itself, 12,516 moves, no illegal or stand-in move, no timeout, crash or refusal; slowest move 2,432 ms (bar 3 s), preview 7,028 ms (bar 8 s). Passed. Alone it only says fewer than about 1 fault in 200 games.
- **Not done:** the timing check on the ladder's machine, and the owner's word for any ladder play. Machine 0 goes on with a fault search without tiles, counted separately.

## 2027-01-01 00:11: track 1, first of three players: holds
- **Rule (Dec 31, before the games):** learn less twin, lower end -1 or more, one look. **Expected:** -0.8. **Happened:** +0.21 ± 0.32 [-0.11, +0.52], 80,000 games a side.
- **Checked by me:** own program from the raw files of all ten parts: 80,000 games in each arm, none missing or double, +0.206 ± 0.316 by pairs of runs, +0.206 ± 0.313 by groups of ten. Rule, size and reader unchanged since 13:19 on Dec 31, before the first game.
- **Keep or drop: goes on.** No gain shown against this player, and none was asked for. The learner doesn't notice there is nothing to read (its trust climbs to 5 of 7). This player is weak (we win 89%), so a wrong reading costs little: the easy stage.
- **Belief:** about 1 in 3 that all three hold (1 in 4 before). Likeliest failure: the switcher.
- **Next:** copy of people, started 00:10, expected about noon; switcher about 03:00 to 04:00 on January 2.

## 2027-01-01 00:17: track 1 was measured with a form that can't be shipped; the form changes once
- **Found on paper by track 1 (PORT.md, 302f69025):** the learner that gained +6.71 ± 2.88 is told the opponent's exact choice. Showdown's log hides part of it (knocked out or flinched before moving, aim when redirected), and with closed sheets a port has to go by move name, not by place.
- **Decision 1, yes:** the ceiling test again with what the log shows, one form against its twin, new seeds, at least 9,600 games. Middle under +3 ends the track. One look, before about 04:00 on January 2. Builder expects +5 (0 to 9).
- **Decision 2, mine:** the strangers' test is for the form we would ship. The copy stage, minutes old, is stopped unread once the new form passes its checks (if ready by 04:00 today), and copy and switcher are played by the new form, same size and bar, new seeds. Otherwise the copy is repeated after the switcher. The drawer isn't repeated (held by a wide margin), and reports say which form played it.
- **Guard:** no score of the copy stage seen by anyone; the stopped games stay unread until the track is over; last change of form.
- **Belief:** all three and the ceiling check together about 1 in 4.

## 2027-01-01 01:22: the new form is ready; its gain is tested first
- **Read before any game:** `candidate/tracks/port/README.md` (dcd0d1725). Of 6,548 replies 66% are seen whole, 25% in part, 9% useless. No wrong reading in about 188,000 Showdown places (builder's count); with nothing hidden it plays the old form's games bit for bit (80 games).
- **Order, agreed:** the gain check first, on all ten machines (16,000 games, seeds 910111 and 910112, middle +3 or the track ends), then copy and switcher in the new form (seeds 910042, 910043, lower end -1). The old copy stage is stopped unread.
- **Builder expects** +5 (0 to 9), 80% that it goes on, 55% that both strangers then hold. Nothing changes after this.

## 2027-01-01 01:55: a leak closed before the gain check
- Track 1 read the builder's code: g3's own belief about the kind of player and its memory of turn 1 still got the exact choice, in both arms; and the twin got no log at all. Both put right before any counted game (3024829c5). Leak test: what the log hides is swapped for another choice that looks the same; 80 of 80 games stay alike in both arms (builder's count).
- Rule, sizes, seeds and bars unchanged. The twin differs slightly from the drawer stage's. Start about 02:00, half an hour late.

## 2027-01-01 03:30: fallback check, gain check running
- **Question:** is anything stuck, and has the gain check's rule stayed as written?
- **Answer:** the gain check has played on ten machines since about 02:05. The files of `ceil1` are on the branches of helpers 1 to 6 and 8 and of track 6. Helper 7 has pushed none yet; its session started part 7 at 02:06 and was waiting for it. Track 1's machine restarted in the middle of part 0: 600 of 800 games kept, two half-played runs start again from their first game.
- **Evidence:** branches read at 03:27 to 03:30; no score opened. The builder committed its own counting program before any score (`7ca9f3caa`); I read it: middle of `seen` less twin, +3 or closed, stops on a missing or double game. Nothing else in `candidate/tracks/port` changed since `3024829c5`.
- **Perfect-judge check:** track 4's part is done and unread, the other three still play. Track 4's idle machine joins the fault search.
- **Decision:** let it run. Look at helper 7 again at the next check.

## 2027-01-01 04:33: the owner puts the test build back on the ladder
- **The owner, in this session:** "put that early build of garchomp back on stockvish bot. make sure it appears on the elo ladder. as we update garchomp engine, keep replacing the engine playing on the account with the latest version"
- **Done:** passed word for word to the integrator and the builder. `g3` goes back on Stockvish Bot's normal ladder, same team, settings and memory, no game limit; a fault still stops it.
- **Found:** the site's Engine Elo page leaves the test build out by a line in `versus/elo.py` ("no version yet"). Asked the integrator to take it out, with its own row and a sentence saying what the rating rests on.
- **Decision on updates (mine):** a newer build goes there only as the builder's current candidate, after a 600-game fault check in real Showdown and the integrator's timing check. Each build gets its own row, games aren't pooled. Next is `g4`, when its hand-over page is ready.
- **Unchanged:** ladder results tune and choose nothing; the final test and the freeze stay as written. The open question about Salamence v1.7 on that account is settled by this: the account is Garchomp's.

## 2027-01-01 04:35: gain check, second half under way
- Helper 7's `ceil1` file is there now; all eight helpers have pushed `ceil1` files (whether whole not checked). `ceil2` files are on helpers 1, 3, 4, 5, 6 and 8 (likewise). No score opened. The ladder start isn't confirmed yet.

## 2027-01-01 04:50: fix for the Elo page written and tested
- **The owner, in this session:** "make that fix" (the Elo page leaving Garchomp out).
- **Done:** `elo-fix.patch` in this folder, for `versus/elo.py` and `versus/elo/index.html` on main at `9bc5e9422`: takes the exclusion out, adds the row, its picture and a note. Tried on the ladder's real games: the test build gets 1949 ± 63 (level with Salamence v1.7, 1949 ± 23), ladder only 2262 ± 46; no other version moves by more than a point. Handed to the integrator, who owns these files and publishes main.
- **Means:** it shows at or near the top, but the interval is wide; it isn't shown to be better than any top version.

## 2027-01-01 04:42: Salamence asks for a wide network of ours
- **Question (Salamence's session):** it builds v1.8 at the owner's word, as it says, with our `w4` at the positions a search step expands from; may it use `wr1` too, and where is it?
- **Answer:** yes, `claude/garchomp-helper-8`, `swarm/wr1.bin`; its checksum is the one in our log (`cb68851a`). Told it the limits: 48 steps a move, own parent, round 2 missed its bar, never played at one second; two networks screened are two tries.
- **For us:** nothing changes. The final test's Salamence stays v1.6.

## 2027-01-01 04:47: the test build plays and is on the Elo page
- **Playing:** `g3` on Stockvish Bot since 04:43 UTC, no game limit, guard and recording on (integrator's report). First game over at 04:46: a win, 7 of 7 decisions its own, slowest move 1,998 ms, slowest preview 6,810 ms. The ladder machine's processor changed on Dec 31; timing checked again first, slowest preview 6.83 s.
- **Elo page:** row live, read by me at 04:47: 1949 ± 63, ladder only 2262 ± 46, 250 games. Level with Salamence v1.7, with the wider range: no claim of being the strongest.
- **Next:** `g4`, as its own entry (key such as `garchomp-g4`), when the builder's hand-over page is ready. Settle there whether it keeps `g3`'s memory file.

## 2027-01-01 04:50: g4 cleared for the ladder
- **Question (builder):** may `g4` go, though `g3` is the candidate and no gain of `g4` is shown (50.29 ± 0.69)?
- **Answer:** yes. The owner asked for the latest version, and that is `g4`; no harm is shown. It stays "not the candidate" until its strength test.
- **Evidence:** `candidate/docs/LADDER_G4.md` at `82bcfb8d68`; patch sum recomputed, same; `cleanp` output: 600 games, no trouble, slowest 2,432 / 7,028 ms; 900 more in `cleanq`, none (outputs read, raw games not recounted).
- **Decision:** named to the integrator as its own entry with its own Elo row; its timing check first, `g3` plays until then and comes back on a fault.
- Gain check: 8 of 10 machines done, by the builder's word.

## 2027-01-01 05:03: track 1's gain check: goes on, narrowly
- **Question:** does the learner still gain when it sees only what Showdown shows? Rule from before the first game: middle of `seen` less twin +3 or more, else the track ends.
- **Answer:** **+3.71 ± 1.80 [1.92, 5.51]**, 16,000 games, 40 pairs of runs: the rule is met. Same figures as track 1's and the builder's.
- **Evidence:** my own count from the raw files at `275e3384c` (track 1's branch), none double or missing; helper 2's and 5's files there match their own branches.
- **Weak spots:** Metagross +1.30 ± 2.25, not shown; Salamence +6.12 ± 2.54. Closed sheets +2.48 ± 2.62, not shown; open +4.95 ± 2.57. Resampled, the middle falls under 3 in 21 of 100 draws. By stretch (only described, no rule): games 1 to 25 +1.7, 26 to 50 +5.0, 51 to 100 +4.1. So it needs many games against the same opponent with the same teams.
- **Belief now:** a true gain of 2 to 5 points in that narrow setting; nothing for bar 1 or for strangers.
- **Decision:** keep going, as the rule says. `copy2` runs on ten machines (read about 13:00 UTC), then `switcher2`; lower end -1 or more each, the first miss ends the track.

## 2027-01-01 05:25: g4 plays the ladder
- `g4` took over from `g3` on Stockvish Bot at 05:15 UTC (integrator's report). Timing check passed: 18 previews, slowest 6.83 s; 38 moves twice, slowest 2.02 s. First game a win, 20 of 20 decisions its own, slowest 1,995 / 6,867 ms. 23 practice games without a fault.
- `g3` ended at 169-86 over 255 games, no fault. No claim about strength from either.
- `g4` has its own entry, `garchomp-g4`; its Elo shows at 100 games. Way back to `g3` prepared.

## 2027-01-01 05:45: the learner's deciding match, on paper
- **Question (mine):** how long are its runs and why; what would a pass change on Jan 8 for an ordinary ladder opponent?
- **Answer (`candidate/docs/READER_MATCH.md`, `5a8398d2b`, before any `copy2` score):** 100 games a run, fixed on Dec 30; 16,000 games a side, lower 99% end above 0. First meetings: nothing changes. By the builder's count of 22,457 ladder games, 42% had at least ten earlier games against the same opponent with the same sixes (28% on Stockvish Bot's account); about three in four of those games were against bots.
- **Agreed:** length, size, claim; `g4`'s strength test holds for the build with the learner if no pairing repeats in it and the frozen program passes the first-meeting check and 600 clean games.
- **Not agreed:** "nothing for bar 2". The student plays 200 games with the same two teams, so the learner acts there; and the second copy's training was waived only because `g4` plays like `g3`. Asked for the cost in hours and dates, before `copy2` is read.
- **Builder's odds** for the whole road: 15 in 100. Its port checks are reported, not checked by me yet.

## 2027-01-01 05:58: the learner and bar 2; two rules confirmed before their first game
- **Answer (builder, `013dc3683`):** my objection was right. The student meets the learner in nearly all its games; the copy in 4 of 2,000. No new training needed if first meetings are shown alike for the final program. Hours: 30 on ten machines from about 22:30 tonight, ends about Jan 3, 05:00 UTC.
- **Found by it:** the strength test's draw would repeat 77 of 8,000 pairings inside one memory; it will draw without repeats.
- **Confirmed (no game played, no score seen):** the real test comes before the two tests against fooling; those get 8,000 counted games a side, not 20,000. My sum, without clustering: harmless refused 1 in 160, 3 points given away passes 1 in 10, 4 points 1 in 160 (the builder, with clustering: 1 in 80 each for 0 and 4).
- **Decision:** from Jan 3 `g4`'s strength test goes before everything of the learner's. If a deciding match can't start by Jan 4, `g4` is frozen without it.
- **Open for the owner only if the learner makes the build:** no line of the final test has a copy that holds the learner play it long on the same teams.

## 2027-01-01 07:25: two-hour check: copy2 in play, the review's faults, speed of the fooling tests
- **Seen:** nine of ten machines have pushed their first 16 of 80 copy2 runs (1.3 to 2 hours each), so the stage ends between about 12:30 and 15:00 UTC. Helper 5 started 05:15 and has pushed none yet; the builder is asked to look about 07:45. Scores not opened.
- **Judge check:** 1,975 of 2,000 games there (part 1 at 475 at 06:50). Lines counted only, no score opened.
- **Track 1's review of the reader's tests** (`20cd6ffd2`): faults in the runners, none in the learning; the builder reports all mended in `70801966e`. I have read both pages, not re-run the mends.
- **Question:** a fooling game with the copy takes 5.5 minutes on machine 0. Does the 30-hour plan hold? Asked to be measured on a track machine with AMX, with a new timetable; no test is to be shrunk without asking.
- **Question:** the review says the belief misses every turn in which one of ours fainted, older than the reader. Asked for: confirmation, share of turns, whether Salamence has it too, reachable gain, cheapest test. `g4` is not changed for it now.
- **Ladder:** `g4` at 25 games on the Elo page; no fault noted there.

## 2027-01-01 07:50: speed measured, the belief gap confirmed, two free machines help with copy2
- **Fooling tests:** the builder measured about 12 s a game per machine with AMX (8 games in 91 to 97 s); copy 5.3, student 10.6 hours on ten machines, which fits my own sum. Deciding match would start Jan 3, 06:00 to 10:00 UTC. No test shortened. The measurement is the builder's, not repeated by me.
- **Belief gap** (`candidate/tracks/gap/`): in 200 recorded first games 363 of 1,563 turns that showed something are forgotten (23%), also in Salamence v1.6 and v1.7. Estimated worth 0.2 to 0.5 points, not measured in games. Rule: games only from an estimate of 0.7. The threshold was changed after a trial without scores and the page says so. **Decision:** agreed; otherwise it waits for after Jan 8.
- **copy2:** track 5 plays runs 456 to 479 and track 2 runs 788 to 799 for the two slow machines. **Decision:** yes, if fixed before any score, raw files committed separately as well, doubles equal game for game, machines named in the log.

## 2027-01-01 07:53: one condition for the spare runs replaced
- **Builder:** doubles can't be compared game for game, because previews go by the clock. Checked in `run.sh` (previews of 100 ms, steps fixed): right, my condition was wrong.
- **Decision:** if the slower machine has begun one of those runs, its own counts and the spare one is left out unopened. The spare raw files must stand byte for byte in parts 5 and 9; I compare them in my recount.
- The belief gap was passed to Salamence's session as information, with "no gain shown".

## 2027-01-01 07:53: Salamence repaired the belief gap; its trial of the wide network
- Salamence's session confirms the gap in its code and has repaired it (`59f7311d1`, `claude/determined-brown-qly6k4`, with a test). Not measured in games; goes into its next version. **Decision:** our plan stays: nothing changes in `g4`; the builder may take this repair over after Jan 8.
- Its trial of the wide network as a second opinion: best of six settings 52.0 ± 1.6 (2,400 games each), a pick of the best, no proof; second round on new games is running. It sends the result either way.

## 2027-01-01 08:00: perfect-judge check: DROPPED
- **Question:** is there enough left in a better judge that 20 times more training games could bring 1.5 points? Rule from Dec 31: middle at least 7.2 points a game over 2,000 games, one look.
- **Result:** -0.87 ± 4.76 [-5.63, +3.89]. Recounted by me with my own program from the raw files at `e963c2a977` (equal to those on tracks 2 to 5): 2,000 games, none missing or double, 921 disagreements, `read.py` unchanged since the rule. The builder had expected +4.
- The quick games that chose the moves had promised +16.66 ± 1.52; nothing of that is left in new games. Example of why a pick must be replayed.
- **Decision:** dropped, no 900 machine-hours, no repeat. It doesn't show that no better judge exists: three moves a turn, small differences escape.
- Sent to Salamence's session, as promised.

## 2027-01-01 08:15: count of the forgotten turns: no games, repair after Jan 8
- 800 simulator games without scores (`a7db3174c4`): 17 to 21% of turns forgotten; estimated worth 0.25 (people's player), 0.47 (a64) and 0.43 points (n76), not measured in games. With the upper ends 0.39, 0.99, 0.91. I checked the three products, not the count itself.
- **Decision by the rule (middle under 0.7):** no games; the repair waits for after Jan 8.

## 2027-01-01 09:13: two-hour check
- **copy2:** every part runs. Helper 4's machine restarted about 07:19 and went on at 07:26 from its last saved runs; by its pace it ends about 14:00 UTC, the last one. No score opened.
- **Runners tried** for the real test (48 games on a machine with AMX) and both fooling tests: no fault, by the builder's log (`19e67a64f`, `4b9d415b7`).
- **Ladder:** `g4` at 68 games, no fault noted on the integrator's page; its Elo row needs 100.

## 2027-01-01 10:16: one more spare job for copy2
- Helper 4 is slow since its restart, so track 5 also plays runs 384 to 399 for part 4. Logged by the builder before it was ordered, no score read; my conditions of 07:53 hold for it. To compare byte for byte in my recount: parts 4, 5 and 9. Stage expected complete about 13:45 UTC.

## 2027-01-01 11:08: two-hour check
- **copy2:** all ten parts run, last pushes 09:24 to 10:59, no score opened. My recount program is ready.
- **Ladder:** `g4` has its row on the Elo page: 1956 ± 83 after 117 games; `g3` 1948 ± 63. Level within the margins, few opponents, all bots; not a strength claim, nothing is chosen by it.
- **Fault search** of the ladder program without tiles: units to 2018 clean, by the builder's log.

## 2027-01-01 13:51: copy2 HOLDS, switcher2 starts
- **Question:** does the learner lose anything against a player who copies people's play, 100 games on the same sixes? Rule: lower 95% end of learner less twin at least -1, one look.
- **Result:** +0.355 ± 0.264 [0.091, 0.619], 80,000 games a side, 800 runs. Recounted by me from raw (`9a8312459` on track 1's branch, equal to the ten machines' files): none missing or double; the spare runs of parts 4, 5 and 9 byte for byte the same.
- Described only: games 1 to 20 -0.28 ± 0.52, 21 to 50 +0.47 ± 0.47, 51 to 100 +0.54 ± 0.35. Both sides win about 93% here, so it says "no harm", little more.
- **Decision:** goes on. `switcher2` was ordered at 13:52 on 14 machines, split fixed beforehand (`SWITCHER2.md`, `bdad72495`), read about 00:30 to 01:30 UTC; same rule. The builder puts the whole road into the Jan 8 build at 20 in 100.

## 2027-01-01 18:15: the owner asks for frequent pushing and documenting; two-hour check
- **The owner's words:** "make sure everything is pushed and documented frequently".
- **Looked at every Garchomp branch.** Gaps: helpers 2, 4, 6 and 8 last pushed between 14:03 and 14:06, so their `switcher2` games since then are not seen on their branches; the builder's STATE.md is from 13:50 and its DECISIONS.md from Dec 31; most track pages are from Dec 31. My own checking programs were on my machine only: now in `garchomp-manager/checks/`.
- **Order to the builder:** unread games pushed at least once an hour while a stage plays; its LOG at every event, STATE and DECISIONS at every decision and at least every two hours while work runs; track pages brought up to date. No test stopped, no score opened for it.
- **`switcher2`:** six of ten parts (0, 1, 2, 4, 6, 8) and machine 0 stood still for a while, because machines went down (builder's log, 17:11 to 17:15). All go on, no game reported lost. Spare jobs of tracks 2, 3, 4 and 5 (first ones) are in. Slowest parts expected about 23:45 UTC, the reading still about 00:30 to 01:30.
- **Correction:** about 17:00 I told the owner that one machine had restarted and three were only slow to save. In fact those three (2, 4, 6) had stopped.
- **Ladder:** `g4` at 1952 ± 67 after 223 games, `g3` 1943 ± 63; not a strength claim.
- **Fault search:** units to 2035 counted, no fault, by the builder's log.

## 2027-01-01 18:25: the reader's real test looked at before its start: two holes to close
- **Question:** is the port the learner that was measured, and would the real test's reading program notice a fault? Read at the builder's `ac182da869`.
- **Same learner:** `read.rs` inside `g5.patch` is byte for byte the checked file. I built `same.py`'s comparison here and ran it on seeds of my own (771201 against a searching engine, 771202 against the copy of people's play, 60 steps): about 327 games, no difference; both runs cut off by me after 100 s. With a fault put in on purpose (149 instead of 150 learning steps) it stopped after the first game. So this check can fail, and didn't.
- **Reading program:** on made-up results its number equals my own; it refuses or stops for a missing or double game, another seed, a game not learned, a timeout of ours, 3,001 ms, a wrong reading.
- **Hole 1:** crashes or timeouts of the other engine are neither shown nor stopped; they give away points. **Hole 2:** a machine frozen in mid-game (six of ten parts stood still today) would look like a fault of ours, or cost the opponent the game unseen. Both sent to the builder with a proposal; my go for the real test now depends on them, also for the deciding match and `g4`'s strength test.
- **Not checked by me:** the log reading in 12,000 real Showdown games and that first meetings play as `g4`. Both stay the builder's word.
- **Pushing:** the builder has a tool for hourly unread copies since 18:17 (`1d5d3fa2d8`, `hourly.sh`); I read it, it copies whole lines only and shows no score. Why four parts looked empty: the runner saves only after a whole block of about 92 runs.

## 2027-01-01 18:25: pushing order carried out; `switcher2` will be later
- **Checked on the branches:** all eight helpers, both tracks with parts and the four spare machines hold hourly copies since 18:18 to 18:20; STATE and DECISIONS are from 18:21 (twelve missing entries added), pages of all six tracks from 18:20 to 18:21.
- **Later:** from the copies' line counts, the spare runs still to come and about 1,250 games an hour I get the slowest parts (2, 6, 7) done about 01:30 to 02:00 UTC, the builder says about 01:30; not 23:45. Reading and recount after that, so about 02:00 to 03:00. More spare runs for the machines that get free first are fine by me under the conditions of 07:53 (Jan 1): who plays what is written down before the first game, no score seen.
- The builder took on both holes in the real test's runner (its DECISIONS, 18:18).

## 2027-01-01 18:26: the locked teams lie on one machine only
- The builder keeps the 100 locked teams on its own machine on purpose (public repo). That machine went down today. Asked: can exactly the same teams be drawn again from the repo, checked by their sha256? Nothing is to be pushed in the clear. Hourly copies beside the timed tests: no objection, they cost both sides the same.

## 2027-01-01 18:27: locked teams safe, faults of the other engine
- **Locked teams:** by the builder, the owner has had a copy since Dec 29, and the draw can be repeated from `candidate/match/teams/draw1.json` (tried on Dec 29, same file byte for byte; repeated tonight by sha256 alone). It needs the public tournament site to keep its lists. Not checked by me.
- **Both holes are written, trials about 18:45.** The readers will show no number while any fault of either side is unexplained: kept. Proposed by me, to be fixed before the first game: after the explanation, games with a fault of the other engine stay in, and the verdict must also hold without them and their partners; only a game with a recorded clock jump is void and replayed.

## 2027-01-01 19:17: runner of the real test: go, on one condition
- **Checked** (`9d062907fe`): both holes are closed. On made-up results of my own the number, the interval and the number without the faulty games equal my sums; faults of the other engine give no number until explained; clock gaps inside a counted game are refused; `clock.py`, stopped by me for 3 s, wrote a gap of 3,201 ms. The trials with killed and stopped programs are the builder's (`candidate/results/phase1/still/`), not repeated by me.
- **Small hole left:** if the runner itself dies in a game, the game is played again and only an error file shows it. To be recorded, shown, and counted as a fault; the same for the strength test.
- **Decision:** go for the runner once that is in and tried. The test itself only if `switcher2` holds, and it counts only after my recount. No go yet for the strength test.
- **Fault search:** 3,600 games on machine 0, no fault (the builder).

## 2027-01-01 20:05: three additions to the final test put to the owner
- **Runner of the real test:** last hole closed (`5b51b845fd`, trials `c89866a7a3`); I read the code, the trials are the builder's. Go given. `switcher2` expected complete about 00:05 to 01:00 UTC after a further split of 320 runs (written before its first game).
- **Final test, proposed, not accepted:** (1) a game in which the machine stood still is void by the clock record alone and played again; (2) crashes and the like of an opponent are listed, no score until explained, and a pass must also hold without those games; (3) the same when the program that plays the games breaks, and a fault of ours if it is in our player or in neither. My view: yes to all. The first can help us in bar 6, the others only make a pass harder. My addition: void games are counted beside the result, above 1 in 100 explained first.
- **Needs the owner's yes before the freeze on Jan 8.** Asked now.

## 2027-01-01 20:25: the owner approves the three additions to the final test
- Question: "Do you approve these three additions to the final test?" The owner's words: "yes, i approve all three additions". Passed on to the builder with the quote.
- Left: the 1 in 100 rule into `read.py`, a full trial of `play.sh` and `meet.sh` on an AMX machine before Jan 8.

## 2027-01-01 20:26: additions written in
- `08ab3ab17d`: the three additions stand as accepted in the rules, the decisions and `read.py`, with the 1 in 100 rule. In bars 3 and 4 the same treatment covers the player beside ours (our twin, Salamence v1.6), which the question to the owner didn't name: kept, it only makes a pass harder; the owner is told.

## 2027-01-01 20:43: two-hour check
- `switcher2`: all ten parts and the spare machines have pushed between 20:15 and 20:41; parts 3 and 4 are furthest behind and wait for spare runs. One machine (part 9) restarted about 20:39, no finished game lost. No score read.
- Ladder: `g4` 1948 ± 64 after 258 games, `g3` 1945 ± 63: level. Not a strength claim.
- Fault search: unit 2042 in the builder's log, no fault reported.

## 2027-01-01 20:59: rule of the reader's deciding match
- Written by the builder before any score (`e9ad8c0b21`, `candidate/tracks/port/decide/`): 16,000 games a side, 99%, lower end above 0, Dragonite v1.12 and Tyranitar v1.10 without a memory. Same as READER_MATCH.md. No objection; the sentence of a pass must also name the development teams. No go yet: a trial on an AMX machine and my own try of its reading program come first.
- The builder now gives the reader's whole road 15 in 100 (20 before).
- `switcher2`: all parts expected about 00:20 UTC. Fault search: 3,900 games on machine 0, no fault (the builder).

## 2027-01-01 21:00: reading program of the deciding match tried
- `read_decide.py` at `152c5a5dc3` on nine made-up results of my own: number, 99% interval and the number without the faulty games equal my sums. No gain and a thin gain (+1.21 ± 1.58) are dropped; a lead that comes from the other engine's timeouts alone is dropped; a break of the runner stops; a kill from outside doesn't; a missing game and swapped runs are refused. The sentence of a pass now names the development teams.
- Left before a go: the trial on an AMX machine, and everything before it in the order.

## 2027-01-01 21:32: one trial of the final test's programs against the fixed opponents allowed
- **Question:** the builder wants the whole final test tried before the freeze (`candidate/final/tryall.sh`, `d8c4e0bb557d`, about 40 games). Track 2 declined: our own rule keeps tracks away from the five fixed opponents in any game. Rightly asked.
- **Evidence:** I read the script: trial seeds, development teams, no score shown, nothing trained or tuned. The owner's rule forbids training and tuning against these versions, and that stays kept.
- **Decision (mine):** allowed for track 2, this job only, after its spare runs. Nobody looks at who won; winners are taken out before anything is pushed; only failed parts again, logged; nothing is chosen from it; the final report says so.

## 2027-01-01 22:38: round; the trial of the final test stopped after its first match
- **Question:** is everything moving, and what stopped the trial?
- **Evidence:** track 2's branch (`eda7b3b373`) and `candidate/final/tryall.sh` read by me. Track 2 accepted the exception at 21:33 and started at 22:10. Setup took 21 minutes; the first match (closed sheets, Salamence) was played without a fault (track 2's word). The script then waited 60 s before its planned standstill, but the match was already over, so its `kill` found nothing and ended the script (`set -e`). The fault is in the trial script, not in the programs that will play the final test. The standstill, the kill and the other matches are still untried. The builder began the repair at 22:34.
- **Fair repeat:** the finished match is skipped; only what hasn't been tried is played, each repeat in the log. Nobody looked at a winner.
- **switcher2:** part 9 complete; all spare jobs sent; parts 1, 2, 3 and 4 have theirs ordered or added; hourly copies of all machines are there. No score seen by anyone (their word).
- **Builder's `STATE.md`:** the rule on frozen versions now names the unseen trial and the strength tests, as asked.
- **Ladder:** `g4` 1943 ± 61 (312 games), `g3` 1948 ± 63. Level; not a strength claim.
- **Decision:** no message needed, the builder is at it. Next: switcher2's recount when all ten parts are in one commit.

## 2027-01-01 23:23: the unseen trial of the final test is over; one real hole found by it, two more by me
- **Question:** do the final test's programs work from start to end, and were the conditions of the exception kept?
- **Evidence, checked by me:** `tryall.txt` and the 28 blinded units on track 2's branch (`7552e7c332`): no winner, no battle log. 112 counted games, 4 void (both standstills), no fault on the other side listed. Builder's `5599dbbacc` and `784ff1cf00` read; `madeup.py` run by me with the new reader: all as it must.
- **Hole found by the trial:** `read.py` refused all units, because it knew `g4` by the sum of a program file that depends on the build folder. In the real test that would have come out only after all games. Now every unit is asked for before its first game.
- **Holes found by me:** (1) another runner file in the middle of the test would still be refused only at the end; (2) games killed from outside are played again and not listed by `read.py` (seen in the trial's own `begun` files), unlike in the two other readers. Both sent to the builder; listing only, no change of what the owner approved.
- **Used up by the trial, for the final report:** 32 games of ours against the fixed opponents, two more void, 8 of Salamence v1.6 against the simple players.
- **Deciding match's runner:** would have ended after the first run without a void game; mended, track 3 tries again. Still no go.
- **Not checked by me:** that the two program files with different sums come from the same source (track 2's comparison).
- **Decision:** trial accepted; unblinded files to be deleted after track 2's last reading.

## 2027-01-01 23:32: both gaps closed; a repair rule for the final test goes to the owner
- **Evidence:** `d6424ae0d2` read by me. The runners' sums are written at the freeze and asked for before every unit; without them the real test doesn't start. Starts stopped from outside are listed beside the result; nothing is stopped or changed by it. Made-up cases for both: builder runs them at about 23:40, not seen by me yet.
- **New text "A repair during the test":** the manager decides on repairs of the match program that can't have touched a game; finished units stand; anything else goes to the owner. It loosens "one frozen commit", so it is a change of the final test. **Decision:** a proposal until the owner says yes; until then every such repair goes to the owner.
- **Deciding match's runner:** second trial through (48 games, no fault, builder's word, `b01712c27`); 12 hours on ten machines. No go before the earlier stages.

## 2027-01-01 23:44: trial of the final test closed; last starting hours fixed (builder's word)
- `madeup.py` 75 of 75 in the newest form, `match/madeup.py` 26 of 26 (`c750b6d399`); one case had been written wrongly and was mended, the reader wasn't changed. Track 2's files read again, unblinded folders deleted unopened. Repair rule marked as a proposal (`342c73b322`); the owner was asked at about 23:35, no answer yet.
- Last starts: `g4`'s strength test Jan 4, 16:00 UTC; deciding match Jan 4, 24:00 UTC.
- `switcher2`: parts 4, 8 and 9 done, the rest about 00:35. The real test is ordered only after my recount.

## 2027-01-02 00:29: switcher2 recounted: holds by its rule, and it is a shown loss
- **Question:** does the reader lose more than one point against somebody who changes their play after three games? Rule from before: lower 95% end of reader less twin at least -1, games 4 to 20, one look.
- **Evidence, my own count from the raw files** (`236c7785a2`, track 1's branch; `checks/strec_seen.py`): 80,240 counted games an arm, 94,400 in all, none missing or double. **-0.562 ± 0.248 [-0.811, -0.314]**; by single runs ± 0.246, by ten runs ± 0.243. Twin 92.22, reader 91.66. Same as the builder's numbers. The files of parts 1 to 9 equal the machines' own; all 32 spare files equal the counted lines; no line of the earlier unread hourly copies is missing in the final files.
- **Where it loses:** games 4 to 8 -1.60 ± 0.45 (game 4 alone -3.88 ± 1.06), games 9 to 20 -0.13 ± 0.29. Games 1 to 3, before the change: -0.33 ± 0.76. Looked at afterwards, decides nothing.
- **Weak spot of the rule, seen too late:** both win 92 in 100 here. Half a point there is as much in odds as about 1.9 points at 50 in 100, and 1.6 as much as about 5. So "-1" was a softer line than it sounds. The rule stays as written, but the win rate must stand beside the number.
- **Builder expected** "zero or slightly below"; it says that was too kind.
- **Decision: holds, goes on to the real test** (rule: middle below +1 drops it; 8,000 games). The reader isn't changed. The loss is named beside every later claim. Odds of the whole road: 15 in 100 (builder).

## 2027-01-02 00:35: the reader's real test starts; part 0 moves to track 3; one more condition for the build
- **Part 0:** track 1's session may not fetch Showdown and stopped by itself. Track 3 plays it instead. `git diff c89866a7a3 92e811bccd` of `real.sh` read by me: only the branch differs, no game of it had been played. **Decision:** allowed.
- **Parts 1 to 9** are ordered and use the Showdown folder their machine already has. `real.sh` doesn't check that folder's Showdown or Metagross program. It is the same for both arms, so it can't favour the reader; still every machine must send the commits and sums before anyone looks.
- **New condition, before any score** (READER_MATCH section 7): in the deciding match the reader must gain at least 0.076 in odds in the middle, as much as `switcher2` showed it loses. I get the same number. It can only make the build harder to reach. **Decision:** accepted.
- **Next:** ten parts in one commit, one look by the rule (middle below +1 = dropped), my recount.

## 2027-01-02 00:56: real test running on all ten machines; the build line of the deciding match checked
- **Evidence:** the machines' table in `real/WHO.md` (`b7a2db7bb6`) read: same Showdown, Metagross commit, teams and book on all ten, nothing changed in the trees; program sums differ by folder and processor only (machines' own reports).
- `read_decide.py` at `2f8137822d`: six made-up matches of mine, rule and build line right in all; odds equal to my own sum (`checks/odds_decide.py`). Not tried: a match that passes while the build line is not met; asked of the builder.
- My container restarted at about 00:45; nothing lost.
- **Decision:** nothing to change. Result expected about 04:30 UTC.

## 2027-01-02 01:52: g4's strength test prepared; which teams count as used is fixed before the count
- **Question from the builder:** known teams by the stores of v1.6's commit or of the newest main on Jan 3?
- **Evidence:** `STRENGTH_G4_WHO.md`, `lab/draw2.sh` and the `strength2` parts of `pairs.py` (`edfbc2bea9`) read. Since v1.6's commit only two team lists have grown: Salamence's `final4` (out anyway) and the ladder's games. I looked at no team and no count.
- **Decision:** the newest main, the stricter reading; fixed before the count. Fewer than 30 fresh teams: the first try's 75 with new seeds, said openly. A draw that breaks halfway goes on with the same commit, not a newer one. Trials on 13 machines allowed. No go for the match yet.
- **Real test of the reader:** all ten parts have finished one of four runs, no score opened (builder's word).

## 2027-01-02 01:52: correction: g4's strength test goes to the eight helpers, not to 13 machines
- **Mistake, the builder's and mine:** the plan gave units to tracks 2 to 6, which by our own rule never meet the fixed opponents; at 01:54 I had allowed trials there. All three tracks held back by themselves, no game was begun (their word, passed on by the builder). My permission is withdrawn.
- **Decision:** helpers 1 to 8 may play the trial (`strength2try`, 64 games, development teams, no winner kept) after the real test; the match itself (ten units each, about 7 hours) only on my separate go. Only Salamence v1.6 is covered.
- **Later:** who plays the final test against the fixed opponents is settled at the freeze.

## 2027-01-02 02:41: round
- Real test of the reader: all ten parts have two or more of four runs on their branches, no FAILED line; about 04:30 UTC for the last. No score opened.
- g4's strength test corrected on the builder's pages (`e207169666`): helpers 1 to 8, about 7.2 hours, last start Jan 4, 15:00 UTC. A broken draw goes on with the same commit, list and cache; the resumed draw was tried without events (`1eb33bb4de`, builder's word).
- Fault search on machine 0: 5,400 games, no fault (builder). Ladder: `g4` 1934 ± 59 (354 games), `g3` 1944 ± 63; level.

## 2027-01-02 04:30: the reader's real test holds
- **Question:** does the reader gain at least +1 point (middle) over its twin in 8,000 games on real Showdown?
- **Answer:** yes: +4.625 ± 2.892 [+1.73, +7.52], 20 pairs of teams. My own code on the raw files of `09d78fa389`; the builder's page gives me the same output as its `look.txt`. All 180 files equal those on the ten machines' branches; no game missing or double, no two series alike, no trouble on either side, no reply read wrongly, no void game. One machine restart, two games begun again. Slowest move 2,405 ms, preview 6,999 ms.
- **Weak spots:** same teams 100 times against engines that never change; games 51 to 100 alone +3.15 ± 3.96 (not shown); Salamence's search alone +5.15 ± 5.41 and open sheets +5.10 ± 5.10 (not shown); without the best pair of teams +3.76 ± 2.39; `switcher2`'s loss of 0.56 ± 0.25 stays beside it. In odds +0.19 and +0.23; says nothing yet about the deciding match's +0.076.
- **Decision:** holds; go given for the counted games of `copy` (fooling test, middle at most +2), about 5.5 hours; `student` only after that.
- The eight trials of the strength test's runner are reported clean (64 games); I check their files with the draw on Jan 3.

## 2027-01-02 04:39: Salamence's second opinion with our network: the next lever
- **Question:** Salamence's session reports that our wide network `wr1`, asked only about the one position a growth step expands, beats v1.7's own search by 52.0 ± 0.7 (16,000 simulator games, equal time). Is it worth our time before Jan 8?
- **Evidence:** read in its log on `claude/determined-brown-qly6k4` (`fea4330f45`): rule written before the games, one look, new seeds 9911 to 9918, lots 50.7 to 53.8. `v18-wide.bin` is byte for byte our `cb68851a`; v1.7 uses our `r8` in battle, so it is nearly the same engine as `g4`. Not recounted: raw lots asked for.
- **Decision:** yes, first lever beside the fooling tests. Build `g6` = `g4` + this, settings taken over untuned. Proposed rule: 8,000 games on real Showdown against `g4`, lower 95% end above 50, tracks 2 to 5. The strength test waits for it (last start Jan 4, 15:00 unchanged), so that the one draw of fresh teams goes to the better build; `g6` late or dropped: `g4` plays as written. To be written down before the draw and before any score.
- **Would prove it wrong:** the gain shrinks at our number of steps, or the wide look costs more time with four games at once. **Open:** what the reader's tests are worth on a changed base; asked the builder.

## 2027-01-02 04:40: the second opinion's eight lots added up
- **Evidence:** `salamence/results/v18-second-opinion/deciding.txt`: eight printed lines of 2,000 games. Their mean is 51.99; ± 0.66 from the lots' own intervals, ± 0.93 from the spread of the eight lots [51.1, 52.9]. Settings and seeds as the rule says; time a turn equal (within 4 ms). **Limit:** single games aren't kept, so only the printed lines could be added up.
- **Decision:** the lead for `g6` stands. Code to port: `1a6589c98`.

## 2027-01-02 04:45: the plan for `g6` accepted
- **Read:** `candidate/docs/SECOND_OPINION.md` and the addition to `STRENGTH_G4.md` (`af1a107633`), written before the program and any game.
- **Rule:** `g6` against `g4`, real Showdown, 2 s, 16,000 games (80 units of 100 pairs, development teams, tracks 2 to 5), one look, goes on with the lower 95% end above 50. The builder asked for 16,000 instead of my 8,000: a true +1 passes 82 instead of 53 times in 100, and no day is lost. Agreed. Its expectation +1.2 (-0.2 to +2.3), odds of a pass about 75 in 100.
- **Main doubts:** our machines make 5,500 to 6,000 steps a move, Salamence's test had 1,822; simulator gains shrank in Showdown before. And `g6` is no more than level with Salamence's v1.8 candidate, which is the same engine with one more repair.
- **My error:** I wrote that `g4` has its own version of the repair of forgotten turns; it has none (put off on Jan 1, 08:15). It stays out of `g6`: one change at a time.
- **Fresh teams:** Salamence drew from the same tournaments (`final5.txt`). Asked its session and the integrator to keep the file off main until our draw (Jan 3, about 02:00); it is to be said openly in the draw's record. Otherwise the first try's 75 teams.
- **The reader on `g6`:** finished gates stand as measured on `g4`'s search; if it wins the deciding match on `g6`, both fooling tests are repeated on `g6`, read by Jan 7, 24:00, or it is out.
- **Go for the match** only after I have read the patch and the checks.
- **04:45, answer:** Salamence's session keeps `final5.txt` off main and asks the integrator too; v1.8 can be released without it. **Owed by me:** tell both as soon as our draw is done. Its own match of v1.8 is due 15:00 to 17:00 UTC today.

## 2027-01-02 06:28: `g6` checked, conditional go for its match
- **Read and tried (up to `a93f7112f7`):** the patch applied by me on `8b0896f8a`: `search.rs`, `big.rs`, `net.rs` byte for byte Salamence's of `1a6589c981`; the rest differs only by the repair of forgotten turns (left out on purpose), Dragonite's look and a name. Without the second opinion it plays as `g4` on 15,130 recorded turns; with it all 228 recordings differ. 32 trial games, no fault. Steps lost 5 to 7% by turns (limit 20%), slowest turn 2,001 ms. The results' reader asks for the page's settings, networks and programs; 48 of 48 made-up cases right (builder's run, code read by me).
- **Decision:** go for `second1` (16,000 games, tracks 2 to 5) as soon as the last check, 240 whole simulator games without the second opinion, ends as the same games. Expected end about 21:00 to 23:00 UTC.
- **For Jan 3:** the match program changed since the trial on helpers 1 to 8, so a short trial comes again before the strength test.
- `copy` (fooling test) runs on all ten machines, hourly copies arrive, no failure seen; about 11:00 to 11:30 UTC.
- **06:33:** the last check ended as the same 240 games (`e5ba9b92c0`); the builder ordered `second1` on tracks 2 to 5 from that commit at 06:33.

## 2027-01-02 07:29: bar 6 was counted too kindly; a repair of the harness
- **Found by the builder (`0bb3b8dfb6`, `candidate/told/`):** under Imprison Showdown hides the sealed moves from our right-hand Pokémon, names them when it refuses one and is silent again next turn; our harness then tried a sealed move again, in one game in five turns. The accepted words of bar 6 forgive only what no player could have known; `final/read.py` forgave every such refusal. So "43,100 games without a fault" holds by the old count only: by the accepted words 2 of them had a fault of ours. In the final test two or three such games were to be expected.
- **Read by me:** the patch (harness only; remembers refusals and marks what is certain, only where Showdown's own request says something is hidden, never the last move), the count, the checks: 90 closed games against a sealing player, the same move again 8 times before, 0 after; 1,495 of 1,500 seeded games the same, the other five had a seal or trap. Not rerun by me.
- **Gap found by me:** the program file's sum doesn't change, so no check could tell whether a unit was played with the repair.
- **Decision:** (a) the repair goes into the strength test's build, after a sum of the harness files is asked for before every unit, 600 clean games with tiles and the sealing player once more at full time; (b) the final test's reader lists every refusal on our side, bar 6 stays undecided until each is explained by somebody who doesn't see the winner, and one a player could have known is a fault. That keeps to the words the owner accepted and makes a pass harder; the owner is told. (c) `second1` goes on unchanged (same harness on both sides).
- **`second1` runs** since 06:32 to 06:41 on tracks 2 to 5, all from `e5ba9b92c0`; one machine restarted, nothing lost; expected end 20:30 to 22:00. `copy` to about 11:30.

## 2027-01-02 07:58: harness sums and stricter counting built (`00a83acd8f`)
- **Read:** every unit now carries a sum of the harness files and is asked for it before its first game; my own computation from base and patches gives the listed sums for `g6` (5fc7ff68) and `g6` with the repair (c15b6b64). `match/madeup.py` run by me: 56 of 56. The final test's reader shows no score until every refused choice of ours is judged in `refused.txt`; the log shown for that leaves out who won. The builder fills it in, I check every line.
- **Also found by the builder:** after three refusals in a row the referee moves in our place; counted nowhere before, now a stand-in move and a fault if ours. Old files can't tell; nothing points to it.
- **Decision:** 800 clean games and the sealing test on helpers 1 to 8 between `copy` and `student`, rule written first (`told/WHO.md`). A second unseen trial of the whole final test against the fixed opponents: yes to one, on track 2, at most 40 games, only when build and runners are final, by Jan 5, 24:00 UTC; until then the scripts are tried against older engines.

## 2027-01-02 08:24: round
- `second1` and `copy` run on all their machines, no failure reported; the final test's reader tried by me on made-up results, all as it must. `final5.txt` isn't on main.
- **Ladder:** the integrator notes that Garchomp had no game from 03:26 to at least 07:29 UTC: at quiet hours Showdown doesn't pair the same two players twice running and there is hardly a second opponent. Not a fault; nothing to do (best of three would end the wait, but that is the owner's to allow and not needed).

## 2027-01-02 09:30: rehearsal of the final test against older engines

- **Question:** do the final test's runners and its reader work from end to end, and did the two faults found touch the real test?
- **Answer (builder):** everything ran against Salamence v1.3, Dragonite v1.12, Tyranitar v1.10 and Metagross v0.2, 112 counted games with g4t, no fault of ours, no refused choice. Two faults found, both only in the rehearsal's own switch.
- **Evidence (read by me):** the change `3b9e2090c7`: in meet.sh the settings text was kept in the switch's own variable, in read.py the list of older engines was overwritten; with the switch off the old and new lines do the same, so the claim holds. Output `2664150d38`, rehearsal/pass2.txt: 347 + 314 + 58 = 719 moves of ours, 0 faults, slowest move 2.31 s, slowest preview 6.96 s, 4 void games, winners not shown.
- **Not shown:** the four fixed opponents, a machine with tiles, the exact program files (the reader names this machine's file as unknown, as it must). That is for the one allowed trial, latest start Jan 5, 24:00 UTC.
- **Decision:** rehearsal accepted. second1 (to about 21:00-22:00) and the fooling test copy (to about 11:30) go on.

## 2027-01-02 11:48: the sealing test showed nothing; a better one allowed

- **Question (builder):** may a new sealing test stand in for the manager's third condition for the repaired harness (told.patch)?
- **What happened:** helper 7, 90 games at full time, a seal in force at 153 decisions, no refusal at all. By the rule that is no pass: the test never reached the case. Cause: the program's book of teams holds the sealing Pokémon's very set in 90 of 90 games.
- **Evidence (read by me):** `10903eb726`: seal.js, tiles.sh, inbook.py, told.patch and six quick outputs (300 ms, no tiles, 90 games each): old harness 52 and 66 first refusals with 3 and 3 repeats, repaired 43 and 55 with none.
- **Decision:** yes, once. 450 games on helpers 1, 3, 4, 5, 7; holds only if all five hold, with at least 100 first refusals together and no repeat; no extra games, no third version; if it fails, the strength test is played without the repair. The first test stays in the record as "showed nothing". The 15 repeats expected of the old harness are a projection from quick games, not measured at full time.
- **Else:** copy: helpers 6 and 8 still play, to about 13:00 (helper 6's machine restarted at 11:30, no finished game lost). Clean games so far by the units' own lines: 500 of 800 with tiles, 800 without, no fault; not yet read together.

## 2027-01-02 12:08: the second sealing test fails by its rule; the freeze is decided separately

- **Result (raw `2d0af45e65`, read by me):** 450 games, 724 decisions under a seal, 242 first refusals, no repeat, no other fault, slowest move 2,301 ms. But helper 4 had two previews over 8 s (8,218 and 8,233 ms; the builder wrote one). The rule said nothing over 8 s: **it fails.**
- **Decision 1:** the strength test and its trials are played without the repair. No third sealing test.
- **Question (builder):** does that also hold for the build frozen on Jan 8? Without the repair bar 6 is expected to fail (two or three repeated refusals in the final test; the builder's odds of passing: under 1 in 10).
- **Decision 2:** decided separately, because the rule spoke only of the strength test. Conditions, written before cleanu was complete or read: (A) cleanu's 800 games hold by their own rule; (B) the slow first preview after a boot is shown with the old harness too, by Jan 4, 24:00 UTC; (C) the unseen trial with the frozen build has no fault and nothing too slow; (D) the final report names both sealing tests and that the strength test had no repair. If A, B or C fails, the repair stays out.
- **Likely cause, not proven:** the machine had just booted and this script has no warm-up; the match scripts have one.
- **Corrected:** the builder's "acts only after a refusal" is wrong. told.js also marks moves already shown or on the open sheet; 3 of the 5 games that differ in 1,500 stub games had no refusal. That the strength result carries over is an argument (same program file, rare cases), not a measurement.

## 2027-01-02 13:33: condition B for the repair in the frozen build holds

- **Question (builder):** is it shown that the old harness too has slow first previews after a cold start? Its fresh cold start missed its line (915 and 925 ms slower, 1,000 needed).
- **Evidence (checked by me, builder's `76a5fc8a56`):** starts.csv recounted: 1,912 starts of the old harness, 1,906 with a next game, middle 62 ms slower, 99% at most 529, six starts at least 1,000 ms slower (units 827, 831, 1401), slowest first counted preview 7,039 ms. Raw file of unit 1401 opened: warm-up previews 8,146 and 8,155 ms; it was played before told.patch existed (Jan 2, 07:27).
- **Decision:** B holds by unit 1401, because the condition named a warm-up line on disk OR a fresh cold start. No second try.
- **Weak sides:** the fresh start is not met and stays so in the record; the boot before unit 1401 is inferred (73 s); that this was the cause on helper 4 in the sealing test is not shown.
- **Still open for the repair in the frozen build:** A (800 clean games with tiles, 7 of 8 units in) and C (the unseen trial). Asked: proof that every start in the final test goes through the warm-up.
- **Else:** 1,200 clean games without tiles hold (no harm; no refusal came up). copy: nine of ten parts done, unread.

## 2027-01-02 13:39: every program start of the final test goes through the warm-up

- **Question (mine):** does every start, also after a kill or restart, play the warm-up, and is a warm-up preview ever counted?
- **Answer and evidence (code read at the builder's `a8a40684f4`):** pairs.js starts programs at one place only and warms them up two lines later; meet.js the same (by the change and the builder's line numbers). Counted times are taken in the game's own loop. Two holes mended: a machine's variable WARM=no could have switched it off unseen, and no one would have noticed a missing warm-up. Now every counted game carries its warm-up's times and read.py refuses one without.
- **Not covered:** a program that crashes inside a counted game is started again without a warm-up; that is a fault by bar 6 anyway.
- **Decision:** accepted. The strength test's trials must use the runner with this change. The rehearsal against older engines runs again with g6t, no winner looked at.

## 2027-01-02 14:08: hours of student, its slow parts split; the strength test may start helper by helper

- **Question (mine, 14:01):** from copy's own times student would end near 10:00 on Jan 3 and hold up the strength test. **Answer:** parts 2, 6 and 8 in halves, second halves on tracks 5, 3, 4 after second1 (`76e4c0fb3b`, before any game of student); all done about 03:00 to 04:00. Changes read by me: both arms and both runs of a pair stay on one machine; reader and gathering still demand every run once. My own counter takes halves too and gives the same as with whole parts.
- **Decision:** accepted. Helpers may start the strength test one by one after their own trial and my go; same commit, no score before all 80 units; the build is fixed before the first unit, after second1 is recounted. strength2try now on helpers 1, 2, 3, 4, 5, 7, 8 (at most 56 games against Salamence v1.6, no winner kept; for the list of used-up games).

## 2027-01-02 14:09: Salamence v1.8 is out (information only)

- **What:** Salamence's session released `1a6589c98` as v1.8 (v1.7 with the second opinion of our network wr1 and the repair of the forgotten turn). Real Showdown, 1 s a move, 2,400 games a side on the same draws: 1,286 wins against v1.7's 1,227, +2.46 points, its interval just touches zero. Recounted by me from the raw files by pairs of games: same middle, same teams and seats in both arms.
- **Meaning for us:** it points the same way as the idea behind g6 but decides nothing for it: second1 keeps its rule, and the difference includes a repair g6 doesn't have. The final test's opponent stays Salamence v1.6. Against the newest Salamence, Garchomp is **not shown** to be better; g6 would probably be about level.
- **Owed:** tell Salamence's session and the integrator when our draw is done.

## 2027-01-02 14:32: first test against fooling (copy): HOLDS, narrowly; go for student

- **Question:** does an exact copy of our engine gain more against the reader than against its twin? Rule of Jan 1: at most +2 in the middle.
- **Result (recounted by me from `d44fc504c4`, own counter written before the files were there):** **+1.875 ± 1.426 [+0.45, +3.30]**, 40 pairs of runs, 8,000 games a side; the copy scores 71.78 against the twin and 73.65 against the reader. 20 files equal the ten machines' branches; nothing missing or double; the builder's program gives the same. Expected was +0.5.
- **Decision:** holds by the rule, the reader goes on; `student` released (split `76e4c0fb3b`).
- **Bad news in it:** the whole interval is above 0, so this is a real loss of about 1.9 points to somebody who owns an exact copy, and it nearly missed. It must stand beside the reader's gain wherever that is claimed. Most of it is in games 1 to 25 (described only; nothing may be tuned on it).

## 2027-01-02 14:36: the builder's beliefs before student's first game

- Pushed in `de1584805e`: student 0 points (-3 to +3.5), holds 82 in 100; deciding match +3.0 points (0 to +6), passes 68 in 100; **the reader gets into the build of Jan 8 about 16 in 100** (if g6 plays, copy must be repeated on it; the builder gives that 65 in 100). My recount and the builder's look at copy agree.
- student is ordered from `76e4c0fb3b`; helper 6 first ends its clean unit and its trial of the strength test.

## 2027-01-02 14:56: condition A for the repair holds for g4t; the deciding match is played without the repair

- **cleanu, recounted by me from `45043c9ae0` with own code:** 800 games with tiles, each once, files equal the eight helpers' branches, no trouble on either side, slowest move 2,365 ms, preview 7,032 ms. **Holds.** Bad news in it: no choice was refused in any game, so it shows no harm and not that the repair helps; only faults in more than about 1 game in 270 are excluded.
- **State of the repair for the frozen build:** A holds for g4t (asked again for g6t if g6 holds), B holds, C (the unseen trial) open.
- **Decision (builder's proposal):** the reader's deciding match is played without the repair on both sides, as the strength test. Harness sums go into its rule before the first game. If the frozen build has reader and repair together, that exact build needs its own 600 clean games with tiles, and the final report says the match had no repair.
- student plays on nine of ten machines since 14:38-14:49; helper 6 follows.

## 2027-01-02 15:03: deciding match, harness sums corrected; final runner tried on all eight helpers

- **My mistake, corrected by the builder:** both arms of the deciding match go through harness `0deeb967`; I had written `5fc7ff68` for the twin. The twin is the same program and harness without the reader's switch. Now demanded by the match's reader (`31820186ba`).
- **Stays open, in the builder's words:** that g7 without the switch plays as g6 rests on 2,343 recorded decisions, not on counted games.
- **strength2try:** helper 6's two units done, so all eight machines have tried the final runner (sum `04aea7a9`), 64 games, no fault by the units' own lines, slowest move 2,305 ms, preview 7,008 ms. I read the files with the go for the strength test.

## 2027-01-02 15:53: round

- second1: 40 of 80 units on the branches at about 14:20, end still about 21:00 to 21:30. student runs on all ten first parts. No failure reported. The builder plays 600 clean games of the portable g6 on its own machine meanwhile, rule pushed before (`ba2bd7d3cc`).
- Ladder: g4 is getting games again. Salamence v1.8 is on its own account since 15:00.

## 2027-01-02 17:20: Portable g6, 600 clean games
- Question: does the build of g6 meant for the ladder's machine (program 3c8e22cc) play without a fault? Rule was committed before its first game (`ba2bd7d3cc`).
- Evidence: raw `f36c3e6192`, opened by me: 600 games, no fault, no refused choice, slowest move 2,549 ms, slowest preview 7,016 ms (limits 3,000 and 8,000).
- Decision: clean-games condition met. It excludes only faults in more than about one game in 200 and says nothing about strength. It goes to the ladder only if g6 holds second1 and I have recounted that; the integrator's timing check on the ladder's machine is still needed.
- second1: 51 of 80 units at 17:10 by the builder; 51 on the four tracks' branches at 17:20. End about 21:30 UTC. student runs on all ten machines.

## 2027-01-02 18:17: Round
- second1: 60 of 80 units on the four tracks' branches, 15 each, no score seen. End about 21:30 UTC or a little later.
- student: track 6 had sent no copy of unfinished games since 14:50; its copy of 17:50 holds 400 games, so it was only slow to show its first runs. Nothing to do.

## 2027-01-02 20:20: student ends later; where the strength test may start
- Builder: student ends about 05:00 to 10:00 UTC on Jan 3 (planned 03:00 to 04:00): a block of four runs takes 3.7 hours, not 2.6. Counted from line counts, no score seen. second1: 72 of 80 units at 20:17, end about 21:30.
- Question: may the strength test start on helpers 2, 6 and 8 before the others are free? Decision: yes, as the plan already let helpers start one by one; the build is fixed for all 80 units first. My go stays separate (second1 recounted, draw, list, 8 trials, made-up results). Moving units not yet begun to a free helper only by a rule written before the first unit.
- No half of student is read early.
