# The port to Showdown, on paper (Jan 1, 2027; used only if all three strangers' stages hold)

Nothing here is compiled or tried. Written from the code of `g3` (Salamence v1.6 `8b0896f8a` + `candidate/build/garchomp.patch`) and of `src/reader.rs`, while the copy stage plays and with none of its scores seen.

**Bad news first: two things can't be carried over as they are.**
1. **Showdown doesn't tell the whole reply.** The simulator hands `reader.rs` their exact choice, aims included. In a real game we see only the log: nothing of a Pokémon that was knocked out or flinched before it moved, and not always whom a move was aimed at. `g3`'s own report (`oppDid`) has no aims at all.
2. **With closed sheets `reader.rs` names moves by their place, not by name.** It merges the guessed worlds' options by move slot and takes the name from the first world. A move not yet shown can stand in another slot in each world, so it can learn a wrong name until the move has been seen (`reader.rs` `choose`; `lab/src/lib.rs` `wear`). The harness orders moves in its own way, so the port has to go by name. **So with closed sheets the port is not exactly the thing that the ceiling and the strangers' stages measured.** With open sheets there is one naming and no such difference. Nothing is changed in the running stages.

**What changes**
| Where | What |
|---|---|
| `salamence/src/search.rs`, `Found` and the end of `run` | a field `games`: every world's table of win chances. `g3` has only the first world's (`game`); the bench's search has it already. Only handed out, the search itself stays |
| new `salamence/src/read.rs` | `Opt`, `Turn`, `Model` (`chances`, `ways`, `fit`) and `opt` taken over from `reader.rs`; options merged by species, move name and aim |
| `salamence/src/main.rs`, `go` | after `z.run`: build the turn, take `pick[way]` instead of the likeliest move. Way 0 is the likeliest move, which is what `g3` takes (`floor=1`). Only for a turn's move, not for replacements, nor when the line says `odd` |
| `main.rs`, `saw` (`oppdid`) | score the eight ways, keep the turn |
| `main.rs`, `endgame` | fit (150 rounds from the last weights, as now), choose the way, write the file |
| `engine/harness/engine_player.js`, `oppDid`, `askEngine`, `endGame` | add aim and Mega to the report; send the last turn of a game too, which nobody reports today; name the file to the engine |
| `past.rs`, `opp_memory.js` | nothing. `PAGE.md` named them for a file by name alone; that was for bar 1, which is closed |

All behind one setting, `read=1` in `SAL_SET`; without it the program is `g3`.

**A reply seen in part.** All options that fit the log count, each by its share in the *search's* own mix (not the model's, or the model would confirm itself). Weights and gains are learned from that mix of options. If just one fits, this is exactly `reader.rs`. If nothing was seen of either Pokémon, or no option fits, the turn is left out. *This rule is new and unmeasured.* Left-out turns aren't a fair sample: they are often those where we struck first.

**The memory**
- **Key:** opponent's name, their six **and our six**, one file each in a folder beside the memory file, named by a hash, so no player name stands in it. Our six belongs to the key because only one pair of teams throughout was ever measured. With any other six it plays as `g3`.
- **Content:** 212 weights (20 and 192 hashed), the way, eight gains, the counts of replies by position, and all turns so far (`fit` reads them all: options and reply, not the pay table).
- **Size, reckoned, not measured:** about 740 predicted turns in 100 games (drawer, part 0). An option is at most 24 numbers of 4 bytes. At 16 to 30 options a turn that is 1 to 2 MB for 100 games; the most possible is 96 options, 7 MB. Too much for `opp_memory.js`, which writes its whole file after every game, so the engine keeps its own.
- **Cap:** the last 100 games' turns. Longer was never measured.
- **Broken, missing or from another build:** start from nothing, which is `g3`. The hash is Rust's default one, which may change with the compiler, so the file carries the build's mark.

**Checks before any counted game, in this order**
1. **Same as `reader.rs`, bit for bit.** The bench writes down for 20 open runs of 100 games what goes into the reader: worlds, types, their mix, tables, our mix, the real reply. `reader.rs` and `read.rs` both run over it. Equal in every bit after every turn: features, chances, the eight picks, gains; after every game: weights and way. One difference is a fault, not a rounding.
2. **Closed sheets, 20 runs.** First with merging by slot as a switch for this check only: again every bit. Then by name: count turns with another pick. That number shows how far the port is from what was measured.
3. **Reading the log.** 200 games in which the opponent's true choices are kept. Share of replies known fully, in part, not at all. **Wrongly read: none allowed.**
4. **A first meeting is `g3`.** Fixed steps, same seed, same states: both programs give the same line on every decision of 200 first games, and again with a broken file and with another six of ours. At 2 s by the clock this can't be shown, as no two searches are equal; there the way is 0 in game 1, and the added time a move is printed (needed: under 5 ms).
5. **Saving:** stop after any game and go on gives the same weights as no stop. Time of the fit after game 100 (needed: under 2 s; the harness waits 5).

**The real test: 4,000 games a side** (rule from `PAGE.md`, unchanged)
- Real Showdown, 2 s, 6.8 s preview; the port and `g3`, each with `g3`'s own memory, both against the first list: Metagross's search with n76, Salamence's with a64. Same teams, seats and seeds. Half open, half closed.
- One pair of teams for 100 games, then an empty memory: 40 runs a side. `match/pairs.js` draws new teams every pair, so it needs a copy here with teams that stay.
- **Number:** port less `g3`, run by run, two runs on the same teams counted as one. **Dropped if the middle is under +1.** One look, raw files first.
- **How much that proves: little.** With the ceiling's scatter (±2.9 from 48 runs) 40 runs give about ±3.2. A port that gains nothing passes in about one case in four. It only keeps failures from the deciding match, where the lower end of a 99% interval counts. Printed beside it: first 10 pairs, open and closed, each engine.

**Against fooling, in the simulator with `reader.rs`, before the real test**
- The exact-copy exploiter and the student each play the reader and the twin on the same teams. **At most 2 points more against the reader, middle** (`PAGE.md`); above that it isn't kept without the manager.
- The exploiter's copy has to hold the reader's memory too, or it isn't exact.
- Size: 20,000 games a side give about ±1.4 at the ceiling's scatter. That is my proposal; `PAGE.md` names no size.

**What I don't know**
- How often Showdown's log hides a reply, and whether it shows the aim before or after a redirection (Follow Me). Check 3 answers both.
- Whether the gain of +6.71 survives seeing less, and naming by name with closed sheets (the ceiling's gain there was +4.2 ± 3.9).
- What 2 s do instead of 1,800 steps; the gain against longer searches was never measured for this form.
- Whether `lab/src/bin/many.rs`, written around Metagross, can hold a copy of `g3`. If not, that exploiter has to be written.
- How long the fooling tests take; the exploiter asks its copy several times a turn.

**For the builder and the manager to decide:** since the port differs from the measured form (the two points above), should its final form play one stranger again in the simulator, with replies hidden as Showdown hides them? I would do it, with people's copy, where full trust once cost about 11 points: about 9 to 11 hours on ten machines. Without it, "harmless against strangers" holds strictly for `reader.rs` only.
