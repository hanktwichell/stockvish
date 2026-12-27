# Plan to January 14: self-play on many machines (Dec 27)

**Approved by the manager at 08:42 UTC with these changes; where they differ from the text below, they hold:**
- *Test of training apart:* judged by the share of the gain that is kept (at least 75%, lower end above 50%), 16,000 quick games. Exact rule in the log.
- *Generations:* the first 6 million games are three times 2 million, each generation played by the network that learned from the ones before; a quick match between them only catches a network that got worse. A new player is what gained three times; 6 million games by one player would test something else.
- *Kill point:* a first match (8,000 games at one second, both sizes) only picks the network, or stops if the upper end is under +0.5 for both. A second one of 16,000 games on new seeds decides: lower end above 50 (± 0.65).
- *Switches:* second run on our own new network, with both empty switches in it.
- *Strength test:* two tries at most; the first at 95%, the second at 99%; the final test's teams are set aside first. One try if the teams don't suffice.
- *Six more helpers* only after the manager has seen the result of the first two. No more than one or two reading agents at a time.
- *Salamence* takes nothing from our self-play before our strength test, or January 7 at the latest. It starts no self-play for now; if its own three items run dry it goes back to small rounds from `c64` and `c128`, and tells us first.

**Bad news first.** This is Salamence's engine with more practice, not a new kind of player. My odds that it is shown to be better than v1.5 by January 8 are about 1 in 2, and that it passes bar 1 against v1.5 about 1 in 5. If Salamence takes over what we learn, the bar rises with us and both fall below 1 in 10. All six bars together stay far under 1 in 100.

*A point is one more win in 100 games. "Quick" is 48 steps a move. One helper is one more 4-core machine.*

## 1. Games stay, weights travel
- **What the games weigh:** 27 kB each, so 6 million are 160 GB, about 15 GB packed (packed size from one 20 MB sample). GitHub takes no file over 100 MB and our whole repository is 0.95 GB. They can't travel that way.
- **So helpers train where they play.** All start from the same network and learn on their own games. Every 500 steps each pushes its weights (1.3 MB at 16 bits), and each works out the same average and goes on from it. A published test with eight workers did this as well as training in one place (DiLoCo, 2311.08105); there, *plain* averaging did poorly and averaging with momentum did well, so we use theirs. It was language models, not games.
- **Cheapest test, two helpers, about 4 hours, no more:** both make the same 300,000 games from the same seeds (2 h) and compare checksums. That also proves the builds are alike. One trains on all of it in one place, as Salamence does. The other trains on it in eight separate parts, averaging through real pushes. Then 4,000 quick games between the two (10 minutes; ± 1.3).
  - **Works:** the loss on held-out games is at most 0.001 worse, upper end under 0.002, and the match isn't clearly below 50.
  - **Doesn't:** one repair (exchange every 100 steps), then the fallback: each helper trains alone and only the best is kept, or a smaller plan of about 1 million games trained in one place, moved packed.

## 2. Size of network
- **Play with 64 wide, train 64 and 128 from the same games.** At one second they are level today (49.3 ± 2.2). More games should help the wide one more: for AlphaZero on two simple games the best size grew with the 0.6th power of computing (2210.00849), so about 3 times for our first step. That law counts equal search, and ours has a clock, so the match decides.
- **Not 256 yet.** A position costs 14 µs narrow, 26 µs wide, against 13 µs for a simulated turn. Four times the width would eat most of the search.
- **To know first:** where a second of search goes (nobody has measured it; half an hour here, after the queue), and how fast the wide network plays itself. Salamence's session takes on making the wide one cheaper.

## 3. First kill point: 6 million games, Dec 29
- 750,000 games a helper (about 5 h), 1 to 2 h of training. Then each new network plays `c64`, 8,000 paired games **at one second**, new seeds (1.6 h each on eight machines, ± 0.9).
- **Passes** with the lower end above 50; the better one is then played again on new seeds and only that number counts. **Otherwise the lever has failed**, and no more games are made with this recipe.
- **I expect +1.3 (0 to +3.5); odds of passing both matches 1 in 2.** Two estimates disagree. Salamence's steps of 300,000 games gave +2.4, +1.4 and +1.8 with quick thinking, but the whole of v1.5 gives +3.4 ± 1.5, about half their sum with the preview's gain, and less may be left at a second. My own figure for what a better judge is worth (0.05 ± 0.055 points for each 1% less error) says only +0.6.

