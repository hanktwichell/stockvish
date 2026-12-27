# Ditto singles: [Gen 9] Random Battle

The owner's wish (Dec 25, 2026): two engines under Ditto, random doubles (`ditto/`, in play) and random singles (here), developed side by side.
The ladder is Showdown's `gen9randombattle`; goal 2700. On Dec 25 its first place stood at 2475, its 100th at 2215.

## What differs from doubles
- One Pokémon a side on the field, so a turn has at most 4 moves, 4 with Terastallization and 5 switches: 13 choices against hundreds. The search can go much deeper.
- Gen 9 rules: Terastallization, no Mega Evolution, 509 species. The library in `engine/` plays Champions doubles only; it lacks Terastallization, 278 of the species, 56 moves and 47 abilities.
- Long games: hazards, status, recovery and what is still hidden count for more, a single turn for less.

## Steps
1. **Simulator.** Candidate: the Rust package `pikapro` 0.3.0 (MIT, no unsafe code, no build scripts, a battle is plain data that copies), which says it follows Showdown draw by draw, with its random-team generator.
   Not relied on until our own test passes: the same seeds, teams and choices through it and through our Showdown copy, every log line equal. If it fails, write our own.
2. **Hidden information.** The foe's sets from the generator's own odds, narrowed by what it has shown; speed and damage seen are used too.
3. **Search**, Ditto's: simultaneous moves, one mix across several guesses, people's habits for the other side and inside the tree.
4. **Networks**: people's games first (public replays), then self-play.
5. **The harness**: protocol, tracker and ladder client for singles (`engine/harness` belongs to the Dragonite session).
6. **Tests** against simple players, then foul-play or another public bot if its licence allows, then the ladder, when the owner agrees.

## Log
- **Dec 25, first test of `pikapro` 0.3.0 against our Showdown (54ec6f0)**, 400 random battles from the same seeds, teams and choices. 95,098 log lines equal before each battle's first difference. The generators gave another
  team in 5 of 400 (cause not looked at). In the other 395 the first difference was never a rule: 231 times the players' names in a hazard's line and 158 times in the winner's (the test named them
  differently), 6 times a missing "shiny". So 158 battles were equal to the last line; the other 237 are **not checked past that point**. The test has to be repeated with the same names before anything rests on it.
- Speed, with other work on the machine: 4.7 us a step of a random battle, 2.1 us to copy a battle and play a turn. A battle's state is 6.8 KB.
- **Dec 26, step 1 passed.** The comparison repeated with the names and "shiny" put right, 1,200 battles: 1,169 began with equal teams and **all of them were equal to the last line** (493,052 lines). 31 began with different
  teams; in the 8 printed the first difference was a Tatsugiri, probably the order in which its forms are rolled (the other 23 not looked at). `pikapro` is the simulator, copied to `vendor/` with two functions added: `set_up`
  (go on from any given state) and `last_move`.
- `set_up` tested: 16,796 positions of random battles rebuilt from their state alone went on exactly as the original, between turns. Not covered: a replacement in the middle of a turn.
- **First search and arena** (both teams open, evaluation by hand, pairs with the teams swapped): 200 lines beat random choices 40-0; 1,000 lines beat 200 by 77.5% ±7.8 (80 games). Exploration at 1,000 lines, against 0.4:
  0.8 scores 26.7% ±6.4, 0.2 scores 67.5% ±8.0 (120 games each). Default now 0.2.
