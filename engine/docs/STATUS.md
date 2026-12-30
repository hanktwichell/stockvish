# Status (agent 1, Dec 27, 2026)

Branch `claude/cool-planck-6y2thk`. Agent 2's harness work is on `claude/agent2-showdown-harness` and merged here
regularly (`docs/agent2/STATUS.md`).

## What works

| Goal | Where | State |
|---|---|---|
| Simulator | `src/sim/` | Matches Showdown's Champions mod game for game in differential tests (`docs/SIM_FIDELITY.md`), Commander included (`teams/test/commander.txt`). ~9,000 self-play games a second. |
| Open team sheets: best action | `engine` (`go`), `src/search/` | Simultaneous-move matrix game per turn (Nash by regret matching, opponent leaning on the human-habits model), two-turn lookahead on the pairs that matter, value network evaluation (`src/search/vnet.rs`). |
| Closed team sheets | `src/position.rs`, `nash::solve_blocks` | Unknown sets drawn from usage priors (Reg M-C ladder stats blended with the 103 real Reg M-D tournament teams and 9,349 Reg M-D ladder teams from open-sheet Bo3 replays (`tools/logs/refresh_meta.sh`), natures from all of them: +33 and +25 Elo on closed sheets, `docs/ENGINE.md` Dec 20), narrowed by what was revealed; one strategy against several determinizations. |
| Random Doubles | `ditto/`; `harness/random_sets.js`, `data/random_doubles.json` | Showdown's `gen9championsrandomdoublesbattle`, played by Stockvish Ditto (for Stockvish Bot): six a side, sets read off the generator's own table. In testing (`ditto/README.md`). |
| Team preview | `src/search/preview.rs` | 90 x 90 matrix game over (leads, back) scored by 3-turn playouts. |
| Human players' habits | `src/search/human.rs`, `data/human_policy.json` | A model of how ladder players choose (moves, targets, switches, pairs, team preview), fitted on ~70,000 logged Champions games; the search assumes the opponent plays it 90% of the time and its best otherwise. |
| Teams | `teambuild`, `teameval`, `teamplan` | Recommended teams in `docs/TEAMS.md`: team S (a Snow team the engine found among the ladder teams: 82-86% against held-out ladder teams, 84% against the tournament teams, 84% head to head with the engine's best build) for the ladder; game plans in `docs/plans/`. |
| Playing on the Switch / in a browser | `tools/advise.py`, `docs/PLAYING.md` | Turn-by-turn advice from what the player types in. |
| Showdown | `tools/engine_player.js`, `tools/sd_arena.js` | The engine plays in Showdown's own simulator through agent 2's harness, no illegal choices. |

## Strength (Showdown, real tournament teams, paired games)

- Against agent 2's heuristic player (damage calc, Fake Out, Protect, speed control, switching), 300 ms a turn:
  open sheets 46-14 (77%), closed 44-16 (73%); a larger closed-sheet run, 136-64 (68%, +131 Elo, 200 games).
- Dec 17, same 360 paired games (two seeds, 300 ms, real teams): the original engine 273-87 (75.8%); with the
  human-habits prior 309-51 (85.8%); with the prior and the value network 333-27 (92.5%). The value network's second generation (clean
  self-play, Dec 17) beats the first 1,044-956 at 40 ms and 226-174 at 150 ms in the arena. Closed sheets, 200 games: 172-28 (86%)
  against 139-61 for the engine without the prior and the network.