## 4. Beside it, each by its own rule
- **On this machine:** the preview check and the chain behind it stay. Pointless now: the free training run on results alone (last place), and `c128` on the truth positions unless ten minutes are free.
- **Switches:** first run here as planned. The second run waits for the new network and goes to helpers, where 4 hours at 400 steps give ± 0.3 on eight machines, ± 0.9 on one. **One thing for you to decide:** survivors found on `b64` would then be confirmed on *our own* network; I'd do that, because that is what plays.
- **Averaging at preview:** dropped at 09:08 UTC, -0.40 ± 0.92. **The habit reader:** by its rule, for bar 3 only.
- **Bar 2:** a helper measures what drawing moves gains against an exploiter, once the switches have given its cost.

## 5. Calendar

| Date | Work | Decision |
|---|---|---|
| Dec 27 to 28 | tools; two helpers test the averaging | does training apart work? |
| Dec 28 to 29 | six more helpers; 6 million games, training, matches | **first kill point** |
| Dec 29 to Jan 1 | about 20 million more, played by the winner | **must beat its parent by the same rule; if not, games stop on Jan 1** |
| Jan 1 to 4 | one more round only if the last one passed; switches, preview average, drawing | bundle: 4,400 games at one second, lower end above 50 |
| Jan 4 to 5 | build, 600 games in Showdown for faults | |
| Jan 5 to 7 | strength test (below); one second try at most | better than Salamence? |
| Jan 8 | freeze. **Needs Hank's yes to the final test by Jan 7** | |
| Jan 8 to 11, reserve to 14 | final test, 240 to 330 machine-hours, about two days on eight | |

**If the main lever fails:** the base is the newest Salamence plus the bundle, worth perhaps +0.5. The helpers then go to bars 2 and 3. That bot would be shown to be better than Salamence about 1 time in 5.

## 6. Strength test before the final
As you wrote it: newest Salamence that has passed its own tests, real Showdown, 2 s, full previews, half open and half closed, 8,000 paired games (± 0.9 to 1.1), lower end above 50, about 4 to 5 hours on eight machines. Three points to settle:
- **Fresh teams are scarce.** Salamence's last locked set had 147 sixes from seven tournaments. I'll count what is new since Dec 25 before promising a second try, and the final test needs a set of its own. Its training pool and all locked sets are taken out.
- **Two tries give luck two chances** (for a bot that is only equal: 1 in 20 together, not 1 in 40). Both are reported.
- It meets a possible final opponent early. Nothing may be tuned on its games.

## 7. Helpers
- **Two for the test, then at most eight.** Each has its own branch and pushes only weights, scores and checksums, as one commit that replaces the last.
- **Same play:** 200 games with fixed seeds and steps must give the checksum I get here; no matrix unit (AMX) in the processor, no job.
- **Restarts:** games in parts of 10,000 (about 4 minutes), each with a "done" file; training goes on from the last average. Seven of eight are enough; one that is 15 minutes late is left out of that round.
- **Cheap:** one script, one status line pushed every half hour, long waits. **The real limit may be Hank's usage allowance, not cores:** at about 08:10 today seven reading agents of mine ran into its 5-hour limit, and I stood still until 08:40. If helpers share that allowance, eight talkative sessions would stop each other. So a helper gets one message, starts one script that runs without it, and wakes only to keep its machine alive. The two-helper test must show what that uses before six more start.

## 8. Odds, and what they rest on

| Bar | Before | Now | Rests on |
|---|---|---|---|
| Better than Salamence v1.5 (strength test) | | 50% | half for the main lever; +2.3 ± 2.5 if it works, +0.5 if not |
| 1. All eight matches | 1% | 20% against v1.5; 10% if Salamence gains another point by itself; under 5% if it uses our networks | the same, and ± 2.1 a match |
| 2. Hard to exploit | 5% | 5% | nothing new; drawing is still unmeasured |
| 3. Adapts | 5% | 15% | today's habit test comes first |
| 4. Plays normal | 75% | 75% | |
| 5. Ladder | 5% | 10% | 500 games leave ± 9 to 13 points |
| 6. Clean | 50% | 60% | more hours to find faults |

## Agreed with Salamence's session (08:08 UTC)
We may train on from `c64` and `c128` and play with the result; we say where the networks came from. It leaves self-play to us if this plan is approved and takes the cheaper wide network, the preview network and the late rounds against Tyranitar. Its teams, without names, and `human.bin` are on its branch (9bc6b134f). We filter out other projects' locked sets ourselves.

**What a win would mean:** Salamence's design, trained on by its own games, beats Salamence. No game against v1.4 or v1.5 is used for learning, and no setting is chosen by who beats them. But the starting network is v1.5's, so it is a descendant and not an independent engine.