- **A player that sees only what a player sees.** `world.rs` makes a full battle from one player's knowledge (its requests and the log) and a guess at the foe's sets; `guess.rs` guesses them from 40,000 dealt teams, kept to
  what agrees with all that was shown and with what did not happen (no damage from hazards, no Leftovers, ...). Checked by rebuilding with the true sets: 9,120 positions of 300 games (746 in the middle of a turn, no Zoroark),
  18 offered other choices: 12 only by a Minior's colour (a flaw of the comparison), 6 around a move the Pokemon is locked into, since then read from our own request (not counted again). The fields still
  different are hidden ones (turns of sleep, a Substitute's HP) or have little or no effect; Zoroark's Illusion is **not handled yet**.
- **What the search gained** (1,000 lines, hand evaluation, 160 to 200 games each): knowing the foe's sets scored 57.5% ±6.5 against guessing them. One tree for all guesses against one each: 65.0% ±6.8. Before that worked, the
  Pokemon not seen yet had to be one choice per slot, not per species: with 64 guesses instead of 16 it had scored 38.5% ±6.4, after it 53.1% ±7.3. A choice not tried yet starts at the average of the others: 57.0% ±5.9.
  Exploration 0.1 against 0.2: 57.0% ±6.4.
- **Plays in Showdown.** `play` reads what the server sends a player and answers; `tools/match.js` runs two of them in Showdown's own simulator, sets hidden. 1,000 lines against 250: 60.0% ±10.1 there (100 games), 61.9% ±6.8 in our
  arena (160 games). In 7,792 choices 3 were refused, all switches at Revival Blessing, mended since (not played again in Showdown yet). Our own Zoroark's disguise is handled: 2,521 positions rebuilt from games with one, none with other choices.
  A foe's Zoroark is taken for what it shows.
- **First networks** (value and policy, from self-play of the hand evaluation at 300 lines). 4,000 games were learnt by heart (held-out loss rising from the first eighth on); a linear part shared by all, dropout and more weight on the
  search's own win chance stopped that. Rust and the trainer agree to 5 decimals on 500 positions. A look costs 3 us on the busy machine, after keeping unchanged Pokemon and vectorising by hand.
  From 9,000 games, equal lines (1,000) against the hand evaluation: 58.1% ±9.7 and 51.1% ±10.3 with the policy pulling at 0.25 and 0.5 (86 and 88 games): not shown better yet, and it takes 1.6 times the time. More games are being made.
- **Round 0**: a network from 65,000 games (2.55 million positions) of the hand evaluation. Against it, 1,000 lines each: **65.7% ±5.3** with the policy pulling at 0.25, 64.0% ±5.0 at 0.5 (300 games each, the same teams); at about equal
  time (its 1,000 lines against 1,600): **60.8% ±5.6** (268 games). The network takes over; round 1 is its own self-play at 400 lines.
- **People's games as training records.** `people` turns ladder replays into the records self-play makes: at each turn the full battle (both sides' sets guessed from all the log shows by the end), each player's choice, the result. On the
  first 1,000 replays: 976 games used, 22,272 positions, 38,796 choices known, 5,680 not shown by the log, 68 the rebuilt battle does not offer. The world builder now also takes a watched game; for a player's own view `check_world`
  reports the same as before the change (2,866 positions, line for line). All 20,000: 19,545 games, 455,587 positions, 794,774 choices, in
  two halves by a hash of the game's id, so that a test opponent and anything used in play can learn from different games.
- **An opponent that plays like people**: `people:net=FILE[:sharp=P]` draws its choice from a policy, without search. Trained on one half from round 0's network (6 passes, `--lam 1`), it was tried on 69,506 choices of the other half:
  its first choice is the person's 43.5% of the time (round 0's network 36.5%), the person's is in its top three 80.1% (70.9%), and it switches as often (15.9%, people 16.2%). Its value part learnt the games by heart and is not to be used.
  In our arena, 200 games each: 94.0% ±3.2 against random; round 0 at 400 lines beats it 96.0% ±3.0, the hand evaluation at 1,000 lines 92.5% ±3.8. **That says little about real players**: a draw from everyone's habits makes
  mistakes no single good player makes (with `sharp=2`, its likelier choices more often, it beats itself 71.5% ±4.5, 400 games). It has the most use as a check that a new version has not only learnt to beat itself. Better: people's policy with a search behind it.
