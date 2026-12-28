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
