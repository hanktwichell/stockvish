# Dragonite: decisions

Newest at the end. An overturned decision gets a new entry. Evidence and details: [ENGINE.md](ENGINE.md) under the same date. The first version of this page was written on Dec 27, 2026, from the log; it holds the choices that still bind.

## From the owner
- **Dec 16.** Build a Stockfish for VGC doubles: propose teams, play open and closed team sheets, reach Champion rank with a team of its own. It may use its own simulator.
- **About Dec 20-22.** The engine is called Dragonite; any change to a version being tested gets a new number, an improvement 0.1. Results of different versions stay apart in the tables.
- **About Dec 20-22.** The look-ahead goes to the end of the battle, not two turns.
- **Time:** 1 to 3 seconds a move; 8 seconds for team preview.
- **Dec 24-25.** Dragonite tunes its own spreads; the ten tuned-spread teams may play on the ladder.
- **Dec 26.** v1.9 plays the normal ladder with the new Team S (250 games), best of three with Team A, then The Martyrs + Staraptor + Regidrago (250 games). Bots share one opponent memory.
- **Dec 27.** Keep developing through v1.15. Understood as development: each new version or changed team still needs the owner's yes before it plays on the ladder.
- **Licence:** GNU AGPL v3.

## How things are judged
- **Dec 24. Games between our own engines don't rank ladder strength.** They use the same model of people, so a better one isn't rewarded. Ladder rounds are compared with `tools/ladder_fit.py`, which allows for the opponents met.
- **Dec 25. A retuned team is proposed only when a second run on new games, or the full ladder settings on other lists, agrees.** The best of many short tries is partly luck; several winners fell back on new dice.
- **Dec 26-27. Preview ideas are judged by who won real ladder games between the same two teams** (`tools/look/`), then need only do no harm in simulated games. Strong bots win whatever their plan, so only games of the same matchup are compared.
  Rejected: sets read from the game itself. A long game shows more of a team, so such data knows how it ended.
- **A number is given only after the tests are passed**; until then a version is a candidate. An idea that fails gives its number to the next one.

## Design choices in play
- **Search:** both sides choose at once, so a turn is solved as a table of their choices and ours, with games played on by a model of people and valued by a network. A growing tree in its place (`dragonite/`) was tried and dropped on Dec 25.
- **v1.6-1.9.** Preview plays every plan as short games against what they'd bring (`rc=6`), with an older people model playing half (`rh=`). Mixed into v1.6 because simulated judges disagreed; on real games it costs a fifth (Dec 27), so v1.12 removes it.
- **v1.9.** The opponent memory is shared by all our bots; games against the same six of ours count eight times, as regulars answer our team. Our own results with a plan count only for the engine that played it.
- **v1.10 (candidate). Salamence's network looks at the first position** in preview, 45%, beside the race. Session's decision, with Salamence's agreement and credit.
- **v1.10. A book of previews worked out ahead** for the teams we keep meeting. Dec 27: a page is made with what the opponent brings against that team of ours, records it, and steps aside when they've played us otherwise (more than 0.2 of a four over the last 20 games). Before, pages used their average picks, which were wrong for the regular we meet most.
- **v1.11 (candidate). That network trained further on our own ladder games**, 55%.
- **v1.12 (candidate). Salamence's policy plays the race, 3 turns a game.** Explains more of who won than any mixture with the people models. Rejected: a half-and-half mixture, played to the end, sharper probabilities, replacements chosen by evaluation.

## Tried and dropped
- **Dec 25-27, for v1.9 or later:** a new people model (no gain on 5,232 ladder turns); more guesses at hidden sets; longer preview play-outs for slow teams; Salamence's policy in the move search (`pm=` for moves, no gain on 2,128 ladder turns).
- **Dec 25. Dragonite 2.0** (`dragonite/`), the growing tree: level with v1.8 on 1,511 of our ladder turns, no gain worth a version; the code is kept.