- **A person who looks ahead**: `people:...:val=NET:iters=200:sense=S` weighs each share of people's policy by e^(S x the win chance a 200-line search gives the choice). It beats the plain draw 77% to 93% (S 5 to 40, 100 games each);
  round 0 at 400 lines beats it 90.0% ±5.1 (S 10), 84.2% ±6.4 (20), 69.2% ±7.4 (40), 120 games each. S 30 is used below as the tougher test.
- **Expecting people's habits in the search: no gain, left off.** `foe=NET:habit=H[:hd=TURNS]` draws the foe's choice in a line's first turns from people's policy (learnt from the other half of the games) that often. 1,000 lines, against the
  person who looks ahead: without 76.7% ±5.7, H 0.4 77.6% ±4.5, H 0.8 75.9% ±5.3, H 0.5 over three turns 76.9% ±4.9 (224 to 286 games each). Against round 0 itself: H 0.4 47.3% ±6.1, **H 0.8 39.6% ±5.8**.
  The same was found in doubles (1.2). A gain below about 5 points would not have been seen.
- **Round 1**: 28,000 or so games of round 0's network at 400 lines (1.09 million positions), trained on with round 0's games. Against round 0, 1,000 lines each: **55.0% ±3.8** (600 games: 57.5, 54.5, 53.0). Against people's plain habits
  98.7% ±1.3, round 0 97.0% ±1.9 (400 lines, 300 games each). Held-out result loss 0.5149 before, 0.5113 after; the 400-line search's own 0.4889. (Not to be compared with round 0's figures: other games.)
- **More lines gain little**: 4,000 against 1,000 lines 52.1% ±3.5 (670 games, round 1). Something in the search other than its length holds it back. Tried at 4,000 lines, about 100 games each, none of them settled: policy pulling at 1 46.2% ±9.3,
  at 0.1 54.9% ±8.3 (both against 0.25), 256 worlds against 32 51.9% ±10.1. Next: `fine=N`, which tells positions in the tree apart also by HP in N parts, status and boosts of who is out (first 58.3% ±8.9 for 2, 52.8% ±8.9 for 4).
- **The first signs did not hold**: `fine=2` at 4,000 lines 50.0% ±4.0 (552 games), at 1,000 48.3% ±2.3 (1,388); policy pulling at 0.1 48.6% ±3.8 (580); 128 worlds 49.1% ±7.8 and 53.7% ±9.6. All left as they were.
- **What the search is worth, round 1's network**: 1,000 lines against 30 71.2% ±3.4, against 100 64.3% ±3.0, against 300 53.1% ±3.2 (590 to 820 games each); 4,000 against 1,000 52.1% ±3.5. It is flat from some 300 lines on, 4 ms a move, where
  the ladder leaves about 2.8 s. Knowing the foe's sets: 62.7% ±3.4 (676 games), so better guesses at them are worth something too. **What holds it back is the judgement of positions, and there is time for a network a hundred times as dear.**
- **A larger network** (`train/big.py`): a token for each Pokemon and each side's field, attention between them, in place of one sum. Being tried on the same games and held-out positions; round 1's network has 0.5113 (result) and 1.4566 (policy) there.
- **First larger network** (`b0`: 96 wide, 2 layers, 4 heads, 950,000 weights), one pass over the same 3.6 million positions, 15 minutes: held out 0.5036 (result) and 1.4254 (policy), against round 1's network's 0.5113 and 1.4566 after more passes.
  `src/big.rs` runs it in some 0.12 to 0.14 ms a position (the small one: 3 us) and agrees with the trainer to 5e-6 (value) and 5e-5 (policy) on 2,000 positions. Against round 1's network at equal lines (300): **53.7% ±4.0** (548 games).
  At equal time, 40 ms a move (300 lines against 3,000): 41.0% ±4.3 (398 games). So it judges better, but not enough for a tenth of the lines when lines are few; at 0.3 s a move it is being tested.
