# Handed over by the Dragonite session (Dec 25, 2026)
Files that were only on its machine. Nothing here is used by the program that plays.

- `rounds/r0.bin` to `r3.bin`: the network before self-play and after rounds 1 to 3 (round 4's is `data/net.bin`, the people-only one `data/people.bin`). Older damage estimates (`src/facts.rs` before aea586db0) fed their training.
- `replays_held_out.txt`: numbers of the 372 public replays (`gen9championsrandomdoublesbattle-N`) kept out of every fit. `replays_train.txt.gz`: the 7,628 others downloaded; 7,330 of them could be read whole and were trained on.
- `scripts/`: as they ran, with that machine's paths. `hx.sh` Showdown matches with sets hidden, `loop2.sh`/`loop3.sh` self-play rounds, `off.sh` settings judged on people's turns, `tune_s*.sh` arena matches of
  settings, `worlds.sh` 4 and 16 guesses against 8, `thr2.sh` twice the time, `thr.py` how much one move searches with N cores.

## Things to know
- Self-play teams (`teams_b.txt`, 44 MB) and match teams (`teams_a.txt`, 13 MB) come from Showdown's own generator, with no team in both. Make new ones rather than reuse a match's seed.
- The arena plays with **sets open**, one core. What only shows with sets hidden (the number of guesses, what is guessed) needs Showdown matches (`hx.sh`).
- `ms` in the arena is the clock's: don't overload the machine during a match, or both sides play weaker than they would.
- `steps=N` instead of `ms` gives the same games every time, which is how a change that should alter nothing is checked. With more than one core games can't be repeated exactly.
- `take(…, floor 1)` always plays the likeliest choice of the mix, never a drawn one: an opponent who learns could read it. Not tested against drawing.
- The win chance is too sure late in games (93% said, 83% won). Scaling it was not tried.
- The harness's `ad` tells the program what the other side did (`oppdid`), which moves the belief about what kind of player it is; `cap` 0.7 limits how far the search leans on it. Never tuned here.

## Ideas not tried
- Self-play with the sets hidden, so that the network learns what hiding is worth. All rounds so far saw everything.
- Guesses weighed by what the battle has shown (damage taken and dealt, who moved first), beyond the items, abilities and moves seen.
- The thinking time spread over the battle: more where the best choices are close, less where one is clearly best, within 1 to 3 s a move.
- The value target from longer games or from play against the people network, for the late-game overconfidence.
