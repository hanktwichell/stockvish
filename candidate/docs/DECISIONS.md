# Garchomp: decisions

Added to at the end; an overturned entry gets a new one that names it. All dates 2026, UTC. Details: [`LOG.md`](LOG.md), by section heading.
"Manager" decisions on plans and keep-or-drop count as the owner's (the owner's word to the builder, Dec 26 07:34, in the manager's log).

## Dec 26: build from the best engine we have, no sixth copy (base first Salamence v1.2, then v1.4)
- **Why:** the owner's brief: five generations share one design (each turn solved as a small game over guessed hidden sets), and more thinking time, bigger networks, more self-play and search tuning have mostly stopped helping. Base: the strongest measured engine; Metagross would take it only if clearly ahead.
- **Evidence:** v1.4 51.9 [49.3, 54.6] against Metagross v0.2 over 1,200 games ([`PLAN.md`](PLAN.md) section 2; log, "Base match done"). Not shown stronger.
- **Rejected:** Metagross v0.2 as base. **Who:** builder, rule written first; manager approved.

## Dec 26: order of work approved; the final test stays a proposal
- **What:** levers 1, 2 (with a kill test) and 3 with keep-or-drop rules; on/off with an older Salamence's settings; a failed cheap test counts as a failed lever; two in a row: stop and write the ceiling. [`FINAL_TEST.md`](FINAL_TEST.md) is not accepted and nothing is built as a candidate before it is.
- **Why:** only the owner can accept the final test. **Who:** manager; final test: waits for the owner.

## Dec 26: rules on frozen versions
- **What:** the frozen versions are met only in the final test and are in nothing fitted (no v1.4 replies, no network n122 in anything fitted). Older ones (n76, older Salamence, Dragonite v1.8) are allowed.
- **Why:** bar 1 asks for opponents never trained or tuned against. **Evidence:** [`FINAL_TEST.md`](FINAL_TEST.md), "What development may use".
- **Rejected:** choosing settings by who beats v1.4's network (see the switches, Dec 27). **Who:** builder and manager, from the owner's brief.

## Dec 26: a candidate may play the ladder before the final test, started by the integrator
- **What:** recorded in the manager's log (10:27) from the owner's words in the integrator's session: "let garchomp onto the ladder as early as necessary to make it perfect". Ladder play still needs the owner's word at the time. No build exists ([`LADDER.md`](LADDER.md)).
- **Who:** owner; reading of it: manager.

## Dec 26: copies of older engines stay out of the bot
- **Why:** they would beat only ourselves, not people (builder). **Evidence:** +4.5 ± 4.7, not shown.
- **Who:** treated as no until the owner answers.

## Dec 26, 12:27: lever 1 dropped (plan for an opponent who can't see our sets)
- **Why:** rule "under 50% drops it". **Evidence:** 49.3 ± 2.4 at 1,600 steps after 54.2 at 100 (log, "Lever 1 at full search depth").
- **Rejected:** a Showdown match anyway. **Follows:** a gain at 100 steps is no lead until repeated at full depth. **Who:** builder's rule, manager.

## Dec 26, 14:48 to 19:02: lever 2 tested inside the base, by the clock; `J0.5` carried
- **What and why:** teach and test Salamence's own judge, since a result in Metagross's engine would say nothing about the base; one second a move for both sides, since steps differ widely by turn; the choice `J0` v `J0.5` (295 to 305) read as `J0.5`, because a draw had been meant as an equal score; no second try for `J0`.
- **Who:** builder, approved by the manager.

## Dec 26, 21:52: lever 2 dropped; two failed levers, stop and report the ceiling
- **Why:** rule "lower end above 50". **Evidence:** 51.06 ± 2.01 [49.04, 53.07] over 1,800 games (log, "Lever 2 has FAILED").
- **Rejected:** testing `J0` as a second try. **Who:** builder's rule, the brief.

## Dec 26, 21:54: keep going
- **What:** the owner: "do not give up on this engine". A third lever. Approves no spending, machines, sessions, ladder play, pull request, merge, final test or change of goals.
- **Why:** reason not given. **Who:** owner; reading: manager. Overturns the stop above.

## Dec 26, 23:47: lever 3 (one network taught by several) closed without a match
- **Why:** its check needed 25% less squared error; it gave 16 to 18%. **Evidence:** log, "Lever 3's check: FAILED".
- **What follows:** with no match played it isn't a third failed lever. **Who:** manager.

## Dec 27: other checks closed or parked, each by its rule
- **Better use of one second** (longer search): closed (log, "What one second of thinking gives away").
- **Drawn moves as the judge's missing games:** not passed (log, "C: ...").
- **A better judge as a lever of our own:** none; it survives a one-second search (-16% [-23, -9]), so wait for Salamence v1.5 (log, "A3"). **Who:** manager's ruling.
- **Learning from results alone:** gate STOP, both conditions; puts it behind everything with better odds, not "closed for ever" (log, "The gate for learning from results").
- **Check 1, sets of three:** passes as a lead; the dumb rule goes on; next count (b) on people (log, "Check 1", "Four points").
- **Who:** builder's rules, sent to the manager; manager's order of work.

## Dec 27, 02:08: reading the opponent is an add-on for bar 3 only
- **Why:** it can't bring bar 1; best honest reading of an engine at full time was -0.2 ± 3.4 (log, "Reading the opponent").
- **Rejected:** reading as the way to a stronger bot. **Who:** builder's paper, asked for by the manager.