- **At 0.3 s a move the larger network is level**: 49.1% ±4.9 (340 games) against round 1's, from 41.0% at 40 ms. The ladder leaves some 2.8 s.
- **One reading instead of two** (`--one 1`): a third less time a position, but 0.5114 and 1.4448 after the same pass (two readings: 0.5036 and 1.4254), and 47.1% ±5.2 against it at 300 lines each (312 games). Two readings stay.
- **What guessing better could bring** (600 lines, about 700 games each, against the usual guesses): all of the sets of the Pokemon already seen 60.3% ±3.1; only their moves 52.4% ±3.4, items 51.1% ±3.4, Tera types 51.9% ±3.3. No guesser reaches
  the first figure, so a few points at most: after the network.
- **Round 2**: 36,000 games of round 1's network at 400 lines, then the larger network trained on from `b0` with them.
- **Round 2 done, larger network `b1`**: 36,000 games of round 1's network at 400 lines (1.38 million positions); `b0` trained on for two passes over rounds 1 and 2, 25 minutes. Held out (the last of round 2's games, so not to be compared with
  the figures above): result 0.4998 to 0.4850, policy 1.4169 to 1.3154. At 300 lines each: against `b0` **56.4% ±5.2** (328 games), against round 1's small network **62.6% ±4.6** (380 games; `b0` had 53.7%). Equal time at 0.3 s a move is being played.
- **`b1` at equal time**, 0.3 s a move, against round 1's small network: 54.0% ±5.1 (322 games; `b0` 49.1% ±4.9): ahead, not clearly. At 100 lines it is level with the small one at 400 (50.7% ±2.8, 1,056 games) for three times the
  time, so the small one goes on playing the training games.
- **Teaching the small network** (`label NET IN OUT SHARE`): 60% of the win chance and policy in rounds 1 and 2's records from `b1`, the rest the search's. The small network is trained on both kinds of records, `r2` without and `r2d` with, then played.
- **Teaching does not help, round 2 does.** Small networks trained two passes over rounds 1 and 2, 1,000 lines each: without teaching (`r2`) against round 1's **56.7% ±2.8** (972 games), with it (`r2d`) 55.2% ±2.9 (824); `r2d` against `r2`
  48.6% ±2.5 (1,204). Dropped. Round 2's games gave more than round 1's had (55.0%). **Round 3**: 36,000 games of `r2` at 400 lines.
- **Round 3 gives little**: 36,000 games of `r2` at 400 lines; both networks trained on for two passes over rounds 2 and 3. Small, `r3` against `r2`, 1,000 lines: 51.8% ±2.8 (1,046 games). Larger, `b2` against `b1`, 300 lines: 52.2% ±5.1
  (316). Neither is shown better than the one before. Equal time, 0.3 s a move, `b2` against `r3`: 47.5% ±4.8 (320): not told apart, so the small one stays the main one. No round 4 in the same way.
- **Why**: the small network's training loss (0.5082) is no better than on held-out games (0.5050), so it is not short of games but of room, and it is trained with a fifth of its units dropped. A line of play costs some 10 us and its look 3 us, so a
  network several times wider is nearly free. Being tried on rounds 2 and 3, one pass from scratch each: no dropping, 1,024 wide, and products of pairs of units.
- **Room it was.** One pass over rounds 2 and 3 from scratch (2.73 million positions), held-out result and policy loss, time a look: as before 0.5079, 1.4261, 3.4 us; nothing dropped 0.5042, 1.3692; **1,024 wide and nothing dropped 0.4993, 1.3429**, 12.3 us; the
  same with pairs multiplied 0.5021, 1.3561, 9.2 us (left out). `r3`, after all its rounds, has 0.5020 and 1.3208. The engine agrees with the trainer to 5e-6 and 5e-5 on 2,000 positions for each. Next: the wide one trained two passes more (`w1`), the usual one a
  pass more without dropping (`s1`), and both played against `r3` at equal lines and equal time.
