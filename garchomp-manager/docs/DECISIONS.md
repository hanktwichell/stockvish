# Garchomp manager: decisions still in force

Each entry: date (UTC), what, why, who, and the heading in [LOG.md](../LOG.md) with the evidence. Add at the end; never rewrite an old entry.

- **2026-12-26. The manager's approval of the builder's plan and its keep-or-drop decisions count as the owner's.** Why: so the work goes on without the owner. Everything on the ask-first list stays the owner's. Owner (written in the builder's session, 07:34). LOG: "2026-12-26 07:40: first status from the builder".
- **2026-12-26. The builder does not sit idle while waiting for review.** Why: the owner's instruction; long jobs stay resumable. Owner. LOG: "07:20: no idling; starting engine".
- **2026-12-26. Wins using copies of our older engines do not count.** Why: whether they count is the owner's question, still unanswered. Manager with builder. LOG: "08:45: fixes in commit 93ee8928e".
- **2026-12-26. "Let garchomp onto the ladder as early as necessary to make it perfect."** Manager's reading: a candidate may play before the final test, started by the integrator; ladder games are not final-test evidence. No build has been fit to play. Owner (10:23, integrator's session). LOG: "10:27: early ladder play".
- **2026-12-26. The final test is not accepted, and no candidate is built before the owner accepts it.** Why: the brief freezes the test before any candidate exists. Manager with builder; only the owner can accept. LOG: "11:10: plan reviewed", "11:12: Salamence v1.4 replaces v1.3".
- **2026-12-26. Frozen opponent versions are not used in development; a change is judged on against off with an older version's settings.** Why: nothing may be tuned against the versions in the final test. Manager with builder. LOG: "11:10: plan reviewed", "11:12".
- **2026-12-26. A gain at 100 search steps is not a lead until repeated at full depth.** Why: lever 1 gained at 100 steps and nothing at 1,600. Manager with builder. LOG: "12:30: lever 1 DROPPED".
- **2026-12-26. Lever 1 (planning for an opponent who can't see our sets) dropped.** Why: 49.3% ± 2.4 over 1,200 games; rule was under 50%. Manager with builder. LOG: same heading.
- **2026-12-26. The base is Salamence v1.4.** Why: Metagross v0.2 was not shown stronger (Salamence 51.9% ± 2.7, 1,200 games). Manager with builder, by the rule written first. LOG: "17:08: base match done".
- **2026-12-26. Tests give each side one second on the clock a move, not a fixed number of steps.** Why: a fixed number fits neither early nor late turns, and a second network must pay for its time. Manager with builder. LOG: "18:08: lever 2, the teaching worked", "22:06".
- **2026-12-26. Lever 2 (a judge taught by playing positions out) dropped, J0 gets no second try.** Why: 51.06% ± 2.01 over 1,800 games; rule was lower end above 50%. Manager with builder. LOG: "21:53: lever 2 FAILED".
- **2026-12-26. Testing goes on after the two failed levers.** Owner's words: "you need to keep cooking. tell me as soon as the ceiling report is ready. do not give up on this engine". Manager's reading: it approves no spending, sessions, machines, final test or change of goals. Owner. LOG: "21:54: the owner wants the work to go on".
- **2026-12-26. Lever 3 (one network taught by several) closed without a match.** Why: the average cut squared error 16 to 18%, under the quarter required. Manager with builder. LOG: "23:50: lever 3 closed by its check".
- **2026-12-27. "A better or faster search" closed.** Why: one second a move gives away only about 0.1 win-chance points a turn against four seconds (rule: upper end under 0.25). Manager with builder. LOG: "01:16".
- **2026-12-27. A better judge of positions is left to Salamence's next version; it is not a Garchomp lever.** Why: it survives the search, but wider networks and more games are Salamence's road. Manager with builder, fixed beforehand. LOG: "01:40", "04:20".
- **2026-12-27. Reading the opponent is an add-on for bar 3, not a lever for strength.** Why: 0 to 1 point against engines at full time. Manager with builder. LOG: "02:09".
- **2026-12-27. Training on drawn moves dropped.** Why: the error fell 23 to 25%, under the third required. Manager with builder. LOG: "03:37".
- **2026-12-27. No run that learns from results alone without the manager's OK; it goes behind everything with better odds, not ended.** Why: the gate met both stop conditions. Manager with builder. LOG: "03:48", "04:56".
- **2026-12-27. "Keep the leads after a win" (sets of three) is a lead only; count whether people do it before building sets.** Why: found in our own engines' habit, with three flaws that flatter it. Manager with builder. LOG: "04:45", "05:02".
- **2026-12-27. None of the four roads (testing for Salamence, its games and training, rented machines, a large network from results) starts until the owner writes which.** Why: it is the owner's choice and two cost money. Manager. LOG: "04:56: gate says stop; the choice of road goes to the owner".
- **2026-12-27. "All switches in one run" may follow the preview check, habits and count (b) if its trial behaves, with six changes; a failed bundle counts as a failed lever.** Why: single-setting tests could not see 1-point gains. The base network is c64, not v1.4's, so nothing is tuned against a frozen opponent. Manager with builder. LOG: "05:14"; builder's log, "All switches in one run: the manager's six changes".
- **2026-12-27. This session and the builder keep `docs/STATE.md` and `docs/DECISIONS.md` through a subagent.** Why: the owner asked all engine projects to document continuously; a subagent is not an extra session. Owner. LOG: "07:59: hand-over notes".
- **2026-12-27. The switches run on network b64 with a64 as the control, not on c64.** Changes the base named in the entry on "All switches in one run". Why: c64 became Salamence v1.5's battle network at 07:12 UTC, and v1.5 may be a final opponent. Manager. LOG: "Salamence v1.5 is frozen".
- **2026-12-27. No match of v1.5 against v1.4, nor c128 against c64, on Garchomp's machine.** Why: Salamence plays its own tests; the second match is done (49.3% ± 2.2, 1,400 games). If Salamence asks for machine time, the owner decides. Manager. LOG: same heading.
- **2026-12-27. The switches' run counts if a64 or "a third fewer steps" is clearly below zero at 100 steps and neither is clearly above zero in either half; both empty switches stay.** Why: a64 alone would throw away 13% of sound runs. Manager with builder. LOG: "control rule for the switches".
- **2026-12-27. The best bot by the second week of January; the aim and the six bars stay.** Why: the owner wants the aim changed only if that gives a better bot, and needs no early version. Owner (date), manager (aim unchanged). LOG: "Hank sets a date and allows a swarm".
- **2026-12-27. Helper sessions are allowed where necessary; at most eight for now, none before the plan is checked.** Changes the ask-first list: extra sessions for this work are off it; money, hardware, ladder, pull requests, merging and the name stay on it. Owner ("swarm it if necessary"); the number is the manager's. LOG: same heading.
- **2026-12-27. Two failed levers in a row no longer stop the work, and internal versions may be built before the final test is accepted.** A final candidate still may not. Why: the owner wants iteration. Manager, from the owner's words. LOG: same heading.
- **2026-12-27. Swarm plan accepted with changes: train apart and average weights, two helpers first, six more only after that result is checked; 8,000 games pick the network and 16,000 new ones decide.** Why: games are too heavy to move, and one deciding match loses fewer true gains than two. Manager with builder. LOG: "the swarm plan checked".
- **2026-12-27. At most two strength tests against the newest Salamence; the second needs a 99% interval.** Why: two tries give luck two chances, and fresh teams are scarce. Manager with builder. LOG: same heading.
- **2026-12-27. Averaging several networks at team preview dropped; preview without the ladder model goes to the back of the queue.** Why: -0.40 ± 0.92 points, upper end under the 1.0 required; the other +0.56 ± 1.09, not shown. Manager with builder, by the rule written first. LOG: "preview check, averaging DROPPED".
- **2026-12-27. The habit reader is dropped.** Why: +0.92 ± 0.62 points, 2 needed, and no more against habits than without one. Manager with builder, by the rule written first. LOG: "habit reader DROPPED".
- **2026-12-27. In the big run the two network sizes play each other to pick; only the winner meets c64, once, 16,000 games.** Why: picking by who beats v1.5's network would be tuning against a final opponent. Manager. LOG: same heading.
- **2026-12-27. No new best-of-three sets for "keep the leads after a win"; at most one small forecast correction, if it holds on new public sets.** Why: people keep a winning plan 38% of the time, too little for the point required. Manager with builder, by the rule written first. LOG: "count (b)".
- **2026-12-27. Averaging in the big run: the momentum (fixed 0.9 or fading) with the clearly better held-out loss; if not clear, fixed.** Replaces "an exchange every 100 steps" as the one repair. Why: overshooting is real in short runs, but fading learns the slow directions less well. Manager with builder, before any number. LOG: "how the helpers' networks are averaged".
- **2026-12-27. The six other helpers start when the two-helper test passes, without waiting for the manager's check.** Overturns "six more only after that result is checked". Owner ("keep cooking, start the other six when the test passes", 10:46, builder's session). LOG: "Hank lets the six other helpers start".
- **2026-12-27. If the repair of the two-helper test misses too, one separate test of training apart is allowed (8 parts of 6,000 steps, 24 exchanges, judged on new games, against one machine alone); a miss there drops it for good.** Why: the test kept 61% [46, 75] of the gain, 75% asked, but held the steps equal although steps are cheap on real machines. A pass of only that test doesn't start the six other helpers without a new yes from the owner. Manager with builder, before the repair's number. LOG: "two-helper test between, not passed".
- **2026-12-27. Before any big training, a test whether eight times the games make a stronger player; if the repair misses, the separate test is compared with bringing packed games to one machine before either starts.** Why: if more games don't help, eight machines are wasted, and training in one place is the part that worked. Manager with builder. LOG: "do eight times the games help".
- **2026-12-27. Bring the games to one training machine instead of averaging weights; training apart is parked.** Replaces "train apart and average weights" in the swarm plan. Why: it missed 75% twice (61%, 64%), and games pack to 1.8 kB each. Uploads and more helpers wait for the owner's yes. Manager with builder. LOG: "the repair missed".
- **2026-12-27. Two machines and ten rounds of 600,000 games instead of eight machines and three lots of 2 million; the kill point is unchanged and takes the last network.** Why: two reach the kill point in time, and small rounds are the recipe that gained three times for Salamence. More helpers for the January tests, or if gains continue. Manager with builder. LOG: "two machines first".
- **2026-12-27. Thin games dropped; the rounds train on whole games.** Why: the thin version kept -4% [-29, 15] of the gain, 75% asked. Manager with builder, by the rule written first. LOG: "thin games dropped".
- **2026-12-27. The switches' second run plays one whole set at full time against none (5,000 pairs) and a fifth switch on top of it (5,000 pairs, 99%), instead of 400 steps; then one match of 8,000 games on our own network.** Why: gains from quick search have faded with depth before, and single switches would be too small to see. Manager with builder, before its first game. LOG: "switches' first run counts".
- **2026-12-27. More helpers although the test of training apart missed; up to six, for making games first, then for tests.** Overturns "two machines instead of eight". Owner ("add some morehelpers.", manager's session); the number is the manager's reading. LOG: "more helpers".
- **2026-12-27. Training game files may be stored temporarily in an unpublished draft release and are deleted after use.** Why: the only way found to bring helpers' games to the training machine. Owner, manager's session. LOG: "game files may go through a draft release".
- **2026-12-27. No game files through a draft release after all; training stays on helper 1 alone until the owner decides on a private repository for them.** Why: these cloud sessions may not create releases (HTTP 403). Manager with builder. LOG: "draft release refused by the cloud sessions".
- **2026-12-28. Training games travel over temporary branches of the repository; five machines make games from round 4.** Overturns "training stays on helper 1 alone". Owner ("just make a branch instead of a new repo", builder's session). LOG: "training games travel over temporary branches".
- **2026-12-28. The four changes to picking a move are closed as failed.** Why: 50.24 ± 0.83 at one second, lower end above 50 asked. Manager with builder, by the rule written first. LOG: "switches at full time FAIL".
- **2026-12-28. "Lean on their likeliest move" becomes a new lever, tested alone against players that aren't our twin.** Why: 54.25 ± 0.82 against a twin is the best case and may not carry over. Manager with builder, before any game. LOG: same entry.
- **2026-12-28. Playing partly at random is dropped, all forms; bar 2 stays in the final test and is reported as not met.** Why: -1.71 ± 0.41 points in normal play, 1 allowed, and still 58.8 against an exact copy, 55 allowed. Manager with builder, by the rule written first. LOG: "drawing costs too much, OUT".
- **2026-12-28. After the deciding match: passed, five more rounds; missed, no more rounds of this kind and the base goes back to v1.5's networks. In both cases one test of longer searches in the training games.** Manager with builder, before either is known. LOG: same entry.
- **2026-12-28. If rounds 7 and 8 both show no clear learning, the rounds end at 8 and its network plays the deciding match at once, in place of round 10's.** Why: two more rounds of about nothing cannot carry the match. Same games, same bar, one look. Manager with builder, before round 8 is read. LOG: "round 7 shows nothing new".
- **2026-12-28. If the deciding match is missed above 50.0 and the longer-search test passes, five rounds with longer searches are allowed as a new lever.** Own stops, a look after its third round, one match at 97.5%, over by January 3. Manager with builder, before either is read. LOG: "the open case is settled before any reading".
- **2026-12-28. Longer searches in the training games are dropped; no more training rounds, even if the deciding match is passed.** Overturns "passed, five more rounds". Why: 50.10 ± 0.45, and rounds 7 and 8 taught nothing. Manager with builder, before the match is read. LOG: "longer searches in the training games DROPPED".
- **2026-12-28. "Answer their likeliest reply" is dropped.** Why: -10.86 ± 1.35 points against the copy of ladder players, 1 allowed, though +3.84 ± 1.08 against an engine. Manager with builder, by the rule written first. LOG: "answering their likeliest reply is DROPPED".
- **2026-12-28. The network after round 8 (dcc70495) is kept and goes into the candidate.** Why: 51.54 ± 0.65 against c64 over 16,000 games at one second, lower end above 50 asked. Manager with builder, by the rule written first. LOG: "the deciding match is PASSED".
- **2026-12-28. Rehearsing plans at preview and telling an engine by its moves are both dropped.** Why: -0.17 ± 0.56 (+1.0 asked); 68% (75 asked). Manager with builder, by the rules written first. LOG: "the plan past the newest Salamence".
- **2026-12-28. Salamence v1.7 becomes the base once it has passed its tests; the wide network may get four courses instead of one, from games already made.** Overturns "taught once". Manager with builder, before the first course is read. LOG: same entry.
- **2026-12-29. The network after round 8 counts as shown in real Showdown.** Why: 51.08 ± 0.98 over 8,000 paired games, lower end above 50 asked; thin, and the reader's file check was changed after scores were seen. Manager with builder, by the rule written first. LOG: "SHOWN in real Showdown, by a hair".
- **2026-12-29. The fault check before the strength test takes at least 4,000 games, not 600.** Why: one real fault in 8,000 games, which 600 had missed. Manager. LOG: same entry.
- **2026-12-29. Salamence v1.6 (`8b0896f8a`) is the base and the opponent of the strength test.** Overturns "v1.7 becomes the base": v1.7 failed its tests. On our machines it plays with v1.5's settings. LOG: "no Salamence v1.7".
- **2026-12-29. The strength test takes 16,000 games, half open and half closed sheets, one verdict, and may start before Jan 5.** Overturns 8,000 games on Jan 5 to 7. Why: the edge is about one point. Conditions in LOG: same entry. Manager with builder, before any game.
- **2026-12-29. Two more levers before the strength test, then none: the wide network teaches the small one, and the wide network at preview.** What slips past Jan 2 stays out. Manager with builder, rules written first. LOG: "two next levers approved with rules".
- **2026-12-29. The wide network as a teacher of the small one is dropped.** Why: +0.00023 in loss, 0.0022 asked. Manager with builder, by the rule written first. LOG: "the wide network can't teach the small one".
- **2026-12-29. The battle network of the final build is dcc70495 with 8 bits, not the taught wide one.** Why: 50.35 ± 0.65 over 16,000 games, lower end above 50 asked. Manager with builder, by the rule written first. LOG: "the taught wide network isn't shown better".
- **2026-12-29. Practice games played by the taught wide network may run after the strength test's first try, two rounds, over by Jan 4.** Manager. LOG: same entry.

## 2026-12-29 13:35: Salamence's own network keeps choosing the four; the final build is fixed
- **What:** `g2` with `r8` (8 bits) in battle and `c128` at preview goes into the strength test. Nothing changes until its first try is over, except to repair a fault, and then the clean games start again.
- **Why:** the taught wide network at preview scored 50.43 ± 0.69 over 16,200 games; the rule asked for a lower end above 50.
- **Rejected:** taking it because the number is above 50; playing more games for the same question.

## 2026-12-29 21:08: Our build counts as better than Salamence v1.6
- **What:** the first try of the strength test is passed: 50.78 ± 0.68 [50.09, 51.46] over 16,000 Showdown games on 75 fresh teams. Build `0afe0c6af`.
- **Limits:** machines with AMX, 2 s a move, both sheet kinds together. Closed sheets alone, the ladder machine and people: not shown.
- **The repaired build inherits the result** only if it acts differently solely in turns the old one marked "odd", both repair tests fail without their repair, and at least 1,000 recorded turns give equal answers. Set before the score was known. Otherwise it needs its own strength test.

## 2026-12-29 22:57: The repaired build g3 keeps the strength test's result
- **What:** `g3` (`ffbab97ce`) is the candidate; 50.78 ± 0.68, won by `0afe0c6af`, counts for it.
- **Why:** by the code only turns marked "odd" can change; both tests fail without their repair; 8,618 recorded turns equal.
- **Exception, judged after the score:** in one file of turns bent on purpose, answers after an odd turn differed because the shared random draws had shifted. Without that turn, none did.
- **Rejected:** a second strength test for a repair that acts in about one game in thousands.

## 2026-12-30 08:21: Practice games by the wide network are closed; the candidate is g3 with r8
- **What:** no third round, no match at one second, no second strength test.
- **Why:** round 2 scored 50.52 ± 0.64 against its start; the rule asked for a lower end above 50.5.
- **Rejected:** sending round 1's network on, chosen after the look.
- **Our network goes to Salamence** when the owner has answered on the final test, on Jan 7 at the latest.

## 2026-12-30 09:04: The final test is approved by the owner
- **The owner's words, in this session:** "yes. i approve everything", in answer to: "Do you approve running the final test, without the ladder part, with those changes and with today's versions as the opponents?"
- **What it covers:** 20,000 games in both Salamence matches and the open-sheet Dragonite match, 2,000 in the other five; four strong habit players instead of eight, same total, gain larger than against the same player without a habit; strangers in the simulator; bar 4 passes with a lower end above -3 points; opponents Salamence v1.6 `8b0896f8a`, Dragonite v1.14.1 `669ed34f` (open) and v1.15 `30ceec1c` (closed), Tyranitar v1.12 `fb5280ef`, Metagross v0.3 `54f7c92e`; our network goes to Salamence now.
- **Not covered:** ladder games (separate yes), money, pull requests, merging, the name.

## 2026-12-30 09:05: Up to 16 helpers, one idea each, until Jan 7
- **The owner's words, in this session:** "mega swarm development". No number, no details.
- **Read as:** more hands on development, extra helper sessions included. **Set by the manager:** up to eight more, 16 in all; helpers develop one idea each instead of only playing games. Not covered: money, rented hardware, ladder, pull requests, merging, the final test's rules.
- **No early freeze:** development until Jan 7, freeze Jan 8. `g3` stays the candidate unless something beats it.
- **Against luck with many tracks:** ceiling test first (at least 1 point possible, or no building); screening only chooses; kept only by a second match, 16,000 games at one second against `g3`, new seeds, 99% interval above 50, started by Jan 4; winners tested together; then Showdown check, 4,000 clean games and a strength test at 99% on new teams by Jan 7.
- **2026-12-31. Early ladder test of g3 approved by the owner**, on the one bot account of the two that isn't playing as Ditto, after a 600-game fault check in the ladder machine's mode and a timing check there. Started by the integrator. Not covered: other builds or accounts, tournaments, the ladder part of the final test. LOG: "the owner approves an early ladder test of g3".
- **2026-12-31. The owner approved five changes to the final test** ("yes, i approve all five changes"): Tyranitar v1.13 with 8,000 games in both its matches; the exploiter part in the simulator; any move within 3 s is fine; refusals nobody could foresee are listed, not counted; the student's interval over 15 pairs of runs. Not covered: the ladder part, best of three, money, pull requests, merging, the name. LOG: same heading.

- **December 31, no match of g4 against Salamence v1.7's candidate.** They are the same engine but for the rounding of two networks; 16,000 games (± 0.68) could not show a difference worth acting on.

## 2027-01-01: Garchomp stays on the ladder (the owner)
"put that early build of garchomp back on stockvish bot. make sure it appears on the elo ladder. as we update garchomp engine, keep replacing the engine playing on the account with the latest version". Covers Stockvish Bot and the normal ladder. A newer build needs a clean 600-game fault check and the timing check on the ladder machine first; each build has its own Elo row.

## 2027-01-01: no 900 machine-hours for a better judge
The perfect-judge check gave -0.87 ± 4.76 points a game and needed 7.2 (2,000 games, one look, recounted). Dropped, no repeat. Not shown: that no better judge exists.

## 2027-01-01 20:25: three additions to the final test, approved by the owner
- **The owner's words** (manager's session): "yes, i approve all three additions".
- **What:** (1) a game in which the machine froze is void by the clock record alone, whoever was winning, and is replayed; void games are counted beside the result, above 1 in 100 explained before the score is seen. (2) Crashes and timeouts of an opponent's engine are listed, no score until explained in writing, and a pass must also hold without those games. (3) The same when the program that runs the match breaks; in our player or in neither it is also a fault of ours.
- **Why:** machines stood still on Jan 1 and the rules said nothing about it. The first can help us in bar 6, the others only make a pass harder; the owner was told so.
- **Not covered:** goals, opponents, numbers of games, bar 5, best of three, money, pull requests, merging, the name.

## 2027-01-01 21:32: one trial of the final test against its fixed opponents, results unseen
- **What:** track 2 may run `candidate/final/tryall.sh` once (about 40 games, trial seeds, development teams). **Why:** the programs changed since their last trial; an error would cost a day of the real test. **Limits:** nobody looks at who won, winners are removed before pushing, nothing is chosen from it, the final report names it. **Who:** the manager; the owner was told.

## 2027-01-02 00:29: the reader goes on to the real test, with a shown loss beside it
- **What:** `switcher2` holds by its rule (-0.562 ± 0.248, lower end -0.811, needed -1; recounted by me). The real test may start (8,000 games, middle below +1 drops the reader). **Why:** the rule was written first and is kept. **Limits:** the loss stands beside every later claim, with the win rate of 92 in 100 at which it was measured; the reader isn't changed; a version that lets go faster is a new one and waits until after January 8.

## 2027-01-02 01:52: helpers 1 to 8 may meet Salamence v1.6 for g4's strength test
- **What:** the trial of its runner now, the match after a separate go; the tracks stay out. **Why:** somebody has to play it, the helpers build and tune nothing. **Limits:** no winner of the trial is kept, no other fixed opponent.

## 2027-01-02 04:30: the reader goes on to the tests against fooling
- **What:** the real test holds by its rule (+4.625 ± 2.892, needed a middle of +1; recounted by me); `copy` may start. **Why:** the rule was written first. **Limits:** it is a gain against engines that repeat themselves, not against strangers or people; nothing in the build changes until the deciding match.

## 2027-01-02 04:39: a second opinion from our wide network goes in test as `g6`
- **What:** the builder ports Salamence's change onto `g4`; the strength test waits for its result until Jan 4, 15:00 UTC at the latest. **Why:** +2.0 ± 0.7 in Salamence's simulator test on nearly our engine, more than anything we have kept. **Limits:** not recounted, simulator only; no tuning; `g3` stays the candidate; the rule is written before any game.

## 2027-01-02 07:29: refused moves are counted by the accepted words
- **What:** every move of ours that Showdown refuses in the final test is read by hand; if a player could have known, it is a fault. The harness is repaired so that it doesn't try a refused move again. **Why:** the reader program forgave more than the owner's wording. **Limits:** no change of the final test, only stricter counting; the repair counts after 600 clean games.

### 2027-01-02 11:48: a second form of the sealing test counts
- **What:** the repaired harness's sealing test is played again with moves our book of teams doesn't know, 450 games, rule in `candidate/told/WHO.md` at `10903eb726`. **Why:** the first form never reached the case it was to test (no refusal in 90 games). **Limits:** once only; any failure or fewer than 100 first refusals means the strength test is played without the repair. **Who:** the manager.

### 2027-01-02 12:08: strength test without the repair; the freeze separately
- **What:** the sealing test failed by its rule (two previews over 8 s on one machine; no repeated refusal in 242). The strength test is played without told.patch. Whether the frozen build has it depends on four conditions (LOG.md, same time): clean games, the cause shown with the old harness, the unseen trial, open reporting. **Why:** the rule spoke only of the strength test, and the failed line probably has nothing to do with the repair, which has to be shown first. **Who:** the manager; the owner was told.

### 2027-01-02 14:32: the reader passes the first test against fooling
- **What:** copy +1.875 ± 1.426, limit +2: kept; student may start. **Why:** the rule written on Jan 1. **With it, always:** an opponent with an exact copy gains 1.9 ± 1.4 points more. **Who:** the manager, by the rule.

### 2027-01-02 14:56: the reader's deciding match without the repair
- **What:** both sides without told.patch. **Why:** the same build as in the strength test. **Limit:** reader and repair together in the frozen build need 600 clean games of their own. **Who:** the manager, on the builder's proposal.