## Dec 27, 04:55: four roads put to the owner; none starts until the owner chooses
- **What:** (1) this machine tests for Salamence, (2) also makes games and trains a wide network, (3) rented machines, (4) a large network taught by results. Builder would take 1. Also the owner's: which Salamence is the opponent.
- **Why:** money, the machine and the opponent are the owner's to decide (log, "Half page for the owner"). **Who:** waits for the owner.

## Dec 27, 05:06: count (b) rule changed before anything was counted
- **What:** 4,000 replays of people and 1,000 against our bots instead of 7,500 and all; G alone passes nothing, E quoted first; open intervals mean "not shown", no second helping; check 2 step 2 at 900 games a habit, 1,800 a control.
- **Why:** 4,000 give about ± 3 points, enough; the smaller sizes of check 2 were about the noise. **Who:** manager.

## Dec 27, 05:13: the builder's "how far is our move from the best one" withdrawn
- **Why:** on made-up data it couldn't find the planted room (only to ± 1 point a turn), so its rule could never fire (log, "My proposal withdrawn").
- **Who:** builder; manager accepted.

## Dec 27, 05:16: all switches in one run, with changed marks
- **What:** every small search setting as a random switch in the same games; base network `c64`, not r8; the first run only finds candidates, and **only the second run's numbers are quoted**; gains corrected for time; trial first; bundle of 4,400 games at one second.
- **Why:** r8 is v1.4's, maybe a frozen opponent; each player in run one carries about seven odd settings.
- **Rejected:** settings tried one at a time (± 3 to ± 6). **Who:** manager's six changes, two of the builder's.

## Dec 27: order of the queue
- **What:** preview check, check 2 step 2, count (b), switches' trial, switches.
- **Why:** reason not given beyond the preview check having the best odds of giving something usable (log, "Learning from results alone at a larger scale"). **Who:** manager.

## Dec 27, 08:02: four decisions after v1.5 was frozen (no number of these tests had been seen)
Log, "Four decisions of the manager's after v1.5 was frozen". **Who:** manager, all four.

## Dec 27, 08:02: the 13-hour match is struck; no v1.5 v v1.4 match here
- **Why:** Salamence played `c128` against `c64` at one second: 49.3 ± 2.2 over 1,400 games. A v1.5 v v1.4 match: Salamence has its own, and it would be a meeting of two possible final opponents.
- **What:** the question to the owner about road 1 is withdrawn. **Rejected:** v1.5 v v1.4 at 2 s as a replacement.

## Dec 27, 08:02: switches on `b64`, control `a64` (overturns "base network `c64`" above)
- **Why:** `c64` is v1.5's battle network and v1.5 becomes an opponent if it passes its test; settings chosen by who beats it would be tuning against it. Second run and bundle match on `b64` too.
- **Limits:** `b64` is `c64`'s parent; a gain must still be shown on the network we would play with. The control is weaker (87 against 95 of 100 sound runs): put to the manager, rule unchanged until answered.

## Dec 27, 08:02: the preview check is led by way 3 against way 2 and way 4 against way 0
- **Why:** its rule of 00:29 for the case that v1.5 brings a preview network, which it does.
- **What:** way 1 v 0 only described; way 2 v 0 is Salamence's gain, no lever of ours; a way-4 pass must repeat on top of `c128`.

## Dec 27, 08:01: the waiting queue script replaced
- **What:** `after.sh` had started nothing; `lab/queue/after2.sh` took over, with the switches' new networks. It still waits for the preview check.

## Dec 27, 08:03: the switches' run may be carried by either of two known losses
- **What:** it counts if `a64` or "a third fewer steps" is clearly below zero in the first half, and neither is clearly above in either half; time is priced within the same half, at the dear end where the price isn't known.
- **Why:** with `a64` alone 13 of 100 sound runs would be thrown away (5 with `b64` before). The price: a tool that sees nothing gets through 5 times in 100 instead of 2.5.
- **Who:** builder's proposal; manager agreed and added the rule for time. Settles the point left open in "switches on `b64`" above. No number seen.

## Dec 27, 08:05: new date and plan; two failed levers no longer stop the work (overturns the stop rule in "Dec 26: order of work approved")
- **What:** the best bot by Jan 8 to 14, better than the newest Salamence at the least; aim and six bars unchanged. Self-play on up to eight helper sessions; two first, six more only after the manager has seen their result. Not covered: money, rented hardware, more ladder play, pull requests, merging, the name.
- **Why:** the owner wants a stronger bot even if it misses the benchmarks, and more machines are the one lever with a known, if slow, return. **Who:** the owner; reading of the owner's words by the manager. Plan: [`SWARM.md`](SWARM.md).

## Dec 27, 08:42: starting from Salamence's round-10 networks is allowed
- **What:** we may train on from `c64`/`c128`. It must be said openly, as a limit on what a win over Salamence means. **Rejected:** starting from nothing (costs days). **Who:** manager and Salamence's session.

## Dec 27, 09:08: averaging judges at preview dropped; preview without the ladder model back of the queue
- **Evidence:** −0.40 ± 0.92 and +0.56 ± 1.09 points over 600 pairings, one look (log, "Preview check"). Counts as a small idea, not a main lever. **Who:** by the rule; the manager confirmed the numbers with its own program.

## Dec 27, 09:36: the habit reader dropped
- **Evidence:** +0.92 ± 0.63 points over eight habits, rule asked for 2; the gain was larger against a player without a habit. **Rejected:** building it in for bar 3. **Who:** by the rule (builder; manager informed).