- **Better networks, no better play.** Held out (result, policy): `r3` 0.5020, 1.3208; `s1` (the usual shape, a pass more without dropping) 0.4981, 1.2940; `w1` (1,024 wide, two passes more) 0.4960, 1.2962. Against `r3`, 1,000 lines: `s1` 47.2% ±3.3 (766 games),
  `w1` 50.6% ±2.8 (1,026); at 0.1 s a move `w1` 49.5% ±3.6 (638), and against `s1` 49.4% ±3.5 (674).
- **Where it is lost**: the gain is there without search and goes as lines are added. One line: `s1` 56.6% ±1.5, `w1` 58.1% ±1.4; 30 lines: 52.2% ±1.4, 52.1% ±1.5; 1,000: none. (`r3` against `r0`, 1,000 lines: 62.6% ±4.2, so the rounds' gains add up.)
- **What holds the engine back is how the search deals with hidden sets.** With both sides' sets open, 4,000 lines beat 1,000 by **63.1% ±4.9** (320 games); with sets hidden, 52.1% ±3.5 (round 1's network). `w1` against `r3` with sets open: 52.7% ±3.6 (562). More games or a
  better network cannot show until this is mended.
- **A flaw found**: one tree for all worlds pools the foe's results over all of them, so the foe in the search plays as if it did not know its own set. `own=N` keeps its results by world too, the pooled ones counting for at most N lines. `even=1`: our own
  policy at the root is the average over the worlds, not the first one's. Being played.
- **The foe knowing its own set: no gain.** Each against the same without, `r3`: `even=1` 49.0% ±2.9 (910 games, 1,000 lines); on top of it `own=0` 48.0% ±4.9 (306), `own=30` 51.0% ±5.2 (282), `own=200` 54.4% ±5.3 (270), all at 4,000 lines; `own=30` at 1,000 51.1% ±3.3 (788).
- **256 guesses against 32**, 4,000 lines: 52.3% ±3.5 (664 games). A little at most.
- **Reading the foe's choices** (`read=T`): after each turn every set its Pokemon may have had is weighed by how likely the policy makes what it chose. `read_check` measures the odds given to the true set: 1.576 bits lost without, 1.531 with (4,276 looks, engine against itself); against the
  person who looks ahead 1.609 and 1.588. Right in direction but small: what the generator allows already leaves about 1.6 bits. 0.3 ms a move. Not played yet.
- **The larger flaw, being tried**: in the search the foe sees all of our team. `veil=S` (`src/veil.rs`): that share of the lines is played with a hand of ours as the foe may think it (guessed from what the log shows of us), and the foe learns mostly from those; every hand of
  either side keeps its own results. `veil_check`: 10,250 positions seen from the foe's side, 52 with other choices than the true ones; the first five printed are all one game with our own Zoroark disguised, where the foe would be wrong too (the others not looked at).
- **Hiding our sets from the foe: no gain either.** `veil=0.5` against without, `r3`: 48.5% ±5.1 (332 games, 4,000 lines), with `leak=0.5` 51.2% ±5.9 (246), at 16,000 lines 49.0% ±6.8 (196); the new code playing the old rule 52.5% ±6.3 (202). Off. A gain below some 5 points would not
  have been seen. Four remedies for hidden sets (own results, more guesses, reading choices, hiding ours) gave nothing that shows; so what longer search lacks with hidden sets may be simply what nobody can know.
- **What this leaves open**: how strong it is against others. Every figure here is against ourselves or a copy of people's habits.
- **On a Showdown server**: `tools/pilot.cjs` makes it a player of the shared ladder client (`$PILOTS_MODULE`, `--player pilot:SPEC`), nothing changed there. On a local server, found by the ladder's own search, three games at once: 6 games, 207 decisions, none left to chance.
- **120 games on a local Showdown server**, eight at once at 50 ms: 115 ended, 5 hung and held up the run. Of 8,469 choices one was refused by Showdown (a switch, our Pokemon being trapped by something not shown yet; answered again) and one left to it ("default"): our own Ditto, transformed. Its moves were
  taken from the guess at the foe's set; now from our request. In 16,356 positions of guessed battles, those that offer us other choices than the true one: 9 before, 5 after; the four printed are a foe's ability that traps, not shown yet.
