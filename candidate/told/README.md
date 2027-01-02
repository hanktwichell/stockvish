# Refused twice: a hole in bar 6, and its repair (Jan 2)
**State, Jan 2, 12:10 UTC: not in the strength test.** The manager's yes of 07:29 had conditions; the sealing test at full time first showed nothing and then failed by its rule, over two previews of 8.2 s on one machine ([`WHO.md`](WHO.md)). Whether the repair is in the build frozen on Jan 8 hangs on three new conditions ([`../docs/DECISIONS.md`](../docs/DECISIONS.md), 12:08).

## What we found
The fault search was read again on Jan 2: 431 units, 43,100 games of `g4`, **no fault by our count of then; by the accepted words two games with a fault of ours** (units 621 and 2437). Beside it stand 8 choices that Showdown refused "for something hidden", in 3 games. I read all three by hand:

| Unit, pair | What was hidden | Refusals |
|---|---|---|
| 621, 42 (closed) | the opponent's Farigiraf had used Imprison; it seals three of our Farigiraf's four moves | 5, one a turn in turns 9 to 13 |
| 2437, 16 (closed) | the same; it also had our Hyper Voice | 2, in turns 9 and 10 |
| 424, 34 (open) | a Gengar with Shadow Tag in its base form, which doesn't exist. One of the 6,522 teams of our wide pool is written that way: our list's fault | 1 |

Showdown doesn't tell our right-hand Pokémon which moves are sealed. It refuses one, names the sealed ones, and is silent again on the next turn. **The first refusal is nobody's fault. The ones after it are ours:** we had been told and tried again.

**Why it matters.** The owner's accepted change for bar 6 says: a move refused *for something no player could have known* is listed, not counted as a fault. Our reader (`final/read.py`) lists **every** such refusal, the repeated ones too. That is kinder to us than the words allow.

**How often** (`count.py`, `results/phase1/told/count.txt`): 5 games with a repeated refusal among 118,805 games on real Showdown that weren't chosen for it, in about 220,000 sides played by our builds. The final test has about 118,600 games of ours, so **two or three are to be expected, and the chance of none is under 1 in 10.** Without a repair bar 6 would in truth be as good as lost, while our reader called it clean. It costs no strength: after a refusal the bot had 700 ms and chose among what was left.

## The repair
[`../build/told.patch`](../build/told.patch), the harness only (`lib/told.js` and seven lines in `engine_player.js`). It remembers what Showdown has refused and marks it in our copy of the next request, as Showdown itself does after a refusal:
- a move the sealing Pokémon is known to have: it has shown it, it stands on the open sheet, or a refusal told us;
- a switch refused for a trap, for the same Pokémon of ours while the same two opponents stand there.

Only where Showdown's own request says that something is hidden. Never the last move left. **The program itself doesn't change, and its file keeps its sum** when a tree of `g4`, `g6` or `g7` is changed where it stands (`PATCH=g4t.patch`, `g6t.patch`, `g7t.patch`; tried: `62d51a13` before and after).

## Checks (Jan 2, machine 0; `results/phase1/told/checks.txt`)
| | `g4` | with the repair |
|---|---|---|
| Our real program against a player that seals in turn 1, 90 games, closed sheets (`seal.js`): first refusal of a move / **the same move again** | 24 / **8** | 29 / **0** |
| The same with open sheets | 0 / 0 | 0 / 0 |
| 1,500 seeded games with the stub engine (`same.js`) | | 1,495 the same to the letter; the five others had a seal or a refused trap |
| Tests of the harness | 80 pass | 82 pass, two new |

What these checks can't show: real time with tiles, and rare things in many games. So it needs 600 clean games on a machine with AMX before it counts.

## Proposed to the manager (07:30; the answer is stricter, see `DECISIONS.md`)
1. **The repair goes into the build that plays the strength test** (`g6t`, or `g4t` if `g6` fails), before its trial games on Jan 3. Then the tested build is the one that may be frozen. 600 clean games first (100 take about 20 minutes on a machine: two hours on one, a quarter of an hour on eight).
2. **`second1` goes on as it is.** Both its sides have the same harness, and the repair touches a turn only while Showdown says that a seal or a hidden trap may be in force (corrected on Jan 2, 12:10: I had written "only after a refusal").
3. **`final/read.py` becomes stricter:** more than one refusal on our side in a game is shown by name, and bar 6 isn't called clean before somebody has read the game. That is the accepted wording, not a change of it.
4. The fault search's 43,100 games stay good for the program; for the harness the 600 new ones are added.