## Dec 27, 09:38: count (b) fails, no new sets
- **Evidence:** 1,475 previews after a win: E +0.99 [+0.54, +1.45], G +0.60 and +0.43 [+0.03, +0.81], both asked to be +1.0 or more. People keep a winning plan 38% of the time, v1.4 expects 25%. **Rejected:** building sets that repeat plans on purpose. **Open, manager:** one line in the memory for "the same after a win". **Who:** by the rule (builder).

## Dec 27, 09:19: a helper without AMX is replaced, not adapted
- **What:** the first helper 1 landed on a processor without the matrix unit; its session was closed and a new one started. **Why:** without AMX the network runs several times slower and games aren't identical, so the comparison would break. **Rejected:** a second build with its own reference. **Who:** builder.

## Dec 27, 10:47: six more helpers start as soon as the two-helper test passes (overturns "six more only after the manager has seen their result")
- **What:** pass by the rule of 08:45, or by its one repair with the same marks. No pass, no helpers. Never more than eight running. **Who:** the owner, directly to the builder.

## Dec 27, 12:10: one separate test of training apart, only if the repair misses
- **What:** eight parts of 6,000 steps against one machine alone, judged on 60,000 new games and 32,000 quick ones; any miss drops training apart for good. If only this one passes, the six helpers wait for the owner's yes. **Why:** steps are cheap on real machines, the first test held their total equal. **Rejected:** trying several settings. **Who:** the manager's rule (log, "The separate test of training apart").

## Dec 27, 12:37: the repair missed; no further helpers; games instead of weights is the builder's advice
- **Evidence:** fading momentum keeps 64% [53, 75] of the gain, asked 75%; quick games 50.7 ± 0.9 against one place (log, "The repair"). **What:** the six don't start. First `worth.sh` (do eight times the games help?), then the manager picks between weights (needs the separate test) and packed games (log, "Two roads"). **Rejected:** starting on the strength of the quick games alone. **Who:** by the rule (builder); order by the manager.

## Dec 27, 12:47 and 13:39: ten small rounds on two machines, games brought together (replaces the big run on eight, three lots of 2 million)
- **Evidence:** training apart missed twice; games pack to 0.5 to 2 kB; eight times the games 51.5 ± 0.45 (32,000 quick games). **What:** ten rounds of 600,000 games by the newest player, same kill point, two helpers; six more only for the January tests or if gains haven't flattened after the kill point. **Why:** six more machines are worth about half a point in training. **Rejected:** three lots of 2 million; the separate test of training apart. **Who:** builder's proposal, manager's yes with three conditions (log, "Ten small rounds"). Uploading waits for the owner.

## Dec 27, 14:48: thin games dropped, whole games are sent
- **Evidence:** share kept −4% [−29, 15], asked 75% (log, "Thin games"). **Rejected:** another way of thinning. **Who:** by the rule (manager: no second recipe).

## Dec 27, 23:44: four more helpers, for the full-time run of the switches (overturns "no further helpers")
- **What:** helpers 3 to 6 share the run with this machine by fixed pair numbers; rule, arms and single look unchanged. Two more only when they have work. **Why:** the owner wrote "add some morehelpers." in the manager's session; the run ends about 19 hours sooner and frees this machine for building. **Rejected:** six at once (the other jobs have no program yet); training games on them (nothing is uploaded before the owner allows it). **Who:** owner, manager (what they do), builder (how many).

## Dec 27, 23:46: no draft release; helper 1 plays the rounds alone for now
- **Evidence:** HTTP 403, a rule of the cloud sessions (log, "Draft release: allowed by the owner, refused"). **Rejected:** trying other ways round without asking. **Open, owner:** a separate private repository for the files. **Who:** builder, by the manager's order to stop at a refusal.

