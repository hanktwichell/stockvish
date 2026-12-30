# Track 4, half a page before the first game (Dec 30)

**Question.** How many points a game does `g3`'s move at 2 s give away against a far longer search with every legal move, and through which cause?

**What code and log say about the brief**
- *Cut moves:* true, a move left out at the root is never looked at again (`cut` in `Search::run`). Every earlier long search had the same lists.
- *Dice:* half true. The first throw of every cell of a node already has the same dice (`fill`); only the later ones differ (`grow_cell`). Four shared throws first (`base=4`) and two inside the set of three were tried: +0.06 ± 0.08 and -0.01 ± 0.09 points a turn, 50.24 ± 0.83 at one second. Four times the time gained 0.09 ± 0.08 and 0.02 ± 0.07 a turn. So little can be left here.
- *Inner lists:* Salamence found 4 / 6 / 8 alike (0.50 / 0.41 / 0.44 a turn at 300 ms), but judged by a search with lists of 6 itself.

**What changes** (`away.patch`: `src/search.rs`, `src/player.rs`, new `src/bin/away.rs`; all off by default, the same game as before then): long searches may solve the root less often, dice may be shared by all cells, a judge may look again at given moves.

**Ceiling test.** `run.sh D build`, `make`, `clock`, `long`; one look with `read.py D/clock.out D/long.out D/long.out`.
- **Positions:** 600 games of `g3` against itself, simulator, `r8`, 1,000 steps, own previews with 30 searches, development teams, seeds 940000 to 940599. Open sheets, the unseen Pokémon hidden (up to six worlds, as `g3` guesses). Of each game one whole turn of one seat, drawn evenly, counted times the number of turns a side: so the mean is points a game. Not in it: closed sheets, replacements.
- **At 2 s with a clock, two at once, nothing beside it** (seeds 941000 up): `g3` three times (B), with whole lists at the root twice (C), with the k-th throw of every cell alike twice (S).
- **Long, by steps** (seeds 942000 up): L the same lists, 120,000 steps; F whole lists for both sides, 120,000; W the same with inner lists of 12, 80,000 (5 or more standing); E the same with inner lists of 16 and depth 30, 40,000 (at most 4 standing). `g3` makes 4,000 to 5,000 steps in 2 s, so L and F are about 27 times as long, not the brief's hundred: a hundred doesn't fit before Dec 31, 18:00.
- **Judge:** one more search of the kind of W or E with its own dice (100,000 or 50,000 steps), then 30,000 or 20,000 on the moves the others chose, alike. A choice is worth what the judge says of it. So no search is judged by its own luck.

| Number | Points a game |
|---|---|
| ALL | W or E less B |
| 1 cut moves | F less L |
| 2 endgames | E less F, at most 4 standing |
| 3 dice (and time) | L less B |
| 4 inner lists | W less F, 5 or more standing |

**Rule.** A cause goes on only if its **middle is at least 1.0 and its lower end (95%) above 0**. If none does: stop, whatever else is in the table. If several do, only the one with the largest middle is built. C and S are for information and can't pass anything. Expected interval: ± 0.6.
**Limits:** same network as judge, so errors of the search only; against sound replies, so a choice an exploiter could punish counts as good; the judge has faults of its own.

**Real test, only then:** the cause's smallest version in `g3` against `g3`, simulator, equal time, one second a move, 16,000 games, seeds 945000 up, development teams, 95% **lower end above 50**. It only chooses; the builder's second match decides.

**I expect** ALL +0.8, cut moves +0.3, endgames +0.2, dice and time +0.3, inner lists 0. **Odds** that a cause passes the ceiling: 1 in 8; that something is kept in the end: 1 in 40.
