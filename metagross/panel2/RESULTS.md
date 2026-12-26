# Panel results

Newest first. Tables are in `results/`.

## Dec 26: Metagross n122 and Salamence on the simulator panel

`panel ENGINE panel2/panel.txt 100 4 1 teams/dev.txt OUT`, every engine 100 ms a move, sets open, 200 games a member
(2,000 an engine), build 0e8932ff3. Tables: `results/sim-mg-n122*.md`, `sim-salamence-dec26.md`.

| | Heuristic | Human-like | Older versions | Whole panel |
|---|---|---|---|---|
| Metagross n122, default draw (`mg:data/n122.bin:ms=100`) | 91.5% | 89.1% ± 2.1 | 72.0% ± 3.3 | **84.7% ± 1.4** |
| Metagross n122, always the likeliest (`:floor=1`) | 92.7% ± 2.0 | 89.4% ± 2.0 | 79.2% ± 3.0 | **87.3% ± 1.3** |
| Salamence (`sal:../salamence/nets/salamence.bin:ms=100`) | 92.8% ± 2.0 | 90.1% ± 2.0 | 71.3% ± 3.4 | **85.3% ± 1.4** |

Over the same pairs:

- **n122 at the default draw is level with Salamence: 0.6 ± 1.9 behind.** (n6 was 4.2 ± 3.2 behind.) No member differs
  beyond its interval.
- **`floor=1` is 2.6 ± 1.6 ahead of the default draw and 2.0 ± 1.8 ahead of Salamence.** The gain is in the older
  versions (79.2% against 72.0%); against the heuristic and human-like players the draw costs about nothing.
  The exploiter's side of that trade is in `exploit/RESULTS.md`: 58.1% against `floor=1`, 51.4% against the default.
- Not checked: whether `sal:` with only `ms=100` is Salamence at its best in the simulator. The panel in real Showdown
  at release settings, which is what the bar is about, has not been run for n122.

## Dec 25: the human-like player

`nets/human.bin` (see `nets/human.txt`): 63,442 positions from 9,841 public Reg M-D best-of-three replays (8,923 with a
winner and sets our dex knows), 200,676 of 204,670 choices matched to an option. On the 5% of battles held out, the
chance it gives a Pokémon's real choice has a log loss of 1.317 a slot (the starting network, Metagross's n0: 1.723),
and its value loss is 0.524 (n0: 0.669). The first try with Metagross's own trainer learned the games by heart (held-out
value loss 0.71), so `train_human.py` weighs the value down and keeps the network that does best on held-out battles.

In the simulator it is the hardest of the players that don't search: Metagross n6 scores 86% against it drawing and
78% against it at its likeliest, against 92% for the shared model of ladder players.

## Dec 25: Metagross n6 and Salamence on the simulator panel

`panel ENGINE panel2/panel.txt 40 4 1 teams/dev.txt OUT`, both engines 100 ms a move, sets open, 80 games a member.

| | Heuristic | Human-like | Older versions | Whole panel |
|---|---|---|---|---|
| Metagross n6 (`mg:data/n6.bin:ms=100`) | 92.9% ± 3.1 | 87.2% ± 3.5 | 63.7% ± 5.3 | **81.9% ± 2.3** |
| Salamence (`sal:../salamence/nets/salamence.bin:ms=100`) | 92.9% ± 3.1 | 89.7% ± 3.1 | 74.6% ± 5.0 | **86.1% ± 2.2** |

Over the same pairs Metagross n6 is **4.2 ± 3.2 points behind** Salamence on the whole panel; the gap is in the older
versions (Dragonite's search with the v1.4 networks: 57.5% against 72.5%). Not checked: whether `sal:` with only `ms=100`
is Salamence at its best in the simulator; its release settings are for the Showdown harness.

## Dec 25: the panel in real Showdown, a test of the scripts only

`MS=300 PV=1000 MG_NET=data/n6.bin MEMBERS="heuristic human-like" bash panel2/showdown.sh W mg 6 OUT`: 24 games, played
through to the end, no trouble on Metagross's side. The human-like player's program first fell back to a default
choice about once a game (it misread which slot a lone "pass" stood for); fixed, then 16 games with no fallback.
These games were short and few and at 0.3 s a move: they prove the scripts, not a score.

The three older versions were then built from their release commits (`versus/setup.sh W v15=059d7bc36c81a482229018bb58fb8d8dcbb82f7b
t12=c44e8f9fc3401fd040051a9a829a18ced79efd12 s10=c25e1e54373cc949f29e5ca81c9c45cd1a102a64`; the short ids don't fetch) and
played as members: 4 short games each, no trouble on either side. All five Showdown members run.