## Dec 27
- **Teams:** the Teams session retunes The Martyrs + Staraptor + Regidrago, this session the new Team S, so the work isn't done twice.
- **Handoff files:** this page and [STATE.md](STATE.md) are kept from today, as the documentation session asks for the owner.
- **One session (owner).** The two helper sessions stop; their finished book pages are taken over and the rest is worked out on this session's machine.
- **v1.12 may play (owner, Dec 27):** 250 normal-ladder games with the new Team S (Team S + Basculegion + Regidrago) after The Martyrs' round, ahead of v1.9 with Team S and Dragonite spreads. It carries v1.10's book and v1.11's network. Same team as v1.9's 159-91, so that mainly the engine differs.
- **v1.12 frozen.** All 24 pages of the new Team S's book are in: +2.1 to +4.9 for the first twelve, +12.0 ±2.7 and +4.4 ±2.5 for the rest, each on new dice. f17 (-2.2 ±7.5) stays, by the rule that only a page worse beyond its error goes.
- **No fixed opening for the new Team S.** Tested against v1.12's preview on lists neither was chosen on: -9.2 ±4.5 points.
- **The new Team S isn't changed for v1.13.** Its second retune lost 2.15 ±1.05 points on new games (items and moves), spreads nothing. No further retunes of this team until the field changes.
- **Matches between our engines count again.** With the same team the ladder agrees with them: Salamence v1.4 and Metagross v0.3 beat Dragonite v1.8 by about 150 to 190 points. From now on a new version of the moves has to do better against Salamence and Metagross as well as on ladder turns.
- **Next for v1.13: Salamence's moves behind Dragonite's preview, memory and book**, tested as a pair first.
- **v1.13's moves are Salamence v1.4's.** The pair beat v1.12 59.0 ±4.8% and was level with Salamence (49.3 ±4.9%). Built as a second engine process behind the harness (`mv=`), with Salamence's frozen release as it is: exactly what was tested, no copied code, and Dragonite chooses the move itself if the other fails. Rejected: one program for both (`dragonite/`'s way), as it would need Salamence's code changed first.
- **No preview of its own for Salamence in v1.13:** 399-401 over 800 games, so Dragonite keeps all 8 s.
- **The search's first pass keeps to the clock.** It tried every pair of choices twice whatever the time: up to 5.4 s of a 2 s budget on a quiet machine, and past the 7 s limit on a crowded one, which is what made v1.9 fall silent on the ladder. Pairs it can't reach are filled in from their row and column.
- **v1.13 frozen** (c3614310b). It stays 1.13 and not 2.0: preview, memory and book are v1.12's, and the owner was told this plan for v1.13. It keeps Salamence v1.4, the release that was tested and has played the ladder; v1.5 only once the owner lets it play.
- **v1.13 may play (owner, Dec 27):** 250 normal-ladder games with the new Team S right after v1.12's round, ahead of v1.9 with Team S and Dragonite spreads. Same team as v1.9's and v1.12's rounds, so that mainly the engine differs.
- **For best of three the new Team S is proposed in Team A's place**, with v1.9 first, so that only the team changes. Three teams tied at 5 to 7 points over Team A; it is the one with the ladder record. Waits for the owner.
- **Best of three switches from Team A to the new Team S (owner, Dec 27).** v1.9 and every other setting stay (greedy, open sheets, its own memory, no book), so that only the team changes.
- **v1.13 is to be proposed for best of three.** 160-80 in sets against v1.9 (66.7 ±6.3%) on the eleven ladder teams, open sheets, half the ladder's time, a fresh name each set so that the memory only spans a set. v1.9 plays the new Team S first, so that team and engine can be told apart.
- **v1.14 starts with a book for best of three.** A formula fitted freely to a set's history guesses people's next leads hardly better than `mw=0.9/4/0.35` (2.261 against 2.256), so there is little left there; the closed book was worth 2 to 12 points against the teams it covers.
- **v1.13 plays best of three after v1.9's first 150 matches with the new Team S (owner, Dec 27).** The team changed first, the engine second, so the two can be told apart. v1.14 and its book need their own yes.
- **A remade f14 page alone isn't proposed for v1.13.** It gains 20 points over the old one against what f14 brings now, but loses 12 to our own preview against its picks over all our teams. The account changes its picks, and a page puts nearly everything on one plan, so the next change would hurt as much as this one did.
- **v1.14's book becomes a table: each of our plans against each of their usual picks,** put together at preview with what the memory says this opponent brings now. The guard that drops an outdated page (0.2 of a four) doesn't see such a change (0.06 to 0.08 here, worth 20 points), and looks at who came, not who led.
- **Simulations made with v1.13's code at 50 ms a move don't count** (from Dec 27, 16:48 UTC: the best-of-three team comparison, its book, f14's pages; and so the first of the two f14 entries above). They are made again. From now on 200 ms a move in `tools/swarm`.
- **Best of three keeps the new Team S.** The comparison made again gives +4.2 ±4.9 over Team A (it was +5.2 ±4.2 with the faulty search): the best guess is the same, the proof is weaker.
- **f14's remade page is proposed after all, as v1.13.1:** v1.13 with that one page changed. With a sound search it beats the old page by 13 points on the picks it was made from, by 7 on later ones it has never seen, and doesn't lose on the older ones. This replaces the entry above that said no, which rested on the faulty simulations. The table stays the plan for v1.14.
- **v1.14's book stays one of pages, kept fresh; tables only for the few opponents we meet most.** On f14's 158 real picks against us the table's best fixed plan is worth 59.3%, following its recent picks 59 to 60%, its last pick 61 to 62%, knowing the pick 72%. A page made from recent games gets most of what can be had.
- **v1.12 isn't played again by itself.** 144-106 with the new Team S against v1.9's 159-91; allowing for opponents -102 ±79, a result against it, though its tests before the ladder were level or slightly up. The loss sits on one six, f14 (44% against 54%, itself within the error), where its old book page is worth nothing over its own preview (50.2 against 49.8% simulated on that opponent's picks at the time). v1.13 shares preview and book, so its round is the check on them.
- **No preview book for best of three.** Against the 12 most-met sixes, on new dice, the book is worth -0.8 ±2.6 points as met and +0.6 ±2.8 evenly over v1.13's own preview, which with open sheets already sees everything the book knew. The three pages that gained aren't kept by themselves: picking them after the check would be picking luck.
- **v1.13 stays at 2 s a move.** 3 s against 2 s over 1,000 games: 506-494 (50.6 ±3.1%); the first 400 were 214-186, the next 600 292-308. That also ends the plan to make time per move v1.15.
- **f14's remade page isn't proposed any more for now (v1.13.1).** v1.13 opened 22-9 against f14 with the old page. The question to the owner is withdrawn; v1.13 plays its 250 unchanged. (After 85 games: f14 28-20, everybody else 28-9.)
- **v1.14 doesn't take Salamence v1.5's moves.** Inside Dragonite, against v1.13 with v1.4's: 516-484 over 1,000 games fixed beforehand (51.6 ±3.1%). That may be a small gain, but not a proven one, and v1.5 would bring its rare illegal answer (own disguised Zoroark) along.
- **v1.14's candidate is a better informed preview.** Real ladder games newer than its training say the look (`look_v111`) deserves more than its 0.3 share (flat from 0.45 to 0.75; 0.45 taken, the cautious end), that Salamence v1.5's battle network plays better preview games than v1.4's, and that retraining on newer games pays. v1.5's own preview network isn't used: it knows less about real games (1.22% against the race's 1.59%). The book isn't mixed with the look: that didn't help in v1.10's tests. Rule set before the match against v1.13: dropped if clearly behind, else the ladder games' evidence counts.
- **The better informed preview isn't frozen as v1.14.** 484-516 over 1,000 games against v1.13's preview. The rule only said to drop it if clearly behind, but a version should be proven better somewhere besides the measure that also favoured v1.12, which then did worse on the ladder. Kept in reserve (`look_v114`, `salamence_net_v15`); v1.13, 102-42 on the ladder so far, isn't to be risked for a maybe.
- **v1.14 goes after Salamence v1.5's way of doing the preview.** With the same moves on both sides it beat v1.13's preview 561-439 (56.1 ±3.1%), after v1.4's had been level (399-401). It isn't taken over as it is yet: on real ladder games its preview network alone knew less about who wins than ours. First that network is trained on our ladder games; then a preview that uses it has to beat v1.13's in games and be no worse on real ones.
- **v1.5's preview network isn't taken.** Trained on our ladder games it explains 1.64% of who won on days it hadn't seen, no more than the smaller networks trained the same way (1.64%, 1.76%). What is left of its preview's lead is the search of the likeliest starts, which is measured on real games next.
- **v1.14's candidate takes v1.5's searched preview, with our ladder-trained look mixed in.** Both kinds of evidence agree for once: it wins between engines (561-439 with equal moves), and searches from the start tell real games apart better than our quick race (1.97% against 1.55%). The look stays in at 0.3 because it still adds to the searches (2.23%). It is frozen only if it beats v1.13 over 1,000 games; one run, no second try with other shares.
- (A first reading of that study said the opposite, 0.3%. A cut-off in the study's tool had given 167 games a win chance of 0; without search it now gives 0.95% where `lookcheck` gives 0.94%.)
- **v1.14 is Salamence v1.5's searched preview with our look mixed in (and v1.5's moves), if the checks hold.** 591-409 against v1.13 (59.1 ±3.0%), as the two kinds of evidence before it said. Its change to Salamence's code is kept as a patch in `engine/patches/`, since that folder is another session's; the released v1.5 binary can't do it.
- **v1.14 waits for 1,000 games at ladder time.** The candidate's 59.1% came at 1 s a move and 4 s previews; at 2 s and 8 s the first 200 games say 104-96, and with open sheets it is level (199-201 over 400). The earlier rule (freeze unless a check is clearly lost) is made stricter before the other 800 are played: it has to win them clearly at the time it would play with.
- **v1.14 frozen for the normal ladder.** 554-446 against v1.13 at ladder time, over the bar set beforehand. The lead looks smaller than at half the time (59.1%), a difference within the error. Not proposed for best of three, where it is level. Its test on the ladder decides: v1.12 too looked better here and did worse there.
- **v1.14's question to the owner withdrawn; v1.14.1 is to replace it.** Found by the integrator before it played: the ladder machine has no AMX and gives v1.14 a median of 17 searches a preview, our matches 75. The gain is those searches. Salamence v1.6 was made for that machine, so our look goes on v1.6. From now on a version is tested with `SAL_NOTILES=1` and its preview capped at what the ladder machine manages, and timed there before it is proposed.
- **The look stays in v1.14.1, and is to be tested by itself for v1.15** (Dec 28). Salamence's session tried `lshare=0.3` of `look_v114.bin` in its own preview against the same without: 48.5 ±1.5% over 3,600 simulated games, so no help between engines, perhaps a small cost; it leaves it out of Salamence v1.7. On people's games the look did add (2.32% of who won explained against 2.09% without it, Salamence v1.5's searches). v1.14.1 was tested as a whole (564-436), so it isn't changed after its match; most of that gain is probably the searched preview. For v1.15: `lshare=0` against `0.3`, on new ladder games first.
- **v1.14.1 frozen and proposed for the normal ladder** (Dec 28): 564-436 over the 531 set beforehand, tested the way the ladder machine runs it, and timed there first. It brings Salamence v1.6's moves to the ladder for the first time. Not for best of three: open sheets are untested.
- **The owner approved v1.14.1 for the normal ladder**: 250 games with the new Team S after v1.13's 250, with the live shared memory, so the two rounds differ only in the version. v1.9 with Dragonite's spreads (d-00) comes after it.
- **A new version always replaces the previous one on the ladder** (the owner, Dec 29: "you should always be replacing the previous version on ladder every time a new version comes out"). No question for each version any more; "comes out" means tests passed for that format, frozen, checked by the integrator. v1.14.1 still starts after v1.13's 250, as the owner said minutes before. v1.9's round with Dragonite's spreads is taken out of the queue. Changed teams still wait for the owner.
- **Team S with Dragonite's spreads (`d-00`) is played after all, by v1.14.1** (Dec 29). Only v1.9 leaves the queue; the integrator gives the teams left on its list to v1.14.1 after the new Team S round, `d-00` first. The owner had already approved those spreads for the ladder.
- **v1.14.1 takes over best of three too, once a fault check with memory is clean** (Dec 29): 558-442 against v1.13 with open sheets, over the 531 set beforehand. v1.14 was level there (199-201 over 400).
- **Dragonite stays at 2 s a move** (Dec 29). v1.14.1 at 3 s against itself at 2 s: 246-254 over 500 closed-sheet games (49.2 ±4.4%), stopped by the rule set beforehand. More time isn't where the strength is.
- **The preview's work before its searches gets a time limit** (Dec 29). On a busy machine the networks' first look at every start used up the 8 s (reproduced: no search at all beside 7 busy jobs). It becomes v1.15 only if it wins 531 of 1,000 on a clock as tight as a machine at a third of the speed; on an idle machine it changes nothing.
- **The preview time limit isn't a version by itself** (Dec 29): 521-479 against v1.14.1 on a tight clock, under the 531 set beforehand. It goes into the next version as a safeguard.
- **v1.15's next idea: a second opinion only where Salamence's search can't decide** (Dec 29). Time per move is worth nothing now, so part of it can pay for Dragonite's own search, which expects people's replies. It never leaves the moves Salamence holds nearly as good, so it can't do much harm; averaging both engines over all moves would.
- **A round's win rate isn't compared between versions any more** (Dec 29). v1.13's 73% against v1.9's 64% with the same team is explained by weaker opponents; allowing for them it is level or below. Wins over our own earlier versions (v1.13, v1.14) haven't yet shown up on the ladder: report the fit with its margin, never the record alone.
- **Dragonite doesn't break Salamence's ties** (Dec 29): `mt=0.25` 182-218, `mt=0.6` 210-190, under the 212 of 400 set beforehand. The option stays in the client, off.
- **The moves are judged again on the ladder's own replies before v1.15** (Dec 29). v1.13 took Salamence's moves on engine matches alone, although the last check on people's replies (Dec 25, Salamence v1.0) had gone the other way; its ladder round doesn't show the gain of the matches.

## 2026-12-29 09:12 UTC: v1.15 plays Dragonite's own moves again (hidden sheets)
The rule set before the study: the arm that beats v1.14.1's moves on people's real replies, both judges averaged, with its whole interval above zero, becomes v1.15's. Dragonite's own (v1.12's) did: +0.63 ±0.34 points a move on 6,593 ladder turns. The turns with an unseen reply were added after the first 5,068 were read, before theirs were; they halve no conclusion but lower the figure (+0.74 to +0.63). Known against it: one of the two judges alone isn't clear (+0.31 ±0.39), and Salamence's moves win matches between our engines. Lesson: a new source of moves is checked on people's replies before it is frozen, not only in matches; v1.13 wasn't.

## 2026-12-29 11:53 UTC: best of three stays with v1.14.1 (open sheets)
Dragonite's own moves are level with v1.14.1's on people's real replies with open sheets (+0.00 ±0.32 points a move, 6,764 turns), and `ph=0.9` is lower (-0.23 ±0.21), so neither met the rule set before the study. v1.15 is for hidden sheets only. The judges disagreed in sign (+0.41 and -0.41), which also weakens the hidden-sheet result a little: there both were positive, but only one was clear. v1.15's ladder round decides.

## 2026-12-30 03:25 UTC: the referee (`rf=0.02/512`) is dropped as v1.16
It won 267 of 600 closed-sheet games against v1.14.1 (44.5%); the rule set beforehand asked for 288. The match shares went 39, 44, 51, 46, 43 and 44 of 100. It overruled v1.14.1's move on 1,218 of 4,634 turns. On people's real replies it had looked better (+0.65 ±0.29 points a move), as v1.15's own moves did before losing 148-252. So the two yardsticks disagree twice in the same direction: moves our play-ons prefer lose to v1.14.1. Either the play-on judges favour such moves wrongly, or matches between engines don't stand for people. The margin isn't tuned again on the same turns. v1.15's 250 ladder games decide which yardstick to trust.

## 2026-12-30 20:33 UTC: v1.16 is built on v1.14.1's moves, not v1.15's
v1.15's ladder round (176-74) is 65 ±74 points behind v1.14.1's with the same team, and Versus has it 58 behind. Neither account nor time was the same, and the ladder interval includes zero; but both yardsticks agree, and the one that favoured v1.15 (play-ons judged on people's replies, +0.63 ±0.34 points a move) also favoured the referee, which lost 267-333. That study is no longer enough to change where moves come from: a new source must also hold its own in matches.

## 2026-12-30 21:59 UTC: the v1.16 candidate fails, and the match setup is tested against itself
v1.14.1 with the position repairs won 262 of 600 against v1.14.1; the rule asked for 288. It doesn't become v1.16. The only code that differs in its mover is `position.rs`, so either a repair costs strength or the setup disadvantages player A, whom the referee (267-333) also was. v1.14.1 now plays itself on the same seeds. If A's wins fall outside 276-324 of 600 the setup is unfair, and earlier results from it are doubted too; the failed candidates then get new matches on new seeds, not a recount of these.

## 2026-12-30 23:27 UTC: the control match is void; the seats are swapped instead
v1.14.1 against itself gave exactly 50 of 100 six times, because `battle.js` told the winner by name and both players had the same one: always p1. That says nothing about the setup. Only matches of a version against itself were affected. Instead of repeating it, the candidate plays 600 new games as player B: that tests the seat and the candidate at once (the reading, set beforehand, is in STATE.md). The candidate stays failed unless the setup proves unfair.

## 2026-12-31 01:33 UTC: the match setup is fair; the repairs alone are not v1.16
With the scoring repaired, player A won 1,004 of 2,000 when v1.14.1 played itself. The candidate's 572 of 1,200 is therefore its result: it missed its rule and shows no gain. Neither failed candidate gets another match. The repairs stay (they match Showdown) and go into the next candidate together with something that should add strength. A match is now also read against the known noise: 600 games give ±4 points, so a single 44% isn't proof of a harmful change.

- 2026-12-31 03:31 UTC: **the next v1.16 candidate is v1.14.1 + Salamence's a8775b4bb as mover (r8 at 8 bits in battle, all repairs) + the preview time limit.** r8 passed the condition set for it (51.5 ±0.65% over 16,000 games). Bar, set beforehand: at least 600 of 1,200 against v1.14.1, 600 from each seat, no fault. The repairs stay in although their own match was 47.7 ±2.8%: they match Showdown, and Salamence tested r8 for a build that has them.

- 2026-12-31 06:46 UTC: **v1.16 is frozen: v1.14.1 with Garchomp's r8 as the battle network** (8 bits), the position repairs and the preview time limit. 619 of 1,200 against v1.14.1 (bar 600), no faults. A small step: the evidence for a gain is r8's 16,000 games, not this match. Best of three keeps v1.14.1 until an open-sheet match.

- 2026-12-31 07:23 UTC: the question to the owner whether v1.15 should stop early is withdrawn: the owner has already given its account to Garchomp's test build after v1.15's 250 games with d-00 (relayed by the integrator). v1.16 follows v1.14.1 on StockvishDragonite.

- 2026-12-31 08:35 UTC: **matches between engines, not the play-on study of people's replies, decide where moves come from.** v1.15 was the test of that question: the study had its moves ahead (+0.63 ±0.34 points a move), matches had them behind (148-252). The ladder agrees with the matches: v1.14.1 is 125 ±67 points ahead with d-00 (181-69 against 152-98), and was 65 ±74 ahead with the new Team S. The study stays a supporting check only. Dragonite's own moves are no longer a candidate as they are.

- 2026-12-31 09:38 UTC: **v1.16 goes to best of three too.** It met the rule set beforehand: 621 of 1,200 with open sheets against v1.14.1 (bar 600) and no fault in 24 real sets with memory. Level or slightly stronger, not a proven gain; it replaces v1.14.1 under the owner's rule that a new version takes over.

- 2026-12-31 13:17 UTC: **the v1.17 candidate (look share 0.6) passed its match, 618 of 1,200 against v1.16 (bar 600), and waits for its second condition**: 1,500 new ladder games on which the 0.6 mix does at least as well as the 0.3 mix. The match alone is no proof of a gain (51.5 ±2.8%).

- 2026-12-31 13:57 UTC: **withdrawn: "the searched preview got worse against current opponents".** It was a bug in an old copy of the study tool, not in the engine. With the fixed tool the look share 0.6 is no better than 0.3 (0.102 against 0.106, ±0.029), so the v1.17 candidate was picked on a wrong number. It isn't frozen on its match alone; its second condition (1,500 new ladder games) stays, and it is dropped if that fails. Lesson: before explaining a surprising change between two periods, run the same tool on both.

- 2026-12-31 14:03 UTC: **the retrained pick model is dropped although it met its written rule** (+0.39 ±0.25 alone): beside the bots' memory of earlier games it adds nothing (+0.006 ±0.034), and the rule should have included the memory. Retuning the memory (+0.027 ±0.034) and using our own results per plan aren't shown to help either. Preview against known players is near its ceiling; a next gain has to come from somewhere else.

## 2026-12-31 17:13 UTC: ladder readings count opponents, not only games
The integrator found that 91-100% of our normal-ladder games on six sampled days were against accounts with the bot
rank (Dec 31: 15 opponents, the five most met 85% of games; ranks as of today). So the ladder says how we do against a
handful of bots, and an interval from the number of games is too narrow. Set before looking at any of the new games:
- v1.17's condition 2 is now stricter: resampling whole opponents, the 0.6 mix must tell who won better than the 0.3
  mix in at least 80% of the resamples. Otherwise it is dropped.
- v1.16's round is compared with v1.14.1's on the opponents both met, with the interval from resampling opponents.
- The earlier look study's ±0.029 counted games, so its true uncertainty is larger.

## 2026-12-31 19:15 UTC: v1.17 frozen, v1.16 with twice the weight on the preview look
`lshare=0.6` instead of 0.3; nothing else changes. Both rules set beforehand are met: 618-582 against v1.16 (bar 600), and
on 1,491 new ladder games the 0.6 mix tells who won better than 0.3 in 98% of resamples of opponents (bar 80%). The
earlier 4,933 games showed no difference, so expect a small gain, if any. The commit titled "Dragonite v1.17".

- 2026-12-31 21:55 UTC: **Best of three stays with v1.16.** v1.17 (`lshare=0.6`) scored 595-605 against it with open sheets, under the 600 of
  1,200 set before the match. It keeps its place on the normal ladder, where closed sheets were tested (618-582). The next
  improvement is to come from outside team preview: raising the look's share further isn't worth another match.

- 2027-01-01 02:05 UTC: **The look stays in v1.16 and v1.17.** v1.16 without it scored 624-576 against v1.16, under the 634 of 1,200 set before the
  match. The result leans against the look without settling it (52.0 ±2.8%), while v1.17, with twice as much of it, scored 618-582 closed and
  595-605 open. Between engines its effect is too small for matches of this size; its case rests on ladder games.

- 2027-01-01 11:14 UTC: **No better judge of positions for now.** Garchomp's check (2,000 games) showed no gain from picking by 2,000 quick games a move (-0.87 ±4.76
  points a game). The next idea studied is reading the opponents our bots keep meeting, turn by turn, because they are most of the
  ladder's games. It becomes a version only if it beats v1.17 by a rule written before the test.

- 2027-01-01 11:16 UTC: **Repeat opponents turn by turn: dropped, and it had already been dropped on Dec 26** (ENGINE.md); opening it again was an oversight. Next
  comes the team: Team S tuned against the ten lists that are 75% of our recent ladder games, above all the two we beat least. A
  changed team needs the owner's yes before it plays.

- 2027-01-01 14:16 UTC: **The preview book gets a confirmation run before it goes or stays.** Without it v1.17 scored 358-242, with it 339-261 (3.2 ±5.6 points),
  over the 3 set beforehand but inside the error. 1,200 new games decide alone: the next candidate drops the book if playing without it
  is at least 1.5 points ahead in them.

- 2027-01-01 17:24 UTC: **The next candidate plays without the preview book.** 1,200 new games decided by the rule set before them: 386-214 without, 365-235 with
  (3.5 points, 1.5 needed). Over both runs 3.3 ±3.9. The book was worked out with v1.9-v1.12's own moves; the searched preview since v1.14 does at least as well.
- 2027-01-01 22:43 UTC: **Closed matches keep `mw=0.9/4`.** The ladder's setting scored 1,022-1,003 against it over rounds 2-10 (needed 52.2%), with round 1 further ahead by itself. Memory weights aren't tuned further.
- 2027-01-02 00:32 UTC: **Golisopod for Ninetales-Alola on the new Team S plays 1,200 games a side before anything else.** It passed the quick check's rule (+1.66 ±0.85 on new games); new items and moves for the same team did not (+1.25 ±1.17, under 1.5). Rule for the match: 24 games ahead and no faults, then the owner decides.
- 2027-01-02 03:30 UTC: **d-00 stays as it is, and `spreadtune` isn't used again until it draws several preview plans per opponent.** None of d-00's three passes met the rule. Its intervals leave out the luck of one plan reused for all games against a list; the earlier retunes carry the same flaw.
- 2027-01-02 08:56 UTC: **The owner is asked for a ladder round with Golisopod for Ninetales-Alola on the new Team S.** It won 772 of 1,200 against 548 (rule: 24 ahead). It replaces nothing until the owner says yes.
- 2027-01-02 12:12 UTC: **Match results between our own teams aren't taken as ladder forecasts until the d-00 reversal is explained.** The match has d-00 62 games behind the new Team S, the ladder has it 16.2 ±7.2 points ahead against the same opponents and lists. The Golisopod round is still asked for, as the test that settles it.
- 2027-01-02 16:30 UTC: **Our teams are compared offline with the picks opponents made against that very team, where there are 30 or more such games.** Pooled picks put d-00 9.5 ±3.9 points behind the new Team S, its own picks 4.9 ±3.8 ahead, as the ladder does. Teams that never played can't be ranked to better than about 7 points this way: they need a ladder round.
