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
- **`f2` is trained** (`f1` and two passes over rounds 1 to 4). **Rule, set before any of its games**: `f2` against `r3` at equal time, 0.15 s a choice, about 1,000 games on four cores with nothing else running; 1.1 if the whole 95% interval is above 50%, and the run on a local Showdown server is clean.
- **A fault found in 1.0, by holding `f2`'s figures against the trainer's on more positions**: the vectors kept for each Pokemon went by a key in which its place (on the bench 1, on the field 0) could cancel against its Tera type (numbers one apart). Then a Pokemon on the bench with one Tera type was taken for the same one on the field with the next. In saved games
  0.2 to 0.5% of positions were judged wrong (win chance off by up to 0.4, policy by up to 3); in a search, whose guesses give a foe's Pokemon many Tera types, it should be far more often. The earlier check of 2,000 positions was too short to see it. Mended in `net.rs`: 0 of 57,000 positions off for five networks. All matches and self-play so far had the fault, on both sides.
  The match of `f2` begun at 07:10 was stopped for it (no result looked at). It is played again by the same rule, against 1.0 as it is on the ladder, fault and all; before that, `r3` mended against `r3` as it is, 1,600 lines, to see what the fault costs.
- **What the fault cost: nothing that shows.** `r3` mended against `r3` with 1.0's key, 1,600 lines: 50.0% ±2.9 (1,038 games).
- How `f1` and `f2` were made: `train.py f1.bin 1 g2-*.bin g3-*.bin --drop 0 --bs 2048 --pair 32`, then `train.py f2.bin 2 g1-*.bin g2-*.bin g3-*.bin g4-*.bin --init f1.pt --drop 0 --bs 2048 --lr 1.5e-3 --lam 0.4 --pair 32` (files in name order, `.pr` files beside them from `pairs`). `r3weak`: in a scratch build of the arena, `Small` has a flag set when the
  network's file name holds "weak", and the key's start is then `self.id ^ place as u64` as in 1.0.
- **`f2` passed**: against 1.0 as it plays on the ladder, 0.15 s a choice each, 1,088 games: **53.1% ±2.6**. It is `data/net.bin` now, version 1.1, once the run on a local Showdown server is clean.
- **Dec 27: 1.1 has passed.** 18 games on a local Showdown server as on the ladder (three at once, 2 s a move, message limit on, main's client): all ended, 1,368 choices, none refused, none left to chance, an engine killed six times and replaced each time. Median 2.01 s a move; first moves of a game up to 7.3 s, later ones at most 5.3 s (after a kill), six of 1,332 over 2.2 s.
  Network and trainer agree on 56,000 of 56,000 positions. Spec as before: `mcts:steer=0.25:even=1:net=ditto/singles/data/net.bin:ms=2000`.
- **Round 5**: 1.1's network against itself, 12,000 games at 1,600 lines (`gen5.sh`): the first games made by a network with the facts, and without the key fault. Then `f3` from `f2`, judged on games none learned from and by a match against 1.1 at equal time (about 1,000 games, whole interval above 50%).
- **A fault on the ladder (1.0, Dec 27 about 08:49)**: when Showdown drops the connection the client starts a fresh engine in the middle of the game, and on a busy machine two gave no answer in time, so the harness's own fallback moved (4 moves in 2 games, one lost; of 12 rejoined games). A fresh engine dealt its 40,000 teams to guess from first: 2.8 s alone, far more
  under load. They are the same each time, so they are kept in a file beside the program now (`pool-40000.bin`, 9 MB, made by the first run, checked against fresh deals): **0.14 s**. Without an answer twice over, `default` is sent, no random move. Tried on a local server with self-play on all four cores (load 6) and an engine killed every 12 s: 6 games, 378 moves,
  none refused, none left to chance, slowest 3.9 s. What it plays is unchanged; it goes with 1.1.
- **1.1 plays on the ladder since 09:27 UTC, Dec 27** (df56bfe21). **1.0's final figures**: 286 games, 187-99, last Elo 2306, its highest; performance 2120 ±48 (95%), the last 200 games 118-82, 2152 ±51 against opponents of 2082 on average; Showdown's page: GXE 86.9%, Glicko 1857 ±25. On the morning's top list 2306 would have been between tenth (2355) and 50th (2250).
  The integrator counts 2 opponents of the 286 with the bot rank, against 17 of the first 98 noted above; not settled which is right.
- **Round 5, how `f3` is made and judged (set before any of its games are trained on)**: all from `f2`, `--pair 32 --drop 0 --bs 2048`, `g5-8` held out whole (some 58,000 positions no network learned from): `f3a`, 3 passes over rounds 4 and 5, lr 1e-3, lam 0.4; `f3b`,
  2 passes over rounds 2 to 5, lr 1.5e-3, lam 0.4. The one with the lower result loss + 0.3 x policy loss on `g5-8` is `f3`, and only it plays. If neither is below `f2` there, no match. The match: against 1.1 at equal time, 0.15 s, about 1,000 games, four free cores; 1.2 if the whole 95% interval is above 50% and the local server run is clean. No added games.
- **Round 5 trained, `f3` is `f3b`.** A fault in `train.py` first: held-out losses were means of batches, the short last batch counting as a full one (on `g5-8`, 268 positions of 57,612 weighed 1/15). Mended; it made the figures printed for `g5-8` some 0.024 too high, for all networks alike. With each position counted once
  (result, policy; `train/scripts/judge5.py`): `f2` 0.5049, 1.2076; `f3a` 0.5133, 1.1789; `f3b` 0.5050, 1.1894. By the rule set before (result + 0.3 policy: 0.8672, 0.8670, 0.8618) `f3b` plays. It knows better what a deep search would choose, but judges positions no better than `f2`; the few rounds of `f3a` made the judgement worse (it learned single games by heart).
  The engine reads it as the trainer does (0 of 56,000 positions off).
- **Round 5 did not pass**: `f3b` against 1.1 at 0.15 s: 51.3% ±2.8 (1,064 games, [48.5, 54.1]). By the rule 1.1 stays, and no games are added. The policy got better, the judgement of positions did not, as the held-out losses had said.
  **Next**: a cheaper look at a position (the pairs made it some three times as dear), with word-for-word the same answers at equal lines; then `f3b` on the faster engine against 1.1 is a new match with its own rule.
- **Speed is no lever now** (samples of the running program, not instruction counts, which mislead here): all of a look, facts included, is about 45% of the time, so at best some 1.4 times as fast; by the match of eight times the thinking (55.6%) that is worth under one point. Dropped.
- **1.1 on the ladder, first 137 games** (`ladder/random-singles.json` on main, 13:33 UTC Dec 27): 85-52 against opponents of 2215 on average, performance **2308 ±63** (1.0: 2120 ±48 in all, 2152 ±51 in its last 200 games), highest rating **2421**, now 2306, no choice missed. More than its 53.1% against 1.0 says (about 22 points); part may be luck.
  The win chance the engine gives is honest against people of 2000 and above too (292 games, both versions): 40s won 49%, 50s 60%, 60s 64%, 70s 79%, 80s 88%; at the first choice it says 53% and won 57%. No blind spot to mend there.
- **Next, a cheap test on the games there are**: the judgement of positions learns from the game's result (lam, 0.4) and the search's own win chance (0.6). `f3a` learned single results by heart, and the search's chance is much the better teacher (0.4848 against `f2`'s 0.5049 on `g5-8`). `f3c` and `f3d`: as `f3b`, with lam 0.1 and 0. The best of `f3b`, `f3c`, `f3d` on `g5-8` by the same sum
  plays 1.1 only if its result loss is below `f2`'s with the whole 95% range (`f3b`'s is not); same match and rule as before, new seed. If none is, round 6 of self-play comes first.
- **`f3c`, `f3d`: no.** On `g5-8` (result, policy; less `f2`): `f3c` 0.5074, 1.1850 (result +0.0025 ±0.0044); `f3d` 0.5105, 1.1848 (+0.0055 ±0.0055). Less weight on the result does not help the judgement; if anything it hurts. Neither plays.
- **Round 6**: many games in place of deep ones, since the judgement of positions learns from different games: 36,000 games of `f3b` (the better policy, as good a judge as `f2`) against itself at 400 lines (`gen6.sh`), some 2.5 hours. Then, from `f3b`, on rounds 2 to 6, `g5-8` and `g6-24` held out whole. **Rule**: the new network plays 1.1 (0.15 s, about 1,000 games)
  only if its result loss on the two held-out files together is below `f2`'s with the whole 95% range; 1.2 if the whole interval of the match is above 50% and the local server run is clean.
- **1.1 after 194 ladder games** (integrator, 16:02 UTC Dec 27): 122-72, performance **2297 ±53** against opponents of 2197 on average, now 2306, peak 2421; against 2100 and above 93 of 158, 2300 and above 17 of 30; no choice missed; the account's GXE 89.7%, Glicko 1907 ±25. 176 ±71 over 1.0's whole run, but that run held the climb from the bottom.
- **Round 6 trained: `f4`** (36,000 new games; from `f3b`, 2 passes, 4.9 million positions). On `g5-8` and `g6-24` together (result, policy): `f2` 0.4977, 1.2038; `f3b` 0.4971, 1.1817; `f4` 0.4944, 1.1668. Less `f2`: result -0.0034 ±0.0029, policy -0.0370 ±0.0010. It qualifies. 0 of 56,000 positions read otherwise than by the trainer.
  The match against 1.1 begins 17:15 UTC Dec 27: 0.15 s a choice, seed 8300, 3,000 s on four cores, some 1,060 games.
