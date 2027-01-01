# Ditto: decisions

Added to at the end; an entry that is overturned gets a new one that names it. "Owner" or "session" says who decided. Evidence is in [LOG.md](LOG.md) (doubles) and [../singles/PLAN.md](../singles/PLAN.md) (singles).

## Owner
- **Dec 24, 2026, owner.** A player of its own for random doubles, apart from the Reg M-D engines. (README)
- **Dec 25, owner.** Two engines under Ditto, singles (`gen9randombattle`) and doubles (`gen9championsrandomdoublesbattle`), developed side by side.
- **Dec 25, owner.** Goal: 2700 on the random battles ladder (nobody there has it: singles first place 2478 on Dec 27).
- **Date not recorded, owner.** A helper session for doubles tests.
- **Date not recorded, owner.** Singles ladder games go on without limit.
- **Dec 27, owner.** New versions that passed their tests replace the one playing without asking each time, with the present account and settings.
  Still needing the owner's yes: more cores, longer moves, other accounts, shared memory, anything that costs money.
- **Dec 27, owner.** The name "Ditto singles v1.0".

## How matches are read and versions numbered
- **Session.** The rule for reading a match is written down before its games, and no games are added after. Reason: so the result cannot steer the rule.
- **Session (under the repository's version rule).** A number is given only after passing: +0.1 for an improvement, the next whole number for a new design.
- **Dec 26-27, session.** Networks and versions are judged by games, not held-out loss; networks are compared on a large set of positions none learned from (`judge.py`),
  because a first held-out set of some 500 games doubled the gain.

## Doubles
- **Dec 25, session.** v1.1's network learns from people's games, then self-play, value target `--td 0.8`. Evidence: 56.9% against 0.25 over 2,000 games; v1.1 119-81 against v1.0.
- **Dec 25, session.** Dropped: larger network (50.3% at 1 s); other menu sizes, exploration and samples (nothing showed).
- **Dec 26, session.** Habits of people in the search are not shipped (first 1.2 dropped): +0.83 ±1.47 against the human-like player, 83-117 against v1.1.
- **Dec 26, session.** No second core: 49.8% [44.9, 54.6] in 400 games.
- **Dec 26, session.** Eight guesses stay: 4 and 16 passed neither way (49.2%, 52.2%).
- **Dec 27, session.** 1.2 is v1.1 plus the two mends only. Why: the first candidate also carried new damage estimates the network was never trained on (other answers than v1.1 in 70 of 157 positions; 188-212).
  Identity of answers under fixed seed and steps replaced the score in the rule. Rejected: shipping that candidate, though its rule allowed it. Evidence: same output in 157 of 157 and 253 of 253 positions; 200 games without a fault.

## Singles
- **Dec 26, session.** `pikapro` 0.3.0 is the simulator, copied to `vendor/`: all 1,169 battles with equal teams matched Showdown to the last line.
- **Dec 26, session.** Dropped, no gain shown: people's habits expected in the search; `own`, more guesses, `read` and `veil` for hidden sets; teaching the small network from the larger one; the larger and the wide (1,024) networks.
- **Dec 27, session.** r3 is kept: `k2` did not pass its deciding match (51.2% ±2.3).
- **Dec 27, session.** The network is given damage and speed facts, because better trained networks of the old kind brought no better play.
- **Dec 27, session.** Singles 1.1 is the network with damage and speed facts (f2). Why: better trained networks of the old kind brought nothing, the facts did. Evidence: 53.1% +-2.6 over 1,088 games
  against 1.0 as it plays, then a clean run on a local server. The key fault mended with it cost nothing that shows (50.0% +-2.9, 1,038 games), so the gain is the network's.
- **Dec 27, session.** Singles round 5: self-play of 1.1's network, then a network trained on from f2; 1.2 only if it beats 1.1 at equal time over about 1,000 games with the whole 95% interval above 50%.
- **Dec 27, session.** A fresh singles engine reads its 40,000 dealt teams from a file kept beside the program, and sends `default`, not a random move, if no answer comes twice over. It goes with 1.1 without a new match,
  as what it plays is unchanged. Why: after dropped connections on a busy machine, fresh engines of 1.0 gave no answer in time (4 moves in 2 games, one lost). Evidence: 0.14 s instead of 2.8 s; 378 moves under load, none refused or left to chance.
- **Dec 27, session.** Doubles round 5's network is not taken on and 1.2 stays: 52.9% ±3.2 over 800 games ([49.7, 56.0]), where the rule set before asked for the whole interval above 50%. No Showdown match, no added games.
- **Dec 27, session (plan; not started, waits for the owner's yes).** Doubles round 6: round 5's network plays itself with the corrected damage estimates of aea586db0 and is trained on those games, as the estimates come back only with a
  network trained on them. They are part of the program, so the arena cannot hold both sides: judged in Showdown against 1.2 over 1,000 games, whole 95% interval above 50% and no fault.
- **Dec 27, owner.** Doubles development is on hold for a week, until Jan 3, 2027: round 6 is not started. Doubles 1.2 stays on the ladder and singles goes on.
- **Dec 27, session.** Singles 1.1 stays: round 5's network `f3b` scored 51.3% ±2.8 against it over 1,064 games ([48.5, 54.1]), where the rule asked for the whole interval above 50%. No added games.
- **Dec 27, session.** Held-out losses in `train.py` count each position once. Why: the short last batch counted as a full one, which made the figures on `g5-8` some 0.024 too high.
- **Dec 27, session.** No more work on speed for now (a cheaper look at a position). Why: a look is about 45% of the time, so at most 1.4 times as fast, worth under one point by the 55.6% that eight times the thinking gave.
- **Dec 27, session (rule set before the training).** Before a new round of self-play, `f3c` and `f3d` (lam 0.1 and 0) are tried on round 5's games, because the search's own win chance teaches better than game results.
  The best of `f3b`, `f3c`, `f3d` plays 1.1 only if its result loss on `g5-8` is below `f2`'s with the whole 95% range; else round 6 comes first.
- **Dec 27, session.** `f3c` and `f3d` do not play 1.1: their result loss on `g5-8` is not below `f2`'s (+0.0025 ±0.0044, +0.0055 ±0.0055). Less weight on the game's result does not help the judgement of positions.
- **Dec 27, session.** Singles round 6 is 36,000 games of `f3b` against itself at 400 lines, not fewer deeper ones, because the judgement of positions learns from different games. A network from it plays 1.1 only if its result loss
  on `g5-8` and `g6-24` together is below `f2`'s with the whole 95% range; 1.2 if the whole interval of that match is above 50% and the local server run is clean.
- **Dec 27, session.** Singles 1.1 stays: round 6's network `f4` scored 48.6% ±2.8 against it over 1,110 games ([45.8, 51.4]), though it qualified on held-out positions. No games added.
- **Dec 27, session.** No round 7 of self-play of the same kind: twice it gave better held-out figures and no better play.
- **Dec 27, session.** Next is the guessing of the foe's hidden sets (damage seen, who moved first), measured first with `f2` to say where to work. Why: the guesses go by what the log names only, and since 1.1 the network sees damage worked out from them.
- **Dec 27, session.** The foe's sets are read from turns gone by: each is replayed in the simulator with each set the Pokemon may have (`again=T` in `src/replay.rs`), so that damage seen and move order weigh the guesses. Why replaying: all rules of the game
  count. Evidence: fewer bits lost on the true set and its item (`read_check`). Not yet shown to play better.
- **Dec 27, session (rule set before its games).** `read=1:again=1` becomes 1.2 only if (a) at 400 lines the whole 95% interval is above 50%, (b) at 0.15 s it is above 50% and both together have the whole interval above 50%, and the local server run is clean.
  Two stages, because a gain of a point or so cannot be shown by 1,000 games. No added games.
- **Dec 27, session.** `read=1:again=1` does not become 1.2 on its first test: stage (a) 51.4% ±0.9, stage (b) 49.2% ±2.8, where the rule asked for (b) above 50% in itself, though both together are 51.2% ±0.9. No games added.
- **Dec 27, session (rule set before its games).** A new test with its own games: does the gain hold with longer thinking? 1,600 lines, two runs of 6,000 s, read once when both are done; 1.2 if the whole 95% interval is above 50% and the local server run
  is clean, else the reading stays off and is not tried again without a change. Why: the first rule was a poor one, as a thousand games fail it one time in six even if the gain is real.
- **Dec 28, session.** Singles 1.2 is 1.1 with the foe's sets read from turns gone by (`read=1:again=1`), by the rule of the second test: 51.3% ±0.8 over 12,440 games at 1,600 lines ([50.5, 52.1]), then a clean run on a local server. The network is unchanged.
- **Dec 27, session.** Search settings are looked for with `regret` (what each setting's choices give away against a much longer search), as it is sharper than matches; it only suggests candidates, and a setting is released only by a match with its own rule.
- **Dec 27, session.** No training on people's results: on 60,000 positions of their ladder games no kind of position is seen to be misjudged (a coarse test).
- **Dec 28, session.** From the first `regret` run only the policy's pull (`steer`) is followed: 0.5 gave away 0.065 ±0.055 points a choice less than 0.25, which was settled with much poorer policies. More guesses and `fine=2` showed nothing and are not followed.
- **Dec 28, session (rule set before the run).** The `steer` that gives away least at 32,000 lines in `regret2` plays 1.2 only if it is not 0.25 and its 95% range less 0.25's is below nothing; else `steer` stays.
- **Dec 28, session.** `steer` stays at 0.25 by the rule set before `regret2`: no setting's range was wholly below it. No more work on the search's settings: at most about 0.04 points a choice was to be had.
- **Dec 28, session (rule set before the training).** Next is a larger network with the damage and speed facts (`h1`): 4,000 lines choose almost as well as 32,000, so a dearer network that judges better is affordable. The engine learns to read it only if its
  result loss on `g5-8` and `g6-24` is below `f4`'s with the whole 95% range; then matches at equal time with their own rule.
- **Dec 28, session.** `h1` goes on to matches: it passed the judge on `g5-8` and `g6-24` (result loss less `f4` -0.0101 ±0.0036), as the rule set before its training asked.
- **Dec 28, session (rule set before its games).** `h1` against `f2`, both with `read=1:again=1`, at equal time, 0.3 s a choice, two runs of 6,600 s. A first run below 50% fails it; else both read together, the whole 95% interval above 50% and a clean local
  server run at 2 s a move: 1.3. No added games. Why 0.3 s and not the ladder's 2 s: for the number of games; that the dearer network loses least by more time is expected, not measured.
- **Dec 28, session.** `h1` passed its match by the rule set before: both runs together 53.3% ±1.9 over 2,364 games ([51.5, 55.2]) against `f2` at 0.3 s. It is the 1.3 candidate and is now `ditto/singles/data/net.bin`; `VERSION` stays 1.2 and 1.3 is handed
  over only after a clean run on the local server at 2 s a move.
- **Dec 28, session.** Singles 1.3 is 1.2 with the larger network `h1`, by the rule set before its match: 53.3% ±1.9 over 2,364 games, then a clean local server run (18 games, 1,786 choices, none refused or `default`).
- **Dec 28, session.** Next: a faster look at a position for the larger network (same figures), then self-play round 7 by `h1` and a network trained on it. This takes up speed work again, dropped on Dec 27 for the small network, and self-play again: the Dec 27 entry ruled out
  only another round of the same kind, and the games are now by a different, larger network.
- **Dec 28, session.** AVX-512 for the larger network's products was tried and taken out: same figures (0 of 10,000 positions off), 268 ms a choice against 264 (260 with the weights on cache lines). The faster look named above as next work is not pursued this way.
- **Dec 28, session (rule set before the training).** `h2` (128 wide, 3 layers; `h1`'s games and recipe) is tried before round 7. It goes on only if its result loss on `g5-8` and `g6-24` is below `h1`'s with the whole 95% range, then a match at equal time
  with its own rule. If not, size is not the lever with these games and round 7 by `h1` is next.
- **Dec 28, session.** The next version reads the foe's choices with `read=0.3`, not `read=1`; `again=1` stays. Why: on 19,545 people's replays trust 0.3 is best (-0.0067 ±0.0019 bits) and trust 1 worse than none (+0.0106 ±0.0066); self-play favours 1 by its nature, so people's games
  settle it, not a match. The next version's match is played with it, so that its cost against ourselves is counted. The effect is small.
- **Dec 28, session (plan; on the integrator's suggestion).** 1.3 against 1.1 at 2 s a move after `h2` is judged; its size and rule are written before it. Why: 1.2 ran 55 ±52 below 1.1 on the ladder.
- **Dec 28, session.** `h2` is not taken on, by the rule set before: result loss less `h1` -0.0001 ±0.0023 (policy -0.0113 ±0.0007) at some twice the cost. Size is not the lever with these games; round 7, games by `h1`, is next.
- **Dec 28, session (rule set before its games; replaces the plan of 2 s a move).** 1.3 against 1.1 at 0.9 s a choice, which here gives about the lines of the ladder's machine in 2 s, two runs of 6,600 s read together: the whole 95% interval below 50% puts 1.1 back on the ladder, else 1.3 stays.
- **Dec 28, session.** 1.3 stays on the ladder, by the rule set before: against 1.1 at 0.9 s a choice 53.5% ±3.2 over 828 games ([50.3, 56.7]), not wholly below 50%.
- **Dec 28, session.** Round 7 is self-play of `h1` at 400 lines, after which `h1` is trained on with the games at about 40 files. The training's way and rule are to be written before it.
- **Dec 29, session.** Singles 1.4 is network `h3` with `read=0.3`, by the rule set before its match: against 1.3 at 0.3 s 52.1% ±1.8 over 2,366 games ([50.2, 53.9]), a narrow pass, then a clean local server run.
- **Dec 29, session (rule set before any of its games).** Round 8 is `h3` against itself, 40 files; `h4` is `h3` trained on over rounds 7 and 8. It goes on only if its result loss on the four held-out files is below `h3`'s with the whole 95% range, then the same match and server run as `h3`'s, against 1.4's exact spec.
- **Dec 29, session.** `h4` is not taken on, by the rule set before round 8: result loss less `h3` -0.0006 ±0.0019. No match; 1.4 stays.
- **Dec 29, session.** No more self-play of the same kind until it is known whether the network's judgement of positions has room left, measured by `truth` (distance from the true win chance, luck taken out). Why: the policy still improves on new games, the judgement
  no longer does, and a held-out loss cannot say how much is left, as most of it is luck. How the figures are read was written before the run.
- **Dec 29, session.** The network learns from the search's figures, not from more games of the same kind, by the reading written before `truth`: distance from the true win chance 17.1 points for `h3` alone against 13.8 for a 400-line search (squared, search less network -103 ±21).
- **Dec 29, session (rule set before any of its positions).** `h5` is `h3` trained on positions round about games, each judged by a 100-line search with the sets known (`around`), with rounds 7 and 8. It goes to a match only if the result loss on held-out games or the distance on `truth`'s positions is better with its whole range and neither worse;
  1.5 only if the match's whole 95% interval is above 50% and the local server run and `cargo test` are clean.
- **Dec 29, session.** `h5` goes to its match: by the rule set before its positions, both the result loss (-0.0031 ±0.0016 less `h3`) and the distance from the true win chance (-13.4 ±7.7 squared points) are better with their whole range, and neither is worse.
- **Dec 30, session.** Singles 1.5 is `h5` with 1.4's spec: the match's whole 95% interval was above 50% (51.9% ±1.84, 2,336 games, narrowly), the local server run clean and `cargo test` passed. Handed to the integrator.
- **Dec 30, session (rule set before any of its positions).** `truth2` decides what is next: search root under 9 points off the open-sets truth with the two truths some 10 apart, hidden sets are the error (tell the network what has been shown, learn from hidden games); 11 or more off, the judgement itself; between, both, the larger first.
- **Dec 30, session.** By `truth2`'s rule, hidden sets are not the main error (search 12.6 points off with sets open, 13.4 hidden; the two truths 9.3 apart): the judgement itself is, and is next.
- **Dec 30, session (rule set before any of its positions).** `truth3`: games by the policy alone teach the network only if their truth is nearer to the searched games' truth than the network is, with its whole range; else a feature for duels.
- **Dec 30, session.** By `truth3`'s rule the policy's own games can teach (their truth 167 ±44 squared points from the searched games', the network 313 ±39), so the next network learns from millions of them.
- **Dec 30, session (rule set before any of its positions).** `h6` is `h5` trained on with `quick`'s games, `around`'s positions and rounds 7 and 8. It goes to a match only if result loss or distance on `truth` is better with its whole range and neither worse; 1.6 only if the match's whole 95% interval is above 50% and the local server run and `cargo test` are clean.
- **Dec 30, session.** `h6` goes to its match against 1.5: by the rule set before its positions, both the held-out result loss (-0.0056 ±0.0028 against `h5`) and the distance from the true win chance (-21.2 ±6.9 squared points) are better with their whole range, and neither is worse.
- **Dec 30, session.** `h6` is not released and 1.5 stays: by the rule set before, a first run below 50% (49.2% ±2.7, 1,188 games) means no second run; `h6` is not to be played again.
- **Dec 30, session.** Before training another network, find out why a better judge of positions does not play better: `deeds` measures choices by whole games, not by a search's own figures, where reference and judged share their errors.
- **Dec 30, session (rule written before the run).** If a mixture of the playouts and the search's figure beats `h5`'s choice by 0.3 points or more a choice, whole range above 0.1, the next network learns its policy from played-out moves; if none does, the next lever is the search or games with a search at each choice, not `quick`.
- **Dec 30, session.** `deeds` met its rule (the search's figure mixed with played-out games about +0.3 points a choice; neither `h6` nor eight times the lines brings any): spend a quarter to a third of the time searching and the rest playing the best choices to the end (`roll`), with no training.
- **Dec 30, session (rule set before any of its games).** `roll` is 1.6 only if its match against 1.5 at 0.6 s (three runs, the later ones only if the first is not below 50%) has its whole 95% interval above 50% and the local server run at 2 s and `cargo test` are clean.
- **Dec 30, session.** `roll` is out and 1.5 stays: by the rule set before, a first run below 50% (40.4% ±3.3, 676 games) means no further runs; no fault was found.
- **Dec 30, session.** Games played on by the policy alone misjudge moves: `deeds`' readings are not relied on (only searched games and matches), and there is no second round of `quick` games.
- **Dec 30, session.** The network's next games are searched by both sides and made cheaper (100 lines a choice, one in five 600, only those teaching the policy): twice as many an hour.
- **Dec 30, session (rule set before any of its games).** `h7` goes to a match only if result loss or distance on `truth` is better with its whole range and neither worse; 1.6 only if the match's whole 95% interval is above 50% and the local server run and `cargo test` are clean.
- **Dec 31, session.** `h7` gets no match: by the rule set before its games nothing was wholly better than `h5`. No more games of this kind for a network of the present size (`h4` and now `h7`).
- **Dec 31, session (rule set before measuring).** An average of `h5`'s, `h6`'s and `h7`'s weights goes to a match only if its result loss is better with its whole range and neither policy nor distance worse; `m67` is it (-0.0043 ±0.0014, distance -16.2 ±4.3). Stricter than for `h6`, which was let through and played no better, and four were tried.
- **Dec 31, session (rule set before its training).** Next a larger network, `h8` (128 wide, 3 layers, from `h2`'s weights), matched at 0.6 s because it costs some twice as much a line: `h2` stands nearer the true win chance than `h1` on the same games, and `h7` learnt nothing from games the smaller network had seen the like of.
- **Dec 31, session.** Singles 1.6 is `m67` with 1.5's spec: the match's whole 95% interval was above 50% (51.9% ±1.84, 2,336 games, narrowly), the local server run clean and `cargo test` passed. Sent to the integrator.
- **Dec 31, session.** `h8` is judged beside `m67` and plays 1.6 instead of 1.5, as 1.6 is now the version to beat; the rule is otherwise unchanged. Changed before any of its training was done.
- **Dec 31, session.** `h8` gets no match: by its rule neither the result loss nor the distance was wholly better than `m67`'s (beside `h5`, as first planned, it would have passed).
- **Dec 31, session (rule set before its training).** `h8` is trained on as `h9`, because it reached `m67`'s judgement without `quick` and has a much better policy; `m89` averages `h8` and `h9`, since `m67` played better than `h6`. The one with the lower result loss plays 1.6 if it meets the rule; 1.7 only after a passed match, a clean local server run and `cargo test`.
- **Dec 31, session.** `h9` goes to its match against 1.6: by the rule set before its training it has the lower result loss of the two (`h9`, `m89`) and is better than `m67` with the whole range on result, policy and distance.
- **Dec 31, session.** `h9` is not released and 1.6 stays: by the rule its match's whole 95% interval had to be above 50% (49.9% ±2.1, 1,790 games); no more games of that match.
- **Dec 31, session (rule written before any of its games).** `eq9` plays `h9` against `m67` at equal lines, for understanding only: wholly above 50%, make the better judgement cheaper; 50% inside and the top below 53%, no more networks trained for these measures, work on the search and on play against people; else a second run.
- **Jan 1, 2027, session.** `eq9` read by its second case (51.0% ±1.8, 2,670 games at equal lines): no more networks trained for the judge's measures; the work goes to what the search does with them and to play against people.
- **Jan 1, 2027, session (rule written before the run).** `replies` measures choices against people's real replies: a way 0.1 points or more a choice over 1.6's with its widened range above nothing is checked on other replays and then matched against 1.6; it releases nothing by itself.
- **Jan 1, 2027, session.** By `rep1`'s rule only `own.5` goes on (+0.112 ±0.074 points a choice, widened ±0.104), to a second run on replays rated 1500 to 1799; no better policy of people is to be made (people's policy as the foe did not help), and choices are not drawn by shares (it loses).
- **Jan 1, 2027, session (rule set before the second run).** `own.5` is matched against 1.6 only if its printed 95% range on the other replays is above nothing; else it is out and the next question is where people who beat Ditto choose better than it.
- **Jan 1, 2027, session.** `own.5` passed its second run (+0.097 ±0.061 points a choice on replays rated 1500 to 1799, printed range above nothing), so it is matched against 1.6.
- **Jan 1, 2027, session (rule set before any of the match's games).** `own.5` is 1.7 if it scores 50.0% or more over all games together against 1.6, with a clean local server run and `cargo test`: a softer bar than for networks (whole range above 50%), because the gain is shown on people's replies in two separate sets of games and the match only asks what the change costs against ourselves. To be said wherever 1.7 is described.
- **Jan 1, 2027, owner.** A new session is to rebuild the singles engine as Stockvish Zoroark, with a goal of 2800. This session started it ("Stockvish Engine - Zoroark", branch `claude/stockvish-zoroark`, folder `zoroark/`); Ditto singles goes on here, and `ditto/singles/data/seed/` holds the networks Zoroark starts from.
- **Jan 1, 2027, session.** `own.5` is not released and 1.6 stays: by the rule set before, it needed 50.0% or more over all games (49.2% ±2.1, 1,880 games); no more games.
- **Jan 1, 2027, session.** The model of people is left to Zoroark, which already has one (0.13 better in policy loss than Ditto's by its account); Ditto builds none. An independent test of it on Ditto's replays has been offered, not yet answered.
- **Jan 1, 2027, session (rule set before the match).** `mates=1` (guesses of the foe's team keep to the generator's rules) goes into the next version unless its harm check is wholly below 50%; the case for it is the gain in bits, it is no version by itself, and no gain in rating is claimed.
- **Jan 1, 2027, session.** `mates=1` goes into the next version: its harm check (49.2% ±1.4, 3,844 games) is not wholly below 50%, as the rule set before asked. No rating gain is shown or claimed, and a small loss is not ruled out; 1.6 stays on the ladder.
- **Jan 1, 2027, agreed with Zoroark's session.** Zoroark's second model of people (50,000 games or more) is tested independently by Ditto on Ditto's own cores, on the replays rated 1800+ without any game it learned from; Zoroark pushes weights, commit, command and rule first.
- **Jan 1, 2027, session.** No stage of the game is copied from people: on `rep1`'s and `rep2`'s choices they choose worse than 1.6 at every stage and every win chance.
- **Jan 1, 2027, session (rule written before the figures).** A correction of 1.6's figures by kind of choice is fitted on `rep2` only and tried once on `rep1`; it goes on only with 0.1 points a choice or more and its 95% range above nothing, else kinds are dropped.
- **Jan 1, 2027, session.** No correction by kind of choice: fitted on `rep2`, it brought +0.021 ±0.019 points a choice on `rep1`, where the rule set before asked 0.1.
- **Jan 1, 2027, session (rule written before the figures).** `rep3` decides about more computing: only if 25,600 lines choose 0.1 points or more better than 6,400 against people's replies (95% range above nothing) is a match at four times the lines played and the owner then asked; else more computing is not asked for.
- **Jan 1, 2027, session (before any figure was looked at).** `rep3` was stopped and begun again as 6,400 lines against 800: its first design was too coarse for 0.1 points a choice. New rule: less than 0.1 for eight times the lines, or a range holding nothing, and more computing is not asked for; 0.1 or more with its range above nothing, and 25,600 against 6,400 is run over a night. This replaces the rule of the entry above.
- **Jan 1, 2027, session.** `rep3`, cut off when the machine went down, is finished rather than begun again: the choices kept (unread) plus the remaining 3,540 s from the first game not surely finished; the rule is unchanged.
- **Jan 1, 2027, Zoroark's session.** The agreement that Ditto test Zoroark's second model of people is off: it brought +0.256 ±0.120 points a choice over 1.6, below its bar of 0.3, and needs no independent run; the replays rated 1800+ need not be kept untouched for it.
- **Jan 1, 2027, session.** More computing is not asked for and 25,600 lines are not run: by `rep3`'s rule (800 lines less 6,400: +0.042 ±0.081 points a choice against people's replies).
- **Jan 1, 2027, session, with Zoroark's agreement.** 1.7 is to be 1.6 with `mates=1` and Zoroark's model of people `p3` as the foe at the root (`folk=...:habit=1:rated=2300`), its code taken over from `c5b5f6aff`: the most any change has brought against people's replies.
- **Jan 1, 2027, session (rules set before the games).** 1.7 is released only if Zoroark's 2100+ run is wholly above nothing, the match against 1.6 is not wholly below 50%, and the local server run and `cargo test` are clean; on the ladder 1.6 goes back if 1.7's range at 500 games lies wholly below 1.6's figure. It is not shown to win more.