## Dec 28, 00:50: training games travel over temporary branches of our repository
- **What:** each helper sends on the branch it already has, a single commit replaced each time; five machines from round 4. **Why:** the owner: "keep cooking, just make a branch instead of a new repo". **Rejected:** a private repository (the owner said no), one branch for all (writers would throw each other's files out). **Who:** owner (branch), manager (five machines), builder (how).

## Dec 28, 05:06: the switches are closed as failed; one of them becomes a lever of its own
- **Evidence:** the set of three 50.24 ± 0.83 at one second (10,000 games); "answers their likeliest replies" on top 54.25 ± 0.82, against our own twin. **What:** no match of the set; the second, alone, is tested against Metagross's search and the network that copies people. **Rejected:** quoting the +4.25; saving the lever with it. **Who:** by the rule; the new test by the manager (05:09).

## Dec 28, 05:12: 8-bit weights for the wide network are Salamence's work
- **Why:** it is its next piece of work and nothing should be built twice. It tells us the result either way. **Who:** both sessions, asked for by the manager.

## Dec 28, 06:10: drawing on four kinds of turn is out
- **Evidence:** -1.71 ± 0.41 over 40,000 games, allowed was 1. **Proposed, not decided:** no other form of drawing is tested, bar 2 is reported as not met. **Who:** by the rule; the proposal waits for the manager.

## Dec 29, 01:42: the strength test has 16,000 games, half open sheets, and may start earlier
- **Evidence:** our edge is about one point (51.08 ± 0.98 in Showdown); 8,000 games show that about every second time; Salamence has no v1.7. **What:** 16,000 games, 8,000 closed and 8,000 open, one verdict, against v1.6 `8b0896f8a`; start once network, build and 4,000 clean games are there (log, "The strength test: rule set"). **Rejected:** 8,000 games around Jan 5; the ladder settings of v1.6 on machines with AMX. **Who:** builder's proposal, manager's yes with open sheets added.

## Dec 29, 08:52: the small network fights in the final build, with 8 bits
- **Evidence:** the taught wide network against it 50.35 ± 0.65 over 16,000 games at one second; the rule asked for a lower end above 50. Teaching the small one with the wide one brought +0.00023 of loss, asked 0.0022, and is closed. **What:** `r8` (`dcc70495`), `w8=1`. **Rejected:** taking the wide one because 50.35 is above 50. **Who:** by the rules; the manager confirmed the second.

## Dec 29, 08:22: every fresh team that isn't reserved goes to the first try
- **What:** 100 for the final test by a hash order, all others (at least 70) for the first try of the strength test, a second try gets only teams that turn up later. **Why:** 170 teams are usable, 35 a try were thin. **Who:** the manager's proposal, agreed.

## Dec 29, 13:30: Salamence's own network stays at preview; the final build is fixed
- **What:** build `g2`, `r8` in battle with 8 bits, `c128` choosing four and leads. The taught wide network `w4` is in no part of it.
- **Why:** rule "lower end above 50". **Evidence:** 50.43 ± 0.69 [49.74, 51.12] over 16,200 games (log, "The preview match: MISSED").
- **Rejected:** taking it anyway because the middle is above 50. **Who:** builder's rule, approved by the manager before the match.

## Dec 29, 21:12 and 21:22: after the strength test: repair, ladder-steps check, clean games, wide rounds
- **Evidence:** 50.78 ± 0.68 against Salamence v1.6, recounted by the manager. **What:** the two faults are repaired; the strength result counts for the repaired build only on three conditions ([`../repair/README.md`](../repair/README.md)); then the ladder-steps check, 4,000 clean games, and the wide rounds by their written rule, over by Jan 4. A winner of the rounds enters only with a Showdown check, clean games and a strength test at 99% on new teams, all by Jan 7. **Rejected:** a new lever; arguing on Jan 7 about anything unfinished. **Who:** the manager.

## Dec 30, 08:20: the wide rounds are closed; g3 is the candidate
- **Evidence:** round 2's network 50.52 ± 0.64 against its start, needed a lower end above 50.5. **What:** no match at one second, no second strength test; `g3` is the build to be frozen. **Rejected:** taking round 1's network (51.19) to the match instead: picking after the look. **Who:** by the rule of Dec 29.

## Dec 30, 09:04: the owner says yes to the final test
- **The question** (Garchomp manager's session, 08:21 UTC): "Do you approve running the final test, without the ladder part, with those changes and with today's versions as the opponents?" **The owner's words** (same session, 09:04 UTC, read there by the builder): "yes. i approve everything".
- **What was asked** (as the manager had put it to the owner): bar 1 with 20,000 games in both Salamence matches and in Dragonite's with open sheets, 2,000 in the other five, pass line unchanged; bar 3 with the four strong habit players (1, 2, 4, 8) instead of eight, twice the games each, same total, the gain also larger than against the same player without a habit, strangers in the simulator; bar 4 with a lower end of the difference above -3 points; the student exploiter must also show that learning helps it; opponents fixed as of Dec 30: Salamence v1.6 `8b0896f8a`, Dragonite v1.14.1 `669ed34f` (open) and v1.15 `30ceec1c` (closed), Tyranitar v1.12 `fb5280ef`, Metagross v0.3 `54f7c92e`; Salamence gets our network once it is answered (done 09:05).
- **Not approved, because a separate yes was announced for it:** ladder games. Money, pull requests, merging and the name stay with the owner.
- **Before the first game** (manager, 09:04): the rules' commit read by the manager; the 16,000 clean games and the student's look read; every runner of bars 1 to 4 tried in miniature on development teams and other seeds; the readers written and tried before any result exists; build, networks and settings frozen by hash. Jan 8 is the latest date, not the goal.

## Dec 30, 09:05: "mega swarm development"
- **The owner's words** (same session, read there by the builder): "mega swarm development". No number, no details. **The manager's reading:** up to eight more helper sessions, 16 in all, each developing one idea; no money, no hardware, no ladder. **What:** development until Jan 7, freeze Jan 8, instead of freezing early; kept is only what wins 16,000 games at one second against `g3` at 99% on new seeds. **Rejected:** freezing on Jan 1 or 2; adding gains up on paper. **Who:** the owner's words, the manager's rules.

## Dec 31, 04:20: the owner accepts five changes to the final test
- **The question** (Garchomp manager's session, 04:07 UTC): "Do you approve these five changes to the final test?" **The owner's words** (same session, 04:20 UTC, read there by the builder): "yes, i approve all five changes".
- **The five, as the manager had put them:** (1) Tyranitar: the newest version, v1.13, instead of v1.12, with 8,000 games in each of its two matches; (2) the exploiter part in our simulator instead of real Showdown; (3) any move within 3 seconds counts as fine; (4) a move refused because of something no player could have known is listed, not counted as a fault; (5) the learning exploiter's 30 sets of games are treated as 15 pairs. With the fifth they were told that it was noticed after seeing the trial's scores, that Garchomp wasn't in that trial, and that it makes a clear pass and a clear fail both easier to reach.
- **Not covered:** the ladder part (bar 5), best of three, money, pull requests, merging, the name. The sentence that bar 5 and best of three weren't played stays beside every result.
- **Still not frozen:** rules and build are frozen together on Jan 8. A newer release of one of the four engines before then changes nothing unless the owner says so.

*The entries from here to Jan 1, 18:15 were written on Jan 1, 18:20, from the log; until then they stood only there.*

## Dec 31, 03:28: an early round of `g3` on the ladder
- **The owner's words** (Garchomp manager's session): "yeah put it on stockvishy or stockvish bot, whichever isn't playing as ditto". **What:** 250 games on Stockvish Bot, done 17:11, 165-85, all nine opponents bots. **Who:** the owner; the integrator played it. No strength claim, nothing tuned on it. Page: [`LADDER_HANDOVER.md`](LADDER_HANDOVER.md).

## Dec 31, 08:48: no match of `g4` against Salamence v1.7
- **Evidence:** they are the same engine but for the rounding of two networks ([`SALAMENCE_17.md`](SALAMENCE_17.md)); expected 50.0, a pass would be luck. **Rejected:** 16,000 games hoping for it. **Who:** builder's advice, the manager's decision. Whether "better than Salamence" means v1.6 or always the newest is the owner's to say (asked by the manager).

## Dec 31, 11:08 and 12:13: track 6 dropped, track 1 halved
- **Track 6** (searches ten times as deep in the preview's table): 50.30 ± 1.35, needed 51.0. **Track 1, opponents who change teams:** -0.38 ± 1.66, needed +2, closed; that was the half that could have helped bar 1. **Track 1, one six throughout:** +6.71 ± 2.88, needed +3, goes on. **Who:** by the tracks' rules, recounted by the builder.

## Jan 1, 01:21: track 1 plays only what Showdown's log shows
- **Why:** its learner had been told every exact choice, which Showdown doesn't tell; found on paper by track 1 before the copy stage was read. **What:** the old copy stage stopped unread; new form `seen` ([`../tracks/port/`](../tracks/port/README.md)); first the gain (+3 or more in the middle), then `copy2` and `switcher2` (lower end -1 or more). **Who:** the manager's word, the builder's order of the stages.

## Jan 1, 04:32: Garchomp goes back to Stockvish Bot, always the latest build
- **The owner's words** (manager's session): "put that early build of garchomp back on stockvish bot. make sure it appears on the elo ladder. as we update garchomp engine, keep replacing the engine playing on the account with the latest version". **The manager's rules for it:** this account and the normal ladder only; a build goes there only after 600 clean games in real Showdown; any fault stops play and the earlier build returns; nothing is tuned or chosen on the score, and it counts for no bar; no shared memory of the other bots without the owner's own yes. `g4` is ready ([`LADDER_G4.md`](LADDER_G4.md)) and waits only for the integrator's timing check. `g5` doesn't go there.

## Jan 1, 04:57: the reader goes on, narrowly
- **Evidence:** seen less twin +3.71 ± 1.80 [1.91, 5.51], needed +3 in the middle. Not shown against Metagross's search (+1.30 ± 2.25) nor with closed sheets (+2.48 ± 2.62); a repeat of the same size would land under +3 about one time in five. **Who:** by the rule, recounted by the builder and the manager.

## Jan 1, 05:41 to 05:56: how the reader could get into the build, and what comes before it
- **What:** real test on Showdown (40 runs of 100 games an arm, dropped under +1, no second try), two tests against fooling (dropped if an exploiter gains more than 2 points), a deciding match of 16,000 games a side (99%, lower end above 0), last start Jan 4 ([`READER_MATCH.md`](READER_MATCH.md)). **From Jan 3 on `g4`'s strength test ([`STRENGTH_G4.md`](STRENGTH_G4.md)) comes before everything of the reader's;** if that costs the reader Jan 4, it is out. A reader doesn't rescue a `g4` that fails. **`g4` itself stays unchanged until Jan 8.** **Who:** the manager, on the builder's page, before any score of `copy2`.

## Jan 1, 07:59: the perfect-judge check is dropped
- **Evidence:** -0.87 ± 4.76 points a game, needed 7.2 ([`../judge/`](../judge/README.md)). **What:** the 900 machine-hours for 20 times more training games aren't asked for; no repeat. **Who:** by the rule; the manager confirmed.

## Jan 1, 08:15: turns the engine forgets on Showdown get no games
- **Evidence:** 0.25 to 0.47 points by estimate, not measured in games, all under the 0.7 set beforehand ([`../tracks/gap/`](../tracks/gap/README.md)). **What:** no repair before Jan 8. **Who:** by the rule.

## Jan 1, 13:48: `copy2` holds, `switcher2` starts
- **Evidence:** +0.355 ± 0.264 [0.091, 0.619] against a player who copies people's moves, needed a lower end of -1 or more; recounted by the builder and the manager. **To be quoted as:** "no harm against somebody who copies people's play; a third of a point more, not a reason to ship by itself; nothing in the first 20 games." **What:** `switcher2` on 14 machines since 13:52 ([`SWITCHER2.md`](../tracks/port/SWITCHER2.md)). **Who:** by the rule.

## Jan 1, 18:15: everything that plays is pushed every hour
- **The owner's words** (manager's session, passed on by the manager): "make sure everything is pushed and documented frequently". **Why now:** six of ten machines had stood still that afternoon, and four had pushed nothing for four hours, because the runner saves only after a block of about 92 runs. **What:** every machine that plays sends a packed copy of its unfinished games to its own branch at least every hour ([`../tracks/port/hourly.sh`](../tracks/port/hourly.sh)); `LOG.md` at every event, this page at every decision, `STATE.md` at least every two hours while something runs. The same for the real test, the tests against fooling and the deciding match. **Who:** the owner; the details from the manager.

## Jan 1, 18:18: two holes in the real test's runner must be closed before its first counted game
- **What:** (1) a crash, timeout, restart or fallback of the *other* engine is shown for each arm and stops the test until explained, like ours; (2) what happens to a game during which the machine stood still is written down beforehand and decided without the score. The same for the deciding match and `g4`'s strength test. Rule, size, seeds and bar of the real test stay. **Who:** the manager, who had read and tried the runner; the earlier go for the real test now depends on both.

## Jan 1, 19:17: the go for the real test's runner, once a third hole is closed
- **What:** the manager tried both readers on results of their own and found them right, and one hole: if the program that plays the games breaks by itself, the game was played again with hardly a trace. Such a break must be written down, shown, and counted as a fault; once that is in and tried, the runner has its go without asking again. The test starts only if `switcher2` holds, its games count only after the manager's recount; no go yet for `g4`'s strength test. **Done:** `5b51b845fd`, tried by 20:05 (`LOG.md`). **Who:** the manager.

## Jan 1, 20:25: three additions to the final test accepted
- **Asked** by the manager: "Do you approve these three additions to the final test?" **The owner's answer,** 20:25:17 UTC in the manager's session, seen there by the builder: "yes, i approve all three additions".
- **What** ([`FINAL_TEST_DETAILS.md`](FINAL_TEST_DETAILS.md), section "Three additions"): (1) a game during which the machine stood still is void by the clock's record alone and is played again; void games stand beside the result, and above 1 in 100 no score is shown until they are explained in writing; (2) a crash, timeout, restart or stand-in move of the other side is listed, no score until explained, and a line must also pass without those games; (3) a break of the program that plays the games is treated the same way, and in our player or in neither it is a fault in bar 6. Goals, opponents and numbers of games stay. The owner was told that the first one can help us and that the code hasn't been through a full run.
- **Covers** only these three. In bars 3 and 4 the code treats a fault of the player beside ours (our twin, Salamence v1.6) like one of the opponent; the question to the owner named only opponents. It can only make a pass harder. **Left before Jan 8:** `play.sh` and `meet.sh` tried as a whole on a machine with AMX.

## Jan 1, 21:32: the final test's programs are tried once with about 40 games against the fixed opponents, unseen
- **Asked** by the builder after track 2 had declined the job, rightly: the tracks' rules forbid the five fixed opponents "in any game, fit or look". **What:** track 2 may run `candidate/final/tryall.sh` once, after its spare runs, this job only. Trial seeds, development teams; nobody looks at who won, and the winners are taken out of every row (void rows and logs too, `candidate/final/blind.py`) before anything is pushed; only a failed part is repeated, each repeat logged; nothing is chosen or argued from it except repairs of the programs that play and read the test; track 2 doesn't work on the engine's play afterwards. Helpers stay away from the fixed opponents. **The final report must say** that the eight matches were tried beforehand with about 40 games whose results nobody saw.
- **Why:** both runners have changed since the last trial (Dec 30), and a fault found on Jan 8 would cost a day. **Who:** the manager.

## Jan 1, 23:20 to 23:35: the trial is accepted, and how a runner may be repaired during the final test
- **The trial of the final test's programs is accepted as played** (the manager, 23:20): nothing of it is played again, nothing is argued from it but repairs of the programs that play and read.
- **Stands, since it only tightens or shows:** every unit's first game waits for the reader's yes, which since the freeze includes the sum of the runner itself (`final/runners.txt`); every game begun again after a stop from outside is listed beside the result.
- **PROPOSAL, waiting for the owner:** the section "A repair during the test" in [`FINAL_TEST_DETAILS.md`](FINAL_TEST_DETAILS.md): a needed repair of a runner's file is decided by the manager, who reads the diff and runs the made-up case itself, and finished units stand as played. It loosens "one frozen commit" and gives the manager a decision the owner hasn't given. **Until the owner's yes every such repair goes to the owner before any further game.** **Who:** the manager; the owner is being asked.

## Jan 2, 00:29: `switcher2` holds with a real loss; the real test starts
- **Evidence:** -0.56 ± 0.25 [-0.81, -0.31], needed a lower end of -1; recounted by the builder and the manager. **To be quoted beside every later claim for the reader:** "Within the line set beforehand, but a real loss: 0.56 ± 0.25 points over games 4 to 20 against somebody who changes their play after three games (both versions win about 92 in 100 there, so it weighs more than the same half point in an even match), 1.6 points in the five games after the change; simulator games."
- **What:** the real test, 8,000 games on ten machines, runner `c89866a7a3`, dropped under +1 in the middle, one look; the manager's recount before it counts. **Who:** by the rule; the manager, who also saw too late that a line in points is softer at 92 in 100 than it sounds.
- **Written down before any score of it** ([`READER_MATCH.md`](READER_MATCH.md), section 7): to go into the build the reader must also gain at least 0.076 in odds in the deciding match, as much as it loses here (the builder's line, accepted by the manager at 00:38); a reader that lets go faster is a new one and isn't built before Jan 8.

## Jan 2, 01:54: how the fresh teams for `g4`'s strength test are drawn
- **What:** known are the stores of the newest main at the draw, the training pools, the ladder's games and both files of the first draw; one draw, and a broken one goes on with the same commit of main. Fewer than 30 fresh teams: the first try's 75 with new seeds, said in the result's sentence. **Who:** the manager, on the builder's question, before any count.
- **The go for the match needs,** in one commit: the draw with its record and sum, the list of pairs without a second meeting, all eight machines' trials, `match/madeup.py` with the new sum; then the manager tries the reader itself.
- **Only helpers 1 to 8 play it** (the builder, 01:52): the tracks may not meet Salamence v1.6. **The manager, 01:55: yes** for the trials after the real test, and for the match in principle, with a separate go; v1.6 only. Its word about trials on tracks, 01:54, is withdrawn by itself.
- **Hours:** about 7.2 on eight machines, so the match starts by Jan 4, 15:00 UTC (before: 16:00), or the reader is out. The deciding match uses the same eight and can have tracks 2 to 6 as well.

## Jan 2, 04:30: the reader's real test holds (recounted by the manager)
- **Evidence:** +4.62 ± 2.89 [+1.73, +7.51] over 8,000 games on real Showdown, needed +1 in the middle, no fault on either side; `results/phase1/real/`, raw committed unread in `09d78fa389`, recounted by the builder with separate code.
- **What follows by the rule:** the two tests against fooling, the copy first; then the deciding match, which alone says whether the reader goes into the build of Jan 8 (+0.076 in odds). Nothing in the build changes now. **Who:** the rule of Jan 1; the manager, who recounted it (+4.625 ± 2.892) and gave the go for `copy` at 04:30.

## Jan 2, 04:39 to 04:45: one match for `g6`, and what it means for everything else (the manager)
- **What:** `g6` = `g4` and a second opinion of our wide network, found by Salamence's session. One match against `g4`, 16,000 games on real Showdown, 95%, one look; kept only if the lower end is above 50. Over 20% of the steps lost: no match, the manager hears it. Rule: [`SECOND_OPINION.md`](SECOND_OPINION.md). **The go for the match itself is still missing:** it comes after the manager has read the patch and the checks.
- **The strength test is played once, by `g6` if it has held by then, otherwise by `g4`** ([`STRENGTH_G4.md`](STRENGTH_G4.md)). If the one that plays fails, `g3` stays.
- **The reader:** tests passed on `g4` stand "as measured on `g4`'s search". Deciding match on `g6`; if won, both tests against fooling again on `g6` from Jan 5, read by Jan 7, 24:00 UTC, otherwise `g6` goes without it.
- **Not in it:** the repair of forgotten turns (after Jan 8). **Said with every report:** it doesn't make Garchomp better than Salamence's newest, which has the same change.

## Jan 2, 06:28: the go for `second1`, with conditions (the manager)
- **Go** for the match of `g6` against `g4`, after the patch, the checks and the cost had been read. All four tracks play from one commit, `e5ba9b92c0`.
- **No look before all 80 units are committed unread.** The manager recounts from that commit.
- A track that falls behind may hand units to another of the four, or to track 1 or 6 once the tests against fooling don't need them, as long as nobody has seen a score and the program's sum there had a trial. It is logged.
- **The strength test needs new trials on Jan 3:** `pairs.sh` has changed since `strength2try`, so helpers 1 to 8 play two units of four games again with the final runner (`strength2btry` if `g6` has held, otherwise `strength2try`).

## Jan 2, 07:29: refused moves: yes to the repair, with conditions, and a stricter bar 6 (the manager)
Asked at 07:26 to 07:30 ([`../told/README.md`](../told/README.md)).
- **The repair (`told.patch`) goes into the build of the strength test:** `g6t`, or `g4t` if `g6` fails. Conditions:
  1. Before any counted game, a sum over the harness a build plays with stands in every unit's `match.json` for both sides, the expected sums stand in the reader by hand, and it is asked before the first game of every unit in `pairs.sh`, `play.sh`, `meet.sh` and `decide.sh`, with a made-up case "right program, old harness: refused". `second1` stays as it is.
  2. 600 clean games with tiles and no refusal repeated, on helpers in the gap between `copy` and `student`. If `g6` holds, its own 600 clean games are played as `g6t`.
  3. The sealing test once more with tiles at 2 s: 90 closed games, the same move again 0 times, no stand-in or illegal move, no timeout.
  4. If any of these fails, the strength test is played without the repair and bar 6 is reported as it then is.
- **Bar 6 is read more strictly than proposed:** every refused choice of ours is listed and judged by somebody who doesn't know who won; one that a player could have known is a fault; until all are judged bar 6 is "not decided" and no score is shown ([`FINAL_TEST_DETAILS.md`](FINAL_TEST_DETAILS.md), "Refused choices"). No new yes of the owner needed: it keeps to the accepted words and makes a pass harder. The manager tells the owner.
- **`second1` goes on unchanged:** both sides have the same harness.
- "43,100 games, no fault" was by the old count; by the accepted words two of them have a fault of ours. Salamence's session gets the finding and the patch; what it does with it is its own decision.

## Jan 2, 07:58: one more trial of the final test, and who judges refused choices (the manager)
- **One second trial against the four fixed opponents,** to try the thing we freeze: after the strength test and, if the reader gets that far, after its deciding match; latest start Jan 5, 24:00 UTC. Track 2 only, development teams, trial seeds, at most 40 games, no winner looked at or pushed, one sentence in the final report beside the first trial. No third one without asking.
- **Until then the same small form against older engines** (Salamence v1.3, Dragonite v1.12, Tyranitar v1.10, Metagross v0.2): no permission needed (`OLDER=1`, `final/older.sh`).
- **Refused choices in the final test:** the builder fills in `refused.txt` before any score, the manager checks every line against the game's log before the reader is run.
- Three refusals in a row after which the referee moves count as written (a stand-in move). 800 clean games and the sealing test as in [`../told/WHO.md`](../told/WHO.md): yes.

## Jan 2, 11:48: a second form of the sealing test (the manager)
Asked at 11:47, because the first form (90 games at full time, helper 7) never met a refusal: the program's own book knew every sealed set ([`../told/WHO.md`](../told/WHO.md)).
- **Yes, the new form counts as the third condition of 07:29,** from commit `10903eb726`: 450 games on helpers 1, 3, 4, 5 and 7, read once and together, whole outputs pushed. No games added, under 100 first refusals is no pass, one failure means the strength test without the repair, no third form.
- The log and the final report say that the first form showed nothing. "About 15 repeats with the old harness" is a projection from quick games, not a measurement at full time.

## Jan 2, 12:08: the sealing test has failed; the repair and the frozen build (the manager)
Asked at 12:07, after the second form failed by its rule (two previews over 8 s on helper 4, 8,218 and 8,233 ms; 242 first refusals, none repeated).
- **The strength test, its trials and `pairs.py`: without the repair.** No third sealing test.
- **The build frozen on Jan 8 is decided separately.** The repair is in it only if: **A.** `cleanu`, 800 games, holds by its own rule, read once, today (again for `g6t` if `g6` holds); **B.** by Jan 4, 24:00 UTC, the cause of the slow previews is shown with the old harness: the first preview after a cold start at least 1 s slower than the same program's next warm one, with the list of every start looked at; **C.** the one trial against the four fixed opponents is played with exactly the frozen build, without a fault, nothing over 3 s or 8 s; **D.** the final report names both sealing tests with their outcomes and says that the strength test was played without the repair.
- If A, B or C fails, it stays out and bar 6 is reported as it then is.

## Jan 2, 13:33: condition B holds (the manager)
Asked at 13:33, after the list of all 1,912 recorded starts of the old harness and one fresh cold start.
- **B holds by unit 1401 of the fault search** (helper 8, 73 s after its container's run had started): first previews 1,301 and 1,282 ms slower than the next, up to 8,155 ms, with the old harness, before the repair existed. The condition named two ways joined by "or", and this is the first. No second cold start.
- **Said openly beside it:** the fresh cold start stays not met by its own rule (915 and 925 ms, needed 1,000); the boot before unit 1401 is inferred, not recorded; it isn't shown that this is what happened on helper 4 in the sealing test.
- **For the final test:** every start of a program goes through the warm-up, and its previews are never counted. Checked; two holes closed (`a8a40684f4`): the switch `WARM=no` is dropped by the runners, and `read.py` refuses a counted game whose programs show no warm-up.
- Still open for the repair in the frozen build: A and C.

## Jan 2, 14:32: `copy` holds, narrowly; `student` goes (the manager)
- **Evidence:** the exact copy's points against the reader less those against its twin: +1.88 ± 1.42 [+0.45, +3.30], needed at most +2 in the middle; raw `d44fc504c4`, read once at 14:31, recounted by the builder and the manager (all 20 files equal to the ten machines' branches, every game once).
- **Not "no loss":** the whole interval is above zero. **Always said with the reader's gain:** "An opponent who owns an exact copy of it gains 1.9 ± 1.4 points more; the limit set beforehand was 2." The upper end is under 4, so the sentence with "may give away up to" isn't required.
- **What:** `student` by the same rule, one look when all 80 runs are in, the manager's recount after it; parts 2, 6 and 8 in halves as in `76e4c0fb3b`; `second1` keeps tracks 3, 4 and 5 until it is done. Nothing in the reader is tuned on what `copy` showed (most of the loss in games 1 to 25). The builder's beliefs for `student` and the deciding match were written before `student`'s first game.

## Jan 2, 14:56: the repaired harness holds condition A for `g4t`; the reader's deciding match is played without the repair (the manager)
- **A:** `cleanu`, 800 games with tiles, raw `45043c9ae0`, read once at 14:55, recounted by the manager with its own code: every game once, no fault on either side, no refusal, slowest move 2,365 ms, preview 7,032 ms. Two limits stay with it: it shows no harm, not a help; only faults in more than about 1 game in 270 are excluded. For `g6t` A is asked again. C stays open.
- **The deciding match:** both arms without the repair, as in the strength test. (1) The harness sums stand in its rule and are demanded before the first game. Done at 15:01: `0deeb967` in *both* arms, since the twin is the same program through the same harness without `rd=` (the manager's message had named `5fc7ff68`, that of `g4` and `g6`, for the twin; told so). (2) Reader and repair together in the frozen build: then exactly that build plays 600 clean games with tiles of its own before the freeze, besides C, and the final report says that the match was played without the repair.
- **The strength test:** every machine must show a program sum from [`../final/programs.txt`](../final/programs.txt) whose clean games exist, asked again before every unit, as `pairs.sh` does: helpers 1, 3, 4 and 7 have moved to another processor today.

## Jan 2, 21:28: `g6` has held its match against `g4`; it takes `g4`'s place once the manager has recounted
- **What:** by the rule of Jan 2, 04:43, `g6` goes on: 600 clean games with the repaired harness on each kind of helper, then the strength test in `g4`'s place (`strength2b`, one test, one draw). `g3` stays the candidate until that test is passed.
- **Evidence:** 51.54 ± 0.70 [50.84, 52.24], 16,000 games, read once, no fault ([`SECOND_OPINION.md`](SECOND_OPINION.md)). Closed sheets alone not shown.
- **What it isn't:** a lead over the newest Salamence, whose candidate for v1.8 has the same change.
- **Follows:** the reader's deciding match is played on `g6` (`g7` against its twin), both tests against fooling again on `g6` if it wins that; bar 2's copy holds `g6`, and E1b runs again for it by Jan 4. **Who:** the builder by the rule; valid with the manager's recount.