- **Round 6 did not pass**: `f4` against 1.1 at 0.15 s: **48.6% ±2.8** (1,110 games, [45.8, 51.4]). 1.1 stays, no games are added. Better held-out figures (result -0.0034, policy -0.037) gave no better play: twice now more self-play of the same kind has given a network that foresees its own games better and plays no better. No round 7 of this kind.
- **Next: the foe's hidden sets.** The guesses go by what the log names (moves, items, abilities) and not at all by how much a hit did or who moved first, which good players read all the time. Since 1.1 the network sees damage worked out from the guessed sets, so guesses may matter more than when last measured (all sets of the Pokemon seen 60.3% ±3.1, moves 52.4%, items 51.1%, Tera types 51.9%).
  Measured again with `f2` first, 1,600 lines, against the usual guesses, one core and 3,000 s each: knowing of the Pokemon seen everything (`shown=15`), the moves (`1`), item and ability (`6`); and `read=1` (the foe's choices read by the policy), the only one of the four that can be played. This only says where to work; nothing is released by it.
- **What knowing the foe's sets is worth to 1.1's network** (1,600 lines, against the usual guesses): everything of the Pokemon seen **59.0% ±3.7** (622 games), item and ability 54.2% ±3.5 (620), moves 53.2% ±3.4 (656); `read=1` 51.5% ±3.5 (658), not told from nothing.
- **Turns played again** (`src/replay.rs`, `again=T`): when a turn is over, it is replayed twelve times in the simulator with each set the foe's Pokemon may have, both sides choosing what they chose, and a set's odds follow from how well that makes the damage seen and who moved first. All rules of the game count. Measured where the truth is known (`read_check`, some 4,200 looks each; bits lost on the true set, its item):
  without 1.558, 0.204; `again=1` 1.508, 0.154; another 60 games 1.633, 0.226 and 1.569, 0.164. With `read=1` as well: 1.647, 0.221 and 1.541, 0.148. 0.8 ms a move for both. The right trust is 1 or a little more, so the odds are not overdone.
- **Rule, set before any of its games** (a gain of a point or so is likely, which 1,000 games cannot show): `f2` with `read=1:again=1` against `f2` as it is. (a) 400 lines, 3,000 s on four cores, seeds 8501-8504: the whole 95% interval above 50%; then (b) 0.15 s a choice, 3,000 s on four cores, seeds 8601-8604: above 50% in itself, and the whole interval of (a) and (b) together, weighed by games, above 50%.
  Both, and a clean run on the local server: 1.2. No added games.
- **Stage (a) passed**: 400 lines, `read=1:again=1` against without: **51.4% ±0.9** (9,958 games, [50.5, 52.3]). Stage (b) begins 19:49 UTC Dec 27.
- **Stage (b) did not pass**: 0.15 s a choice: 49.2% ±2.8 (1,072 games). The two together are 51.2% ±0.9, but the rule asked for (b) above 50% in itself: no 1.2, no games added. The rule was a poor one: a thousand games fail it one time in six even if the gain is real.
- **A new question with its own games: does the gain hold with longer thinking?** `read=1:again=1` against without, `f2`, 1,600 lines, two runs of 6,000 s on four cores (seeds 8701-8704, 8801-8804), some 10,000 games, read once, when both are done; none of the games of (a) and (b) count. If the whole 95% interval is above 50% (one chance in forty by luck alone)
  and the local server run is clean: 1.2. Else the reading stays off, and this is not tried again without a change to it.

## 1.1 at 485 ladder games (Dec 27, 22:00 UTC): are long games a weakness?

Performance 2300 ±33, mean opponent 2233. Games over 40 turns were won 48% ±10 (92 games)
where the ratings alone expect 55%; games up to 15 turns 74% ±18 where they expect 63%.
Measured against Ditto's own estimate at the time, though, nothing is lost late: from turn 40
on it won 0.2 points more often than it said (±6.3, 96 games), from turn 30 on 0.6 more (±4.7).
Long games look worse mostly because clear wins end early. No work is planned on this; look again
at 1,000 games. (An honest estimate does not show that better play was not there to be found.)

## Looking for the next lever (Dec 27, evening)

- **People's positions**: `f2` on 60,000 positions of people's ladder games: result loss 0.588, and too sure (90s won 92%, single digits 12%), as games between players who err more must look.
  Drawn towards even by a scale of 0.7 it has 0.579. A correction by the facts of a position (Pokemon, moves, field; learned from one half, tried on the other) does **worse** than that scale
  (+0.010 ±0.007): no kind of position is seen to be misjudged. That test is coarse (some 6,500 games to learn from), but it gives no reason to train on people's results.
- **A sharper measure of the search's settings**: `regret` lets each setting choose in the same positions and takes a much longer search's figures for what the choice gives away. The guesses (32),
  steer and `fine` were settled at 1,000 to 4,000 lines and with `r1` or `r3`; on the ladder 2 s give several times as many, where more guesses may matter. First run: `regret1.sh`, 5,400 s.
  It only says what to play: a setting goes on the ladder by a match with its own rule, as always.
- **Reading the foe's sets holds with longer thinking: the match is passed.** `read=1:again=1` against without, `f2`, 1,600 lines: 50.9% ±1.2 (5,968 games) and 51.7% ±1.1 (6,472), read together once both were done: **51.3% ±0.8** (12,440 games, [50.5, 52.1]).
  About 9 rating points. For 1.2 the run on a local Showdown server must still be clean (`train/scripts/sd13.sh`, begun 00:01 UTC Dec 28); until then `VERSION` stays 1.1. The first run of `regret1.sh` was stopped for it after a minute and is begun again after it.
- **Dec 28: singles 1.2 has passed.** 18 games on a local Showdown server as on the ladder (three at once, 2 s a move, main's client): all ended, 1,215 choices, none refused, none left to chance, an engine killed six times and replaced each time; median 2.01 s a move, longest 2.9 s. The network is 1.1's.
  Spec: `mcts:steer=0.25:even=1:read=1:again=1:net=ditto/singles/data/net.bin:ms=2000`.
- **1.2 is on the ladder since 00:33 UTC Dec 28** (integrator; merged to main at 75c9f302a; its own 18 practice games clean). 1.1's last count: 343-253 in 596 games, performance 2287 ±30, peak 2421. 1.2's first figures come at 200 games.
- **First run of `regret1.sh`** (962 choices of 162 games; 32,000 lines unless said; against 200,000 lines over 512 guesses, steer 0.25). Win chance given away a choice, in points, and less the present settings':
  present 0.198 ±0.059 (again, other luck: +0.027 ±0.065); 4,000 lines +0.028 ±0.078; 128,000 lines -0.056 ±0.052; 128 guesses +0.010 ±0.055; 512 guesses -0.020 ±0.061; steer 0.12 **+0.124 ±0.067**; steer 0.5 **-0.065 ±0.055**; `fine=2` +0.076 ±0.086.
  More guesses and `fine` are not worth following. The policy's pull is: 0.12, 0.25, 0.5 are in order, and steer 0.5 gives away as little as four times the lines, though the long search itself used 0.25. It was settled at 0.25 with networks whose policy was much poorer than `f2`'s.
  One of eight tries, so not proof. All of it is small: some 0.2 points a choice.
- **Next** (`regret2.sh`, 6,600 s, new positions): steer 0.25, 0.5, 1 and 2, at 32,000 and at 4,000 lines. The one that gives away least at 32,000 lines, if it is not 0.25 and its 95% range less 0.25's is below nothing, plays 1.2 in a match whose rule is written before its games. If none is, steer stays.
- **`regret2.sh`** (1,668 choices of 288 games). Less steer 0.25 at 32,000 lines (0.209 ±0.053 given away): 0.5 -0.031 ±0.058, 1 **-0.043 ±0.045**, 2 -0.010 ±0.054; at 4,000 lines 0.25 +0.028 ±0.059, 0.5 +0.016 ±0.046, 1 +0.035 ±0.052, 2 +0.115 ±0.060.
  By the rule written before, steer stays at 0.25: no setting's range is wholly below it. At most some 0.04 points a choice, a point a game, was to be had. No more work on the search's settings.
- **What it does say**: 4,000 lines choose almost as well as 32,000 (0.03 ±0.06 points a choice), by the network's own judgement of positions. So on the ladder, with some ten times as many, there is time for a network many times as dear that judges better. The larger one of Dec 26 (`b1`, 96 wide, attention) beat the small one 62.6% ±4.6 at equal lines, was
  level or a little ahead at 0.3 s a move, and never had the damage and speed facts, the one thing that has moved play since.
- **`h1`: the larger network with the facts** (`big.py --pair 32`, `trh1.sh`; three passes over rounds 2 to 6 from scratch, about an hour). What each Pokemon would do to each of the foe's goes into its token, a choice's damage into the policy. Judged on `g5-8` and `g6-24` beside `f2` and `f4`. (An older `h1`, the people's policy of Dec 26, had the same file name; it is kept as `people-h1`.)
  **Rule**: the engine learns to read it only if its result loss there is below `f4`'s with the whole 95% range; then matches at equal time near the ladder's, with their own rule.
- **`h1` after a tenth of its training** (498 s): on `g6-24` result 0.4860, policy 1.2181; `f4`, after all its rounds, 0.4851 and 1.1592, `f2` 0.4891 and 1.1740. So the engine was taught to read such a network while the training goes on (`big.rs`, header 7776); its figures are the trainer's on 12,000 of 12,000 positions (`train/scripts/check_big.py`).
  A look takes 0.15 ms on the busy machine against 0.012: some 11,000 lines in 2 s. The rule stands: no match before the judge has seen the finished network.
- **`h1` finished (Dec 28, 04:59 UTC) and passes the judge.** On `g5-8` and `g6-24`: result 0.4843 (`f4` 0.4944, `f2` 0.4977), policy 1.1421 (1.1668, 1.2038). Less `f4`: result **-0.0101 ±0.0036**, policy -0.0247 ±0.0014. The engine reads it as the trainer does (0 of 20,000 positions off).
- **Rule for its match, set before any of its games** (a dozen quick games to see the timing aside, not counted): `h1` against `f2`, both `steer=0.25:even=1:read=1:again=1`, at **equal time**, 0.3 s a choice, two runs of 6,600 s on four free cores (seeds 8901-8904, 9001-9004), some 1,800 games in all.
  If the first run is below 50% the second is not played and `h1` has failed. Otherwise both are played and read together: the whole 95% interval above 50%, and a clean run on the local Showdown server at 2 s a move: 1.3. No added games.
  0.3 s rather than the ladder's 2 s for the number of games; the dearer network should lose least by more time, but that is an expectation, not measured.
- **First run (seeds 8901-8904)**: `h1` 52.3% ±2.6 (1,184 games). Above 50%, so the second run (9001-9004) began at 06:56 UTC; nothing is decided before both are read together.
- **Second run**: 54.4% ±2.7 (1,180 games). **Both together 53.3% ±1.9 (2,364 games, [51.5, 55.2]): the match is passed**, some 23 rating points at 0.3 s a choice. For 1.3 the run on a local Showdown server must be clean (`train/scripts/sd16.sh`, 2 s a move); until then `VERSION` stays 1.2.
- **Dec 28: singles 1.3 has passed.** 18 games on a local Showdown server as on the ladder (three at once, 2 s a move): all ended, 1,786 choices, none refused, none left to chance, an engine killed six times and replaced each time; median 2.01 s a move, 99% within 2.05, longest 4.0 s. The network is `h1`, now `data/net.bin`; the spec is 1.2's word for word.
- **1.3 was sent to the integrator at 09:01 UTC Dec 28** (commit 476681597).
- **Faster arithmetic for the larger network: nothing to be had.** AVX-512 for the products, with the same figures (0 of 10,000 positions off), 268 ms a choice against 264; with the weights on cache lines 260. The products are under half of the time and already near what the processor can do; the rest is spread thin. Taken out again.
- **`h2`: a larger network still** (128 wide, 3 layers; else `h1`'s recipe and games; `trh2.sh`, some 3 to 4 hours). `regret` says 4,000 lines choose almost as well as 32,000, and `h1` has some 11,000 in 2 s. Judged on `g5-8` and `g6-24` beside `h1`.
  **Rule**: it goes on only if its result loss there is below `h1`'s with the whole 95% range; then a match at equal time against `h1` with its own rule. If not, size is not the lever with these games, and new games by `h1` (round 7) are next.
- **Is 1.3's match worth the same on the ladder's machine?** (integrator's question; `ratio.py`) 1.3 has 0.24 of 1.2's lines there at 2 s (5,184 against 20,992). Here, in the same positions: **0.18** at 0.3 s as in the match (1,728 against 9,280; 118 positions), 0.21 at 2 s (10,560 against 48,992; 46). So the match charged it more than the ladder does.
  The ladder's machine gives under half the lines of this one: a network twice as dear as `h1` has some 2,500 there, below the 4,000 that `regret` tried. Matches for `h2` must be played with that in mind.
- **1.2 on the ladder**: 174-109 in 283 games, performance 2240 ±43, peak 2366; 1.1 finished at 348-256, 2287 ±30, peak 2421. 1.2 is not ahead of 1.1 there; the ranges overlap.
- **1.3 is on the ladder since 09:38 UTC Dec 28** (main 158534604). 1.2's last count: 182-118 in 300 games, performance 2232 ±42, peak 2366, mean opponent 2151: 55 ±52 below 1.1's. Other times, other opponents: a hint, not proof.
- **Does reading choices find people's sets as it finds ours?** (`read_people`: 19,545 ladder replays, both sides; bits lost on what the Pokemon out has shown by the game's end, before each turn.) Without 1.4219; with `f2`'s policy trusted 0.15 -0.0050 ±0.0010, 0.3 **-0.0067 ±0.0019**, 0.5 -0.0054 ±0.0032, 0.7 -0.0009 ±0.0046,
  **1 +0.0106 ±0.0066**, 1.4 +0.0328 ±0.0094. With `h1` (5,856 games) the same: 0.3 -0.0070 ±0.0037, 1 +0.0178 ±0.0122. Against ourselves 1 was best: people do not choose as we do, so `read=1` believes too much; a matter only self-play could not show.
  It is small, though: all of the foe's sets are worth 9 points of score, and some 1.5 bits; a hundredth of a bit cannot cost 55 rating points. It does not explain 1.2's ladder figures. `again=1` (damage and order, the rules of the game) does not lean on how people choose and is not touched by this.
- **What follows**: the next version takes `read=0.3`. Self-play favours 1 by its nature, so this is settled by people's games, not by a match; the match of the next version is played with it, so that whatever it costs against ourselves is counted.
- **1.3 against 1.1 at 2 s a move** (integrator's suggestion): after `h2`'s judgement, when the cores are free; its size and rule are written before it.
- **`h2` finished (12:20 UTC Dec 28) and fails its rule**: less `h1`, result **-0.0001 ±0.0023**, policy -0.0113 ±0.0007, at some twice the cost. Size is not the lever with these games. By the rule, new games by `h1` (round 7) are next.
- **1.3 against 1.1 at the ladder's depth, set before any of its games.** The ladder's machine gives 1.3 some 5,000 lines in 2 s and the small network some 21,000; here 0.9 s gives about as many. So: 1.3's spec against 1.1's (`f2`, `read` and `again` off), 0.9 s a choice, two runs of 6,600 s on four free cores (seeds 9101-9104, 9201-9204), some 750 games, read together, no added games.
  1.3 is on the ladder already, so this asks whether that was right: the whole 95% interval below 50%: 1.1 goes back on. Else 1.3 stays, and the figure is the best estimate of what the last two versions brought.
- **Then round 7**: games by `h1` against itself with hidden sets, on all four cores overnight.
- **First run of 1.3 against 1.1** (9101-9104): 56.9% ±4.5 (418 games). The second began 14:14 UTC.
- **Round 7** (`gen7.sh`, `selfplay7`): `h1` against itself at 400 lines, 500 games a file, begins when that match is over.
- **1.3 against 1.1, both runs**: second run 50.0% ±4.5 (410 games); together **53.5% ±3.2 (828 games, [50.3, 56.7])**, some 24 rating points, between 2 and 47. 1.3 stays on the ladder. The two runs lie as far apart as chance does one time in thirty or so; nothing else differed but the seeds.
- **Round 7 began 16:06 UTC Dec 28**: some 1,700 games an hour (`h1` is dear). At 40 files (20,000 games, some 760,000 positions, about 04:00 UTC) `h1` is trained on with them; the way and its rule are written before that.
- **Training on round 7, written before any of its files is finished**: `h3` starts from `h1`'s weights (`--init`) and makes two passes over rounds 6 and 7 (files 01 to 39; `g6-24`, `g5-8` and `g7-40` left out), at a third of `h1`'s first learning rate. Judged beside `h1` on `g7-40` with `g6-24` and `g5-8`.
  **Rule**: it goes on only if its result loss there is below `h1`'s with the whole 95% range. Then a match against `h1` at equal time (0.3 s, two runs of 6,600 s, read together), `h3` with `read=0.3:again=1` against 1.3's spec word for word: the whole 95% interval above 50%, and a clean local server run: 1.4.
- **1.3 on the ladder at 242 games** (17:07 UTC Dec 28): 126-116, performance 2293 ±49, mean opponent 2273, peak 2514; level with 1.1 (2287 ±30). Its last 40 games were 13-27 without any technical fault. Next figures at 500.
- **1.3 at 490 ladder games** (23:57 UTC Dec 28, from `ladder/random-singles.json`): 254-236, performance **2323 ±33**, mean opponent 2305, peak 2514, now 2433; 1.1 2287 ±30, 1.2 2232 ±42. The best so far, though its range still overlaps 1.1's. The bad run (18-32) was followed by 98-89: chance, by all signs.
- **Is Ditto wrong about some kind of position against people?** (`train/scripts/ladder_bias.py`: 1,265 ladder games of 1.1 to 1.3 with public replays, 31,312 turns where it said 5 to 95%; result less its own estimate, ranges by whole games.) Over all -0.4 ±2.7 points: honest. Looked at by turn, Pokemon left on either side, foe's not yet seen, Terastallization used or not, boosts, hazards, status, weather, Substitute:
  of some 60 kinds none stands out beyond what so many looks give by chance (largest: two or more hazards on the foe's side, -15 ±14, 53 games). What matters is who sits opposite: +15 ±8 against players below 2100, -13 ±6 against 2400 and above. So there is no single kind of position to mend; strong players choose better all round, and general strength (round 7) stays the way.
  This can only show estimates that are wrong, not better choices that were missed.
- **Round 7's 40 files were done at 01:51 UTC Dec 29**; `h3`'s training began at once (`trh3.sh`). If it passes the judge, its match is `mh3.sh`: the rule above, seeds 9301-9304 and 9401-9404, `ms=300`, the second run not played if the first is below 50% (then `h3` has failed). The local server run is `sd17.sh`.
- **`h3` finished (02:15 UTC Dec 29) and passes the judge**: on `g7-40`, `g6-24` and `g5-8` less `h1`: result **-0.0033 ±0.0019**, policy -0.0113 ±0.0007. A third of what `h1` brought over `f4`, so a small gain at best is to be expected. The engine reads it as the trainer does (0 of 10,000 off). Its match (`mh3.sh`) began at 02:15 UTC.
- **`h3`'s first run (9301-9304)**: 51.4% ±2.6 (1,182 games). Above 50%, so the second (9401-9404) began 04:06 UTC Dec 29; nothing is decided before both are read together.
- **1.3 at 606 ladder games** (integrator, 03:51 UTC Dec 29): 323-283, performance **2325 ±30**, mean opponent 2296, peak 2514: 38 ±42 above 1.1, 93 ±52 above 1.2.
- **`h3`'s second run (9401-9404)**: 52.7% ±2.6 (1,184 games). **Both together 52.1% ±1.8 (2,366 games, [50.2, 53.9]): the match is passed**, narrowly, some 14 rating points (between 1 and 27) at 0.3 s a choice. The local server run (`sd17.sh`) began 05:57 UTC Dec 29; until it is clean and the tests pass `VERSION` stays 1.3.
- **Dec 29: singles 1.4 has passed.** 18 games on a local Showdown server as on the ladder (three at once, 2 s a move): all ended, 1,307 choices, none refused, none left to chance, an engine killed six times and replaced each time; median 2.02 s a move, 99% within 2.07, longest 3.5 s; `cargo test` passes. The network is `h3`, now `data/net.bin` (sha256 8d748eee...); spec `mcts:steer=0.25:even=1:read=0.3:again=1:net=ditto/singles/data/net.bin:ms=2000`.
- **Round 8** (`gen8.sh`): `h3` against itself, else as round 7, from 06:15 UTC Dec 29. **Rule for its network `h4`, before any of its games**: at 40 files, `h3` trained on as `h3` was from `h1` (two passes over rounds 7 and 8, learning rate 5e-4; `g8-40`, `g7-40`, `g6-24`, `g5-8` left out), judged beside `h3` on those four; it goes on only if its result loss is below `h3`'s with the whole 95% range, then the same match and server run as `h3`'s, against 1.4's exact spec.
- **1.4 is on the ladder since 06:19 UTC Dec 29** (main 5d772611d). 1.3's last count: 367-303 in 670 games, performance **2332 ±28**, mean opponent 2292, peak 2514; 1.1 ended at 2287 ±30: 45 ±41 below. The bar for 1.4 there.
- **What follows round 8 runs by itself** (`then4.sh`): training and judging (`trh4.sh`), and only if the rule is met the match (`mh4.sh`, 0.3 s, seeds 9501-9504 and 9601-9604, against 1.4's exact spec).
- **Round 8's games were done at 16:01 UTC Dec 29; `h4` fails the judge**: less `h3`, on `g8-40`, `g7-40`, `g6-24`, `g5-8` together, result **-0.0006 ±0.0019**, policy +0.0070 ±0.0012. No match; 1.4 stays. File by file against `h1`: the policy goes on getting better on the newest games (`g8-40`: `h3` -0.037, `h4` -0.047), the judgement of positions does not (`h3` +0.0015 ±0.0041, `h4` +0.0039 ±0.0062).
- **Is there anything left for the judgement to learn?** (`truth`, new; `truth.py`) A held-out loss cannot say: most of it is luck. So: from one position of each game it is played on eight times more with new luck; results are independent given the position, so (r1 - p)(r2 - p) over pairs gives the squared distance of a figure p from the true win chance, luck taken out.
  Measured for the network's own figure (`h1`, `h3`, `h4`) and the search's at 400 and 4,000 lines, sets known; 6,300 s, some 2,000 positions, games and playing on at 100 lines a choice.
  **What it decides**: if the network alone is far off and a search of 400 lines clearly nearer, the network should learn from the search's figure or from positions deeper in the search, not from more games of the same kind; if search and network are equally far off, something is missing from what the network sees; if both are near (2 to 3 points), judgement is about done with, and what is left is hidden sets and the foe's choices. No self-play before that is known.
- **1.4 at 247 ladder games** (integrator, 15:36 UTC Dec 29): 135-112, performance 2322 ±48, peak 2513; level with 1.3's 2332 ±28.
- **`truth`, 1,763 positions of as many games, nine results each** (Dec 29). Squared distance from the true win chance, in points (root): network alone `h1` 304 (17.4), `h3` 293 ±33 (17.1), `h4` 288 (17.0); search with the sets known: `h1` at 100 lines 221 (14.9), `h3` at 400 lines **190 ±27 (13.8)**, at 4,000 173 (13.2), `h4` at 400 186.
  The search less the network -103 ±21; so the first case of the rule holds: **the network is far off and a short search clearly nearer; the network learns from the search**. The gap is there in every part of the game and widest at the end (16.1 against 11.5). Ten times the lines bring only 17 more. The search still is 13 points off itself: it leans on the same network, and a better one should bring it on too.
- **`around`** (new): six positions a turn in place of one, the position and the ends of five short walks from it (as the search's lines go, and it is there that the network is asked), each judged by 100 lines with the sets known. Until now a position's figure came from two searches that had to guess the foe's sets. Some 440,000 positions an hour against 65,000.
- **`h5`, its rule before any of its positions** (`then5.sh`, runs by itself): 32 files of 250 games (some 1.8 million positions, four to five hours from 18:30 UTC Dec 29); `h3` trained on with them and rounds 7 and 8, two passes at 5e-4. Judged beside `h3` twice: result loss on `g8-40`, `g7-40`, `g6-24`, `g5-8`, and squared distance on `truth`'s positions (`truth_net.py`), none of them trained on.
  It goes on only if one of the two is better with its whole 95% range and neither is worse with its whole range. Then the match (`mh5.sh`): 1.4's exact spec with either network, 0.3 s, two runs of 6,600 s (seeds 9701-9704, 9801-9804), the second only if the first is not below 50%, read together: the whole 95% interval above 50%, a clean local server run and `cargo test`: 1.5. No added games.
- **`h5` finished (23:05 UTC Dec 29) and passes the judge, by both measures**: less `h3`, result **-0.0031 ±0.0016**, squared distance from the true win chance **-13.4 ±7.7** (279 against 293; root 16.7 against 17.1); policy a little worse, +0.0053 ±0.0012. The engine reads it as the trainer does (0 of 10,000 off). Its match (`mh5.sh`) began at 23:06 UTC.
  Only an eighth of the gap to the search (103) is closed, and the loss in training hardly moved over its steps (0.4691 to 0.4654). So before more such positions: how far is `h5` from the search's own figures on positions it was trained on, and on new ones? Far off on both: the network cannot say it (size, or something it does not see); near on the first only: more positions. To be measured when the match leaves the cores free.
- **`h5`'s match**: 52.2% ±2.6 (1,182 games) and 51.6% ±2.6 (1,154); **together 51.9% ±1.84 (2,336 games, [50.06, 53.74]): passed, by a hair**, some 13 rating points (between 0 and 26) at 0.3 s. The local server run (`sd18.sh`) began 02:50 UTC Dec 30; until it is clean and the tests pass `VERSION` stays 1.4.
- **How well does the network say what the search says?** (`fit.py`) On positions of `around`: `h3` 8.1 points off the 100-line figures, `h5` 7.2 (squared 65 and 51), worst with two or three Pokemon left (`h5` 192, `h3` 311), 35 to 40 with seven and more. On `truth`'s positions `h3` is 8.7 from its own 400-line search, and 400 lines are 2.6 from 4,000.
  So the search settles on a figure 13 points off the truth, and more lines or closer imitation will not mend that: the two share the error. Suspect: in the search both sides know all sets, in the games they do not.
- **`truth` with two ways to play on** (`truth2`, `truth_two.py`): from the same new positions eight games on with sets hidden, as before, and eight with them open, 100 lines a choice; figures of `h5`, network and 400 lines. Some two hours. **What it decides, before any of its positions**:
  if the search is much nearer to the open games' truth (root under 9 points) and the two truths lie some 10 apart, hidden sets are the error: the network should be told what each side has shown and learn from results of hidden games; if the search is as far off the open truth (11 or more), the error is the judgement itself (what the network sees, or its shape), and that is next; between the two, both, the larger first.
- **Dec 30: singles 1.5 has passed.** 18 games on a local Showdown server as on the ladder (three at once, 2 s a move): all ended, 1,217 choices, none refused, none left to chance, an engine killed six times and replaced each time; median 2.01 s a move, 99% within 2.05, longest 3.6 s; `cargo test` passes. The network is `h5`, now `data/net.bin` (sha256 6f706e67...); the spec is 1.4's word for word.
- **1.5 is on the ladder since 03:11 UTC Dec 30** (main 53015ebe4). 1.4's last count: 307-196 in 503 games, performance **2329 ±34**, mean opponent 2238, peak 2513; level with 1.3's 2332 ±28. There both have some 6,400 lines a move.
- **Hidden sets are not the error** (`truth2`, 1,793 new positions, eight results each way). `h5`'s distance (squared points, root): hidden games: network 281 ±35 (16.8), 400 lines 178 ±27 (13.4); open games: 273 (16.5), **158 ±26 (12.6)**; the two truths 87 ±32 (9.3) apart. By the rule (11 or more): it is the judgement itself. The figures are right on average at every level; they do not tell positions apart.
- **What it misses** (`show`: the 14 worst, both ways of playing agreeing in most): long plans. A boosted Pokemon that nothing left on the other side stops, or a slow duel that healing and setting up decide, twenty turns on. A search a few turns deep cannot see it, and a network taught by that search learns to miss it too. Only results of whole games say it, and of those there are few (some 1,700 an hour, a search at each choice).
- **Whole games by the policy alone** (no search, one look a choice) would be some hundreds of times as many. Whether their results say the same is measured first, before anything is trained: `truth2` from new positions, eight games on by 100 lines with hidden sets, eight by `h5`'s policy with its shares as they are, eight with them cubed (sets open); one hour.
  **What it decides, before any of its positions**: a way of the policy's whose truth lies clearly nearer to the searched games' truth than the network does (its range wholly below the network's own distance) can teach: then games of that kind, in millions, and a network that learns from their results together with the searches' figures. If neither does, next is a feature for duels (`pair`: who wins one against one over many turns).
- **The policy's own games can teach** (`truth3`, 1,510 new positions, eight results each way). From the truth of searched games with hidden sets: network 313 ±39, 400 lines 210 ±32, **the truth of the policy's games 167 ±44** (shares as they are; 203 ±48 cubed): wholly below the network's, so the rule is met. Six parts of it with four of the search's figure: 143 ±32. So both together teach more than either.
- **`quick`** (new): whole games by the policy alone, some 890 a second on four cores (round 8: 1,700 an hour): three positions of each, four games on from each.
- **`truth_net.py` now takes all three sets of `truth`**, 5,066 positions, searched games with hidden sets only. `h5` less `h3` there -13.1 ±4.5, as on the first set.
- **`h6`, its rule before any of its positions** (`then6.sh`, runs by itself from 06:03 UTC Dec 30): 32 files of `quick` (some 3 million positions, 12 million results, about four hours); `h5` trained on with them, `around`'s 1.8 million and rounds 7 and 8, two passes at 1e-3. Judged beside `h5` as `h5` was beside `h3` (result loss on `g8-40`, `g7-40`, `g6-24`, `g5-8`; distance on `truth`'s positions): one better with its whole range, neither worse with its whole range.
  Then the match (`mh6.sh`): 1.5's exact spec with either network, 0.3 s, two runs of 6,600 s (seeds 9901-9904, 10001-10004), the second only if the first is not below 50%, read together: the whole 95% interval above 50%, a clean local server run and `cargo test`: 1.6. No added games.

### h6 judged (Dec 30, 10:33 UTC)

Against h5 on the held-out games: result −0.0056 ±0.0028, policy +0.0003 ±0.0004 (unchanged). Distance from the truth
(5,066 positions): 268.7 against 289.9, −21.2 ±6.9. Engine check 0 of 10,000 off. Both judgements are better with their
whole range and neither is worse, so by the rule h6 plays 1.5: started 10:33 UTC, `train/scripts/mh6.sh`, two runs of
6,600 s, over about 14:15 UTC.

### h6 fails its match (Dec 30, 12:23 UTC)

49.2% ±2.7 over 1,188 games. Below 50%, so by the rule the second run is not played: h6 is not released and 1.5 stays. It judges
positions better than h5 by both measures, and does not play better by it. A better figure for a position is not yet a better choice between moves.

**`deeds`** (new) measures choices by whole games, not by a search's own figures (`regret`'s weakness: reference and judged share their errors).
At one choice in eight of 1.5's games every serious move on offer is played out 96 times by the policy: guessed foe sets, the same guess, foe move and
luck for each move. `deeds1.sh`: h5 and h6 at 6,400 lines (as on the ladder), h5 at 800; two hours, some 7,000 choices.

**What it decides, written before the run** (a one-minute trial of the program, 59 choices, was seen and is not counted):
1. The move the playouts like best (chosen by one half of the games, judged by the other), alone or mixed with the search's own figure: if any of the ten
   mixtures `deeds.py` prints beats h5's choice by 0.3 points or more a choice, with the whole range above 0.1 (above nothing, with room for ten looks),
   playouts know something about moves that the search does not. Then the next network learns its policy from played-out moves.
2. If none does, playouts by this policy cannot teach choices; the next lever is the search itself or games with a search at each choice, not `quick`.
3. h6 less h5 is for understanding only. h6 is not played again whatever it says.
Weakness: the playouts have the policy, not the search, play the rest of the game, for both.

### `deeds`: played-out moves know something the search does not (Dec 30, 14:25 UTC)

5,194 choices of 650 games. Win chance a choice, in points, less h5's own choice at 6,400 lines: h6 +0.04 ±0.10; h5 at 800 lines +0.07 ±0.10; the policy's first
choice -0.56 ±0.15. So neither the better judge nor eight times the lines changes what choices are worth: that road is at its end.
The best by played-out games alone 0.00 ±0.16; taken only where better by 0.10: **+0.33 ±0.11**; own figure + a quarter of the played-out share **+0.31 ±0.12**, + half +0.31 ±0.13. The rule is met (0.3 or more, whole range above 0.1).
Judged by the policy's own games, so what it brings against a searching player must be seen in a match.

1.5 on the ladder at 260 games (13:36 UTC): 163-97, performance 2314 ±49, mean opponent 2208, peak 2458; level with 1.4 (2330 ±34) and 1.3 (2332 ±28).

**`roll`** (`src/roll.rs`, new): since 800 lines choose as well as 6,400, the search gets a quarter of the time and the rest goes to playing its best choices on to the end
by the policy, with worlds, foe's move and luck shared between them; a choice that falls too far behind is dropped. Figure: the search's + weight x n / (n + 48) x share won. No training.
Speed here at four at once (as on the ladder machine): 6,400 lines or some 700 games on in 2 s.

**Match, its rule before any of its games** (`mr1.sh`): 1.5's exact spec with `roll=1:short=0.3` against 1.5's exact spec, both 0.6 s a choice, three runs of 6,600 s on four free cores
(seeds 11001-11004, 11101-11104, 11201-11204), the second and third only if the first is not below 50%, read together: the whole 95% interval above 50%. Then a clean local server run at 2 s and `cargo test`: 1.6.
At 2 s it has more than three times the games on, the plain search only more lines, which bring nothing; so 0.6 s is the harder test for it. No added games.

### `roll` fails its match, and what `deeds` is worth (Dec 30, 16:23 UTC)

`roll=1:short=0.3` against 1.5 at 0.6 s: **40.4% ±3.3 (676 games)**. Below 50%, so no further runs; `roll` is out and 1.5 stays.
Looked for a fault: `deeds` on `roll` itself gives -0.24 ±0.39 a choice between turns (444 choices) and +0.47 ±0.28 for who comes in after a faint (543, `FORCED=1`): no sign of one in either half. The +0.31 of the first run is spread over all its parts.
So **games played on by the policy misjudge moves**, though their results come near the searched games' truth for a position as a whole (`truth3`). Likely they reward what works only against a foe that does not search. Consequences:
- `deeds`' reading "neither the better judge nor more lines helps" is not to be relied on either; only searched games and matches are.
- `quick` games teach whole positions, not moves: no second round of them. It fits that `h6` judged better and played no better.
- Next: the network learns from games with a search at each choice, and those must become cheaper. First, where the time of a line goes.

### Round 9 and `h7`: more whole games between searching players (Dec 30, 17:15 UTC)

Where a line's time goes (`clock`, new): of some 200 µs the network has 170, the battle's step 5, the damage table 8. The matrix routine now uses registers of sixteen where the machine has them: some 15 to 20% less a look, every figure the same to the last bit
(3,995 positions, hash of all values). No lever by itself.
**The lever is games an hour**: choices at 100 lines, one in five at 600, and only those teach the policy (`selfplay ... FAST EACH`): some 3,600 games an hour against 1,800 at 400 lines throughout. Both sides search, unlike `quick`.
`then7.sh` runs by itself: 80 files of 500 games (`gen9.sh`, some 11 hours, 1.8 million positions) -> `h7` from `h5`, two passes over round 9 (01 to 79), `around`, rounds 7 and 8, at 1e-3; no `quick` games -> judge -> match (`mh7.sh`).
**Rule, before any of its games**: judged beside `h5`: result loss on `g9-80`, `g8-40`, `g7-40`, `g6-24`, `g5-8` and distance on `truth`'s positions; one better with its whole range, neither worse with its whole range.
Then 1.5's exact spec with either network at 0.3 s, two runs of 6,600 s (seeds 12001-12004, 12101-12104), the second only if the first is not below 50%, read together: whole 95% interval above 50%, clean local server run, `cargo test`: 1.6. No added games.
The judge let `h6` through and the match did not: the judge only saves matches that cannot be won, the match decides.

### `h7` fails the judge (Dec 31, 04:43 UTC); averages of the networks

`h7` less `h5` on `g9-80`, `g8-40`, `g7-40`, `g6-24`, `g5-8`: result -0.0007 ±0.0010, policy +0.0006 ±0.0005; distance from the true win chance 287.3 against 289.9 (-2.6 ±3.5). Nothing wholly better, so by the rule no match; 1.5 stays.
40,000 more games between searching players (at 100 lines a choice) taught this network nothing that shows. With `h4` that is twice: **more games of this kind are not the lever for this network.**

**Averages, their rule before any is measured**: `h5`, `h6` and `h7` come from the same weights, so their weights can be averaged: no games, no cost in speed. Tried: `m56` (h5, h6), `m57` (h5, h7), `m67` (h6, h7), `m567` (all three). Judged beside `h5` as `h7` was.
The one with the lowest result loss goes on, if its result loss is better than `h5`'s with its whole 95% range **and** neither its policy loss nor its distance is worse with its whole range (stricter than for `h6`, which was let through and played no better; and four are tried).
Then the match as `h7`'s would have been (seeds 13001-13004, 13101-13104). Beside them `h2` (128 wide, 3 layers) is put to the distance test, for understanding only: whether size brings a nearer judgement.
**Measured** (`mean.py`, new), less `h5`: result, policy, distance

| | result | policy | distance |
|---|---|---|---|
| `h6` | -0.0053 ±0.0026 | +0.0004 ±0.0004 | -21.2 ±6.9 |
| `m56` | -0.0039 ±0.0013 | +0.0020 ±0.0003 | -15.6 ±3.6 |
| `m57` | -0.0004 ±0.0005 | +0.0007 ±0.0004 | -2.5 ±1.9 |
| **`m67`** | **-0.0043 ±0.0014** | **-0.0001 ±0.0004** | **-16.2 ±4.3** |
| `m567` | -0.0032 ±0.0010 | +0.0011 ±0.0004 | -12.4 ±3.0 |
| `h1`, `h3` | | | +27.4 ±6.6, +13.1 ±4.5 |
| `h2` | | | **+13.2 ±8.5** |

By the rule `m67` plays (the engine reads it as the trainer does, 0 of 10,000 off). It lies between `h6` and `h7`, and `h6` judged as well and did not win, so little is expected.
**Match** (`mm67.sh`): 1.5's exact spec with either network, 0.3 s, two runs of 6,600 s (seeds 13001-13004, 13101-13104), the second only if the first is not below 50%, read together: whole 95% interval above 50%, clean local server run, `cargo test`: 1.6. No added games.

**What `h2` says**: on the same games as `h1` the larger network stands nearer the truth by some 14 points of squared distance, as much as round 7 brought `h3`. It was dropped for its result loss alone, before this measure was there. And `h7` learnt nothing from games the smaller network had seen the like of. So size may count now that there are more and better games.
**`h8`, its rule before its training** (`then8.sh`, by itself after `m67`'s match): 128 wide, 3 layers, from `h2`'s weights, three passes over rounds 6 to 9 and `around` (6.2 million positions; no `quick`: `h6` learnt positions from it and no play), at 1e-3; some four hours. Judged beside `h5` on the five files and on distance: result loss or distance better with its whole range, none of result, policy, distance worse with its whole range.
Then its match (`mh8.sh`) against 1.5's exact spec at equal time. It costs some twice as much a line, and at 0.3 s that weighs more than at the ladder's 2 s, so 0.6 s a choice: up to three runs of 6,600 s (seeds 14001-14004, 14101-14104, 14201-14204), the second and third only if the first is not below 50%, read together: whole 95% interval above 50%, clean local server run, `cargo test`: 1.6. No added games.
- **`m67`'s first run (13001-13004)**: 51.1% ±2.7 (1,144 games). Not below 50%, so the second (13101-13104) began 06:40 UTC Dec 31; nothing is decided before both are read together.
- **`m67`'s second run (13101-13104)**: 52.7% ±2.5 (1,192 games). **Both together 51.9% ±1.84 (2,336 games, [50.08, 53.75]): passed, by a hair**, some 13 rating points (between 0 and 26) at 0.3 s.
  To be kept in mind: it is the third network in two days to be tried against 1.5 (`h6` played and lost, `h7` was judged out), so the true gain is likelier below 13 than above. The local server run (`sd20.sh`) began 08:33 UTC Dec 31; until it is clean and the tests pass `VERSION` stays 1.5. `h8` waits for it.
- **Dec 31: singles 1.6 has passed.** 18 games on a local Showdown server as on the ladder (three at once, 2 s a move): all ended, 1,245 choices, none refused, none left to chance, an engine killed six times and replaced each time; median 2.02 s a move, 99% within 2.10, longest 3.7 s; `cargo test` passes.
  The network is `m67`, now `data/net.bin` (sha256 2724e4c0...); the spec is 1.5's word for word. `h8`'s training began at once; its match is now against **1.6**: `mh8.sh` plays `m67`, and the judge compares with it too, else by the rule as written.
- **1.6 is on the ladder since 09:02 UTC Dec 31** (main 29e0938c9). 1.5's last count: 475-320 in 795 games, performance **2324 ±27**, peak 2493, mean opponent 2242. 1.3 2332 ±28, 1.4 2330 ±34: the three cannot be told apart. By the matches 1.5 should stand some 27 points above 1.3; the ladder says -8 ±39, which neither bears that out nor rules it out.
  On its machine 1.6 gets as many lines as 1.5 (ratios 1.00 and 0.95): the faster matrix routine does not show there.

### `h8` fails the judge, but picks moves better (Dec 31, 12:23 UTC); `h9`

`h8` less `m67` (1.6): result +0.0015 ±0.0019, policy **-0.0198 ±0.0016**, distance 272.6 against 273.7 (-1.0 ±6.5). Neither result nor distance wholly better: no match, by the rule. (Beside `h5`, as first planned, it would have passed; 1.6 is the bar since 08:41, before its training.)
Size did bring something: from searched games and `around` alone it stands as near the truth as `m67`, half of which has seen `quick`'s 3 million positions, and its policy is the largest step since `h1`. `h7`, on much the same games, brought neither.
**`h9`, its rule before its training** (`then9.sh`, by itself): `h8` trained on as `h6` was from `h5`: `quick` (3 million positions), `around`, rounds 7 and 8, here also round 9 (01 to 79); two passes at 1e-3, some three hours. And `m89`, the average of `h8` and `h9`, since `m67` played better than `h6`.
Both judged beside `m67` on the five files and on distance. The one of the two with the lower result loss goes on if its result loss or its distance is better with its whole range and none of result, policy, distance is worse with its whole range.
Then the match (`mh9.sh`) as written for `h8`: against 1.6's exact spec, 0.6 s a choice, up to three runs of 6,600 s (seeds 15001-15004, 15101-15104, 15201-15204), the second and third only if the first is not below 50%, read together: whole 95% interval above 50%, clean local server run, `cargo test`: 1.7. No added games.

### `h9` passes the judge on all three (Dec 31, 15:17 UTC)

Less `m67` (1.6): result, policy, distance: `h9` **-0.0048 ±0.0020, -0.0134 ±0.0009, -21.0 ±6.4** (252.7 against 273.7; root 15.9 against 16.5); `m89` -0.0029 ±0.0015, -0.0165 ±0.0011, -14.6 ±5.9. `h9` has the lower result loss and meets the rule; the engine reads it as the trainer does (0 of 10,000 off).
The first network since `h1` better on all three at once. Its match against 1.6 (`mh9.sh`, 0.6 s a choice, seeds 15001-15004 first) began 15:17 UTC. If it passes, the ladder machine's lines a move with it are to be looked at: it costs some twice as much a line.
- **`h9` against 1.6, first two runs** (15001-15004, 15101-15104): 51.7% ± 3.3 over 590 games;49.7% ± 3.9 over 596 games. The third (15201-15204) is under way; nothing is decided before all three are read together.

### `h9` fails its match (Dec 31, 20:50 UTC): is it the cost or the judgement?

Against 1.6 at 0.6 s a choice: 51.7% ±3.3 (590 games), 49.7% ±3.9 (596), 48.3% ±3.5 (604); together **49.9% ±2.1 (1,790 games)**. Not above 50%: `h9` is not released, 1.6 stays, no more games of this match.
It judges better by every measure and plays level at equal time, with some half the lines. Two explanations, which lead to different work:

**`eq9`, written before any of its games** (`eq9.sh`): `h9` against `m67`, both 1.6's spec with 800 lines a choice in place of the clock, one run of 6,600 s (seeds 16001-16004). For understanding only: it releases nothing.
1. Whole 95% range above 50%: the better judgement does win games and its cost eats that. Next: `h9`'s judgement at the smaller network's price (one reading in place of two, or the smaller network taught by `h9`'s figures).
2. Range holds 50% and its upper end is below 53%: judgement as now measured is worth little in play against ourselves. No more networks trained for these measures; next is what the search does with them, and play against people.
3. Neither: unclear; a second run of the same length (seeds 16101-16104), read together, and then the nearer of the two.
- **`eq9`, first run (16001-16004)**: 51.8% ±2.5 (1,266 games, 380 against 186 ms a choice), [49.3, 54.3]: the third case, unclear. The second run (16101-16104) began 22:43 UTC Dec 31, to be read together with it.
- **1.6 on the ladder at 291 games** (23:17 UTC Dec 31): 182-109, performance **2382 ±47**, mean opponent 2273, peak 2496. Best first figures of any version; 58 ±54 above 1.5 (2324 ±27), a hint only: 1.3 and 1.4 also looked better or worse early than they ended. Its machine changed twice during these games (19:56, 20:17 UTC).

### `eq9` read: better judgement is worth little against ourselves (Jan 1, 00:32 UTC)

Second run 50.3% ±2.5 (1,404 games); both together **51.0% ±1.8 (2,670 games, [49.2, 52.8])** at equal lines. The second case of the rule: the range holds 50% and its upper end is below 53%. So no more networks trained for these measures; the work goes to what the search does with them and to play against people.

**`replies`** (new): choices measured against what people really answered, not against ourselves. Both sides choose at once, so in a replay the other person's reply of a turn stands whatever we would have chosen. For each serious choice: it and the person's real reply are played, eight times with the same luck, and `h9` (150 lines, sets open) judges what follows.
Replays rated 1800 and above, 1,380 games of the half the people's policy has not learned from. Some 6,000 choices an hour and no game's luck in it: differences to some 0.05 points a choice, where the ladder needs a thousand games for 25 rating points. Weakness: the judge is of the players' own family and shares its errors; one turn at a time; the replies were meant for another person, not for Ditto.
**First run** (`rep1.sh`, two hours, 800 lines; a one-minute trial of 86 choices was seen and is not counted). Players: 1.6; 1.6 whose foe answers as people do at the first turn half the time, and always; or half the time by our own policy. And ways to choose from 1.6's own figures: a draw by shares, the best figure instead of the most visited, and between the two (`replies.py`).
**What it decides, written before the run** (some ten ways are tried, so the printed 95% ranges are widened by 1.4):
1. A way that brings 0.1 points or more a choice over 1.6's choice with its widened range above nothing goes on, the best of them first: again on other replays (rated 1500 to 1799, same half), where its printed range must be above nothing; then a match against 1.6, with a rule of its own, to see what it costs against ourselves.
2. If people's habits do it, a better policy of people (the present network's shape, all the replays) is the next work.
3. If none does, how the foe's reply is foreseen and how the choice is taken from the search are not the lever at this depth, and the next question is where people who beat Ditto choose better than it (`the person` against 1.6, by rating).

### `replies`, first run (Jan 1, 02:36 UTC): one way passes, by a hair

14,287 choices of 1,370 games; points a choice less 1.6's own: people's habits half the time +0.031 ±0.084, always **-0.172 ±0.096**; **our own policy half the time (`foe=` the same network, `habit=0.5`) +0.112 ±0.074** (widened ±0.104); a draw by shares -0.18 ±0.05 (over 0.10), best figure -0.136 ±0.082, figure + 0.25 share +0.032 ±0.031. The person's own choice **-1.29 ±0.14**, alike at every rating.
- **Being foreseen costs nothing that shows**: the first choice is ahead of the second by 0.95 ±0.20 against people's replies where the search says 0.74. People do not punish the likeliest choice; drawing only loses.
- People's policy as the foe does not help: so no better policy of people either (case 2 is out).
- By case 1 `own.5` goes on. The search's foe answers each choice of ours too well (it knows our hand and learns what we choose); drawn from the policy half the time it does so less. One of ten tried, so its true gain is likelier below 0.11 than above.
**Second run** (`rep2.sh`, three hours from 02:40 UTC): replays rated 1500 to 1799, same half; 1.6, `own.5`, and `habit=1` for understanding only. By the rule `own.5`'s printed 95% range must be above nothing; then its match against 1.6, with its own rule. Else it is out and case 3 applies.

### `replies`, second run (Jan 1, 05:37 UTC): `own.5` holds on other replays

23,197 choices of 1,587 games rated 1500 to 1799: `own.5` **+0.097 ±0.061** points a choice, its printed range above nothing: passed. Always drawn from our policy (`own1`) +0.110 ±0.077, no better told apart; drawing by shares -0.11 to -0.28, best figure -0.25 ±0.06, the person's choice -1.70 ±0.13 (-1.29 ±0.14 at 1800 and above: stronger people do choose better by this measure, as it should be).
**Match against 1.6, its rule before any of its games** (`mo1.sh`): 1.6's exact spec with and without `foe=` its own network`:habit=0.5`, 0.6 s a choice (some 3,000 lines; the replays were judged at 800, the ladder has some 6,400), up to three runs of 6,600 s (seeds 17001-17004, 17101-17104, 17201-17204), the second and third only if the first is not below 48%, read together.
Here the case for the change is made by people's replies on two sets of games, as with `read=0.3`; the match asks what it costs against ourselves, where the foe does answer as the plain search expects. So **not** "range above 50%" as for networks: **50.0% or more over all games together**, a clean local server run and `cargo test`: 1.7. Below 50.0%: not released as it is. No added games.
This is a softer test than the networks had, and it is said so wherever 1.7 is described: a change worth nothing would pass it one time in two; that it is worth something rests on the replays.

### Nobody has modelled people yet; Zoroark (Jan 1, 09:20 UTC)

- On 40,000 positions of people's games none of these learned from (`hu/h0`), policy loss: people's own policy of Dec 26 (`people-h1`, small, no damage facts) 1.5091, `m67` 1.5048, `h9` 1.5026 (differences within ±0.015). So **the "people" foe of `replies` predicted people no better than our own policy**: that `people.5` and `people1` brought nothing says nothing about a good model of people. Case 2 is open again.
  Result loss there: `m67` 0.5624, `h9` 0.5526 (no range worked out between the two).
- What is to be had: the best choice knowing the reply is worth 2.2 to 2.3 points a choice more than 1.6's; 1.6's is worth 1.3 to 1.7 more than the person's.
- The owner asked for a new session to rebuild this engine as **Stockvish Zoroark** (goal 2800). `data/seed/` holds what it starts from: `m67.pt` (1.6's network, trainer's form), `h9.pt`, `h9.bin` (128 wide, 3 layers). `own.5`'s first run against 1.6: 49.0% ±3.6 (624 games); not below 48%, so the other two runs are played.

### `own.5` fails its match; whole teams as the generator deals them (Jan 1, 11:35 UTC)

- **`own.5` against 1.6**, all three runs: 49.0% ±3.6 (624 games), 51.8% ±3.8 (604), 46.9% ±3.4 (652); together **49.2% ±2.1 (1,880 games)**. Below 50.0%: by the rule not released, no more games. 1.6 stays.
  So +0.1 points a choice by the replays was not enough to outweigh what it may cost against ourselves (not told from nothing either way).
- **Who does what**: Zoroark has a model of people already 0.13 better in policy loss than ours, and its ceiling test says knowing all of the foe's sets is worth some 160 points, its next choice some 230. The model of people is its work; not begun here.
- **`mates=1`** (new, `guess.rs`): until now each shown Pokemon's set was guessed by itself and the unseen ones from one dealt team, whatever had been shown. The generator ties a team together: at most two of a type, three weak to one, one doubly so, one at level 100;
  one Stealth Rock, one remover, one Sticky Web and so on; and the lead, who is always first out, is dealt by rules of its own. With `mates=1` guesses keep to all this.
  Check: of 30,000 dealt Pokemon none breaks the rules of kind, 190 those of moves (which the generator itself breaks when it runs out of moves).
  Worth, on 1,000 fresh teams (`mates`): a shown set 2.059 -> **2.048 bits**, the next unseen species 8.70 -> **8.52 bits**. Small: no match of a size played here could show it. Without it the games are as before, move for move.
  **Rule, before its match** (`ma1.sh`: 400 lines, one run of 6,600 s, seeds 18000-18003; 16 trial games seen and not counted): the case is the bits, the match only looks for harm. It goes into the next version unless its whole 95% range is below 50%. It is no version by itself, and no gain in rating is claimed for it.
- `ma1` was cut off by a restart of the machine some ten minutes in, with no figure seen; begun again from the start at 11:42 UTC, same seeds, same rule.

### `ma1` read: no harm told apart (Jan 1, 13:32 UTC)

`mates=1` against 1.6's settings at 400 lines: **49.2% ±1.4 (3,844 games, [47.8, 50.6])**, equal time a choice. The range is not wholly below 50%, so by the rule `mates=1` goes into the next version. The middle is below 50%: the match does not show a gain, and up to some 15 rating points of loss are not ruled out. It rests on the bits alone. No version by itself; 1.6 stays on the ladder.

### Does 1.6 misjudge a kind of choice against people? (Jan 1, rule before the figures)

On the judged choices of `rep1` and `rep2` people choose worse than 1.6 at every stage of the game and every win chance (both runs, 1.5 to 7 points where they differ; 1.6's estimate of itself is 2 points too high in the first three turns and 1 to 2 too low after the 15th, in both). So there is no stage to copy from people.
Left: the kind of choice. `replies` with judge `-` repeats 1.6's searches (same figures to the last digit) and writes each choice's kind: switch, attack, other move, each with Terastallization or not (`kinds.sh`, half an hour).
**Rule**: for pairs of 1.6's two first choices of different kinds, how far its own figures' gap is from the gap against people's real replies. A correction by kind (added to the figure plus the share) is fitted on `rep2` only and tried once on `rep1`. It goes on only if it brings 0.1 points a choice or more there with its 95% range above nothing; then new replays, then a match not below 50.0%. Else kinds are out too, and nothing is refitted.
- **1.6 on the ladder at 550 games** (13:34 UTC Jan 1, the integrator): 374-176, performance **2353 ±35**, mean opponent 2204, peak 2496. 1.3 to 1.5: 2332 ±28, 2330 ±34, 2324 ±27. At most slightly above them.

### Kinds read (Jan 1, 14:10 UTC): out

22,185 choices of `rep2` joined (1,012 not reached in the time given), all 14,287 of `rep1`. Against people's replies, beyond what 1.6 thinks and measured against an attack: Terastallization +1.55 ±0.92 and +1.61 ±1.18, a switch +0.62 ±0.35 and +0.59 ±0.41, another move +0.14 ±0.31 and +0.43 ±0.35, priority -1.08 ±0.91 and -0.14 ±0.87.
**The test**: the correction fitted on `rep2` brings **+0.021 ±0.019** points a choice on `rep1` and changes 0.6% of the choices; asked were 0.1. Out by the rule. The leanings are real but smaller than what parts the first choice from the second.

### Does longer thinking choose better against people? (`rep3.sh`, rule before the figures)

Until now measured only by our own search (4,000 lines almost as good as 32,000). It decides whether more cores or time are worth asking the owner for. Replays of 1800 and above, the same half, new positions (seed 701), three hours: 1.6 at 6,400 lines (about the ladder's), 25,600 (four times as much) and 1,600.
**Rule**: if 25,600 brings 0.1 points a choice or more over 6,400 with its 95% range above nothing, a match of 1.6 against itself at four times the lines follows, to put the gain in rating points, and then the owner is asked. Else more computing is not asked for. The judge's limits stand: it is of our family and looks 150 lines ahead.
- **Changed at 14:13 UTC, before any figure was looked at**: `rep3` made 22 choices a minute, some 4,000 in its three hours, a range of some ±0.14: too coarse for 0.1. Stopped and begun again as **6,400 lines against 800** (same seed, three hours, some 13,000 choices).
  **Rule now**: eight times the lines bringing less than 0.1 points a choice, or a range that holds nothing, means that four times more on top brings less still (each doubling has brought less than the one before): more computing is not asked for. 0.1 or more with its range above nothing: 25,600 against 6,400 is run over a night, by the rule above.
- `rep3` was cut off by the machine going down at 16:13 UTC, 7,260 s into its 10,800; its 7,607 choices are kept, unread, and the remaining 3,540 s are run from the first game not surely finished (`rep3b.sh`, from 17:55 UTC). Same rule.
- **Zoroark's people model, second try** (its message, 17:49 UTC): +0.256 ±0.120 points a choice over 1.6, where 0.3 was asked: no large lever, kept there as a small gain. `own.5` +0.14 ±0.08 in the same run. It needs no independent run from here.

### Longer thinking does not choose better against people (Jan 1, 18:50 UTC)

`rep3`, 10,956 choices of 1,370 games rated 1800 and above: **800 lines less 6,400: +0.042 ±0.081** points a choice, another choice one time in four. Eight times the lines brings 0.04 at the very most. By the rule more computing is not asked for, and 25,600 is not run. (The judge is of our own family and looks 150 lines ahead: what only a deep search sees, it may miss.)

### Towards 1.7: Zoroark's model of people in Ditto (Jan 1, 19:10 UTC, rules before the games)

What is at hand: `rep3` says the lines beyond 800 are worth nothing against people's replies, `p3` +0.256 ±0.10 points a choice (Zoroark, 15,412 choices), the most any change has brought by that measure. Nothing shows at 2100 and above yet: Zoroark's run on those players alone is read about 21:00 UTC.
Taken over as they are at `c5b5f6aff`: `folk.rs`, `folk_net.rs`, `p3.net`, options `folk=FILE:habit=1:rated=R`. Changed here: the ladder program took another way into the search and would have left the model out; it now reads both ratings from the players' lines; a fault inside the model costs only its word, not the move; its time comes out of the move's;
its arithmetic runs on our own matrix routine (150 ms a move in place of 670; worst difference 0.0000005 over 2,000 looks). With it off, play is as before.
**1.7** = 1.6 + `mates=1` + `folk=p3:habit=1`. It is released if all three hold:
1. Zoroark's strong-player run (2100+, games `p3` never saw) has its whole 95% range above nothing.
2. No harm: against 1.6 at 0.6 s a choice, two runs of 6,600 s read together (`mf1.sh`, seeds 19001-19004, 19101-19104): the whole range not below 50%. Against ourselves no gain is to be expected, as 1.6 is no person.
3. A clean local server run and `cargo test`.
What it will then mean: better choices against people's real replies, as `h9` judges them. **Not** shown to win more; `own.5` had +0.1 by the same measure and won nothing against ourselves. So the ladder is the test: at 500 games, if its performance range lies wholly below 1.6's figure, 1.6 goes back.
- **Condition 3 holds** (19:13 UTC Jan 1, `sd21.sh`): 18 games on a local server at the ladder's settings, three at once: all ended, 1,054 choices, none refused, none left to chance, an engine killed six times and replaced each time; median 2.02 s a move, 99% within 2.11, longest 3.3 s. The model was asked at every move and never failed to answer; the players' lines with ratings reach the program. `cargo test` passes.
  `mf1` runs since 19:13 UTC, over about 22:55.
- **Condition 1 holds** (Zoroark's run, sent 21:00 UTC Jan 1): 2,429 games `p3` never saw, both players 2100+, 12,874 choices: `habit=1` less 1.6 **+0.176 ±0.090** points a choice (foe 2000-2200 +0.19 ±0.14, 2200+ +0.16 ±0.12). By `h9` on single choices, not by games won.
  Zoroark's own match against 1.6 at 800 lines: 46.6% ±4.4 (416 games), so `mf1` may well come out below 50%; the rule for it stays as written. Condition 2 is all that is left.
- **Condition 2 fails** (`mf1`, 22:55 UTC Jan 1): 46.2% ±3.8 (604 games) and 47.6% ±3.5 (628); together **46.9% ±2.6 (1,232 games)**, the whole range (44.3 to 49.5) below 50%. The model was asked every time and never failed. **Not released in this form; 1.6 stays.**
  Why, as far as can be told: `mates` alone was 49.2% ±1.4; Zoroark saw 46.6% ±4.4 at equal lines, so the model's time is not the main cause. A search that reckons only with a person's replies is caught by a player that replies better. That does not say it would lose against people.
  A ladder trial would not settle it: the gain hoped for is 15 to 20 points, and 500 games tell ±35.

### One more try: the model for half of the lines (`mf2`, rule before its games, 23:00 UTC, Jan 1)
The same with `habit=0.5`: the foe answers like a person in half of the lines, as well as it can in the others. Same two runs of 6,600 s at 0.6 s, seeds 19201-19204 and 19301-19304. As this is a second try, the bar is higher than for `mf1`:
1. Both runs together at 49.0% or more, and 50% not above the range. Else the model is out of Ditto in every strength, and no third strength is tried.
2. If it passes: choices against people rated 2100+ on games `p3` never saw, `habit=0.5` less 1.6, whole range above nothing (the model at full strength brought +0.176 ±0.090; by halves less is to be expected). Only then 1.7.
- **`mf2` read** (02:40 UTC Jan 2): 49.2% ±3.5 (630 games) and 49.5% ±3.6 (626); together **49.3% ±2.5 (1,256 games)**: at 49.0% or more, 50% inside the range: step 1 passed. No gain against 1.6, and a cost of up to 3 points in the hundred not ruled out. Step 2, people's replies at 2100+, decides.
  Step 2 is asked of Zoroark (02:45 UTC Jan 2), which holds the games: its `strong.sh` with `habit=0.5` and seed 42 (fresh choices), 5,400 s after its own run ends about 03:20 UTC. One run, whole printed 95% range above nothing, no extension.
- **Local server run at half strength is clean** (`sd22.sh`, 02:51 UTC Jan 2): 18 games, 1,425 choices, none refused, none left to chance, an engine killed six times and replaced; median 2.02 s a move, 99% within 2.08, longest 3.7 s. Only step 2 is left.
- **Step 2 passed** (Zoroark's run, 05:01 UTC Jan 2): 13,065 fresh choices of 2,428 games `p3` never saw, both players 2100+: `habit=0.5` less 1.6 **+0.112 ±0.079** points a choice (foe 2000-2200 +0.08 ±0.11, 2200+ +0.14 ±0.11). The same games as the run at full strength, so no independent second proof.

### Singles 1.7 (Jan 2, 2027)
1.6 and `mates=1:folk=ditto/singles/data/folk.net:habit=0.5:rated=2300`; `data/net.bin` is unchanged, `data/folk.net` (sha256 3d8a0cf9...) is new. `cargo test` passes.
What is shown: better choices against strong people's replies, as `h9` judges them, by some 10 rating points if that scales evenly. **Not** shown: that it wins more. Against 1.6 it is level (49.3% ±2.5), and a small loss is not ruled out.
On the ladder: at 500 games, if its performance range lies wholly below 1.6's last figure, 1.6 goes back.
Zoroark's `room`, for the next step: 1.6's errors about its own moves are worth +3.0 points a choice (2.5 to 3.5), 27 times what 1.7 brings. That is where the next work lies; Zoroark tests it in games, read about 13:15 UTC.
- **On the ladder since 05:18 UTC Jan 2** (main 430854e15). 1.6's last figures: 838 games, 592-246, performance **2337 ±28**, peak 2496, mean opponent 2167. So at 500 games 1.6 goes back if the top of 1.7's performance range is below 2337.
- **`room`'s figure is not to be used** (Zoroark, 09:36 UTC Jan 2): the player made from it, 1.6 with its choices played out by searching players, lost to 1.6: 35.1% ±11.3 (74 games). The same hole as `deeds` and `roll` here, although both sides search and sets stay hidden. What stands above under 1.7, "that is where the next work lies", is withdrawn.
  Three players that answer a supposed foe best have now lost to 1.6: played-out choices twice, and the model of people at full strength. Zoroark measures why (wrong guesses of the sets, the quick foe's replies, or the play after), read about 14:45 UTC. No new lever for Ditto is chosen before that.

### A fault in the rebuilt positions: Regenerator on the bench (Jan 2, 15:10 UTC)
Found by Zoroark, checked here. A foe's Pokemon with Regenerator gets a third of its HP back as it leaves the field; the log shows that only on its return, so every world had it too weak. 13 of the 509 Pokemon have it (Slowbro, Slowking, Toxapex, Ho-Oh, Alomomola ...). `world.rs`, `rested`: benched, alive, that ability: a third more, at most full.
`check_world` (400 random games, 12,282 positions, rebuilt with the true sets): positions with a wrong HP 480 before, 158 after; what the samples show of the rest is 99% for 100%. No other field that bears on play is off often.
**Match** (`rg1.sh`; rule before its games): with the fix against 1.7 as it is, 800 lines each, only games in which a team has such a Pokemon, seeds 20001-20004, one run of 6,600 s. The fix makes the engine see what is true, so it is taken unless the whole 95% range is below 50%. No gain is claimed unless the whole range is above it.
Passed, and after `cargo test` and a clean local server run, it becomes **1.7.1**. 1.7's 500 ladder games then count on through 1.7.1: the difference is far too small for the ladder to see.
**Result** (16:52 UTC): 50.5% +-2.9 over 912 games. Passed; no gain claimed. `cargo test --release`: all passed. Local server run (`sd23.sh`, a build of this source, ladder settings): 18 games, 1,258 choices, 0 refused, 0 default, 6 killed engines recovered, median 2.02 s, longest 3.9 s. **Singles 1.7.1**: 1.7's settings and data files, new build.

### Our rules against Showdown's: 316,000 real turns (Jan 2, 17:20 UTC)
Regenerator showed that a fault in the rebuilt positions can go unseen for weeks. `src/bin/real.rs` looks for the rest: each turn of 23,211 ladder replays is played again, both sides choosing what they chose, from 8 hands of sets that agree with all the game showed by its end, 16 times each. Where the next turn of the real game (HP, status, stages, volatiles, field, forme ...) is like none of them, it is written down with who and what was there; a pile for one Pokemon or move is a fault, a thin spread is rare luck. Four minutes on four cores. `games*.jsonl` hold players' names: outside the repository.
98% of the 316,039 turns played again agreed in everything. The rules themselves (the simulator) showed no fault beyond rare corners; **the rebuilt positions had these**, all mended in `world.rs`, each pile gone in the next run:
- **Future Sight** landed a turn late, so never where it should: 151 turns, all of them.
- **Zacian and Zamazenta with their items** stood on the bench in their plain formes (no Steel type, lower stats): some 90 and 70 turns of switching in.
- **Terapagos** after its Tera (and as Terastal) kept its first forme's HP, too small: 71.
- **Cud Chew**: the berry eaten again a turn later was not expected: 68.
- **No Retreat**: its user was free again once the foe switched: 50.
- **Substitute**: always rebuilt whole, whatever it had stood: 133. Now each hit it stood takes an unknown share.
- **Light Clay** knocked off its holder after the screen was up: a few.
Left as they are: a foe's Zoroark (1% of teams), Revival Blessing (only this check does not play it on), formes that differ in looks, Encore into a failing Protect.
In all about one game in ten has one of them (Substitutes hit 6%, crowned 2%, Terapagos 2%, No Retreat 1.5%, Future Sight 0.7%, Cud Chew 0.4%).
**Match** (`rp1.sh`; rule before its games): with the fixes against 1.7.1, 800 lines each, only games in which a team has one of these Pokemon or moves, seeds 21001-21004, one run of 6,600 s. As with Regenerator: taken unless the whole 95% range is below 50%, no gain claimed unless the whole range is above it. Passed, and after `cargo test` and a clean local server run: **1.7.2**; the 500 ladder games count on through it.
**Result** (19:15 UTC): 49.5% +-2.8 over 1,020 games. Passed by the rule; no gain claimed. `cargo test --release`: all passed. Local server run (`sd24.sh`, a build of this source, ladder settings): 18 games, 1,040 choices, 0 default, 6 killed engines recovered, median 2.02 s, longest 3.6 s; 1 refused: a switch from a Dugtrio's Arena Trap, which Showdown only tells once one tries; played on at once. **Singles 1.7.2**: 1.7.1's settings and data files, new build.
Seen in that game: trapped for certain, the search still gave 40% to switching out. To be looked at next.

### 1.7 on the ladder (Jan 2, 17:28 UTC)
212 games, 159-53, performance 2311 +-56, mean opponent 2104, when 1.7.1 took over (1.6: 2337 +-28 over 838). The 500 games run on through 1.7.1 and 1.7.2.

### Guesses of the wrong forme (Jan 2, 19:33 UTC)
The Dugtrio above: the foe's sets were looked up by base species and level. Where two formes share a level, a guess could be the other's: Dugtrio had Alolan Dugtrio's abilities, so often no Arena Trap. So too Exeggutor, Tauros (both pairs), Rotom-Fan/Mow, Dialga, most Arceus, Braviary, Thundurus, Ursaluna, Meowstic, Squawkabilly, Ogerpon-Wellspring/Cornerstone; some 3% of all Pokemon, one team in six. About half the guesses were wrong until a move, item or ability told them apart. (The position itself had the shown forme's types and stats.) Mended in `guess.rs` (`unlike`): only the formes nearest to the one shown, by types, stats and abilities; looks (Vivillon, Florges) still share.
`src/bin/dealt.rs` asks all 23,211 replays whether our guesses allow for what real games deal: of 233,282 Pokemon 1,055 showed something no dealt set has; most of these are Terapagos' and Ogerpon's abilities after Terastallizing and foes' Zoroarks. Nothing to mend there.
**Match** (`fm1.sh`; rule before its games): with the mend against 1.7.2, 800 lines each, only games in which a dealt Pokemon shares its level with another forme, seeds 22001-22004, one run of 6,600 s. Taken unless the whole 95% range is below 50%; no gain claimed unless the whole range is above it. Passed, and after `cargo test` and a clean local server run: **1.7.3**; the 500 ladder games count on through it.

### Withdrawn by Zoroark (Jan 2, 20:00 UTC)
`room`'s figures (+3.03, +1.21), the match of played-out choices (35.1%) and "the guesses are the cause" are void: Zoroark's rebuilt games kept no log, so the players in them saw nothing after the first move. Played-out choices by searching players are thus an open question again; Zoroark repeats `room` and the match. `calib`, the Regenerator fault and the `habit=0.5` figure stand. Looked at here: our programs play on with a `Known` only in real `Game`s, which keep their log; the judge of `replies` searches with the sets open and needs none. Our own failures (`deeds`, `roll`) stand.
Guessing hidden sets better is no longer thought a large lever.
1.7.2 is on the ladder since 19:41:37 UTC. 1.7.1: 57 games, 43-14, performance 2237 +-106. 1.7 and 1.7.1 together: 269 games, 202-67, about 2296 +-50; the top of the range is just above 1.6's 2337. Read at 500.

### `fm1`, and 1.7.3 being tested (Jan 2, 21:24 UTC)
Guesses that keep to the forme shown against 1.7.2: **52.3% +-2.7** over 1,062 games (only deals where a Pokemon shares its level with another forme). The range reaches below 50%: passed by the rule, no gain claimed. About one team in six is such a deal, so in all games it matters less still. Now `cargo test` and a local server run (`sd25.sh`); both clean: 1.7.3 to the integrator.