- **Why games hung: Showdown's limit on messages, not the engine.** An account's messages are taken 0.6 s apart and those beyond a short queue are thrown away ("you've been typing too quickly"). With eight games at 50 ms a move is lost, and the ladder client does not send it again, so the game waits for ever (on the
  ladder: until the clock runs out). Seen with every message recorded and no engine killed. Eight games at once are not what the ladder has; being repeated as there: three at once, 2 s a move.
- **As on the ladder**: 18 games on the local server, three at once, 2 s a move, message limit on, an engine killed six times. All ended; 1,401 choices, none refused, none left to chance, no message dropped, every killed engine replaced. A move 2.02 s (99% 2.06 s), but each game's first 4.7 to 7.5 s and the one after a kill 7 to 9 s:
  a new engine deals its guesses first. `tools/pilot.cjs` now keeps one engine ready beforehand: six more games, one at a time, first moves 2.02 to 2.04 s (5.3 s in the first game after the client starts), later ones 2.05 s at the 99th percentile; a move whose engine is killed while thinking 3.6 to 4.0 s (three times).
- **The client sends dropped moves again** since cf3fdc5fc (Dragonite's branch, needed for the ladder). Eight games at once at 50 ms with it: 231 messages dropped, 59 of 60 games ended, the last still being played when the time given ran out; without it 5 of 120 hung.
- **The network is kept in the repository**: `data/net.bin` is `r3` (6.9 MB, the small one: 65,000 games of round 0, some 28,000 of round 1, 36,000 each of rounds 2 and 3). Spec for play: `mcts:steer=0.25:even=1:net=ditto/singles/data/net.bin:ms=2000`.
- **A foe's Zoroark stays as it is**: 60 of 6,000 teams dealt by Showdown's own generator have one, 1.0% (never last in the party). Even if every such game were lost for it, mending it would bring half a point at most; not worth the work before the ladder shows what costs more.
- **Dec 27: the first 100 games on Showdown's ladder** (merged to main at 0a6b672f; 2 s a move, two at once, account StockvishDitto): **79-20, Elo from 1000 to 2140 (highest 2237), Glicko 1893 ± 38, GXE 88.9%**. Performance against the opponents' ladder ratings 2019 ± 103 (95%). By opponent: below 1300 17-3, 1300s to 1500s 18-5, 1600s and 1700s
  14-3, 1800s and 1900s 18-7, 2000 and above 12-2. 17 of 98 opponents looked up have the bot rank (15-2), so this is mostly against people, unlike the doubles ladder. 2,652 choices, none refused, none left to chance, none lost on time; 2.02 s a move, only first moves of a game slower (at most 11.8 s).
  One game has no result: rejoined after a lost connection, no end seen. Found while looking: without a team preview the ladder client never turns the battle timer on (0 of 71 public replays; the opponent did in 52), so an opponent who leaves can hold a game open. Reported to the Dragonite session; to be mended before more games.
- **Why the 20 losses were lost** (the engine's own win chance at 2,652 choices of 98 games, `ladder/random-singles-values.txt` on main; 13 of the 20 losses read in public replays). No fault in play found. 18 of the 20 once stood at 60% or better by its own count, best 46 to 89%. They turned on single turns: critical hits, a miss,
  a freeze, a strong Pokemon not seen before (Raging Bolt, Mew, Terrakion, Tatsugiri), a foe's Terastallization (Klawf Water, Pelipper Ground, Terrakion Ground). Falls of 20 points or more 48 times in all games, rises 40. The count is honest: 0-10% won 1%, 90-100% won 100%, and between it is too low (40s won 78%, 50s 79%, 60s 75%,
  70s 87%) since it takes the foe to be as good as itself; it rises by 0.9 a choice on average.
- 17 moves seemed played against the search (0 to 5% of it): all were turns with one choice, where `>why` still told of the search before. Mended in `play` (no report without a search).
- **How far 2700 is** (Showdown's top list, Dec 27): first 2478, tenth 2355, 50th 2250, 100th 2214. 2140 would be about 235th, our highest, 2237, about 68th. Nobody has 2700.
- **Round 4, another way**: 12,000 games of `r3` against itself at 1,600 lines a choice instead of 400 (`even=1`), to give the network better choices to learn from, not more of the same. Being played.
- **Versions**: the build on the ladder since Dec 26 (merged at 0a6b672f) is singles **1.0**. The number is in `VERSION`, and `tools/pilot.cjs` gives it as the player's name; it goes up only when a version has passed its tests. Since Dec 27 such a version goes on the ladder without asking the owner each time.
- **Round 4's games are in** (12,000, 461,000 positions). Two small networks from `r3`, no dropping: `k1` (one pass, round 4 three times beside round 3, result counting 0.35) and `k2` (four passes over round 4 alone, 0.25). **Rule, set before any game**: both play `r3` at 1,600 lines, some 850 games each; the better one plays `r3` again on new
  seeds at 4,000 lines, about 800 games, and those new games alone decide: 1.1 only if their whole 95% interval is above 50%.
- **First matches, 1,600 lines against `r3`**: `k1` 51.1% ±2.9 (960 games), `k2` **52.6% ±2.9** (952). `k2` goes on. The deciding match is made longer, before any of its games: about 1,600 games instead of 800 (seeds from 6100, 4,000 lines), since 800 could not show a gain of this size. The rest of the rule stands.
- **The deciding match: no.** `k2` against `r3`, 4,000 lines, 1,472 new games: 51.2% ±2.3. The interval holds 50%, so there is no 1.1 from round 4; `r3` stays. If it is better it is by a point or two. Next, two questions: does thinking near the ladder's length (2 s, some 100,000 lines) still add anything over 4,000 lines; and what the network
  cannot see (it is given no damage figures and no speed order, which the doubles network is).
- **Damage and speed facts for the network** (`src/pair.rs`, being tried): for each two Pokemon that could meet, what the better attack of each takes of the other's HP and who is faster, and the damage of every choice offered. Worked out from the features alone, so the games already saved can be used (`pairs RECORDS OUT` writes them beside the records).
  Against the simulator, 27,733 first attacks of a turn: 0.511 of the HP left said, 0.485 done, correlation 0.87 with misses and criticals in it. `train.py --pair 32` uses them. Same shape, same games (rounds 2 and 3, one pass from scratch), with and without: being trained. The engine cannot read such a network yet; that is written if the held-out figures are clearly better.
- **The facts help a lot.** Held out after one pass (result, policy): without `f0` 0.5069, 1.4416; **with `f1` 0.4782, 1.3072**. No network before came under 0.4953, `r3`'s search of 400 lines has 0.4820. The engine reads such networks now (`net.rs`, header 7779), pairs kept from look to look; its figures are the trainer's to 5e-6 and 5e-5 on 3,000 positions.
  A look at unrelated positions takes 12.5 us against 4. Played next against `r3`.
- **First match of the facts**: `f1` (one pass) against `r3`, 1,600 lines: 53.5% ±4.1 (450 games), 46 ms a choice against 26. **On 128,000 positions of round 4, which none of them learned from** (result, policy): `f0` 0.5040, 1.4272; `r3` 0.4976, 1.3004; `f1` **0.4863, 1.2772**; `r3` less `f1` 0.0113 ±0.0044, `f0` less `f1` 0.0177 ±0.0042. So the 0.0287 of the
  first held-out set (some 500 games) was half luck; the rest is real and larger than any step before. From now on networks are compared on this larger set. `f2`, two passes more over rounds 1 to 4, is being trained.
- **Does thinking near the ladder's length still help?** `r3`, 32,000 lines against 4,000: 55.6% ±5.9 (230 games). Probably yes, some points for eight times the time; so twice the cost of a look costs about 2.
