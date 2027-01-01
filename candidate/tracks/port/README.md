# The reader with only what Showdown's log shows (written Jan 1, 2027, before its first counted game)

**Why.** Track 1's learner (`../1`) was told the opponent's exact choice after every turn, aims and moves that never happened included. Real Showdown doesn't tell that. It also named moves by their place, which with closed sheets can be the wrong name. Both were found on paper by track 1 (`../1/PORT.md`) while its copy stage played, with none of that stage's scores seen. A test only counts for the form we could ship, so this form (`seen`) takes over the remaining tests.

**What is different from `../1`** (the learning itself, its sizes, its trust: unchanged)
- **It sees a turn's log only.** A Pokémon that was knocked out, flinched, slept or flew out of reach before it moved: nothing is known but that it didn't switch. Aim unknown: spread moves, a drawn or redirected move, an empty place, one of ours fainted or switched in between, and a few moves whose log can mislead. Nothing is read from a team with a Zoroark.
- **A reply seen in part:** every option that fits the log counts, by its share in the search's own mix. Seen in neither place, or no option fits: the turn is left out.
- **Moves are merged by name**, not by place.
- **Both arms, the twin too: `g3`'s own two uses of their choice see only the log.** Its belief about the kind of player gets moves by name without aims, as its harness reports them; its memory of turn 1 gets an aim only if the log shows it. Until then both still got the exact choice. Track 1 found that by reading the code (Jan 1, 01:28), before any counted game. So this twin isn't quite the twin of the drawer's stage.

**Checks, done before this page**
| Check | Result |
|---|---|
| The reading rules on real Showdown, 4,800 games of random play, development and wide teams, about 188,000 places | no wrong move, aim, switch or Mega |
| The program's own hiding against those rules, 12,095 places of 6,594 simulator turns | 12,094 alike, one over-careful, none wrongly read |
| Cases met there | 940 knocked out before moving, 308 stopped, 1,155 aims hidden, 1,258 switches |
| Nothing hidden and merged by place (`PLACE=1 ALL=1`): the same games as `../1`, bit for bit | 80 games, open and closed: yes, for the learner and for the twin |
| **Leak test** (`FOG=1`): everything the log hides is swapped for another choice that would have looked the same | 404 of 1,266 replies swapped (the others had no such double): 80 of 80 games alike for `seen` in every field, for the twin in winner and length (only its printed statistics, which nobody uses, see the exact choice) |
| How much is left: 6,548 replies to a forecast | 66% whole, 25% in part, 4% nothing, 5% fit no option |

The shares are counted in every game and printed; they decide nothing.

**What is played, in this order, on the ten machines of `../1/STRANGERS.md`**
| Stage | Who | Runs a side | Games a side | Seed |
|---|---|---|---|---|
| `ceil1` | Metagross's search with n76, 1,800 steps | 40 of 100 | 4,000 | 910111 |
| `ceil2` | Salamence's search with a64, 1,800 steps | 40 of 100 | 4,000 | 910112 |
| `copy2` | the copy of ladder players, drawn | 800 of 100 | 80,000 | 910042 |
| `switcher2` | n76's search for three games, then the copy | 4,720 of 20 | 94,400, of which 80,240 count | 910043 |

**Rule 1, the gain (`ceil1` and `ceil2` together, one look, `ceiling.py`).** `seen` less twin over both engines, one six throughout, half open and half closed. **Middle +3 or more: goes on. Under +3: the track is over** and `copy2` isn't played. The old form had +6.71 ± 2.88 in the same setting, on other seeds. Unit: the pair of runs on the same two teams, 40 of them; 16,000 games in all.
**I expect** +5 (0 to 9), interval about ± 2.3, and odds of 80% that it goes on. A form with a true gain of +3 passes half the time: this check sorts out a clear loss, it doesn't prove a gain.

**Rule 2, the strangers (`strangers.py`), as in `../1/STRANGERS.md`.** In `copy2` and then `switcher2` the lower end of the 95% interval of `seen` less twin must be at least -1. One look each, the first miss ends the track.
**I expect** copy -0.3, switcher -0.8; odds that both hold 55%.

**The stage that gives way.** The old form's copy stage (seed 910032), begun at 00:11, is stopped unread. Its games are kept and aren't read before the track is over. **The drawer isn't repeated:** it was held by the form that sees everything, and every report must say so.

**Nothing changes after this:** no other form, size, seed or bar.

**What it can't show:** anything about Showdown itself, about 2 seconds instead of 1,800 steps, about people, or about an opponent who changes teams (there the gain was nil).

Files: `run.sh` plays a part of a stage, `size.txt` the sizes, `src.sum` and `same.sum` the program's two checks, `showdown.js` the reading rules and their test, `audit.js` the comparison of the program with them.