- Where it can still improve (headroom audit, Dec 17, `docs/ENGINE.md` log): 25 times the search time is worth at
  most a few dozen Elo (+14, CI -20 to +48). Against the true value of positions (32 playouts each) the network's
  squared error is 0.047 (R^2 0.72; only 0.31 on turns 0-1); across five evaluations each 0.01 of error costs about
  22 Elo, so a perfect evaluation would be worth at most about +100 Elo, and the best target we can make now (the
  search's own values) about +30. The plain equilibrium is unexploitable by a one-turn best response (51%); the
  human prior makes the engine exploitable (72% at weight 0.9, 50% at 0.5); an adaptive prior (`VGC_ADAPT=1`) cuts
  that to 57% at a cost of 2.5 points against the heuristic player, so it is an option, not the default.
- The engine has not played people. Agent 2's ladder client (`harness/ladder.js`) is ready but has only run against
  a local server: live play needs the owner's go-ahead, an account, and network access to Showdown's servers.

## Known gaps

- The real-team differential test matches Showdown on 11,998 of 12,000 random-choice games (four seeds of 1,000 at
  each of the three fixed RNG values). The two left are one artifact: with two Pokémon at the same Speed, Showdown's
  end-of-turn list also holds duration-only volatiles (Protect's counter and the like), which changes how its tie
  shuffle lands under a fixed RNG; with real randomness both orders are equally likely in either simulator. The
  generated and Commander teams match on every game tested. A coverage fuzz (`tools/fuzz_teams.py`: random legal
  teams that use the rarely played moves, abilities and items) matches on all 200 games at each fixed RNG value
  for seeds 1 to 460, but for three games that hit a Showdown quirk (Imprison on the last active Pokémon); docs/SIM_FIDELITY.md lists what each batch fixed and the mechanics still approximated.
- Agent 2's heuristic player sometimes chooses a switch for a Pokémon that Mega Gengar's Shadow Tag traps; Showdown
  rejects it and the harness asks again, so results stand, but the rejections show up in arena summaries.

## The way to v1.15 (Dec 27; the owner: "keep gigacooking through v1.15")

One tested improvement a version. A number is given only once it holds on games it wasn't found on; an idea that fails goes into `docs/ENGINE.md` and the next one takes the number. The owner decides which version plays on the ladder.

| Version | What it should bring | Must show |
|---|---|---|
| 1.10 | Team preview: Salamence's network as a look in the race (`lk=`), a book worked out ahead against the teams we keep meeting (`book=`), Speed read from who never got to move (`um`), the Commander fix | A gain in win chance on new games against the current opponents, for the ladder teams |
| 1.11 | A preview network of our own: Salamence's, trained further on who won our bots' ladder games (`data/candidates/look_v111.bin`, `tools/look/`). Took the number from Salamence's policy in the move search (`pm=`), which gained nothing on 2,128 ladder turns | Tells the better plan on ladder games it hasn't seen (done, below), does no harm in preview games |
| 1.12 | Team preview's race played by Salamence's policy, 3 turns a game, instead of two people models for 6 (`rc=3:pm=0,0,1@…`), the trained network's share lowered to about 0.3 | Explains more of who won on ladder games (done: 1.97% against 1.05%), does no harm in preview games (running) |
| 1.13 | Salamence v1.4 chooses the moves (`mv=`); Dragonite keeps preview, memory and book; the search's first pass keeps to the clock | **Done, frozen (c3614310b)**: 120-80 against v1.12 at ladder settings, level with Salamence v1.4. Plays 250 ladder games after v1.12's round (owner's yes, Dec 27) |
| 1.14 | Salamence v1.5's searched team preview with our ladder-trained look mixed in, and v1.5's moves (`mb`, patched mover); best-of-three ideas (book, table) were dropped | **Done, frozen (the commit titled "Dragonite v1.14")**: 554-446 against v1.13 at ladder time; level with open sheets. Not proposed for the ladder: too few searches on that machine, which v1.14.1 is to fix (STATE.md) |
| 1.14.1 | The same on Salamence v1.6, whose preview is fast enough on the ladder machine | **Done, frozen (the commit titled "Dragonite v1.14.1")**: 564-436 (closed sheets) and 558-442 (open) against v1.13 at ladder time and the ladder machine's speed; approved for 250 ladder games after v1.13's |
| 1.15 | The time: what the freed or added seconds are worth now (owner's rule 1 to 3 s a move, 8 s at preview), and everything above retuned together | A match and the ladder turns both agree |

**v1.11's network on ladder games it hadn't seen** (Dec 27; 9,778 games of the last four days, each day judged by networks trained on the days before). Share of who won explained between games of the
same two teams: the race alone 0.96%, with v1.10's look 1.19%, with the new network 1.70%. It also confirms v1.10's look on real games. Best share for either about 0.55.

## Dragonite v1.9 (finished Dec 26; on the ladder since Dec 26)

- **Ladder, Dec 26-27, with Team S + Basculegion + Regidrago: 159-91 in 250 normal-ladder games**, the strongest round of any of our bots in the joint fit (2116 ±79; `tools/ladder_fit.py`, the integrator's count):
  +104 ±76 on v1.8 with Team S and Dragonite spreads, +91 ±79 on v1.8 with Team A Fake Out. Version, team and memory changed together, so it doesn't say which did it. The Martyrs + Staraptor + Regidrago
  started just before 05:00 UTC on Dec 27; v1.9 with Team S and Dragonite spreads follows, which against v1.8's 165-86 with the same team shows the engine and memory alone.
- Level with v1.8 in games between the two (**50.9% ±2.3** of 1,200, closed sheets), though its test build searched 27% less in the same time: nothing broke. Six illegal choices, all v1.8's.
- What it repairs is what it knows of people, which such a match doesn't test: items an opponent only got from our Trick are no longer remembered as theirs; what a game says of an opponent's stat points
  is kept for the next (who moves first on turns 1 and 2 called right 92% instead of 79%); a switch in the middle of a turn no longer ends the turn in the search; several counters now reach the engine.
- One memory filled by all our bots' games: +1.0 (+0.3 to +1.6) points at team preview on 808 real previews. Spec: v1.8's with `mw=0.9/8@0.8:by=dragonite` and `mem=` the shared file. Build it, and add the other bots'
  new games every half hour, with `node harness/opp_memory.js build MEMORY.json GAMES_DIR --teams=TEAMS_DIR` (14 minutes for 17,700 games the first time, 15 seconds when nothing is new; 19 MB).
  Versions before v1.9 must not write to that file.

## Dragonite's own spreads (Dec 24; on the ladder since Dec 25)

- `data/teams_dragonite_spreads.txt`: ten teams whose stat points and natures the engine tuned itself. Against fast players, with the real search, the tuned version won 2.6 to 7.8
  points more by team (combined estimate, each ±2.3 to ±3.6); against an opponent that searches as deeply as we do, +4.4 ± 1.6 over the ten, all ten up. The other eight
  teams keep their original spreads. On the ladder, v1.8 with Team S, 250 games each: tuned 164-86 (performance 2044 ±47), original 154-96 (1926 ±45).
  Tool: `src/bin/spreadtune.rs`; numbers by team: docs/ENGINE.md, Dec 24.

## Dragonite v1.8 (finished Dec 24; for the best-of-three ladder, where team sheets are open)

- Beat v1.7 **216-114 in sets (65.5% [60.3, 70.6]) and 59.5% [56.1, 62.9] of 812 games**, no errors or fallbacks. Part of that comes from v1.7 repeating its leads far
  more than people do; in game 1, where memory can't help, it won 55.8% [50.4, 61.1].
- New since v1.7: with open sheets it uses its memory of the set's earlier games and the natures on the sheet, and it counts a game the opponent lost less when it
  guesses their next leads (`mw=0.9/4/0.35`). Closed-sheet play is meant to be v1.7's; v1.7 stays on that ladder. Measurements: docs/ENGINE.md, Dec 24.

## Dragonite v1.7 (finished Dec 23; on the ladder from 19:00 UTC the same day, Team A greedy first)

- Beat v1.6 **348-252 (58.0% [54.0, 62.0], about +56 Elo)** over 600 games at full ladder settings, no errors or fallbacks.
- New since v1.6: a second look at what the opponent will do, once the search knows how well each of their options does (`rp`);
  a second Protect in a row is among their options (`ag=1`); a guessed item or ability the regulation lacks no longer stops the engine.
- **Beat Tyranitar v1.4 1,209-1,041 (53.7% ±2.0)** over Versus's 2,250 games under ladder conditions; v1.6 lost to it 1,050-1,200 (46.7% ±2.2), so v1.7 is
  7.1 ±2.8 points better by the same pairings. No fallbacks or errors. Versus's Elo: v1.7 1819 ±23, v1.6 1772 ±20, v1.5 1721 ±13.
- Against Tyranitar v1.5 1,172-1,078 (52.1% ±2.3), level play just inside the range. Still running at Versus (Dec 24): against Salamence. Spec and measurements: docs/ENGINE.md, Dec 23.

## Dragonite v1.6 (finished Dec 23; on the ladder that day until v1.7, 170-81 with Team A greedy by the integrator's count)

- On the ladder from 11:28 to 19:00 UTC on its own account, one combo at a time for 250 games, Team A greedy first; v1.5 goes on with its team
  and style search on another account.
  Different accounts, teams and opponents: the two ladder records can't be compared directly (the 600-game match can).
- Beat v1.5 **342-258 (57.0% [53.0, 61.0], about +49 Elo)** over 600 games at full ladder settings.
- Ladder by 18:25 UTC on Dec 23: 160-69 (69.9%), performance rating 1,912 ±51 against v1.5's 1,746 ±16 over all its teams and
  1,828 ±67 on the same account. Much of that gap is the opponents' higher ratings: with opponents and teams accounted for
  (`tools/ladder_diff.py`) v1.6 is +13 Elo [-64, +91] on v1.5, too few games to say.
- New since v1.5: networks refitted with v1.4's ladder games; the last half of a move's time plays the best six choices out
  (`mr`); team preview plays its best plans out as games (`rc`); it learns from its own results against regulars, plans and
  turn 1s (`own`); it sees Aurora Veil on the turn Froslass Mega Evolves, which every earlier version missed (fixed after that match).
- It is tuned on our ladder's field, almost all bots, and checked on games between people. Spec and measurements: docs/ENGINE.md, Dec 23.
- Against Tyranitar v1.1 with open sheets v1.5 won only 40%; v1.6 against Tyranitar v1.3 is Versus's next match.

## Dragonite v1.4 and v1.5 (on the ladder)

- **v1.4**, frozen at d26eae8d, finished its qualifier on Dec 22 (16 team and style combos, 100 games each): 865-735,
  54.1%, performance rating 1,697 ±18 against v1.3's 1,578 ±12. The six that go on: Team S greedy, cautious and erratic,
  Team A, Mega Floette + Mega Garchomp-Z and Gardevoir + Indeedee Trick Room, all greedy. The last three are 1,739, 1,739
  and 1,736, 30 points ahead of the next, within the noise. All results: docs/LADDER.md.
- **v1.5** has played the best six combos since the qualifier ended (the owner's yes, Dec 22; code 059d7bc3): a longer team preview (8 s) that plays out turn 1, memory of how
  regular opponents open and play turn 2, sets guessed from whole real teams, and a fix for moves Imprison seals. It
  beat v1.4 219-181 (54.75% [49.9, 59.6]). Spec and measurements: docs/ENGINE.md, Dec 22.
  By 11:00 UTC on Dec 23: 1,051-599 on the ladder (63.7%), performance rating 1,753 ±18 against v1.4's 1,696 ±18.

## Engine v1.3 (frozen at b91ef07; in testing from Dec 21)

**Versions (the owner, Dec 21): v1.3 is being tested now. Any change to its engine or weights from here on gets
a number of its own (v1.4, v1.5, ...), each frozen by the integrator before it plays; changes to logging, docs or tools that
change no decision keep the version. v1.3 as tested is b91ef07's.**

The owner, Dec 21: work from here on is **v1.3**. v1.2 stays as frozen at f732bc5 and is the version playing on
the ladder. Since then: `offeval` (engine settings scored against ladder players' real replies), `logacts --score`'s
Protect calibration, the Protect shrink (`sh=X`) and bonus (`sb=X`) knobs (both off by default, neither better
against real replies: docs/ENGINE.md, Dec 21), and a sim check against the ladder logs. Nothing yet changes v1.2's
decisions; what does goes into v1.3 and through the A/B before it plays.

v1.3, first frozen at cd05504 (Dec 21; merged to main as 5f80d4c; docs/ENGINE.md has the measurements). It goes on
the ladder once v1.2 finishes its battle slate (the owner's call: the combo campaign, 40 team and style combos at 250
games each, a combo dropped at 126 losses). Until then v1.3 keeps being refined (the owner, Dec 21: a change too
small to measure on its own on the ladder joins v1.3 rather than making a new version, which is for the next real change,
such as models retrained on v1.2's campaign). The endgame tree (`te=5`) was the first such addition; the
integrator re-froze v1.3 with it at b91ef07.
- **Spec**: v1.2's with the v1.3 models:
  `eng:2000:cts:pv=2400:w=data/candidates/vnet_v13.json:h=data/candidates/human_policy_v13f.json:ad:mem=FILE:pick=max:style=X:te=5`.
- **Models**: the value net retrained on the forme-fixed records (`vnet_v13.json`: held-out M-D log loss 0.4475
  against 0.4496; +17 Elo engine against engine, 1,000 games, CI -5 to +38). The human model refit on the
  fixed records plus our ladder opponents' choices (`human_policy_v13f.json`, all 1,132 filled ladder games;
  validated as `human_policy_v13l.json` on 80%: held-out ladder log loss 1.601 against v1.2's 1.623, top-1
  39.4% against 37.9%; against real replies +0.002 a turn, not yet significant).
- **Fixes in the engine and player**: an opponent's Mega keeps its Mega's ability (`position.rs`; live in v1.2),
  in-battle formes restored; a switch rejected for a hidden trap goes back to the engine (`engine_player.js`).
- **Endgame search** (`te=5`): the lookahead tree to the battle's end once 5 or fewer Pokémon are left in all.
  Over whole games the tree is no better than the two-turn lookahead (engine against engine, or against real
  replies judged to the game's end), but in endgames it is: +0.0058 a position [+0.0006, +0.0110] on 1,950 ladder
  endgame positions, about +1 point of win rate. Engine against engine level (296-304). The ladder binary had the
  tree hard off before (0df576a).
- **Gate**: the v1.3 models against v1.2's in Showdown's sim, closed sheets, our 11 teams, 1 s a move: 99-101
  (engine against engine, as expected; the gains are in reading people). 0 fallbacks, errors or timeouts in
  3,558 decisions. The ladder decides.

## Engine v1.2 (frozen Dec 20; commit f732bc5)

**Versions (the owner, Dec 20).** The engine playing on Showdown now is **v1.1**: the A|C A/B on Stockvishy
since 17:10 UTC, built from main at 1f312c4. Any change to that engine or its weights makes **v1.2**; nothing
changes v1.1 while it plays. Changes to logging, docs or tools that don't change a decision keep the version.

Ladder versions: 1.0 played `eng:800:cts` (32-7, rating 1541); 1.1 is the A/B of 1.0 against C
(`eng:2000:cts:pv=2400:pick=max`, the M-D value network and human policy). From 19:46 Stockvishy played the
team builder's six heuristic pilots (13-31 in their first 44 games, rating 1587 to 1136).

v1.2, sent to the integrator to freeze (specs in docs/ENGINE.md, Dec 20 log):
- **Per-opponent memory** (`mem=FILE`): sets, picks and leads of players met before with the same team; their
  preview history feeds the preview search.
- **Adaptive prior** (`ad`), one belief per game, carried between games by the memory.
- **The six player archetypes on the engine** (`style=greedy|lookahead|minimax|aggressive|cautious|erratic`),
  in place of the heuristic pilots. Each beats its heuristic pilot in Showdown's sim (cautious 34-6,
  erratic 34-6, lookahead 31-9, aggressive 30-10, greedy 29-11, minimax 25-15).
- Against C on the same four repeat opponents in Showdown's sim (200 games each): 148-52 against 136-64. In
  our sim the adaptive prior beats the fixed one head to head 170-130, and cuts a best responder's score from
  65.5% to 54.7%.

## Next steps

The full plan, with the reasoning behind it, is in `docs/DESIGN.md`.


1. Live games against people (Showdown ladder through `harness/ladder.js`, or the owner on Champions with
   `advise.py`) to measure what the simulator can't: how the engine does against human play.
2. Self-play headroom is measured, not assumed (`docs/ENGINE.md`, headroom audit, Dec 17-18): more time,
   a pairwise or wider value network, search-value targets, other data mixes, a better-predicting human model and
   the human preview network each measure within about +15 Elo of what we have, and a perfect evaluation would be
   worth at most about +100 by extrapolation. Play against people is where the next gains will show: live games,
   then the human policy and the value network refitted on them.
3. The remaining real-team differences (above), found with `difftrace` on `teams/real/*.txt`.
4. Team building scores with the search player and without the hall of fame (`docs/ENGINE.md`, Dec 19-20): the
   quick player can't tell S from weaker teams, and the hall of fame chases a cycle that the meta doesn't play.
5. New sets for the pool as the Reg M-D meta settles (103 teams since Dec 19: 23 from the Dec 16-17 online events, 19 from the three Dec 17 weeklies on MetaVGC's Reg M-D page; all 1,800 diff games on the newest 19 match Showdown; rerun `tools/real_pool.py` and `tools/blend_real.py` when
   `teams/real` grows; `tools/logs/` refreshes the ladder teams from new Bo3 replays).
